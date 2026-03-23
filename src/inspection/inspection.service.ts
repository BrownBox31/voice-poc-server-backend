import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { UpdateInspectionDto } from './dto/update-inspection.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  InspectionResult as inspectionResultEnum,
  ViewDirection,
} from '@prisma/client';
// import { S3Client, PutObjectCommand, CreateBucketCommand, DeleteObjectCommand, DeleteBucketCommand, paginateListObjectsV2, GetObjectCommand } from '@aws-sdk/client-s3'
import { S3Service } from '../utils/uploadToS3.service';
import { LocalUploadService } from '../utils/localUpload.service';

import { GoogleSpeechService } from '../utils/GoogleSpeechToText.service';
import { CreateInspectionDto } from './dto/create-inspection.dto';
import { spawn } from 'child_process';

import * as fs from 'fs';
import * as path from 'path';
import { Request as ExpressRequest } from 'express';
import { CreatePassOrFailedInspectionDto } from './dto/create-pass-failed-inspection.dto';
import { CreateGroupInspectionDto } from './dto/create-group-inspection.dto';
import { CreateExpertInspectionDto } from './dto/create-expert-inspection.dto';
import { VoiceService } from 'src/utils/pythonstt.service';
import { InspectionAudioProducer } from 'src/inspection-audio/inspection-audio.producer';

@Injectable()
// TODO: add validation for result enum, presense of workstation and checklistitemmap
export class InspectionService {
  s3Service = new S3Service();
  localUploadService = new LocalUploadService();

  googleSpeech = new GoogleSpeechService();
  // voiceService = new VoiceService()

  constructor(private prisma: PrismaService,
    private readonly voiceService: VoiceService,
     private readonly audioProducer: InspectionAudioProducer,
  ) { }

  async create(
    createInspectionDto: CreatePassOrFailedInspectionDto,
    req: ExpressRequest,
    descriptionAudio?: Express.Multer.File,
    denoise?: boolean,
  ) {
    if (!req.user) throw new UnauthorizedException('User not found in request');
    const user: any = req.user as any;
    const {
      checklistItemId,
      inspectionResult,
      vinNumber,
      workstationId,
      view,
    } = createInspectionDto;

    if (!vinNumber) throw new BadRequestException('vinNumber is required');

    // if (inspectionResult === true){
    //
    // }

    let INSPECTION_RESULT: inspectionResultEnum =
      inspectionResultEnum.UNDER_PROGRESS;
    // TODO: add inspection result check
    INSPECTION_RESULT = mapToEnum(inspectionResult);

    return this.prisma.$transaction(async (tx) => {
      try {
        const vinModelExist = await tx.modelVinMap.findFirst({
          where: { vin: vinNumber },
        });
        // TODO: remove vin bypass once finalized
        if (!vinModelExist) {
          await tx.modelVinMap.create({
            data: {
              vin: vinNumber,
              model: 1,
              production_date: new Date(),
              created_at: new Date(),
            },
          });
        }

        // TODO: make session more robust to work with single checklist item
        //  might be possible to add a time elapsed check for sessions
        const lastSession = await tx.inspectionSession.findFirst({
          where: { vin: vinNumber },
          orderBy: { sessionNumber: 'desc' },
          select: { sessionNumber: true },
        });

        const nextSessionNumber = lastSession
          ? lastSession.sessionNumber + 1
          : 1;

        // 1) Create InspectionSession
        const session = await tx.inspectionSession.create({
          data: {
            vin: vinNumber,
            workstationId: Number(workstationId),
            createdBy: user.id,
            sessionNumber: nextSessionNumber,
          },
        });

        // 2) Fetch checklist items for this VIN + view
        // const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
        //   where: { vin: vinNumber },
        // });

        if (!this.findDirectionInEnum(view.toUpperCase())) {
          throw new BadRequestException(
            "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
          );
        }

        const viewDir: ViewDirection =
          ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

        const checklistItem: any = await tx.checklist.findUnique({
          where: {
            id: Number(checklistItemId),
          },
        });

        const inspectionCreated = await tx.inspection.create({
          data: {
            sessionId: session.id,
            checklistItem: checklistItem.id,
            // TODO: read this insepction result from inspection resul enum
            result: INSPECTION_RESULT,
            createdBy: user.id,
            vin: vinNumber,
            workstationId: Number(workstationId),
            createdAt: new Date(),
          },
        });

        if (INSPECTION_RESULT === 'PASS') {
          return inspectionCreated;
        } else {
          if (!descriptionAudio)
            throw new BadRequestException('description audio is required');
          const ext = (
            descriptionAudio.originalname.split('.').pop() || 'wav'
          ).replace(/[^a-z0-9]/gi, '');

          let audioBuffer = descriptionAudio.buffer;
          if (denoise) {
            audioBuffer = await runPythonDenoiseFile(
              descriptionAudio.buffer,
              ext,
            );
          }
          // const originalKey = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
          const timestamp = Date.now();
          const originalKey = `inspections/original-${vinNumber}-${timestamp}.${ext}`;

          const uploaded = await this.localUploadService.uploadBuffer(
            originalKey,
            audioBuffer,
          );

          const originalUrl = uploaded.url;
          // example: /uploads/inspections/VIN123/original-123.wav


          // 5) Transcribe
          const sttResult = await this.googleSpeech.transcribeAudioBuffer(
            audioBuffer,
            'en-US',
          );
          const { transcript, words } = sttResult;

          // 6) Parse segments
          const lowerWords = words.map((w) => w.word.toLowerCase());
          const segments: Array<{
            label: string;
            startTime: number;
            endTime: number;
            transcript: string;
          }> = [];
          let currentStartIdx: number | null = null;

          for (let i = 0; i < lowerWords.length; i++) {
            const w = lowerWords[i].replace(/[^\w]/g, '');
            if (w === 'start' || w === 'begin' || w === 'open') {
              currentStartIdx = i + 1;
            } else if (
              (w === 'stop' ||
                w === 'end' ||
                w === 'finish' ||
                w === 'close') &&
              currentStartIdx !== null
            ) {
              const startWord = words[currentStartIdx];
              const endWord = words[i];
              if (!startWord || !endWord) {
                currentStartIdx = null;
                continue;
              }
              const segStart = startWord.startTime;
              const segEnd = endWord.endTime;
              const segWords = words
                .slice(currentStartIdx, i)
                .map((x) => x.word)
                .join(' ');
              segments.push({
                label: `segment-${segments.length + 1}`,
                startTime: Math.max(0, segStart - 0.15),
                endTime: segEnd + 0.15,
                transcript: segWords.trim(),
              });
              currentStartIdx = null;
            }
          }

          if (segments.length === 0) {
            segments.push({
              label: 'full',
              startTime: 0,
              endTime: words.length ? words[words.length - 1].endTime + 0.1 : 0,
              transcript,
            });
          }

          const createdComments = [];
          for (const seg of segments) {
            const issue = await tx.inspectionIssueResolution.create({
              data: {
                inspectionId: inspectionCreated.id,
                vin: vinNumber,
                issueDescription: seg.transcript || 'auto-geenrated segment',
                createdBy: user.id,
                createdAt: new Date(),
              },
            });

            const comment = await tx.inspectionResolutionComments.create({
              data: {
                inspectionIssueId: issue.id,
                // inspectionId: inspection.id,
                comment: seg.transcript || '',
                type: 'GENERATED_INSPECTION_COMMENT',
                voiceClipUrl: originalUrl,
                startTime: seg.startTime,
                endTime: seg.endTime,
                createdAt: new Date(),
              },
            });
            createdComments.push({ seg, issue, comment });
          }

          return {
            sessionId: session.id,
            inspectionCreated: inspectionCreated,
            originalUrl: originalUrl,
            segments: createdComments.length,
            segmentDetails: createdComments.map((x) => ({
              label: x.seg.label,
              transcript: x.seg.transcript,
            })),
          };
        }
      } catch (error) {
        console.error('Error occurred during create inspection', error);
        throw new InternalServerErrorException(
          'An error occurred during the inspection creation process',
        );
      }
    });

    // multiple checklist items for group inspection completion
    // const inspections = [];
    // for (const item of checklistItems) {
    //   const result: inspectionResultEnum = item.inspectionResult
    //     ? 'PASS'
    //     : 'FAIL';
    //   const inspection = await createInspection(item, result);
    //   inspections.push(inspection);
    // }

    // return inspections;
  }

