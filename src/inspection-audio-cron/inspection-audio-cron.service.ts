import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InspectionIssueStatus } from "@prisma/client";
import { join } from "path";
import { PrismaService } from "src/prisma/prisma.service";
import { VoiceService } from "src/utils/pythonstt.service";
import { MlService } from "src/utils/pythonTextClassification.service";



@Injectable()
export class InspectionAudioCron {
  private readonly logger = new Logger(InspectionAudioCron.name);
  private isRunning = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly voiceService: VoiceService,
    private readonly mlService: MlService,
  ) { }

  //@Cron('*/40 * * * * *') // every 40 seconds
  async processInspectionAudio() {
    if (this.isRunning) {
      console.log("Cron already running — skipping");
      return;
    }

    this.isRunning = true;

    const user: any =
      console.log("--Cron Job Running--")
    const inspection = await this.claimInspection();
    console.log('inspection', inspection)

    if (!inspection) {
      console.log("No inspection to process");
      this.isRunning = false;
      return;   // ❗ now this is SAFE — finally WILL run
    }
    // if (!inspection) return;
    const originalUrl = inspection.audioUrl;
    try {
      console.log('Inside Try');
      const physicalPath = join(process.cwd(), inspection.audioUrl);
      const sttResult = await this.voiceService.processAudio(physicalPath);
      await this.prisma.inspection.update({
        where: { id: inspection.id },
        data: {
          status: 'PROCESS',
          updatedAt: new Date(),
        },
      });
      console.log('✅ STEP 1: claimInspection result:', inspection);
      console.log("stt resu", sttResult)
      // 2) Extract transcript from new STT structure
      const transcript: string =
        sttResult?.result?.processed_result?.output ?? '';
      // const hasResolveKeyword = /\b(resolve|resolved)\b/i.test(transcript);
      const originalDenoisedAudioPath = sttResult?.result?.denoised_audio;
      const denoiseAudioUrl = originalDenoisedAudioPath.replace(/^\/app/, '');
      console.log('denoisedAudioURL :', denoiseAudioUrl);
      // 3) Prepare segments array (Issue-based)
      const segments: Array<{
        label: string;
        startTime: number;
        endTime: number;
        transcript: string;
        source?: string;
      }> = [];

      // 4) Parse Issue-based segments
      if (transcript && transcript.trim()) {
        // const issueRegex = /Issue\s+(.*?)(?=\s+Issue|$)/gi;
        // const issueRegex = /Issue[^\w\s]*\s+(.*?)(?=\s+Issue[^\w\s]*|$)/gi;
        // const issueRegex = /Issue[^\w\s]*\s+(.*?)(?=\s+Issue[^\w\s]*|\s+Rec off\.?$|$)/gi;
        // const issueRegex = /[,.][^\w\s]*\s+(.*?)(?=\s+[,.][^\w\s]*|\s+Rec off\.?$|$)/gi;
        //const issueRegex = /(?:^|[,.])[^\w\s]*\s*([^.,]+?)(?=\s*(?:[,.]|Rec off\.?$|$))/gi;
        // const issueRegex = /(?:Issue|resolve|resolved)[^\w\s]*\s+(?!Rec\s*off\b)(.*?)(?=\s+(?:Issue|resolve|resolved)\b|\s+Rec\s*off\.?$|$)/gi;
        const issueRegex = /(?:def\w*|resolv\w*|(?:rec|rek|wreck|rack|break)\s*off)[^\w\s]*\s+(?! (?:rec|rek|wreck|rack|break)\s*off\b)(.*?)(?=\s+(?:def\w*|resolv\w*|(?:rec|rek|wreck|rack|break)\s*off)\b|$)/gi;

        let match;
        let index = 1;

        while ((match = issueRegex.exec(transcript)) !== null) {
          // segments.push({
          //   label: `segment-${index++}`,
          //   startTime: 0, // No word-level timing available
          //   endTime: 0,   // Kept for compatibility
          //   transcript: match[1].trim(),
          // });
          const cleanedText = match[1]
            .trim()
            .replace(/^[\s.,-]+|[\s.,-]+$/g, '');   // remove . , - from start & end

          const fullMatch = match[0].toLowerCase();
          let source: 'ISSUE' | 'RESOLVE';
 
          if (fullMatch.startsWith('resolv')) {
            source = 'RESOLVE';
          } else if (fullMatch.startsWith('def')) {
            source = 'ISSUE';
          } else {
            // fallback (e.g., rec off) → treat as RESOLVE or adjust if needed
            source = 'RESOLVE';
          }

       segments.push({
            label: `segment-${index++}`,
            startTime: 0,
            endTime: 0,
            transcript: cleanedText,
            source
            // source: fullMatch.startsWith('def')
            //   ? 'ISSUE'
            //   : 'RESOLVE'
          });
        }
      }

      // 5) Fallback: No Issue detected → Full transcript segment
      if (!segments.length) {
        segments.push({
          label: 'full',
          startTime: 0,
          endTime: 0,
          transcript: transcript,
        });
      }
      function decideStatus(
        segmentText: string,
        fullTranscript: string,
        source: 'ISSUE' | 'RESOLVE'
      ): { description: string; status: InspectionIssueStatus} | null {

        const full = fullTranscript.trim().toLowerCase();

        // Skip "rec off"
        if (/^rec\s*off\.?$/.test(full)) {
          return null;
        }

        // Anything that came from resolve OR resolved → CLOSED
        if (source === 'RESOLVE') {
          return {
            description: segmentText.trim(),
            status: InspectionIssueStatus.CLOSED,
          };
        }

        // Otherwise it came from ISSUE → OPEN
        return {
          description: segmentText.trim(),
          status: InspectionIssueStatus.OPEN,
        };
      }




      // 6) If transcript empty → mark inspections as PASS
      // if (!transcript || transcript.trim() === '') {
      //   for (const ins of inspection) {
      //     await this.prisma.inspection.update({
      //       where: { id: ins.id },
      //       data: {
      //         result: 'PASS',
      //       //   updatedBy: user.id,
      //         updatedAt: new Date(),
      //       },
      //     });
      //   }

      //   return {
      //     sessionId: inspection.sessionId,
      //     inspectionsCreated: inspection.length,
      //     originalUrl,
      //     segments: 0,
      //     segmentDetails: [],
      //     note: 'Transcript empty, inspections auto-marked as PASS',
      //   };
      // }
      if (!transcript || transcript.trim() === '') {
        console.log('⚠️ Transcript empty, marking inspection PASS');

        await this.prisma.inspection.update({
          where: { id: inspection.id },
          data: {
            result: 'PASS',
            updatedAt: new Date(),
          },
        });

        return {
          sessionId: inspection.sessionId,
          inspectionsCreated: 1,
          originalUrl,
          segments: 0,
          segmentDetails: [],
          note: 'Transcript empty, inspection auto-marked as PASS',
        };
      }


      //new-code-end

      // Otherwise → proceed with normal issue/comment creation

      const createdComments = [];
      for (const seg of segments) {
        //const insp = inspectionsCreated[1]; // ⚠️ <- currently always index 1, might need fix
        // const insp = inspection;

        const parsed = decideStatus(
          seg.transcript,
          transcript,
          (seg as any).source
        );


        // Skip if "rec off"
        if (!parsed) continue;

        const mlOutput = await this.mlService.predict(seg.transcript);
        console.log("ML Output for segment:", seg.transcript, mlOutput);

        const bestResult = mlOutput?.results?.[0] ?? null;
        console.log("Best ML Result:", bestResult);

        const issue = await this.prisma.inspectionIssueResolution.create({
          data: {
            inspectionId: inspection.id,
            vin: inspection.vin,
            issueDescription: parsed.description,
            reworkStationId: bestResult?.station_id ?? null,
            defectId: bestResult?.defect_id ?? null,
            confidenceScore: bestResult?.confidence ?? null,
            status: parsed.status,
            createdBy: 1,
            createdAt: new Date(),
          },
        });

        // const issue = await this.prisma.inspectionIssueResolution.create({
        //   data: {
        //     inspectionId: insp.id,
        //     vin: insp.vin,
        //     issueDescription: seg.transcript || 'auto-generated segment',
        //     createdBy: 1, // TODO : ⚠️ where to fetch the user from(Ask Anup Sir) -- currently using Id =1 hardcoded
        //     createdAt: new Date(),
        //   },
        // });

        //  CHECK THIS ISSUE ONLY (not whole transcript)
        // const isClosed =
        //   /resolve\b|resolved\b/i.test(seg.transcript) ||
        //   transcript.toLowerCase().includes(`${seg.transcript.toLowerCase()} resolve`) ||
        //   transcript.toLowerCase().includes(`${seg.transcript.toLowerCase()} resolved`);

        // if (isClosed) {
        //   await this.prisma.inspectionIssueResolution.update({
        //     where: { id: issue.id },
        //     data: {
        //       status: 'CLOSED',
        //       updatedAt: new Date(),
        //     },
        //   });
        // }


        //  const comment = await tx.inspectionResolutionComments.create({
        const comment = await this.prisma.inspectionResolutionComments.create({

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
        createdComments.push({ seg, issue, comment });
      }

      //-------- NEW: Recalculate Inspection Result --------
      const activeIssues = await this.prisma.inspectionIssueResolution.findMany({
        where: {
          inspectionId: inspection.id,
          deletedAt: null,
        },
        select: { status: true },
      });

      let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS';

      if (activeIssues.length === 0) {
        overall = 'PASS';
      } else if (
        activeIssues.some(i => i.status === InspectionIssueStatus.OPEN)
      ) {
        overall = 'FAIL';
      } else if (
        activeIssues.some(i => i.status === InspectionIssueStatus.ONGOING)
      ) {
        overall = 'UNDER_PROGRESS';
      } else {
        overall = 'PASS';
      }

      // Update inspection with calculated result
      await this.prisma.inspection.update({
        where: { id: inspection.id },
        data: {
          result: overall,
          updatedAt: new Date(),
        },
      });

      console.log('Final Inspection Result:', overall);
      // ------------------------------------------------------

      return {
        sessionId: inspection.sessionId,
        inspectionsCreated: inspection.length,
        denoiseAudioUrl,
        segments: createdComments.length,
        segmentDetails: createdComments.map((c) => ({
          label: c.seg.label,
          transcript: c.seg.transcript,
        })),
      };
    } catch (err: any) {
      console.log('❌ CRON FAILED');
      console.log('Error message:', err?.message);
      console.log('Error name:', err?.name);
      console.log('Error stack:', err?.stack);
      console.log('Full error:', JSON.stringify(err, null, 2));


      await this.prisma.inspection.update({
        where: { id: inspection.id },
        data: {
          status: 'ERROR',
          updatedAt: new Date(),
        },
      });
         console.log('Error message:', err?.message);
      console.log('Error name:', err?.name);
      console.log('Error stack:', err?.stack);
      console.log('Full error:', JSON.stringify(err, null, 2));
    }
    finally {
      this.isRunning = false;
      console.log("--Cron Lock Released--");
    }

  }

  private async claimInspection() {
    const result = await this.prisma.$queryRawUnsafe<any[]>(`
    UPDATE public."Inspection"
    SET status = 'PROCESS',
        "updatedAt" = now()
    WHERE id = (
      SELECT id
      FROM public."Inspection"
      WHERE status = 'NEW'
        AND "audioUrl" IS NOT NULL
      ORDER BY "createdAt"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *;
  `);

    return result[0] ?? null;
  }

}
