import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { InspectionIssueStatus } from '@prisma/client';
import { join } from 'path';

import { PrismaService } from 'src/prisma/prisma.service';
import { VoiceService } from 'src/utils/pythonstt.service';
import { MlService } from 'src/utils/pythonTextClassification.service';
import {
  INSPECTION_AUDIO_QUEUE,
  INSPECTION_AUDIO_JOB,
} from './inspection-audio.constants';
import { AudioJobPayload } from './inspection-audio.producer';

// ── Internal types ────────────────────────────────────────────────────────────

interface Segment {
  label: string;
  startTime: number;
  endTime: number;
  transcript: string;
  source: 'ISSUE' | 'RESOLVE';
}

interface ParsedSegment {
  description: string;
  status: InspectionIssueStatus;
}

interface ProcessedSegment {
  seg: Segment;
  parsed: ParsedSegment;
  mlOutput: any;
}

// ── Worker ────────────────────────────────────────────────────────────────────

@Processor(INSPECTION_AUDIO_QUEUE, {
  concurrency: 5,   // 5 audio files processed simultaneously — tune to your server capacity
})
export class InspectionAudioProcessor extends WorkerHost {
  private readonly logger = new Logger(InspectionAudioProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly voiceService: VoiceService,
    private readonly mlService: MlService,
  ) {
    super();
  }

  // BullMQ calls this automatically for every job pulled from the queue
  async process(job: Job<AudioJobPayload>): Promise<void> {
    if (job.name !== INSPECTION_AUDIO_JOB.PROCESS) return;

    const { inspectionId, audioUrl, vin, sessionId } = job.data;
    this.logger.log(`[Job ${job.id}] Starting inspectionId=${inspectionId}`);

    // ── 1. STT — same call your cron made ───────────────────────────────────
    const physicalPath = join(process.cwd(), audioUrl);
    const sttResult = await this.voiceService.processAudio(physicalPath);

    // Mark as PROCESS immediately after STT (matches your cron behaviour)
    await this.prisma.inspection.update({
      where: { id: inspectionId },
      data: { status: 'PROCESS', updatedAt: new Date() },
    });

    await job.updateProgress(40);

    // ── 2. Extract transcript + denoised path ────────────────────────────────
    const transcript: string =
      sttResult?.result?.processed_result?.output ?? '';
    const originalDenoisedPath: string =
      sttResult?.result?.denoised_audio ?? '';
    const denoiseAudioUrl = originalDenoisedPath.replace(/^\/app/, '');

    this.logger.log(`[Job ${job.id}] Transcript length: ${transcript.length}`);

    // ── 3. Empty transcript → PASS ───────────────────────────────────────────
    if (!transcript || transcript.trim() === '') {
      await this.prisma.inspection.update({
        where: { id: inspectionId },
        data: { result: 'PASS', status: 'PROCESS', updatedAt: new Date() },
      });
      this.logger.log(`[Job ${job.id}] Empty transcript → PASS`);
      return;
    }

    // ── 4. Parse segments — your exact regex from the latest cron ───────────
    const segments = this.parseSegments(transcript);
    await job.updateProgress(55);

    // ── 5. ML classify ALL segments in parallel (was serial for-loop) ────────
    const processedSegments = await this.classifySegmentsInParallel(
      segments,
      transcript,
    );
    await job.updateProgress(80);

    // ── 6. Bulk DB write inside one transaction (was separate awaits) ─────────
    await this.persistResults(
      inspectionId,
      vin,
      denoiseAudioUrl,
      processedSegments,
    );
    await job.updateProgress(90);

    // ── 7. Recalculate overall result — same logic as your cron ──────────────
    const overall = await this.calculateOverallResult(inspectionId);

    await this.prisma.inspection.update({
      where: { id: inspectionId },
      data: { result: overall, status: 'PROCESS', updatedAt: new Date() },
    });

    await job.updateProgress(100);
    this.logger.log(`[Job ${job.id}] inspectionId=${inspectionId} → ${overall}`);
  }