  // async createFailedInspection(
  //   dto: CreateFailedInspectionDto,
  //   req: ExpressRequest,
  //   failureImages?: Array<Express.Multer.File>,
  //   audioDescription?: Express.Multer.File,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found in request');
  //
  //   const user = req.user as any;
  //
  //   const { checklistItemId, vinNumber, workstationId } = dto;
  //
  //   if (!checklistItemId || !vinNumber || !workstationId) {
  //     throw new BadRequestException('Required fields missing');
  //   }
  //
  //   // Begin transaction
  //   return this.prisma.$transaction(async (tx) => {
  //     const inspection = await tx.inspection.create({
  //       data: {
  //         vin: vinNumber,
  //         checklistItem: Number(checklistItemId),
  //         workstationId: Number(workstationId),
  //         result: inspectionResultEnum.FAIL,
  //         createdBy: user.id,
  //         createdAt: new Date(),
  //       },
  //     });
  //
  //     const issue = await tx.inspectionIssueResolution.create({
  //       data: {
  //         inspectionId: inspection.id,
  //         vin: vinNumber,
  //         issueDescription: 'nothing yet',
  //         createdBy: user.id,
  //         createdAt: new Date(),
  //       },
  //     });
  //
  //     // Handle optional images
  //     let imageRecords: any = [];
  //     if (failureImages?.length) {
  //       const imageData = failureImages.map((file) => ({
  //         inspectionIssueId: issue.id,
  //         inspectionId: inspection.id,
  //         imageUrl: 'imageurl', // TODO: Replace with actual upload result, depends on image upload
  //         createdAt: new Date(),
  //       }));
  //
  //       imageRecords = await tx.inspectionResolutionImages.createMany({
  //         data: imageData,
  //       });
  //     }
  //
  //     let issueComment = null;
  //     // TODO: audio transcription is not implemented yet
  //     if (audioDescription) {
  //       // TODO: Transcribe audio file
  //       const transcript = 'generated comment goes here'; //TODO: depends on audio transcripton
  //       const audioUrl = 'url of original clip goes here'; // TODO: upload and get URL
  //
  //       issueComment = await tx.inspectionResolutionComments.create({
  //         data: {
  //           inspectionIssueId: issue.id,
  //           inspectionId: inspection.id,
  //           comment: transcript,
  //           type: CommentType.GENERATED_INSPECTION_COMMENT,
  //           voiceClipUrl: audioUrl,
  //           createdAt: new Date(),
  //         },
  //       });
  //     }
  //
  //     return {
  //       inspectionResult: inspection,
  //       inspectionIssue: issue,
  //       inspectionImages: imageRecords,
  //       inspectionIssueComment: issueComment,
  //     };
  //   });
  // }

  // TODO: create non realtime inspection
  // async createPOCInspection(
  //   createInspectionDto: CreateInspectionDto,
  //   req: ExpressRequest,
  //   descriptionAudio: Express.Multer.File,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found in request');
  //
  //   const user = req.user as any;
  //   const { vinNumber, workstationId } = createInspectionDto;
  //
  //   if (!vinNumber) {
  //     throw new BadRequestException('Required fields missing ');
  //   }
  //
  //   const s3 = new S3Service(); // TODO: update the bucket name to read from env
  //   const filename = 'inspection' + vinNumber;
  //   console.log('filename is ', filename);
  //   console.log(
  //     'descriptionAudio.buffer type:',
  //     typeof descriptionAudio.buffer,
  //   );
  //
  //   // Extract MIME type and file extension
  //   const mimeType = descriptionAudio.mimetype;
  //   const extension =
  //     descriptionAudio.originalname.split('.').pop() || 'unknown'; // Default to 'unknown' if no extension is found
  //
  //   // Upload audio file to s3 with MIME type and extension
  //   const result: any = await s3.uploadObject(
  //     filename,
  //     descriptionAudio.buffer,
  //     mimeType,
  //     extension,
  //   );
  //
  //   console.log('result is ', result);
  //
  //   if (result) {
  //     result?.httpStatusCode === 200;
  //     return 'File upload is successful';
  //   }
  //
  //   return 'Default return for createPOCInspection';
  // }
  // async createPOCInspection(
  //   dto: CreateInspectionDto,
  //   req: ExpressRequest,
  //   audioFile: Express.Multer.File,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found');
  //   const user = req.user as any;
  //
  //   const { vinNumber, workstationId } = dto;
  //   if (!vinNumber || !workstationId) {
  //     throw new BadRequestException('VIN and workstationId are required');
  //   }
  //
  //   return this.prisma.$transaction(async (tx) => {
  //     // 1️⃣ Create inspections for all checklist items as UNDER_PROGRESS
  //     const checklistItems = await tx.checklistItem.findMany();
  //     const inspections = await tx.inspection.createMany({
  //       data: checklistItems.map(item => ({
  //         vin: vinNumber,
  //         checklistItem: item.id,
  //         workstationId,
  //         result: 'UNDER_PROGRESS',
  //         createdBy: user.id,
  //       })),
  //     });
  //
  //     // 2️⃣ Upload original audio to S3
  //     const s3Key = `original/${vinNumber}-${Date.now()}`;
  //     const uploadResult = await this.s3Service.uploadObject(
  //       s3Key,
  //       audioFile.buffer,
  //       audioFile.mimetype,
  //       audioFile.originalname.split('.').pop() || 'wav',
  //     );
  //
  //     const audioUrl = `s3://${this.s3Service.bucketName}/${s3Key}`;
  //
  //     // 3️⃣ Send to Google Speech-to-Text
  //     const transcript = await this.googleSpeechService.transcribeGcsUri(audioUrl);
  //
  //     // 4️⃣ Parse transcript for start/stop markers
  //     const segments = this.parseAudioSegments(transcript);
  //
  //     // 5️⃣ For each segment: cut audio & upload to S3
  //     const splitResults = [];
  //     for (const seg of segments) {
  //       const clippedBuffer = await this.audioProcessingService.trimAudio(
  //         audioFile.buffer,
  //         seg.startTime,
  //         seg.endTime,
  //       );
  //
  //       const segKey = `segments/${vinNumber}-${seg.label}-${Date.now()}.wav`;
  //       await this.s3Service.uploadObject(segKey, clippedBuffer, 'audio/wav', 'wav');
  //
  //       // Store segment metadata in DB
  //       const comment = await tx.inspectionResolutionComments.create({
  //         data: {
  //           vin: vinNumber,
  //           comment: seg.transcript,
  //           type: 'GENERATED_INSPECTION_COMMENT',
  //           voiceClipUrl: `s3://${this.s3Service.bucketName}/${segKey}`,
  //           createdBy: user.id,
  //         },
  //       });
  //
  //       splitResults.push(comment);
  //     }
  //
  //     return {
  //       inspectionsCreated: inspections.count,
  //       originalAudio: audioUrl,
  //       transcript,
  //       segmentsStored: splitResults.length,
  //     };
  //   });
  // }

