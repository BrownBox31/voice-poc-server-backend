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
    return vinIssues;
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

    const updatedIssue =
      await this.prismaService.inspectionIssueResolution.update({
        where: { id },
        data: {
          status: inspectionStatus ?? existingIssue.status,
          issueDescription: issueDescription ?? existingIssue.issueDescription,
          updatedBy: user.id,
        },
      });

    // if comment is provided add the comment to comments table and bind to the issue
    // TODO: add provision for comment transcript from audio clip
    if (comments) {
      await this.prismaService.inspectionResolutionComments.create({
        data: {
          inspectionIssueId: id,
          comment: comments,
          createdAt: new Date(),
          type: 'RESOLUTION_COMMENT',
        },
      });

      return this.prismaService.inspectionIssueResolution.findUnique({
        where: { id },
        select: { InspectionResolutionComments: true },
      });
    }

    return updatedIssue;
  }

  remove(id: number) {
    return `This action removes a #${id} resolution`;
  }

  findStatusInEnum(status: string) {
    if (!status) {
      throw Error('status is required');
    }
    return (<any>Object).values(InspectionIssueStatus).includes(status);
  }
}