  // ── Parse transcript into segments ────────────────────────────────────────
  // Exact regex from your latest cron (document 3)
private parseSegments(transcript: string): Segment[] {
  const segments: Segment[] = [];

  /**
   * DEFECT triggers — "defect" + all confirmed Indian-accent mishearings
   * in this domain:
   *
   *   defect / deffect / difect / dafect   — direct + vowel shift
   *   effect                               — leading /d/ swallowed
   *   inject                               — /d/ → /n/ substitution  ✓ confirmed
   *   eject                               — /d/ → /ʤ/ at start       ✓ confirmed
   *   select                               — /d/ → /s/ + vowel shift  ✓ confirmed
   *   the fact / thefact                   — "def" heard as "the f"
   *   defeat                               — /ck/ dropped
   *   default                              — "ect" → "ault"
   *   deflect                              — /l/ inserted
   *
   * IMPORTANT: inject / eject / select are only treated as triggers
   * when they appear at a phrase boundary (start of string, or after
   * punctuation/comma), NOT when mid-sentence.
   */
const DEFECT_KW =
  // ── core "defect" spellings ──────────────────────────────────────────
  'd[aeiou]*f[aeiou]*(?:ect|echt|ekt|act|ault|lect|eat)\\w*' +  // defect, dafect, difect, defeat, default, deflect
  '|effect\\w*' +       // effect     — leading /d/ swallowed
  // ── confirmed domain mishearings ────────────────────────────────────
  '|select\\w*' +       // select     — /d/ → /s/ + vowel shift
  '|reflect\\w*' +      // reflect    — /d/ → /r/ + /l/ inserted
  '|detect\\w*' +       // detect     — /f/ → /t/
  '|direct\\w*' +       // direct     — /f/ → /r/
  '|correct\\w*' +      // correct    — /d/ → /k/ + vowel shift
  '|inspect\\w*' +      // inspect    — /d/ → /n/ + vowel shift
  '|expect\\w*' +       // expect     — /d/ dropped, vowel shift
  '|project\\w*' +      // project    — /d/ → /pr/
  '|subject\\w*' +      // subject    — /d/ → /s/ + vowel shift
  '|object\\w*' +       // object     — /d/ → /o/ + vowel shift
  '|affect\\w*' +       // affect     — /d/ → /a/ + vowel shift
  '|inject\\w*' +       // inject     — /d/ → /n/
  '|eject\\w*';         // eject      — /d/ → /ʤ/

  const RESOLVE_KW =
    're?[sz][ao]lv\\w*' +
    '|[sz][ao]lv\\w*' +
    '|re?s[uoo]+lt\\w*' +
    '|(?:rec|rek|wreck|rack|break)\\s*off';

  const ALL_KW = `(?:${RESOLVE_KW}|${DEFECT_KW})`;

  /**
   * The phrase-boundary anchor is the key fix:
   *   (?:^|[,\.!\?]\s*|\s{2,})
   *
   * This means the trigger word must appear:
   *   - at the very start of the transcript, OR
   *   - right after a comma / period / punctuation, OR
   *   - after two or more spaces (STT pause marker)
   *
   * So "inject RBL routing wrong" at the start → trigger ✓
   * But "RBL routing inject valve wrong" mid-sentence → NOT a trigger ✓
   */
  const BOUNDARY = '(?:^|(?<=[,\\.!\\?]\\s*)|(?<=\\s{2,}))';

  const keywordRegex = new RegExp(
    BOUNDARY +
    `(${ALL_KW})` +
    `[^\\w\\s]*\\s*` +
    `(.*?)` +
    `(?=\\s*(?:${ALL_KW})\\b|$)`,
    'gi',
  );

  let match: RegExpExecArray | null;
  let index = 1;

  while ((match = keywordRegex.exec(transcript)) !== null) {
    const triggerWord = match[1].trim().toLowerCase();
    const cleanedText = match[2].trim().replace(/^[\s.,-]+|[\s.,-]+$/g, '');

    if (!cleanedText) continue;

    const isResolve = new RegExp(`^(?:${RESOLVE_KW})`, 'i').test(triggerWord);

    segments.push({
      label: `segment-${index++}`,
      startTime: 0,
      endTime: 0,
      transcript: cleanedText,  // trigger word stripped, only issue text remains
      source: isResolve ? 'RESOLVE' : 'ISSUE',
    });
  }

  if (!segments.length) {
    segments.push({
      label: 'full',
      startTime: 0,
      endTime: 0,
      transcript: transcript.trim(),
      source: 'ISSUE',
    });
  }

  return segments;
}