  // async createPOCInspection(
  //   createInspectionDto: any,
  //   req: any,
  //   descriptionAudio: Express.Multer.File,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found in request');
  //   const user = req.user;
  //   const { vinNumber, workstationId } = createInspectionDto;
  //   if (!vinNumber) throw new BadRequestException('vinNumber is required');
  //
  //   // Use a transaction for DB changes
  //   return this.prisma.$transaction(async (tx) => {
  //     // 1) Create inspections for all checklist items and mark as UNDER_PROGRESS
  //     // const checklistItems: any = await tx.checklistItem.findMany();
  //     const checklistItems: any = await tx.checklist.findMany();
  //     const inspectionsCreated = [];
  //     for (const item of checklistItems) {
  //       const inspection = await tx.inspection.create({
  //         data: {
  //           vin: vinNumber,
  //           checklistItem: item.id,
  //           workstationId: Number(workstationId),
  //           result: 'UNDER_PROGRESS', // or enum value
  //           createdBy: user.id,
  //           createdAt: new Date(),
  //         },
  //       });
  //       inspectionsCreated.push(inspection);
  //     }
  //
  //     // 2) Upload original audio to S3
  //     const ext = (
  //       descriptionAudio.originalname.split('.').pop() || 'wav'
  //     ).replace(/[^a-z0-9]/gi, '');
  //     const originalKey = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
  //     const uploaded = await this.s3Service.uploadBuffer(
  //       originalKey,
  //       descriptionAudio.buffer,
  //       descriptionAudio.mimetype,
  //     );
  //     const originalUrl = uploaded.url;
  //
  //     // 3) Upload to GCS for STT (longRunningRecognize requires gs:// URI)
  //     const gcsPath = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
  //     const gcsUri = await this.googleSpeech.uploadBufferToGcs(
  //       descriptionAudio.buffer,
  //       gcsPath,
  //     );
  //
  //     // 4) Transcribe and get word timestamps
  //     const sttResult = await this.googleSpeech.transcribeGcsUri(
  //       gcsUri,
  //       'en-US',
  //     );
  //     const { transcript, words } = sttResult;
  //
  //     // 5) Parse for start/stop markers using word timestamps
  //     // We'll find tokens "start" and "stop" or "begin/finish" - position at words
  //     const lowerWords = words.map((w) => w.word.toLowerCase());
  //     const segments: Array<{
  //       label: string;
  //       startTime: number;
  //       endTime: number;
  //       transcript: string;
  //     }> = [];
  //
  //     // Iterate to find pairs of start..stop
  //     let currentStartIdx: number | null = null;
  //     for (let i = 0; i < lowerWords.length; i++) {
  //       const w = lowerWords[i].replace(/[^\w]/g, ''); // normalize punctuation
  //       if (w === 'start' || w === 'begin' || w === 'open') {
  //         currentStartIdx = i + 1; // start capturing after this word
  //       } else if (
  //         (w === 'stop' || w === 'end' || w === 'finish' || w === 'close') &&
  //         currentStartIdx !== null
  //       ) {
  //         const startWord = words[currentStartIdx];
  //         const endWord = words[i];
  //         if (!startWord || !endWord) {
  //           currentStartIdx = null;
  //           continue;
  //         }
  //         const segStart = startWord.startTime;
  //         const segEnd = endWord.endTime;
  //         // assemble segment transcript: words between currentStartIdx..i-1
  //         const segWords = words
  //           .slice(currentStartIdx, i)
  //           .map((x) => x.word)
  //           .join(' ');
  //         segments.push({
  //           label: `segment-${segments.length + 1}`,
  //           startTime: Math.max(0, segStart - 0.15), // small safety padding
  //           endTime: segEnd + 0.15,
  //           transcript: segWords.trim(),
  //         });
  //         currentStartIdx = null;
  //       }
  //     }
  //
  //     // If no segments found, optionally take entire audio as 1 segment
  //     if (segments.length === 0) {
  //       segments.push({
  //         label: 'full',
  //         startTime: 0,
  //         endTime: words.length ? words[words.length - 1].endTime + 0.1 : 0,
  //         transcript,
  //       });
  //     }
  //
  //     // 6) For each segment: trim audio, upload to S3, save comment record
  //     // const createdComments = [];
  //     // for (const seg of segments) {
  //     //   try {
  //     //     const trimmedBuffer = await this.audioService.trimBuffer(
  //     //       descriptionAudio.buffer,
  //     //       seg.startTime,
  //     //       seg.endTime,
  //     //       ext,
  //     //     );
  //     //     const segKey = `inspections/${vinNumber}/segments/${seg.label}-${Date.now()}.${ext}`;
  //     //     const uploadSeg = await this.s3Service.uploadBuffer(
  //     //       segKey,
  //     //       trimmedBuffer,
  //     //       descriptionAudio.mimetype,
  //     //     );
  //     //     const segUrl = uploadSeg.url;
  //     //
  //     //     // create issue & comment in DB for the first inspection (or create separate issue)
  //     //     // Here: create a single inspectionIssue per inspection set (simplified)
  //     //     const baseInspection = inspectionsCreated[0];
  //     //     const issue = await tx.inspectionIssueResolution.create({
  //     //       data: {
  //     //         inspectionId: baseInspection.id,
  //     //         vin: vinNumber,
  //     //         issueDescription: seg.transcript || 'auto-generated segment',
  //     //         createdBy: user.id,
  //     //         createdAt: new Date(),
  //     //       },
  //     //     });
  //     //
  //     //     const comment = await tx.inspectionResolutionComments.create({
  //     //       data: {
  //     //         inspectionIssueId: issue.id,
  //     //         inspectionId: baseInspection.id,
  //     //         comment: seg.transcript || '',
  //     //         type: 'GENERATED_INSPECTION_COMMENT',
  //     //         voiceClipUrl: segUrl,
  //     //         createdBy: user.id,
  //     //         createdAt: new Date(),
  //     //       },
  //     //     });
  //     //
  //     //     createdComments.push({ seg, issue, comment, segUrl });
  //     //   } catch (err) {
  //     //     // this.logger.error('segment processing failed', err as any);
  //     //     // continue processing other segments (or decide to fail the transaction)
  //     //     throw err; // or continue
  //     //   }
  //     // }
  //     // 6) Instead of splitting, store start/end timestamps linked to the original file
  //     const createdComments = [];
  //     for (const seg of segments) {
  //       const baseInspection = inspectionsCreated[0];
  //       const issue = await tx.inspectionIssueResolution.create({
  //         data: {
  //           inspectionId: baseInspection.id,
  //           vin: vinNumber,
  //           issueDescription: seg.transcript || 'auto-generated segment',
  //           createdBy: user.id,
  //           createdAt: new Date(),
  //         },
  //       });
  //
  //       const comment = await tx.inspectionResolutionComments.create({
  //         data: {
  //           inspectionIssueId: issue.id,
  //           inspectionId: baseInspection.id,
  //           comment: seg.transcript || '',
  //           type: 'GENERATED_INSPECTION_COMMENT',
  //           voiceClipUrl: originalUrl, // store original file URL
  //           startTime: seg.startTime,  // <-- add new DB column
  //           endTime: seg.endTime,      // <-- add new DB column
  //           // createdBy: user.id,
  //           createdAt: new Date(),
  //         },
  //       });
  //
  //       createdComments.push({ seg, issue, comment });
  //     }
  //
  //
  //     return {
  //       inspectionsCreated: inspectionsCreated.length,
  //       originalUrl,
  //       transcript,
  //       segments: createdComments.length,
  //       segmentDetails: createdComments.map((c) => ({
  //         label: c.seg.label,
  //         // url: c.segUrl,
  //         transcript: c.seg.transcript,
  //       })),
  //     };
  //   }); // end transaction
  // }

