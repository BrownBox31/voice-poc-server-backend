import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UpdateResolutionDto } from './dto/update-resolution.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Request as ExpressRequest } from 'express';
import { CommentType, InspectionIssueStatus } from '@prisma/client';
import { CreateResolutionTrailDto } from './dto/create-resolution-trail.dto';
import { CreateResolutionDto } from './dto/create-resolution.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { MlService } from 'src/utils/pythonTextClassification.service';

@Injectable()
export class ResolutionService {
  constructor(private prismaService: PrismaService,
    private readonly mlService: MlService,
  ) { }

  async createResolutionTrail(
    dto: CreateResolutionTrailDto,
    req: ExpressRequest,
    images?: Array<Express.Multer.File>,
    resolutionAudio?: Express.Multer.File,
  ) {
    const user: any = req.user;
    if (!user) throw new UnauthorizedException('User not found');

    const inspectionIssueId = Number(dto.inspectionIssueId);
    const issue = await this.prismaService.inspectionIssueResolution.findUnique(
      {
        where: { id: inspectionIssueId },
      },
    );

    if (!issue) throw new NotFoundException('Issue not found');

    // Handle media uploads before transaction to avoid I/O blocking inside DB op
    const uploadedImageUrls: string[] = [];
    if (images?.length) {
      for (const img of images) {
        // TODO: Upload image and get URL
        const url = 'uploaded-image-url'; // replace with actual upload result
        uploadedImageUrls.push(url);
      }
    }

    let audioClipUrl: string | null = null;
    let transcript: string | null = null;
    if (resolutionAudio) {
      // TODO: Upload audio and generate transcript
      audioClipUrl = 'uploaded-audio-url'; //TODO: depends on audio transcription service
      transcript = 'transcribed audio text'; //TODO: depends on audio transcription service
    }

    // Transaction starts here
    return this.prismaService.$transaction(async (tx) => {
      const trail = await tx.inspectionIssueResolutionTrail.create({
        data: {
          inspectionIssueId,
          // actionType: dto.actionType,
          description: dto.description ?? transcript ?? '',
          createdBy: user.id,
          createdAt: new Date(),
          // TODO: replace attachment url and voiceclipurl with respective entries in those tables
          // attachmentUrls: uploadedImageUrls,
          // voiceClipUrl: audioClipUrl,
        },
      });

      // insert images attached to trail if any
      let resolutionImageRecords: any = [];
      if (images?.length) {
        // createmany works for a single object but only returns count
        if (images.length == 1) {
          resolutionImageRecords = await tx.inspectionResolutionImages.create({
            data: {
              inspectionIssueId: inspectionIssueId,
              createdAt: new Date(),
              imageUrl: 'imageUrl',
            },
          });
        }
        if (images.length > 1) {
          const imageData = images.map((file) => ({
            inspectionIssueId: inspectionIssueId,
            // inspectionId: 2,
            createdAt: new Date(),
            // imageUrl: uploadedImageUrls[images.indexOf(file)],
            imageUrl: 'imageUrl', // TODO: Replace with actual upload result, depends on image upload
          }));
          resolutionImageRecords =
            await tx.inspectionResolutionImages.createMany({
              data: imageData,
            });
        }
      }

      let resolutionComment = null;
      // TODO: audio transcription is not implement yet

      if (resolutionAudio) {
        //TODO: transcribe audio file
        // const transcript = 'generated comment goes here';
        // const audioUrl = 'url of original clip goes here';

        resolutionComment = await tx.inspectionResolutionComments.create({
          data: {
            inspectionIssueId: inspectionIssueId,
            comment: transcript ? transcript : 'no-transcript-generated',
            type: CommentType.GENERATED_RESOLUTION_COMMENT,
            voiceClipUrl: audioClipUrl,
            createdAt: new Date(),
          },
        });
      }

      return {
        trail: trail,
        resolutionImages: resolutionImageRecords,
        resolutionComment: resolutionComment,
      };
    });
  }

  // async createIssueWithComment(
  //   dto: CreateResolutionDto,
  //   req: ExpressRequest,
  // ) {
  //   const user: any = req.user;
  //   if (!user) throw new UnauthorizedException('User not found');

  //   const inspectionId = Number(dto.inspectionId);

  //   // Optional: verify inspection exists
  //   const inspection = await this.prismaService.inspection.findUnique({
  //     where: { id: inspectionId },
  //     select: { id: true },
  //   });

  //   if (!inspection) throw new NotFoundException('Inspection not found');

