import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CompanyService {
  constructor(private prisma: PrismaService) {}

  async create(createCompanyDto: CreateCompanyDto) {
    const company_name = createCompanyDto.name.trim().toLowerCase();
    return this.prisma.company.create({
      data: {
        name: company_name,
        display_name: createCompanyDto.name,
        address: createCompanyDto.address,
        description: createCompanyDto.description,
        created_at: new Date(),
      },
    });
  }

  findAll() {
    return `This action returns all company`;
  }

  async findOne(id: number) {
    const foundCompany = await this.prisma.company.findUnique({
      where: {
        id: id,
      },
      select: {
        id: true,
        name: true,
        display_name: true,
        description: true,
        address: true,
      },
    });
    if (!foundCompany) {
      throw new NotFoundException('Company with given ID not found');
    }
    return foundCompany;
  }

  async update(id: number, updateCompanyDto: UpdateCompanyDto) {
    console.log('Update CompanyDto', updateCompanyDto);
    const existingCompany = await this.prisma.company.findUnique({
      where: {
        id: id,
      },
    });
    if (!existingCompany) {
      throw new NotFoundException('Company with given ID not found');
    }
    // const [description, address] = updateCompanyDto;
    const description = updateCompanyDto.description;
    const address = updateCompanyDto.address;

    if (description != undefined) {
      existingCompany.description = description;
    }

    if (address != undefined) {
      existingCompany.address = address;
    }

    const updatedCompany = await this.prisma.company.update({
      where: { id },
      data: {
        address: existingCompany.address,
        description: existingCompany.description,
        updated_at: new Date(),
      },
      select: {
        id: true,
        name: true,
        display_name: true,
        address: true,
        description: true,
      },
    });
    return updatedCompany;
  }

  remove(id: number) {
    return `This action removes a #${id} company`;
  }
}
