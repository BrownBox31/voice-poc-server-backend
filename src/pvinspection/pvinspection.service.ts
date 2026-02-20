import {
    BadRequestException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePVInspectionDto } from './dto/create-pvinspection.dto';
import { Request as ExpressRequest } from 'express';

@Injectable()
export class PvinspectionService {
    constructor(private prisma: PrismaService) { }
    async create(
        createPVInspectionDto: CreatePVInspectionDto,
        req: ExpressRequest,
    ) {
        if (!req.user) {
            throw new UnauthorizedException('User not found');
        }

        const inspectionExists = await this.prisma.inspection.findFirst({
            where: {
                vin: createPVInspectionDto.vinNumber,
            },
        });

        if (!inspectionExists) {
            throw new NotFoundException(
                `VIN number ${createPVInspectionDto.vinNumber} does not exist`,
            );
        }

        const existingPV = await this.prisma.pVInspection.findUnique({
            where: {
                vinNumber: createPVInspectionDto.vinNumber,
            },
        });

        if (existingPV) {
            throw new BadRequestException(
                `PV Inspection already exists for VIN ${createPVInspectionDto.vinNumber}`,
            );
        }

        const user: any = req.user;
        const pvinspectionCreated = await this.prisma.pVInspection.create({
            data: {
                engineNumber: createPVInspectionDto.engineNumber,
                material: createPVInspectionDto.material,
                smoke: createPVInspectionDto.smoke,
                hcPpm: createPVInspectionDto.hcPpm,
                vinNumber: createPVInspectionDto.vinNumber,
                created_at: new Date(),
                createdBy: user.id,
            },
        });
        return pvinspectionCreated;
    }

    async findOne(vinNumber: string) {
        const pvinspection = await this.prisma.pVInspection.findFirst({
            where: { vinNumber },
            select: {
                id: true,
                vinNumber: true,
                engineNumber: true,
                material: true,
                smoke: true,
                hcPpm: true,
                created_at: true,
                createdBy: true,
            },
        });
        if (!pvinspection) {
            throw new NotFoundException("PVInspection with given id doesn't exist");
        }
        return pvinspection;
    }

    async checkVinExists(vinNumber: string) {
    if (!vinNumber) {
        throw new BadRequestException('VIN number is required');
    }

    const pvinspection = await this.prisma.pVInspection.findFirst({
        where: {
            vinNumber,
            deleted_at: null, 
        },
        select: {
            id: true,
            vinNumber: true,
        },
    });

    return {
        exists: !!pvinspection,
        data: pvinspection || null,
        message: pvinspection
            ? `PV Inspection exists for VIN ${vinNumber}`
            : `PV Inspection does not exist for VIN ${vinNumber}`,
    };
}

}
