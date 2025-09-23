 import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreatePlantDto } from './dto/create-plant.dto';
import { UpdatePlantDto } from './dto/update-plant.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Request as ExpressRequest } from 'express';

@Injectable()
export class PlantService {
  constructor(private prisma: PrismaService) {}

  async create(createPlantDto: CreatePlantDto, req: ExpressRequest) {
    // return 'This action adds a new plant';
    const reqUser: any = req.user;
    if (!req.user) throw new UnauthorizedException('User not found in request');
    return this.prisma.$transaction(async (tx) => {
      try {
        const userCompany = await tx.company.findUnique({
          where: { id: reqUser.company },
        });
        if (!userCompany) throw new NotFoundException('company does not exist');
        const newPlant = await this.prisma.plant.create({
          data: {
            name: createPlantDto.name,
            description: createPlantDto.description,
            address: createPlantDto.address,
            created_at: new Date(),
            // TODO: add created_by property to plant model
            // TODO: add plant display name
            // TODO: add validation same company cannot have plant with same naem
            // created_by: reqUser.id,
            company: reqUser.company,
          },
        });
        return newPlant;
      } catch (error) {
        if (error instanceof InternalServerErrorException) {
          console.error('error occured during create plant');
          throw new InternalServerErrorException(
            ' An error occured during create plant transction',
          );
        } else return error;
      }
    });
    // return "create new plant"
  }

  async findAll() {
    return `This action returns all plant`;
  }

  findOne(id: number, req: ExpressRequest) {
    const reqUser: any = req.user;
    return this.prisma.plant.findUnique({
      where: {
        id: id,
        company: reqUser.company,
      },
      select: {
        company: true,
        name: true,
        address: true,
        description: true,
      },
    });
  }

  update(id: number, updatePlantDto: UpdatePlantDto) {
    const data: any = {};

    if (updatePlantDto.name !== undefined && updatePlantDto.name !== null) {
      data.name = updatePlantDto.name;
    }
    if (
      updatePlantDto.address !== undefined &&
      updatePlantDto.address !== null
    ) {
      data.address = updatePlantDto.address;
    }
    if (
      updatePlantDto.description !== undefined &&
      updatePlantDto.description !== null
    ) {
      data.description = updatePlantDto.description;
    }

    data.updated_at = new Date();

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('no field is provided to update');
    }

    const updatedPlant = this.prisma.plant.update({
      where: { id },
      data,
    });

    return updatedPlant;
  }

  remove(id: number) {
    return `This action removes a #${id} plant`;
  }
}
