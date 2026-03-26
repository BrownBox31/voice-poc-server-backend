import { Module } from '@nestjs/common';
import { ReworkStationController } from './rework-station.controller';
import { ReworkStationService } from './rework-station.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [ReworkStationController],
  providers: [ReworkStationService, PrismaService],
  exports: [ReworkStationService],
})
export class ReworkStationModule {}
