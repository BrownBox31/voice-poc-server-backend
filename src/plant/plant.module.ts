import { Module } from '@nestjs/common';
import { PlantService } from './plant.service';
import { PlantController } from './plant.controller';
import { CaslModule } from '../casl/casl.module';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [CaslModule],
  controllers: [PlantController],
  providers: [PlantService, PrismaService],
})
export class PlantModule {}
