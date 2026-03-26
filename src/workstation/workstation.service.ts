import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateWorkstationDto } from './dto/create-workstation.dto';
import { UpdateWorkstationDto } from './dto/update-workstation.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request as ExpressRequest } from 'express';
import { workstationStatus } from '@prisma/client';

@Injectable()
export class WorkstationService {
  constructor(private prisma: PrismaService) {}

  async create(
    createWorkstationDto: CreateWorkstationDto,
    req: ExpressRequest,
  ) {
    console.log('create workstation dto is ', createWorkstationDto);
    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }
    const user: any = req.user;
    if (!this.findStatusInEnum(createWorkstationDto?.status?.toUpperCase())) {
      throw new Error('status must be one of ACTIVE, INACTIVE, DELETED');
    }
    const workstationStat =
      workstationStatus[
        createWorkstationDto?.status?.toUpperCase() as keyof typeof workstationStatus
      ];
    const newWorkstation = this.prisma.workstation.create({
      data: {
        workline: createWorkstationDto.worklineId,
        station_no: createWorkstationDto.stationNo,
        station_name: createWorkstationDto.stationName,
        order: createWorkstationDto.order,
        STATUS: workstationStat,
        created_at: new Date(),
        createdBy: user.id,
      },
    });
    return newWorkstation;
  }

  // async findAll(skip: number, take: number) {
  //   return await this.prisma.workstation.findMany({
  //     skip: skip,
  //     take: take,
  //   });
  // }

async findAll(skip: number, take: number) {
    return this.prisma.workstation.findMany({
      skip,
      take,
      where: {
        deleted_at: null, // only fetch non-deleted records
      },
      select: {
        id: true,
        station_no: true,
        station_name: true,
        order: true,
        STATUS: true,
        workline: true,
        worklineId: {
          select: {
            line_name: true,
          },
        },
      },
    });
  }

  async findOne(id: number) {
    // return `This action returns a #${id} workstation`;
    const workstation = await this.prisma.workstation.findUnique({
      where: {
        id: id,
      },
    });
    if (!workstation) {
      throw new NotFoundException('workstation wit given ID does not exist');
    }
    return workstation;
  }

  async update(
    id: number,
    updateWorkstationDto: UpdateWorkstationDto,
    req: ExpressRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }
    const user: any = req.user;
    const existingWorkstation = await this.prisma.workstation.findUnique({
      where: {
        id: id,
      },
    });
    if (!existingWorkstation) {
      throw new NotFoundException('workstation wit given ID does not exist');
    }
    let workstationStat: workstationStatus = 'UNDEFINED';
    const { worklineId, stationNo, order, status } = updateWorkstationDto;
    if (status) {
      if (!this.findStatusInEnum(status.toUpperCase())) {
        throw new Error('status must be one of ACTIVE, INACTIVE, DELETED');
      }
      workstationStat =
        workstationStatus[
          status.toUpperCase() as keyof typeof workstationStatus
        ];
    }
    const dataToUpdate = {
      workline: worklineId || existingWorkstation.workline,
      station_no: stationNo || existingWorkstation.station_no,
      order: order || existingWorkstation.order,
      STATUS:
        workstationStat !== 'UNDEFINED'
          ? workstationStat
          : existingWorkstation.STATUS, //TODO: use the enum from schema here
      updatedBy: user.id,
      updated_at: new Date(),
    };
    const updatedWorkstation = this.prisma.workstation.update({
      where: {
        id: id,
      },
      data: dataToUpdate,
    });
    return updatedWorkstation;
  }

  remove(id: number) {
    return `This action removes a #${id} workstation`;
  }

  findStatusInEnum(status: string) {
    if (!status) {
      throw Error('status is required');
    }
    return (<any>Object).values(workstationStatus).includes(status);
  }
}
