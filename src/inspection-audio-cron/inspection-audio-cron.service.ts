import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { join } from "path";
import { PrismaService } from "src/prisma/prisma.service";
import { VoiceService } from "src/utils/pythonstt.service";




@Injectable()
export class InspectionAudioCron {
  private readonly logger = new Logger(InspectionAudioCron.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly voiceService: VoiceService,    
  ) { }

  @Cron('*/30 * * * * *') // every 30 seconds
  async processInspectionAudio() {
    const user :any =  
    console.log("--Cron Job Running--")    
    const inspection = await this.claimInspection();
    console.log('inspection', inspection)
    if (!inspection) return;
    const originalUrl = inspection.audioUrl;
    try {            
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
      const originalDenoisedAudioPath = sttResult?.result?.denoised_audio;
      const denoiseAudioUrl = originalDenoisedAudioPath.replace(/^\/app/, '');
      console.log('denoisedAudioURL :',denoiseAudioUrl); 
      // 3) Prepare segments array (Issue-based)
      const segments: Array<{
        label: string;
        startTime: number;
        endTime: number;
        transcript: string;
      }> = [];

      // 4) Parse Issue-based segments
      if (transcript && transcript.trim()) {
        // const issueRegex = /Issue\s+(.*?)(?=\s+Issue|$)/gi;
        // const issueRegex = /Issue[^\w\s]*\s+(.*?)(?=\s+Issue[^\w\s]*|$)/gi;
        const issueRegex = /Issue[^\w\s]*\s+(.*?)(?=\s+Issue[^\w\s]*|\s+Rec off\.?$|$)/gi;



        let match;
        let index = 1;

        while ((match = issueRegex.exec(transcript)) !== null) {
          segments.push({
            label: `segment-${index++}`,
            startTime: 0, // No word-level timing available
            endTime: 0,   // Kept for compatibility
            transcript: match[1].trim(),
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
        const insp = inspection;

        const issue = await this.prisma.inspectionIssueResolution.create({
          data: {
            inspectionId: insp.id,
            vin: insp.vin,
            issueDescription: seg.transcript || 'auto-generated segment',
            createdBy: 1, // TODO : ⚠️ where to fetch the user from(Ask Anup Sir) -- currently using Id =1 hardcoded
            createdAt: new Date(),
          },
        });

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
