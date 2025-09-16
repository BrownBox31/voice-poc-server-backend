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

@Injectable()
export class ResolutionService {
  constructor(private prismaService: PrismaService) {}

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
    // const vinIssues =
    //   await this.prismaService.inspectionIssueResolution.findMany({
    //     skip: skip,
    //     take: take,
    //     where: {
    //       vin: vin,
    //     },
    //     select: {
    //       id: true,
    //       // inspectionId: true,
    //       status: true,
    //       vin: true,
    //       issueDescription: true,
    //     },
    //   });
    const vinIssues =
      await this.prismaService.inspectionIssueResolution.findMany({
        skip,
        take,
        where: { vin },
        select: {
          id: true,
          status: true,
          vin: true,
          issueDescription: true,
          createdAt: true,
          Inspection: {
            select: {
              session: {
                select: {
                  sessionNumber: true,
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

    const transformed = vinIssues.reduce(
      (acc, issue) => {
        let vinGroup = acc.find((g) => g.vin === issue.vin);

        if (!vinGroup) {
          vinGroup = { vin: issue.vin, issues: [] };
          acc.push(vinGroup);
        }

        vinGroup.issues.push({
          // this is not actually issue id but issue session id
          inspectionId: issue.Inspection?.session.sessionNumber ?? 0,
          issueId: issue.id,
          createdAt: issue.createdAt,
          createdByUser: issue.createdByUserId,
          issueDescription: issue.issueDescription,
          status: issue.status,
          inspectionResolutionComments: issue.InspectionResolutionComments,
        });

        return acc;
      },
      [] as {
        vin: string;
        issues: {
          inspectionId: number | null;
          issueId: number;
          createdAt: Date;
          createdByUser: {
            id: number | null;
            firstName: string | null;
            lastName: string | null;
          };
          issueDescription: string;
          status: string;
          inspectionResolutionComments: {
            voiceClipUrl: string | null;
            comment: string;
            type: string;
          }[];
        }[];
      }[],
    );

    if (!vinIssues || (skip === 0 && vinIssues.length === 0)) {
      throw new NotFoundException('no issues exist for given vin');
    }
    // console.log('vinissues', vinIssues);
    return transformed;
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

    let overall: 'PASS' | 'FAIL' | 'UNDER_PROGRESS' = 'UNDER_PROGRESS';

    if (results.includes('FAIL')) {
      overall = 'FAIL';
    } else if (results.every((r) => r === 'PASS')) {
      overall = 'PASS';
      await this.prismaService.inspection.updateMany({
        where: { vin: existingIssue.vin },
        data: {
          result: overall,
          updatedBy: user.id,
          updatedAt: new Date(),
        },
      });
    }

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