  // async createPOCInspection(
  //   createInspectionDto: CreateInspectionDto,
  //   req: any,
  //   descriptionAudio: Express.Multer.File,
  //   denoise: boolean,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found in request');
  //   const user = req.user;
  //   const { vinNumber, workstationId, view } = createInspectionDto;
  //
  //   if (!vinNumber) throw new BadRequestException('vinNumber is required');
  //
  //   // TODO: add restriction for audio extension
  //   // let audioBuffer = descriptionAudio.buffer;
  //
  //   // Use a transaction for DB changes
  //   return this.prisma.$transaction(
  //     async (tx) => {
  //       try {
  //         // 1) Create inspections for all checklist items and mark as UNDER_PROGRESS
  //         // find model from vin use the model to fetch checklist items
  //         const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
  //           where: {
  //             vin: vinNumber,
  //           },
  //         });
  //         console.log('vin model is ', vinModel);
  //         if (!this.findDirectionInEnum(view.toUpperCase())) {
  //           console.log('view direction is wrong');
  //           throw new BadRequestException(
  //             "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
  //           );
  //         }
  //         const viewDir: ViewDirection =
  //           ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];
  //         const checklistItems: any = await tx.checklist.findMany({
  //           where: {
  //             model: vinModel.modelId,
  //             // TODO: find view in enum
  //             view: viewDir,
  //           },
  //         });
  //         console.log('checklistItems are', checklistItems);
  //         const inspectionsCreated = [];
  //         for (const item of checklistItems) {
  //           const inspection = await tx.inspection.create({
  //             data: {
  //               vin: vinNumber,
  //               checklistItem: item.id,
  //               workstationId: Number(workstationId),
  //               result: 'UNDER_PROGRESS', // or enum value
  //               createdBy: user.id,
  //               createdAt: new Date(),
  //             },
  //           });
  //           inspectionsCreated.push(inspection);
  //         }
  //
  //         // 2) Upload original audio to S3
  //         const ext = (
  //           descriptionAudio.originalname.split('.').pop() || 'wav'
  //         ).replace(/[^a-z0-9]/gi, '');
  //
  //         let audioBuffer = descriptionAudio.buffer;
  //
  //         // if denoise is requested, call python script
  //         if (denoise) {
  //           console.log('Running denoise script on uploaded audio');
  //           audioBuffer = await runPythonDenoiseFile(
  //             descriptionAudio.buffer,
  //             ext,
  //           );
  //           console.log('denoise complete, using processed audio');
  //         }
  //
  //         const originalKey = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
  //         const uploaded = await this.s3Service.uploadBuffer(
  //           originalKey,
  //           // descriptionAudio.buffer,
  //           // descriptionAudio.buffer replaced with audioBuffer
  //           // to account for case where denoising is applied.
  //           audioBuffer,
  //           descriptionAudio.mimetype,
  //         );
  //         const originalUrl = uploaded.url;
  //
  //         // 3) Upload to GCS for STT (longRunningRecognize requires gs:// URI)
  //         // const gcsPath = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
  //         // const gcsUri = await this.googleSpeech.uploadBufferToGcs(
  //         //     descriptionAudio.buffer,
  //         //     gcsPath,
  //         // );
  //
  //         // 4) Transcribe and get word timestamps
  //         // const sttResult = await this.googleSpeech.transcribeGcsUri(
  //         //     gcsUri,
  //         //     'en-US',
  //         // );
  //         // const { transcript, words } = sttResult;
  //
  //         const sttResult = await this.googleSpeech.transcribeAudioBuffer(
  //           // descriptionAudio.buffer, // The audio buffer
  //           // same descriptionAudio is replace here as well to
  //           // account for denoising applied
  //           audioBuffer,
  //           // encoding, // Audio encoding
  //           // sampleRateHertz, // Sample rate of the audio
  //           'en-US', // Language code
  //         );
  //         const { transcript, words } = sttResult;
  //
  //         // 5) Parse for start/stop markers using word timestamps
  //         const lowerWords = words.map((w) => w.word.toLowerCase());
  //         const segments: Array<{
  //           label: string;
  //           startTime: number;
  //           endTime: number;
  //           transcript: string;
  //         }> = [];
  //
  //         let currentStartIdx: number | null = null;
  //         for (let i = 0; i < lowerWords.length; i++) {
  //           const w = lowerWords[i].replace(/[^\w]/g, ''); // normalize punctuation
  //           if (w === 'start' || w === 'begin' || w === 'open') {
  //             currentStartIdx = i + 1; // start capturing after this word
  //           } else if (
  //             (w === 'stop' ||
  //               w === 'end' ||
  //               w === 'finish' ||
  //               w === 'close') &&
  //             currentStartIdx !== null
  //           ) {
  //             const startWord = words[currentStartIdx];
  //             const endWord = words[i];
  //             if (!startWord || !endWord) {
  //               currentStartIdx = null;
  //               continue;
  //             }
  //             const segStart = startWord.startTime;
  //             const segEnd = endWord.endTime;
  //             // assemble segment transcript: words between currentStartIdx..i-1
  //             const segWords = words
  //               .slice(currentStartIdx, i)
  //               .map((x) => x.word)
  //               .join(' ');
  //             segments.push({
  //               label: `segment-${segments.length + 1}`,
  //               startTime: Math.max(0, segStart - 0.15), // small safety padding
  //               endTime: segEnd + 0.15,
  //               transcript: segWords.trim(),
  //             });
  //             currentStartIdx = null;
  //           }
  //         }
  //
  //         if (segments.length === 0) {
  //           segments.push({
  //             label: 'full',
  //             startTime: 0,
  //             endTime: words.length ? words[words.length - 1].endTime + 0.1 : 0,
  //             transcript,
  //           });
  //         }
  //
  //         // 6) For each segment: trim audio, upload to S3, save comment record
  //         // const createdComments = [];
  //         // for (const seg of segments) {
  //         //   const baseInspection = inspectionsCreated[0];
  //         //   const issue = await tx.inspectionIssueResolution.create({
  //         //     data: {
  //         //       inspectionId: baseInspection.id,
  //         //       vin: vinNumber,
  //         //       issueDescription: seg.transcript || 'auto-generated segment',
  //         //       createdBy: user.id,
  //         //       createdAt: new Date(),
  //         //     },
  //         //   });
  //         //
  //         //   const comment = await tx.inspectionResolutionComments.create({
  //         //     data: {
  //         //       inspectionIssueId: issue.id,
  //         //       inspectionId: baseInspection.id,
  //         //       comment: seg.transcript || '',
  //         //       type: 'GENERATED_INSPECTION_COMMENT',
  //         //       voiceClipUrl: originalUrl, // store original file URL
  //         //       startTime: seg.startTime,  // <-- add new DB column
  //         //       endTime: seg.endTime,      // <-- add new DB column
  //         //       createdAt: new Date(),
  //         //     },
  //         //   });
  //         //
  //         //   createdComments.push({ seg, issue, comment });
  //         // }
  //
  //         // 6) Instead of splitting, store start/end timestamps linked to the original file
  //         const createdComments = [];
  //         for (const seg of segments) {
  //           // const baseInspection = inspectionsCreated[0];
  //           for (const inspection of inspectionsCreated) {
  //             const issue = await tx.inspectionIssueResolution.create({
  //               data: {
  //                 inspectionId: inspection.id,
  //                 vin: vinNumber,
  //                 issueDescription: seg.transcript || 'auto-generated segment',
  //                 createdBy: user.id,
  //                 createdAt: new Date(),
  //               },
  //             });
  //
  //             const comment = await tx.inspectionResolutionComments.create({
  //               data: {
  //                 inspectionIssueId: issue.id,
  //                 inspectionId: inspection.id,
  //                 comment: seg.transcript || '',
  //                 type: 'GENERATED_INSPECTION_COMMENT',
  //                 voiceClipUrl: originalUrl, // store original file URL
  //                 startTime: seg.startTime, // <-- add new DB column
  //                 endTime: seg.endTime, // <-- add new DB column
  //                 // createdBy: user.id,
  //                 createdAt: new Date(),
  //               },
  //             });
  //
  //             createdComments.push({ seg, issue, comment });
  //           }
  //         }
  //
  //         return {
  //           inspectionsCreated: inspectionsCreated.length,
  //           originalUrl,
  //           // transcript,
  //           segments: createdComments.length,
  //           segmentDetails: createdComments.map((c) => ({
  //             label: c.seg.label,
  //             transcript: c.seg.transcript,
  //           })),
  //         };
  //       } catch (error) {
  //         // Log the error with relevant details
  //         console.error('Error occurred during createPOCInspection', error);
  //
  //         // Optionally, you could throw a custom error or handle it differently
  //         throw new InternalServerErrorException(
  //           'An error occurred during the inspection creation process',
  //         );
  //       }
  //     },
  //     {
  //       timeout: 20000,
  //     },
  //   ); // end transaction
  // }
  




  // async createPOCInspection(
  //   createInspectionDto: CreateInspectionDto,
  //   req: any,
  //   descriptionAudio: Express.Multer.File,
  //   denoise: boolean,
  // ) {
  //   if (!req.user) throw new UnauthorizedException('User not found in request');
  //   const user = req.user;
  //   const { vinNumber, workstationId, view } = createInspectionDto;

  //   if (!vinNumber) throw new BadRequestException('vinNumber is required');

  //   return this.prisma.$transaction(
  //     async (tx) => {
  //       try {
  //         const vinModelExist = await tx.modelVinMap.findFirst({
  //           where: { vin: vinNumber },
  //         });

