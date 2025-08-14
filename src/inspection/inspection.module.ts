import { Module } from '@nestjs/common';
import { InspectionService } from './inspection.service';
import { InspectionController } from './inspection.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';

@Module({
  imports: [CaslModule],
  controllers: [InspectionController],
  providers: [InspectionService, PrismaService],
})
export class InspectionModule {}