  // ── Determine OPEN vs CLOSED — your exact decideStatus logic ──────────────
 private decideStatus(
  seg: Segment,
  fullTranscript: string,
): ParsedSegment | null {
  const full = fullTranscript.trim().toLowerCase();

  // Skip standalone "rec off / rek off / wreck off / rack off" — no content
  if (/^(?:rec|rek|wreck|rack|break)\s*off\.?$/.test(full)) return null;

  if (seg.source === 'RESOLVE') {
    return {
      description: seg.transcript.trim(),
      status: InspectionIssueStatus.CLOSED,
    };
  }

  return {
    description: seg.transcript.trim(),
    status: InspectionIssueStatus.OPEN,
  };
}

  // ── Run ML on all segments at once instead of one-by-one ─────────────────
  private async classifySegmentsInParallel(
    segments: Segment[],
    fullTranscript: string,
  ): Promise<ProcessedSegment[]> {
    const results = await Promise.all(
      segments.map(async (seg): Promise<ProcessedSegment | null> => {
        const parsed = this.decideStatus(seg, fullTranscript);
        if (!parsed) return null; // skip rec-off segments

        const mlOutput = await this.mlService.predict(seg.transcript);
        this.logger.log(
          `[ML] "${seg.transcript}" → station=${mlOutput?.results?.[0]?.station_id}`,
        );
        return { seg, parsed, mlOutput };
      }),
    );

    return results.filter((r): r is ProcessedSegment => r !== null);
  }

  // ── Write all issues + comments in one DB transaction ────────────────────
  private async persistResults(
    inspectionId: number,
    vin: string,
    denoiseAudioUrl: string,
    processedSegments: ProcessedSegment[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      for (const { seg, parsed, mlOutput } of processedSegments) {
        const best = mlOutput?.results?.[0] ?? null;

        const issue = await tx.inspectionIssueResolution.create({
          data: {
            inspectionId,
            vin,
            issueDescription: parsed.description,
            reworkStationId: best?.station_id ?? null,
            defectId: best?.defect_id ?? null,
            confidenceScore: best?.confidence ?? null,
            status: parsed.status,
            createdBy: 1,         // TODO: pass real userId through payload if needed
            createdAt: new Date(),
          },
        });

        await tx.inspectionResolutionComments.create({
          data: {
            inspectionIssueId: issue.id,
            comment: seg.transcript || '',
            type: 'GENERATED_INSPECTION_COMMENT',
            voiceClipUrl: denoiseAudioUrl,
            startTime: seg.startTime,
            endTime: seg.endTime,
            createdAt: new Date(),
          },
        });
      }
    });
  }

  // ── Same PASS/FAIL/UNDER_PROGRESS logic from your cron ───────────────────
  private async calculateOverallResult(
    inspectionId: number,
  ): Promise<'PASS' | 'FAIL' | 'UNDER_PROGRESS'> {
    const activeIssues = await this.prisma.inspectionIssueResolution.findMany({
      where: { inspectionId, deletedAt: null },
      select: { status: true },
    });

    if (activeIssues.length === 0) return 'PASS';
    if (activeIssues.some((i) => i.status === InspectionIssueStatus.OPEN))
      return 'FAIL';
    if (activeIssues.some((i) => i.status === InspectionIssueStatus.ONGOING))
      return 'UNDER_PROGRESS';
    return 'PASS';
  }

  // ── BullMQ lifecycle hooks ────────────────────────────────────────────────

  @OnWorkerEvent('failed')
  onFailed(job: Job<AudioJobPayload>, error: Error) {
    this.logger.error(
      `[Job ${job.id}] FAILED attempt ${job.attemptsMade}/${job.opts.attempts}: ${error.message}`,
    );
    // Only mark ERROR after ALL retries are exhausted
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.prisma.inspection
        .update({
          where: { id: job.data.inspectionId },
          data: { status: 'ERROR', updatedAt: new Date() },
        })
        .catch((e) =>
          this.logger.error(`Failed to mark ERROR: ${e.message}`),
        );
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<AudioJobPayload>) {
    this.logger.log(
      `[Job ${job.id}] Completed inspectionId=${job.data.inspectionId}`,
    );
  }
}