  //         // TODO: remove vin bypass once finalized
  //         if (!vinModelExist) {
  //           await tx.modelVinMap.create({
  //             data: {
  //               vin: vinNumber,
  //               model: 1,
  //               production_date: new Date(),
  //               created_at: new Date(),
  //             },
  //           });
  //         }
  //         const lastSession = await tx.inspectionSession.findFirst({
  //           where: { vin: vinNumber },
  //           orderBy: { sessionNumber: 'desc' },
  //           select: { sessionNumber: true },
  //         });

  //         const nextSessionNumber = lastSession
  //           ? lastSession.sessionNumber + 1
  //           : 1;

  //         // 1) Create InspectionSession
  //         const session = await tx.inspectionSession.create({
  //           data: {
  //             vin: vinNumber,
  //             workstationId: Number(workstationId),
  //             createdBy: user.id,
  //             sessionNumber: nextSessionNumber,
  //           },
  //         });

  //         // 2) Fetch checklist items for this VIN + view
  //         const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
  //           where: { vin: vinNumber },
  //         });

  //         if (!this.findDirectionInEnum(view.toUpperCase())) {
  //           throw new BadRequestException(
  //             "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
  //           );
  //         }

  //         const viewDir: ViewDirection =
  //           ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

  //         const checklistItems: any = await tx.checklist.findMany({
  //           where: {
  //             model: vinModel.modelId,
  //             view: viewDir,
  //           },
  //         });

  //         // 4) Upload original audio
  //         const ext = (
  //           descriptionAudio.originalname.split('.').pop() || 'wav'
  //         ).replace(/[^a-z0-9]/gi, '');

  //         let audioBuffer = descriptionAudio.buffer;
  //         if (denoise) {
  //           audioBuffer = await runPythonDenoiseFile(
  //             descriptionAudio.buffer,
  //             ext,
  //           );
  //         }

  //         //const originalKey = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
  //         const timestamp = Date.now();
  //         const originalKey = `inspections/original-${vinNumber}-${timestamp}.${ext}`;
  //         const uploaded = await this.localUploadService.uploadBuffer(
  //           originalKey,
  //           audioBuffer,
  //         );

  //         const originalUrl = uploaded.url;

  //         // 3) Create Inspection rows under this session
  //         const inspectionsCreated = [];
  //         for (const item of checklistItems) {
  //           const inspection = await tx.inspection.create({
  //             data: {
  //               sessionId: session.id,
  //               checklistItem: item.id,
  //               result: 'UNDER_PROGRESS',
  //               createdBy: user.id,
  //               vin: vinNumber,
  //               workstationId: Number(workstationId),
  //               createdAt: new Date(),
  //               audioUrl: originalUrl,
  //               status: 'NEW',
  //             },
  //           });
  //           inspectionsCreated.push(inspection);
  //         }

  //         return {
  //           sessionId: session.id,
  //           inspectionsCreated: inspectionsCreated.length,
  //           originalUrl,
  //           segments: 0,
  //           segmentDetails: [],
  //           // note: 'Transcript empty, inspections auto-marked as PASS',
  //         };

  //         // example: /uploads/inspections/VIN123/original-123.wav


  //         // //5) Transcribe
  //         // const sttResult = await this.googleSpeech.transcribeAudioBuffer(
  //         //   audioBuffer,
  //         //   'en-US',
  //         // );
  //         // const { transcript, words } = sttResult;

  //         // // 6) Parse segments
  //         // const lowerWords = words.map((w) => w.word.toLowerCase());
  //         // const segments: Array<{
  //         //   label: string;
  //         //   startTime: number;
  //         //   endTime: number;
  //         //   transcript: string;
  //         // }> = [];
  //         // let currentStartIdx: number | null = null;

  //         // for (let i = 0; i < lowerWords.length; i++) {
  //         //   const w = lowerWords[i].replace(/[^\w]/g, '');
  //         //   if (w === 'start' || w === 'begin' || w === 'open') {
  //         //     currentStartIdx = i + 1;
  //         //   } else if (
  //         //     (w === 'stop' ||
  //         //       w === 'end' ||
  //         //       w === 'finish' ||
  //         //       w === 'close') &&
  //         //     currentStartIdx !== null
  //         //   ) {
  //         //     const startWord = words[currentStartIdx];
  //         //     const endWord = words[i];
  //         //     if (!startWord || !endWord) {
  //         //       currentStartIdx = null;
  //         //       continue;
  //         //     }
  //         //     const segStart = startWord.startTime;
  //         //     const segEnd = endWord.endTime;
  //         //     const segWords = words
  //         //       .slice(currentStartIdx, i)
  //         //       .map((x) => x.word)
  //         //       .join(' ');
  //         //     segments.push({
  //         //       label: `segment-${segments.length + 1}`,
  //         //       startTime: Math.max(0, segStart - 0.15),
  //         //       endTime: segEnd + 0.15,
  //         //       transcript: segWords.trim(),
  //         //     });
  //         //     currentStartIdx = null;
  //         //   }
  //         // }

  //         // if (segments.length === 0) {
  //         //   segments.push({
  //         //     label: 'full',
  //         //     startTime: 0,
  //         //     endTime: words.length ? words[words.length - 1].endTime + 0.1 : 0,
  //         //     transcript,
  //         //   });
  //         // }

  //         // // 7) Create Issues + Comments under each inspection If no transcript content, mark inspections as PASS
  //         // if (!transcript || transcript.trim() === '') {
  //         //   for (const inspection of inspectionsCreated) {
  //         //     await tx.inspection.update({
  //         //       where: { id: inspection.id },
  //         //       data: {
  //         //         result: 'PASS', // ✅ mark as complete
  //         //         updatedBy: user.id,
  //         //         updatedAt: new Date(),
  //         //       },
  //         //     });
  //         //   }

  //         //   return {
  //         //     sessionId: session.id,
  //         //     inspectionsCreated: inspectionsCreated.length,
  //         //     originalUrl,
  //         //     segments: 0,
  //         //     segmentDetails: [],
  //         //     note: 'Transcript empty, inspections auto-marked as PASS',
  //         //   };
  //         // }

  //         //new -code -strt
  //         // 1) Process audio
  //         // const sttResult = await this.voiceService.processAudio(descriptionAudio);

  //         // // 2) Extract transcript from new STT structure
  //         // const transcript: string =
  //         //   sttResult?.result?.processed_result?.output ?? '';

  //         // // 3) Prepare segments array (Issue-based)
  //         // const segments: Array<{
  //         //   label: string;
  //         //   startTime: number;
  //         //   endTime: number;
  //         //   transcript: string;
  //         // }> = [];

  //         // 4) Parse Issue-based segments
  //         // if (transcript && transcript.trim()) {
  //         //   const issueRegex = /Issue\s+(.*?)(?=\s+Issue|$)/gi;

  //         //   let match;
  //         //   let index = 1;

  //         //   while ((match = issueRegex.exec(transcript)) !== null) {
  //         //     segments.push({
  //         //       label: `segment-${index++}`,
  //         //       startTime: 0, // No word-level timing available
  //         //       endTime: 0,   // Kept for compatibility
  //         //       transcript: match[1].trim(),
  //         //     });
  //         //   }
  //         // }

  //         // // 5) Fallback: No Issue detected → Full transcript segment
  //         // if (!segments.length) {
  //         //   segments.push({
  //         //     label: 'full',
  //         //     startTime: 0,
  //         //     endTime: 0,
  //         //     transcript: transcript,
  //         //   });
  //         // }

  //         // // 6) If transcript empty → mark inspections as PASS
  //         // if (!transcript || transcript.trim() === '') {
  //         //   for (const inspection of inspectionsCreated) {
  //         //     await tx.inspection.update({
  //         //       where: { id: inspection.id },
  //         //       data: {
  //         //         result: 'PASS',
  //         //         updatedBy: user.id,
  //         //         updatedAt: new Date(),
  //         //       },
  //         //     });
  //         //   }

  //         //   return {
  //         //     sessionId: session.id,
  //         //     inspectionsCreated: inspectionsCreated.length,
  //         //     originalUrl,
  //         //     segments: 0,
  //         //     segmentDetails: [],
  //         //     note: 'Transcript empty, inspections auto-marked as PASS',
  //         //   };
  //         // }

  //         //new-code-end