  //   const result = await this.prismaService.$transaction(async (tx) => {
  //     // 1) Create Issue
  //     const newIssue = await tx.inspectionIssueResolution.create({
  //       data: {
  //         inspectionId,
  //         status: 'OPEN',
  //         vin: dto.vin,
  //         issueDescription: dto.issueDescription ?? '',
  //         createdBy: user.id,
  //         createdAt: new Date(),
  //       },
  //     });

  //     // 2) Create Comment using new issue id
  //     // const newComment = await tx.inspectionResolutionComments.create({
  //     //   data: {
  //     //     inspectionIssueId: newIssue.id, // ✅ new generated id
  //     //     comment: 'Issue created' ,
  //     //     type: 'RESOLUTION_COMMENT', // change if your enum differs
  //     //     createdAt: new Date(),
  //     //     // createdBy: user.id,  // add if your table has this column
  //     //   },
  //     // });

  //     // const newTrail = await tx.inspectionIssueResolutionTrail.create({
  //     //   data: {
  //     //     inspectionIssueId: newIssue.id, 
  //     //     description: dto.issueDescription ?? 'Issue created',
  //     //     createdBy: user.id,
  //     //     createdAt: new Date(),
  //     //   },
  //     // });

  //     return { newIssue };
  //   });

  //   return result;
  // }
  async createIssueWithComment(
    dto: CreateResolutionDto,
    req: ExpressRequest,
  ) {
    const user: any = req.user;
    if (!user) throw new UnauthorizedException('User not found');

    const inspectionId = Number(dto.inspectionId);

    const inspection = await this.prismaService.inspection.findUnique({
      where: { id: inspectionId },
      select: { id: true, vin: true },
    });

    if (!inspection) throw new NotFoundException('Inspection not found');

    const result = await this.prismaService.$transaction(async (tx) => {
      //--- NEW: Call ML service before creating issue ---
      const mlOutput = await this.mlService.predict(dto.issueDescription ?? '');
      console.log("ML Output:", mlOutput);

      const bestResult = mlOutput?.results?.[0] ?? null;
      console.log("Best ML Result:", bestResult);
      // ---------------------------------------------
      // 1️⃣ Create Issue
      const newIssue = await tx.inspectionIssueResolution.create({
        data: {
          inspectionId,
          status: InspectionIssueStatus.OPEN, //  new issue always OPEN
          vin: dto.vin,
          issueDescription: dto.issueDescription ?? '',
          reworkStationId: bestResult?.station_id ?? null,
          defectId: bestResult?.defect_id ?? null,
          confidenceScore: bestResult?.confidence ?? null,
          createdBy: user.id,
          createdAt: new Date(),
        },
      });

      // 2️⃣ Recalculate inspection result
      const issues = await tx.inspectionIssueResolution.findMany({
        where: {
          inspectionId,
          deletedAt: null,
        },
        select: { status: true },
      });

      const results = issues.map((i) =>
        this.mapIssueStatusToResult(i.status),
      );

      let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS';

      if (results.every(r => r === 'PASS')) {
        overall = 'PASS';
      } else if (results.some(r => r === 'FAIL')) {
        overall = 'FAIL';
      } else {
        overall = 'UNDER_PROGRESS';
      }

      await tx.inspection.update({
        where: { id: inspectionId },
        data: {
          result: overall,
          updatedBy: user.id,
          updatedAt: new Date(),
        },
      });

      return { newIssue };
    });

    return result;
  }




  async findAll() {
    return `This action returns all resolution`;
  }

  async findOne(vin: string, id: number) {
    // return `This action returns a #${id} resolution`;
    const issue = await this.prismaService.inspectionIssueResolution.findUnique(
      {
        where: {
          id: id,
          vin: vin,
          deletedAt: null,
        },
      },
    );
    if (!issue) {
      throw new NotFoundException('issue not found');
    }
    return issue;
  }

