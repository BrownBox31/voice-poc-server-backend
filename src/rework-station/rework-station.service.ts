import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReworkStationService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllStations() {
    return this.prisma.reworkStationMaster.findMany({
      select: {
        id: true,
        reworkStationName: true,
      },
      orderBy: { id: 'asc' },
    });
  }
}
