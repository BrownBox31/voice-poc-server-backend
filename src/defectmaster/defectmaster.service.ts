import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateDefectmasterDto } from './dto/create-defectmaster.dto';
import { UpdateDefectmasterDto } from './dto/update-defectmaster.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Request as ExpressRequest } from 'express';

@Injectable()
export class DefectmasterService {
  constructor(private prisma: PrismaService) {}
  async create(
    createDefectmasterDto: CreateDefectmasterDto,
    req: ExpressRequest,
  ) {
    if (!req.user) {
      throw new NotFoundException('User not found in request');
    }
    const user: any = req.user;
    const inputName = createDefectmasterDto.defectName.trim();

    const existing = await this.prisma.defectMaster.findFirst({
      where: {
        defectName: {
          equals: inputName,
          mode: 'insensitive', // 🔥 this makes DB comparison lowercase internally
        },
      },
    });
    if (existing) {
      throw new BadRequestException('Defect with this name already exists');
    }

    const newDefect = await this.prisma.defectMaster.create({
      data: {
        defectName: inputName,
        reworkStationId: createDefectmasterDto.reworkStationId,
        mispronouncedWords: createDefectmasterDto.mispronouncedWords,
        createdAt: new Date(),
        createdBy: user.id,
        isDeleted: createDefectmasterDto.isDeleted,
      },
    });
    return newDefect;
  }

  async findAll(page: number = 1, pageSize: number = 50, search: string = '') {
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    const whereCondition: any = {
      isDeleted: false,
    };

    if (search) {
      whereCondition.defectName = {
        contains: search,
        mode: 'insensitive',
      };
    }

    const data = await this.prisma.defectMaster.findMany({
      skip,
      take,
      where: whereCondition,
      select: {
        id: true,
        defectName: true,
        reworkStationId: true,
        mispronouncedWords: true,
        createdAt: true,
        createdBy: true,
        createdByUserId:{
          select:{
            firstName:true,
            lastName:true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const total = await this.prisma.defectMaster.count({
      where: whereCondition,
    });

    return {
      data,
      meta: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    };
  }

  async update(
    id: number,
    updateDefectmasterDto: UpdateDefectmasterDto,
    req: ExpressRequest,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }
    const user: any = req.user;
    try {
      const existing = await this.prisma.defectMaster.findUnique({
        where: { id },
      });
      if (!existing) {
        throw new NotFoundException('Defect with entered id does not exist');
      }

      const filteredDto = Object.fromEntries(
        Object.entries(updateDefectmasterDto).filter(
          ([_, value]) => value !== undefined,
        ),
      );

      const normalize = (val: any): unknown => {
        if (val === null || val === undefined) return null;

        if (typeof val === 'string') return val.trim();

        if (typeof val === 'number') return Number(val);

        if (Array.isArray(val)) {
          return val.map((v) => normalize(v)).sort();
        }

        if (val instanceof Date) return val.getTime();

        return val;
      };

      const hasChanges = Object.entries(filteredDto).some(([key, value]) => {
        const newVal = normalize(value);
        const oldVal = normalize((existing as any)[key]);
        return JSON.stringify(newVal) !== JSON.stringify(oldVal);
      });

      if (!hasChanges) {
        throw new BadRequestException(
          'No changes detected. Nothing to update.',
        );
      }
      return await this.prisma.defectMaster.update({
        where: { id },
        data: {
          ...filteredDto,
          updatedAt: new Date(),
          updatedBy: user.id,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Defect with entered id does not exist');
      }
      throw error;
    }
  }

  async softDeleteDefect(id: number, req: ExpressRequest) {
    if (!req.user) {
      throw new UnauthorizedException('User not found in request');
    }
    const user: any = req.user;

    const existingDefect = await this.prisma.defectMaster.findUnique({
      where: { id },
    });
    if (!existingDefect) {
      throw new NotFoundException('Defect not found');
    }
    if (existingDefect.isDeleted || existingDefect.deletedAt !== null) {
      throw new BadRequestException('Defect already deleted');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.defectMaster.updateMany({
        where: {
          id,
          isDeleted: false,
          deletedAt: null,
        },
        data: {
          deletedAt: new Date(),
          isDeleted: true,
          deletedBy: user.id,
        },
      });

      if (updated.count === 0) {
        throw new BadRequestException('Defect already deleted or not found');
      }

      const activeDefects = await tx.defectMaster.findMany({
        where: { deletedAt: null },
      });

      return { success: true };
    });
  }
}