  async findIssuesForvin(vin: string, take: number, skip: number) {
    const vinIssues =
      await this.prismaService.inspectionIssueResolution.findMany({
        skip: skip,
        take: take,
        where: {
          vin: vin,
          deletedAt: null,
        },
        select: {
          id: true,
          inspectionId: true,
          status: true,
          vin: true,
        },
      });
    if (!vinIssues || (skip === 0 && vinIssues.length === 0)) {
      throw new NotFoundException('no issues exist for given vin');
    }
    console.log('vinissues', vinIssues);
    return vinIssues;
  }
  async findIssuesForvinV2(vin: string, take: number, skip: number) {

    const vinIssues = await this.prismaService.inspectionIssueResolution.findMany({
      where: { vin, deletedAt: null },
      orderBy: { createdAt: 'desc' },

      select: {
        id: true,
        vin: true,
        status: true,
        issueDescription: true,
        createdAt: true,
        inspectionId: true,
        confidenceScore: true,

        reworkstation: {
          select: {
            id: true,
            reworkStationName: true,
          },
        },

        defectmaster: {
          select: {
            id: true,
            defectName: true,
          },
        },

        Inspection: {
          select: {
            id: true,
            audioUrl: true,
            workstationId: true,

            workstation: {
              select: {
                id: true,
                station_name: true,
              },
            },

            session: {
              select: {
                sessionNumber: true,
              },
            },

            checklistItemId: {
              select: {
                id: true,
                item_name: true,
                view: true,
                group: true,
              },
            },
          },
        },

        createdByUserId: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },

        InspectionResolutionComments: {
          select: {
            voiceClipUrl: true,
            comment: true,
            type: true,
          },
        },
      },
    });

    // ----------------------------------------------------
    // STEP 1 — Get LATEST denoised audio for THIS VIN
    // ----------------------------------------------------
    const latestVinDenoisedClip =
      vinIssues
        .flatMap(i => i.InspectionResolutionComments || [])
        .find(
          c =>
            c.type === 'GENERATED_INSPECTION_COMMENT'
        )?.voiceClipUrl ?? null;

    const transformed = vinIssues.reduce(
      (acc, issue) => {

        let latestDenoisedClip =
          issue.InspectionResolutionComments?.find(
            (c) =>
              c.type === 'GENERATED_INSPECTION_COMMENT'
          )?.voiceClipUrl ?? null;

        if (!latestDenoisedClip) {
          latestDenoisedClip = latestVinDenoisedClip;
        }

        let vinGroup = acc.find((g) => g.vin === issue.vin);

        if (!vinGroup) {
          vinGroup = { vin: issue.vin, issues: [] };
          acc.push(vinGroup);
        }

        vinGroup.issues.push({
          inspectionId: issue.inspectionId ?? issue.Inspection?.id ?? null,

          // ORIGINAL audio
          audioUrl: issue.Inspection?.audioUrl ?? null,

          // FINAL resolved denoised audio (issue-specific or VIN-level)
          denoisedAudioUrl: latestDenoisedClip,

          issueId: issue.id,
          createdAt: issue.createdAt,
          createdByUser: issue.createdByUserId,
          issueDescription: issue.issueDescription,
          status: issue.status,
          workstationId:
            issue.Inspection?.workstationId ?? null,

          workstationName:
            issue.Inspection?.workstation?.station_name ?? null,

          checklistView:
            issue.Inspection?.checklistItemId?.view ?? null,

          checklistItemName:
            issue.Inspection?.checklistItemId?.item_name ?? null,

          checklistGroup:
            issue.Inspection?.checklistItemId?.group ?? null,

          reworkStationId: issue.reworkstation?.id ?? null,
          reworkStationName:
            issue.reworkstation?.reworkStationName ?? null,

          defectId: issue.defectmaster?.id ?? null,
          defectName: issue.defectmaster?.defectName ?? null,

          confidenceScore: issue.confidenceScore ?? null,

          inspectionResolutionComments:
            issue.InspectionResolutionComments,
        });

        return acc;
      },
      [] as {
        vin: string;
        issues: {
          inspectionId: number | null;
          audioUrl: string | null;
          denoisedAudioUrl: string | null;
          workstationId: number | null;
          workstationName: string | null;
          issueId: number;
          createdAt: Date;
          createdByUser: {
            id: number | null;
            firstName: string | null;
            lastName: string | null;
          };
          issueDescription: string;
          status: string;
          checklistView: string | null;
          checklistItemName: string | null;
          checklistGroup: string | null;
          reworkStationId: number | null;
          reworkStationName: string | null;
          defectId: number | null;
          defectName: string | null;
          confidenceScore: number | null;
          inspectionResolutionComments: {
            voiceClipUrl: string | null;
            comment: string;
            type: string;
          }[];
        }[];
      }[],
    );