  //         // // Otherwise → proceed with normal issue/comment creation
  //         // const createdComments = [];
  //         // for (const seg of segments) {
  //         //   const inspection = inspectionsCreated[1]; // ⚠️ <- currently always index 1, might need fix
  //         //   const issue = await tx.inspectionIssueResolution.create({
  //         //     data: {
  //         //       inspectionId: inspection.id,
  //         //       vin: vinNumber,
  //         //       issueDescription: seg.transcript || 'auto-generated segment',
  //         //       createdBy: user.id,
  //         //       createdAt: new Date(),
  //         //     },
  //         //   });

  //         //   const comment = await tx.inspectionResolutionComments.create({
  //         //     data: {
  //         //       inspectionIssueId: issue.id,
  //         //       comment: seg.transcript || '',
  //         //       type: 'GENERATED_INSPECTION_COMMENT',
  //         //       voiceClipUrl: originalUrl,
  //         //       startTime: seg.startTime,
  //         //       endTime: seg.endTime,
  //         //       createdAt: new Date(),
  //         //     },
  //         //   });

  //         //   createdComments.push({ seg, issue, comment });
  //         // }
  //         // return {
  //         //   sessionId: session.id,
  //         //   inspectionsCreated: inspectionsCreated.length,
  //         //   originalUrl,
  //         //   segments: createdComments.length,
  //         //   segmentDetails: createdComments.map((c) => ({
  //         //     label: c.seg.label,
  //         //     transcript: c.seg.transcript,
  //         //   })),
  //         // };
  //         // }w
  //       } catch (error) {
  //         console.error('Error occurred during createPOCInspection', error);
  //         throw new InternalServerErrorException(
  //           'An error occurred during the inspection creation process',
  //         );
  //       }
  //     },
  //     { timeout: 20000 },
  //   );
  // }
  async createPOCInspection(
  createInspectionDto: CreateInspectionDto,
  req: any,
  descriptionAudio: Express.Multer.File,
  denoise: boolean,
) {
  if (!req.user) throw new UnauthorizedException('User not found in request');
  const user = req.user;
  const { vinNumber, workstationId, view } = createInspectionDto;

  if (!vinNumber) throw new BadRequestException('vinNumber is required');

  return this.prisma.$transaction(
    async (tx) => {
      try {
        // ── VIN check ────────────────────────────────────────────────────
        const vinModelExist = await tx.modelVinMap.findFirst({
          where: { vin: vinNumber },
        });

        if (!vinModelExist) {
          await tx.modelVinMap.create({
            data: {
              vin: vinNumber,
              model: 1,
              production_date: new Date(),
              created_at: new Date(),
            },
          });
        }

        // ── Session number ────────────────────────────────────────────────
        const lastSession = await tx.inspectionSession.findFirst({
          where: { vin: vinNumber },
          orderBy: { sessionNumber: 'desc' },
          select: { sessionNumber: true },
        });

        const nextSessionNumber = lastSession
          ? lastSession.sessionNumber + 1
          : 1;

        // ── Create InspectionSession ──────────────────────────────────────
        const session = await tx.inspectionSession.create({
          data: {
            vin: vinNumber,
            workstationId: Number(workstationId),
            createdBy: user.id,
            sessionNumber: nextSessionNumber,
          },
        });

        // ── Fetch checklist items ─────────────────────────────────────────
        const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
          where: { vin: vinNumber },
        });

        if (!this.findDirectionInEnum(view.toUpperCase())) {
          throw new BadRequestException(
            "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
          );
        }

        const viewDir: ViewDirection =
          ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

        const checklistItems: any = await tx.checklist.findMany({
          where: {
            model: vinModel.modelId,
            view: viewDir,
          },
        });

        // ── Upload audio file ─────────────────────────────────────────────
        const ext = (
          descriptionAudio.originalname.split('.').pop() || 'wav'
        ).replace(/[^a-z0-9]/gi, '');

        let audioBuffer = descriptionAudio.buffer;
        if (denoise) {
          audioBuffer = await runPythonDenoiseFile(
            descriptionAudio.buffer,
            ext,
          );
        }

        const timestamp = Date.now();
        const originalKey = `inspections/original-${vinNumber}-${timestamp}.${ext}`;
        const uploaded = await this.localUploadService.uploadBuffer(
          originalKey,
          audioBuffer,
        );
        const originalUrl = uploaded.url;

        // ── Create Inspection rows (one per checklist item) ───────────────
        const inspectionsCreated = [];
        for (const item of checklistItems) {
          const inspection = await tx.inspection.create({
            data: {
              sessionId: session.id,
              checklistItem: item.id,
              result: 'UNDER_PROGRESS',
              createdBy: user.id,
              vin: vinNumber,
              workstationId: Number(workstationId),
              createdAt: new Date(),
              audioUrl: originalUrl,  // same audio shared across all checklist items
              status: 'NEW',          // worker picks up status=NEW from Redis
            },
          });
          inspectionsCreated.push(inspection);
        }

        // ── Enqueue ALL inspections into BullMQ ───────────────────────────
        // Each checklist item inspection gets its own job in the queue.
        // The worker processes them in parallel (concurrency: 5).
        // STT + ML + DB writes all happen async — API returns instantly.
        for (const inspection of inspectionsCreated) {
          await this.audioProducer.enqueue({
            inspectionId: inspection.id,
            audioUrl: originalUrl,
            vin: vinNumber,
            sessionId: session.id,
          });
        }

        // ── Return immediately — worker handles STT + ML + issues ─────────
        return {
          sessionId: session.id,
          inspectionsCreated: inspectionsCreated.length,
          originalUrl,
          segments: 0,
          segmentDetails: [],
          message: `${inspectionsCreated.length} inspection(s) queued for processing`,
        };

      } catch (error) {
        console.error('Error occurred during createPOCInspection', error);
        throw new InternalServerErrorException(
          'An error occurred during the inspection creation process',
        );
      }
    },
    { timeout: 20000 },
  );
}

  async createExpertInspection(
    createExpertInspectionDto: CreateExpertInspectionDto,
    req: any,
    descriptionAudio: Express.Multer.File,
  ) {
    if (!req.user) throw new UnauthorizedException('User not found in request');
    const user = req.user;
    const { vinNumber, workstationId, view } = createExpertInspectionDto;

    if (!vinNumber) throw new BadRequestException('vinNumber is required');

    return this.prisma.$transaction(async (tx) => {
      try {
        const vinModelExist = await tx.modelVinMap.findFirst({
          where: {
            vin: vinNumber,
          },
        });

        /**
         * TODO: remove vin bypass once vin map input is finalized
         */
        if (!vinModelExist) {
          await tx.modelVinMap.create({
            data: {
              vin: vinNumber,
              model: 1,
              production_date: new Date(),
              created_at: new Date(),
            },
          });
        }

        const lastSession = await tx.inspectionSession.findFirst({
          where: { vin: vinNumber },
          orderBy: { sessionNumber: 'desc' },
          select: { sessionNumber: true },
        });

        const nextSessionNumber = lastSession
          ? lastSession.sessionNumber + 1
          : 1;

        // 1) Create InspectionSession
        const session = await tx.inspectionSession.create({
          data: {
            vin: vinNumber,
            workstationId: Number(workstationId),
            createdBy: user.id,
            sessionNumber: nextSessionNumber,
          },
        });

        // 2) Fetch checklist items for this VIN + view
        const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
          where: { vin: vinNumber },
        });

        if (!this.findDirectionInEnum(view.toUpperCase())) {
          throw new BadRequestException(
            "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
          );
        }

        const viewDir: ViewDirection =
          ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

        const checklistItems: any = await tx.checklist.findMany({
          where: {
            model: vinModel.modelId,
            view: viewDir,
          },
        });

        // 3) Create Inspection rows under this session
        const inspectionsCreated = [];
        for (const item of checklistItems) {
          const inspection = await tx.inspection.create({
            data: {
              sessionId: session.id,
              checklistItem: item.id,
              result: 'UNDER_PROGRESS',
              createdBy: user.id,
              vin: vinNumber,
              workstationId: Number(workstationId),
              createdAt: new Date(),
            },
          });
          inspectionsCreated.push(inspection);
        }

        /**
         * TODO: replace google's speech to text api
         *  call with local speech to text script once
         *  provided.
         *  extract speech to text transcript from it and
         *  perform further operations
         */
        return 0;
      } catch (e) {
        return e;
      }
    });
  }

  findAll() {
    return `This action returns all inspection`;
  }

  findOne(vin: string) {
    // return `This action returns a #${id} inspection`;
    const inspectionForVin = this.prisma.inspection.findMany({
      where: {
        vin: vin,
      },
      include: {
        checklistItemId: true,
        //  {
        //   select:{
        //     item_name: true
        //   }
        // }
        createdByUserId: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
    return inspectionForVin;
  }

  update(id: number, updateInspectionDto: UpdateInspectionDto) {
    return `This action updates a #${id} inspection`;
  }

  remove(id: number) {
    return `This action removes a #${id} inspection`;
  }

  async getS3Object() {
    const s3 = new S3Service();
    console.log('inside gets3Object');
    const object = await s3.getObject('inspection1HGCM82633A123457.all-boys');
    console.log('object is ', object);
    return object;
  }

  // async getAllInspections(skip: number, take: number){
  //   console.log("729")
  //   return this.prisma.inspection.findMany({
  //     skip: skip,
  //     take: take
  //   });
  // }
  // async getAllInspections(skip = 0, take = 200) {
  //   // Step 1: group by VIN
  //   const grouped: any = await this.prisma.inspection.groupBy({
  //     by: ['vin'],
  //     _count: { id: true },
  //     skip,
  //     take,
  //     orderBy: { _count: { id: 'desc' } }, // order by inspection count instead
  //   });

  //   // Step 2: resolve overall status for each VIN
  //   const results = await Promise.all(
  //     grouped.map(async (g: any) => {
  //       const inspections = await this.prisma.inspection.findMany({
  //         where: { vin: g.vin },
  //         select: {
  //           result: true,
  //           createdAt: true,
  //         },
  //         orderBy: {
  //           createdAt: 'desc',
  //         },
  //       });

  //       // const statuses = inspections.map(i => i.result);

  //       // let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS' | null = null;

  //       // if (statuses.includes('UNDER_PROGRESS')) {
  //       //   overall = 'UNDER_PROGRESS';
  //       // } else if (statuses.includes('FAIL')) {
  //       //   overall = 'FAIL';
  //       // } else if (statuses.length > 0 && statuses.every(s => s === 'PASS')) {
  //       //   overall = 'PASS';
  //       // }
  //       const statuses = inspections.map(i => i.result);

  //       let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS' | null = null;

  //       if (statuses.includes('FAIL')) {
  //         overall = 'FAIL';
  //       } else if (statuses.includes('UNDER_PROGRESS')) {
  //         overall = 'UNDER_PROGRESS';
  //       } else if (statuses.length > 0 && statuses.every(s => s === 'PASS')) {
  //         overall = 'PASS';
  //       }


  //       return {
  //         vin: g.vin,
  //         overallStatus: overall,
  //         inspectionCount: g._count.id,
  //         inspectionDate: inspections[0]?.createdAt ?? null,
  //       };
  //     }),
  //   );
  //   return results;
  // }
// async getAllInspections(
//   skip = 0,
//   take = 50,
//   sortBy: 'date' | 'vin' = 'date',
//   order: 'asc' | 'desc' = 'desc',
//   status?: string,
//     search?: string
// ) {
//   // ✅ Step 1: Get latest inspection per VIN
//   const latestInspections = await this.prisma.inspection.findMany({
//  distinct: ['vin'],
//  orderBy: [
//       { vin: 'asc' }, // required for distinct
//       { createdAt: 'desc' }, // latest per VIN
//     ],
//     select: {
//       vin: true,
//       result: true,
//       createdAt: true,
//     },
//   });


//   //  Step 2: Filter by status
//   let filtered = latestInspections;



//   if (status) {
//     filtered = filtered.filter(i => i.result === status);
//   }

//   // Step 3: SEARCH FILTER (GLOBAL)
//   if (search && search.trim()) {
//     const searchLower = search.toLowerCase();

//     filtered = filtered.filter(i =>
//       i.vin.toLowerCase().includes(searchLower)
//     );
//   }

//   // Step 4: GLOBAL SORT (latest first)
//   filtered.sort((a, b) => {
//     if (sortBy === 'date') {
//       return order === 'asc'
//         ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
//         : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
//     }



//     if (sortBy === 'vin') {
//       return order === 'asc'
//         ? a.vin.localeCompare(b.vin)
//         : b.vin.localeCompare(a.vin);
//     }



//     return 0;
//   });



//   // ✅ Step 4: Total count
//   const total = filtered.length;



//   // ✅ Step 5: Pagination
//   const paginated = filtered.slice(skip, skip + take);



//   // ✅ Step 6: Get inspection count per VIN (NO N+1)
//   const counts = await this.prisma.inspection.groupBy({
//     by: ['vin'],
//     _count: { id: true },
//   });



//   const countMap = new Map(
//     counts.map(c => [c.vin, c._count.id])
//   );



//   // ✅ Step 7: Final formatted result
//   const results = paginated.map(item => ({
//     vin: item.vin,
//     overallStatus: item.result,
//     inspectionDate: item.createdAt,
//     inspectionCount: countMap.get(item.vin) || 0,
//   }));



//   // ✅ Final API response (frontend-friendly)
//   return {
//     data: {
//       inspections: results,
//       total,
//     },
//   };
// }

async getAllInspections(
  skip = 0,
  take = 50,
  search?: string
) {
  let whereClause = `WHERE 1=1`;

  // ✅ Case-sensitive search
  if (search && search.trim()) {
    whereClause += ` AND i."vin" LIKE '%${search.trim()}%'`;
  }

  // ✅ Latest per VIN
const inspections: any[] = await this.prisma.$queryRawUnsafe(`
  SELECT *
  FROM (
    SELECT DISTINCT ON (i."vin")
      i."vin",
      i."result" as "overallStatus",
      i."createdAt" as "inspectionDate"
    FROM "Inspection" i
    ${whereClause}
    ORDER BY i."vin", i."createdAt" DESC
  ) sub
  ORDER BY sub."inspectionDate" DESC
  LIMIT ${take}
  OFFSET ${skip}
`);

  // ✅ Total count
  const totalResult: any = await this.prisma.$queryRawUnsafe(`
    SELECT COUNT(DISTINCT i."vin") as count
    FROM "Inspection" i
    ${whereClause}
  `);

  const total = Number(totalResult[0]?.count || 0);

  // ✅ Count per VIN (only current page → fast)
  const vins = inspections.map(i => `'${i.vin}'`).join(',');

  let countMap = new Map<string, number>();

  if (vins.length > 0) {
    const counts: any[] = await this.prisma.$queryRawUnsafe(`
      SELECT "vin", COUNT(*) as count
      FROM "Inspection"
      WHERE "vin" IN (${vins})
      GROUP BY "vin"
    `);

    countMap = new Map(
      counts.map(c => [c.vin, Number(c.count)])
    );
  }

  const results = inspections.map(i => ({
    vin: i.vin,
    overallStatus: i.overallStatus,
    inspectionDate: i.inspectionDate,
    inspectionCount: countMap.get(i.vin) || 0,
  }));

  return {
    data: {
      inspections: results,
      total,
    },
  };
}


  /**
   * intermediate mode create inspection based on group
   * @param createGroupInspectionDto
   */
  async createGroupInspection(
    createGroupInspectionDto: CreateGroupInspectionDto,
    req: any,
    descriptionAudio?: Express.Multer.File,
    // denoise: boolean,
  ) {
    const denoise = false;
    if (!req.user) throw new UnauthorizedException('User not found in request');
    const user = req.user;
    const { vinNumber, workstationId, view, group } = createGroupInspectionDto;

    if (!vinNumber) throw new BadRequestException('vinNumber is required');

    return this.prisma.$transaction(
      async (tx) => {
        try {
          const vinModelExist = await tx.modelVinMap.findFirst({
            where: { vin: vinNumber },
          });

          // TODO: remove vin bypass once finalized
          if (!vinModelExist) {
            await tx.modelVinMap.create({
              data: {
                vin: vinNumber,
                model: 1,
                production_date: new Date(),
                created_at: new Date(),
              },
            });
          }
          const lastSession = await tx.inspectionSession.findFirst({
            where: { vin: vinNumber },
            orderBy: { sessionNumber: 'desc' },
            select: { sessionNumber: true },
          });

          const nextSessionNumber = lastSession
            ? lastSession.sessionNumber + 1
            : 1;

          // 1) Create InspectionSession
          const session = await tx.inspectionSession.create({
            data: {
              vin: vinNumber,
              workstationId: Number(workstationId),
              createdBy: user.id,
              sessionNumber: nextSessionNumber,
            },
          });

          // 2) Fetch checklist items for this VIN + view
          const vinModel: any = await tx.modelVinMap.findFirstOrThrow({
            where: { vin: vinNumber },
          });

          if (!this.findDirectionInEnum(view.toUpperCase())) {
            throw new BadRequestException(
              "view must be one of 'LEFT', 'RIGHT', 'TOP', 'BOTTOM'",
            );
          }

          const viewDir: ViewDirection =
            ViewDirection[view.toUpperCase() as keyof typeof ViewDirection];

          const checklistItems: any = await tx.checklist.findMany({
            where: {
              model: vinModel.modelId,
              // view: viewDir,
              group: group,
            },
          });

          // 3) Create Inspection rows under this session
          const inspectionsCreated = [];
          for (const item of checklistItems) {
            const inspection = await tx.inspection.create({
              data: {
                sessionId: session.id,
                checklistItem: item.id,
                result: 'UNDER_PROGRESS',
                createdBy: user.id,
                vin: vinNumber,
                workstationId: Number(workstationId),
                createdAt: new Date(),
              },
            });
            inspectionsCreated.push(inspection);
          }

          if (!descriptionAudio) {
            for (const inspection of inspectionsCreated) {
              await tx.inspection.update({
                where: {
                  id: inspection.id,
                },
                data: {
                  result: 'PASS',
                },
              });
            }
            return {
              sessionId: session.id,
              inspectionsCreated: inspectionsCreated.length,
              // originalUrl,
              segments: 0,
              segmentDetails: [],
              note: 'Transcript empty, inspections auto-marked as PASS',
            };
          } else {
            // 4) Upload original audio
            const ext = (
              descriptionAudio.originalname.split('.').pop() || 'wav'
            ).replace(/[^a-z0-9]/gi, '');

            let audioBuffer = descriptionAudio.buffer;
            if (denoise) {
              audioBuffer = await runPythonDenoiseFile(
                descriptionAudio.buffer,
                ext,
              );
            }

            // const originalKey = `inspections/${vinNumber}/original-${Date.now()}.${ext}`;
            const timestamp = Date.now();
            const originalKey = `inspections/original-${vinNumber}-${timestamp}.${ext}`;

            const uploaded = await this.localUploadService.uploadBuffer(
              originalKey,
              audioBuffer,
            );

            const originalUrl = uploaded.url;
            // example: /uploads/inspections/VIN123/original-123.wav


            // 5) Transcribe
            const sttResult = await this.googleSpeech.transcribeAudioBuffer(
              audioBuffer,
              'en-US',
            );
            const { transcript, words } = sttResult;

            // 6) Parse segments
            const lowerWords = words.map((w) => w.word.toLowerCase());
            const segments: Array<{
              label: string;
              startTime: number;
              endTime: number;
              transcript: string;
            }> = [];
            let currentStartIdx: number | null = null;

            for (let i = 0; i < lowerWords.length; i++) {
              const w = lowerWords[i].replace(/[^\w]/g, '');
              if (w === 'start' || w === 'begin' || w === 'open') {
                currentStartIdx = i + 1;
              } else if (
                (w === 'stop' ||
                  w === 'end' ||
                  w === 'finish' ||
                  w === 'close') &&
                currentStartIdx !== null
              ) {
                const startWord = words[currentStartIdx];
                const endWord = words[i];
                if (!startWord || !endWord) {
                  currentStartIdx = null;
                  continue;
                }
                const segStart = startWord.startTime;
                const segEnd = endWord.endTime;
                const segWords = words
                  .slice(currentStartIdx, i)
                  .map((x) => x.word)
                  .join(' ');
                segments.push({
                  label: `segment-${segments.length + 1}`,
                  startTime: Math.max(0, segStart - 0.15),
                  endTime: segEnd + 0.15,
                  transcript: segWords.trim(),
                });
                currentStartIdx = null;
              }
            }

            if (segments.length === 0) {
              segments.push({
                label: 'full',
                startTime: 0,
                endTime: words.length
                  ? words[words.length - 1].endTime + 0.1
                  : 0,
                transcript,
              });
            }

            // 7) Create Issues + Comments under each inspection If no transcript content, mark inspections as PASS
            if (!transcript || transcript.trim() === '') {
              for (const inspection of inspectionsCreated) {
                await tx.inspection.update({
                  where: { id: inspection.id },
                  data: {
                    result: 'PASS', // ✅ mark as complete
                    updatedBy: user.id,
                    updatedAt: new Date(),
                  },
                });
              }

              return {
                sessionId: session.id,
                inspectionsCreated: inspectionsCreated.length,
                originalUrl,
                segments: 0,
                segmentDetails: [],
                note: 'Transcript empty, inspections auto-marked as PASS',
              };
            }

            // Otherwise → proceed with normal issue/comment creation
            const createdComments = [];
            for (const seg of segments) {
              const inspection = inspectionsCreated[1]; // ⚠️ <- currently always index 1, might need fix
              const issue = await tx.inspectionIssueResolution.create({
                data: {
                  inspectionId: inspection.id,
                  vin: vinNumber,
                  issueDescription: seg.transcript || 'auto-generated segment',
                  createdBy: user.id,
                  createdAt: new Date(),
                },
              });

              const comment = await tx.inspectionResolutionComments.create({
                data: {
                  inspectionIssueId: issue.id,
                  comment: seg.transcript || '',
                  type: 'GENERATED_INSPECTION_COMMENT',
                  voiceClipUrl: originalUrl,
                  startTime: seg.startTime,
                  endTime: seg.endTime,
                  createdAt: new Date(),
                },
              });
              createdComments.push({ seg, issue, comment });
            }
            return {
              sessionId: session.id,
              inspectionsCreated: inspectionsCreated.length,
              originalUrl,
              segments: createdComments.length,
              segmentDetails: createdComments.map((c) => ({
                label: c.seg.label,
                transcript: c.seg.transcript,
              })),
            };
          }
        } catch (error) {
          console.error('Error occurred during createPOCInspection', error);
          throw new InternalServerErrorException(
            'An error occurred during the inspection creation process',
          );
        }
      },
      { timeout: 20000 },
    );
  }

  /**
   * find direction in viewDirectionEnum
   * used in validation
   * @param direction
   */
  findDirectionInEnum(direction: string) {
    if (!direction) {
      throw Error('direction is required');
    }
    return (<any>Object).values(ViewDirection).includes(direction);
  }
}

// Python denoise to remove background noise from recorded audio
async function runPythonDenoiseFile(
  inputBuffer: Buffer,
  ext: string,
): Promise<Buffer> {
  const tmpInput = path.join('/tmp', `input-${Date.now()}.${ext}`);
  const tmpOutput = path.join('/tmp', `output-${Date.now()}.${ext}`);

  // Write input audio to temp file
  fs.writeFileSync(tmpInput, inputBuffer);

  return new Promise((resolve, reject) => {
    const py = spawn('python3', [
      'src/scripts/denoise.py',
      tmpInput,
      tmpOutput,
    ]);

    let errorData = '';
    py.stderr.on('data', (data) => (errorData += data.toString()));

    py.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Python script failed: ${errorData}`));
      }
      try {
        const outputBuffer = fs.readFileSync(tmpOutput);
        // cleanup temp files
        fs.unlinkSync(tmpInput);
        fs.unlinkSync(tmpOutput);
        resolve(outputBuffer);
      } catch (err) {
        reject(err);
      }
    });
  });
}

function mapToEnum(inspectionResult: string): inspectionResultEnum {
  switch (inspectionResult.toLowerCase()) {
    case 'pass':
      return inspectionResultEnum.PASS;
    case 'fail':
      return inspectionResultEnum.FAIL;
    case 'under_progress':
      return inspectionResultEnum.UNDER_PROGRESS;
    default:
      return inspectionResultEnum.UNDER_PROGRESS;
  }
}
