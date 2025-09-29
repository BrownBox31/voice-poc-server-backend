import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateWorklineDto } from './dto/create-workline.dto';
import { Request as ExpressRequest } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateWorklineDto } from './dto/update-workline.dto';
import { worklineStatus } from '@prisma/client';

@Injectable()
export class WorklineService {
  constructor(private prisma: PrismaService) {}

  async create(createWorklineDto: CreateWorklineDto, req: ExpressRequest) {
    const user: any = req.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    let worklineStat: worklineStatus = 'ACTIVE';
    if (createWorklineDto?.active) {
      if (!this.findStatusInEnum(createWorklineDto?.active?.toUpperCase())) {
        throw new Error('status must be one of ACTIVE, INACTIVE, DELETED');
      }
      worklineStat =
        worklineStatus[
          createWorklineDto?.active?.toUpperCase() as keyof typeof worklineStatus
        ];
    }
    return this.prisma.$transaction(async (tx) => {
      try {
        const plantCompany = await tx.plant.findFirst({
          where: {
            id: createWorklineDto.plantNo,
            company: user.company,
          },
        });
        // TODO: update this error message for better clarification
        if (!plantCompany)
          throw new NotFoundException(
            'no plant with this id exists for this company',
          );
        const newWorkline = await tx.workline.create({
          data: {
            line_no: createWorklineDto.lineNo,
            line_name: createWorklineDto.lineName,
            description: createWorklineDto.description,
            active: worklineStat,
            created_at: new Date(),
            createdBy: user.id,
          },
        });
        return newWorkline;
      } catch (err) {
        return err;
      }
    });

    // const newWorkline = await this.prisma.workline.create({
    //   data: {
    //     line_no: createWorklineDto.lineNo,
    //     line_name: createWorklineDto.lineName,
    //     description: createWorklineDto.description,
    //     // active: createWorklineDto.active.toUpperCase(), //TODO: change this to read from enum,
    //     active: worklineStat,
    //     created_at: new Date(),
    //     createdBy: user.id,
    //     // company
    //   },
    // });
  }

  findAll(skip: number, take: number) {
    // return `This action returns all workstation`;
    const worklines = this.prisma.workline.findMany({
      skip: skip,
      take: take,
    });
    return worklines;
  }

  findOne(id: number) {
    return this.prisma.workline.findUnique({
      where: {
        id: id,
      },
    });
  }

  async update(
    id: number,
    updateWorklineDto: UpdateWorklineDto,
    req: ExpressRequest,
  ) {
    const user: any = req.user;
    if (!user) {
      throw new UnauthorizedException('User not found in request');
    }
    const existingWorkline = await this.prisma.workline.findUnique({
      where: {
        id: id,
      },
    });
    if (!existingWorkline) {
      throw new NotFoundException('workline wit given ID does not exist');
    }
    let activeStat: worklineStatus = 'UNDEFINED';
    const { lineNo, lineName, description, active } = updateWorklineDto;
    if (active) {
      if (!this.findStatusInEnum(active.toUpperCase())) {
        throw new Error('status must be one of ACTIVE, INACTIVE, DELETED');
      }
      activeStat =
        worklineStatus[active.toUpperCase() as keyof typeof worklineStatus];
    }
    const dataToUpdate = {
      line_no: lineNo || existingWorkline.line_no,
      line_name: lineName?.trim() || existingWorkline.line_name,
      description: description || existingWorkline.description,
      active: activeStat !== 'UNDEFINED' ? activeStat : existingWorkline.active, // TODO: read from line active enum instead of raw string value
      updatedBy: user.id,
      updated_at: new Date(),
    };
    const updatedWorkline = await this.prisma.workline.update({
      where: { id: id },
      data: dataToUpdate,
    });
    return updatedWorkline;
    return `This action updates a #${id} workstation`;
  }

  remove(id: number) {
    return `This action removes a #${id} workstation`;
  }

  findStatusInEnum(status: string) {
    if (!status) {
      throw Error('status is required');
    }
    return (<any>Object).values(worklineStatus).includes(status);
  }
}