    // ✅ Pagination AFTER grouping (your original behavior)
    return transformed.slice(skip, skip + take);
  }



  async update(
    id: number,
    updateResolutionDto: UpdateResolutionDto,
    req: ExpressRequest,
  ) {
    const user: any = req.user;
    if (!user) throw new UnauthorizedException('User not found');

    const existingIssue =
      await this.prismaService.inspectionIssueResolution.findUnique({
        where: { id },
      });
    if (!existingIssue) throw new NotFoundException('Issue not found');
    if (existingIssue.inspectionId === null) {
      throw new BadRequestException('Inspection ID is missing for this issue');
    }

    const { status, issueDescription, comments } = updateResolutionDto;

    let inspectionStatus: InspectionIssueStatus | undefined;
    if (status) {
      const normalizedStatus = status.toUpperCase();
      if (!this.findStatusInEnum(normalizedStatus)) {
        throw new BadRequestException('Invalid status value');
      }
      inspectionStatus =
        InspectionIssueStatus[
        normalizedStatus as keyof typeof InspectionIssueStatus
        ];
    }

    const preUpdateStatus = existingIssue.status;
    const preUpdateDescription = existingIssue.issueDescription;

    // Prepare data for updates
    const updatedIssueData = {
      status: inspectionStatus ?? existingIssue.status,
      issueDescription: issueDescription ?? existingIssue.issueDescription,
      updatedBy: user.id,
    };

    const trailData = {
      inspectionIssueId: id,
      description: `Status changed from "${preUpdateStatus}" to "${updatedIssueData.status}". Description changed from "${preUpdateDescription}" to "${updatedIssueData.issueDescription}".`,
      createdBy: user.id,
      createdAt: new Date(),
    };

    // Build transaction ops dynamically
    const txOps: any[] = [
      this.prismaService.inspectionIssueResolution.update({
        where: { id },
        data: updatedIssueData,
      }),
      this.prismaService.inspectionIssueResolutionTrail.create({
        data: trailData,
      }),
    ];

    if (comments) {
      txOps.push(
        this.prismaService.inspectionResolutionComments.create({
          data: {
            inspectionIssueId: id,
            comment: comments,
            createdAt: new Date(),
            type: 'RESOLUTION_COMMENT',
          },
        }),
      );
    }

    const [updatedIssue, createdTrail, createdComment] =
      await this.prismaService.$transaction(txOps);

    // Post-transaction logic (outside tx)
    const issues = await this.prismaService.inspectionIssueResolution.findMany({
      where: { inspectionId: existingIssue.inspectionId },
      select: { status: true },
    });

    const results = issues.map((i) =>
      this.mapIssueStatusToResult(i.status as InspectionIssueStatus),
    );
    let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS';

    if (results.every(r => r === 'PASS')) {
      overall = 'PASS';
    } else if (results.some(r => r === 'FAIL')) {
      overall = 'FAIL';
    } else {
      overall = 'UNDER_PROGRESS';
    }

    await this.prismaService.inspection.update({
      where: { id: existingIssue.inspectionId },
      data: { result: overall, updatedBy: user.id, updatedAt: new Date() },
    });
    return this.prismaService.inspectionIssueResolution.findUnique({
      where: { id },
      select: { InspectionResolutionComments: true },
    });
  }

  // TODO: update issue resolution with update going back to actual vin
  // async updateIssueResolution(
  //   id: number,
  //   user: any,
  //   inspectionStatus?: string,
  //   issueDescription?: string,
  //   comments?: string,
  // ) {
  //   // 1. Find the existing issue
  //   const existingIssue = await this.prismaService.inspectionIssueResolution.findUnique({
  //     where: { id },
  //   });
  //
  //   if (!existingIssue) {
  //     throw new Error(`Issue with id ${id} not found`);
  //   }
  //
  //   // 2. Update the issue
  //   const updatedIssue = await this.prismaService.inspectionIssueResolution.update({
  //     where: { id },
  //     data: {
  //       status: inspectionStatus ?? existingIssue.status,
  //       issueDescription: issueDescription ?? existingIssue.issueDescription,
  //       updatedBy: user.id,
  //       updatedAt: new Date(),
  //     },
  //   });
  //
  //   // 3. Add comment if provided
  //   if (comments) {
  //     await this.prismaService.inspectionResolutionComments.create({
  //       data: {
  //         inspectionIssueId: id,
  //         inspectionId: existingIssue.inspectionId,
  //         comment: comments,
  //         type: 'RESOLUTION_COMMENT',
  //         createdBy: user.id,
  //         createdAt: new Date(),
  //       },
  //     });
  //   }
  //
  //   // 4. Recalculate overall inspection status
  //   const issues = await this.prismaService.inspectionIssueResolution.findMany({
  //     where: { inspectionId: existingIssue.inspectionId },
  //     select: { status: true },
  //   });
  //
  //   let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS' = 'UNDER_PROGRESS';
  //
  //   if (issues.some((i) => i.status === 'FAIL')) {
  //     overall = 'FAIL';
  //   } else if (issues.every((i) => i.status === 'RESOLVED' || i.status === 'PASS')) {
  //     overall = 'PASS';
  //   } else {
  //     overall = 'UNDER_PROGRESS';
  //   }
  //
  //   await this.prismaService.inspection.update({
  //     where: { id: existingIssue.inspectionId },
  //     data: { result: overall, updatedBy: user.id, updatedAt: new Date() },
  //   });
  //
  //   // 5. Return updated issue with comments
  //   return this.prismaService.inspectionIssueResolution.findUnique({
  //     where: { id },
  //     include: { InspectionResolutionComments: true },
  //   });
  // }

  remove(id: number) {
    return `This action removes a #${id} resolution`;
  }

  async softDeleteIssue(id: number) {
    const existingIssue =
      await this.prismaService.inspectionIssueResolution.findUnique({
        where: { id },
      });

    if (!existingIssue) {
      throw new NotFoundException('Issue not found');
    }

    if (existingIssue.deletedAt) {
      throw new BadRequestException('Issue already deleted');
    }

    if (existingIssue.inspectionId === null) {
      throw new BadRequestException('Inspection ID missing for this issue');
    }

    // 🔑 IMPORTANT: extract to local const
    const inspectionId: number = existingIssue.inspectionId;

    return this.prismaService.$transaction(async (tx) => {
      // 1️⃣ Soft delete issue
      await tx.inspectionIssueResolution.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: InspectionIssueStatus.CLOSED,
        },
      });

      // 2️⃣ Fetch remaining ACTIVE issues
      const activeIssues = await tx.inspectionIssueResolution.findMany({
        where: {
          inspectionId,
          deletedAt: null,
        },
        select: { status: true },
      });

      // 3️⃣ Calculate inspection result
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

      // 4️⃣ Update inspection
      await tx.inspection.update({
        where: { id: inspectionId },
        data: {
          result: overall,
          updatedAt: new Date(),
        },
      });

      return { success: true, result: overall };
    });
  }



  async updateCommentByInspectionIssueId(
    inspectionIssueId: number,
    dto: UpdateCommentDto,
    // req: ExpressRequest,
  ) {
    // const user: any = req.user;
    // if (!user) throw new UnauthorizedException('User not found');

    // Find latest comment for this issue
    const latestComment =
      await this.prismaService.inspectionResolutionComments.findFirst({
        where: {
          inspectionIssueId,
          deletedAt: null,
        },
        orderBy: { createdAt: 'desc' },
      });

    if (!latestComment) {
      throw new NotFoundException(
        `No comment found for inspectionIssueId ${inspectionIssueId}`,
      );
    }

    // Update that comment
    return this.prismaService.inspectionResolutionComments.update({
      where: { id: latestComment.id },
      data: {
        comment: dto.comment,
        type: "RESOLUTION_COMMENT",
        updatedAt: new Date(),
      },
    });
  }

  async updateReworkStation(
    issueId: number,
    reworkStationId: number,
    req: ExpressRequest,
  ) {
    // Optional: you can get user from req if needed
    const userId = (req as any).user?.id ?? null;

    // Update issue
    const updated = await this.prismaService.inspectionIssueResolution.update({
      where: { id: issueId },
      data: {
        reworkStationId,
        updatedAt: new Date(),
        updatedBy: userId ?? undefined,
      },
      include: {
        reworkstation: {
          select: {
            id: true,
            reworkStationName: true,
          },
        },
      },
    });

    return updated;
  }


  findStatusInEnum(status: string) {
    if (!status) {
      throw Error('status is required');
    }
    return (<any>Object).values(InspectionIssueStatus).includes(status);
  }

  // map issue-level status to inspection-level result
  mapIssueStatusToResult(
    status: InspectionIssueStatus,
  ): 'PASS' | 'FAIL' | 'UNDER_PROGRESS' {
    switch (status) {
      case InspectionIssueStatus.CLOSED:
        return 'PASS';
      case InspectionIssueStatus.OPEN:
        return 'FAIL';
      case InspectionIssueStatus.ONGOING:
      default:
        return 'UNDER_PROGRESS'; // still ongoing ⏳
    }
  }

  /**
   * fetch trail of a particular inspection issue
   * @param issueId
   */
  fetchIssueTrail(issueId: number) {
    //   fetch issue trail
    const inspectionIssueTrail =
      this.prismaService.inspectionIssueResolutionTrail.findMany({
        where: { inspectionIssueId: issueId },
        orderBy: { createdAt: 'desc' },
      });
    return inspectionIssueTrail;
  }
}

