import { Module } from '@nestjs/common';
import { ResolutionService } from './resolution.service';
import { ResolutionController } from './resolution.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';
import { MlService } from 'src/utils/pythonTextClassification.service';

@Module({
  imports: [CaslModule],
  controllers: [ResolutionController],
  providers: [ResolutionService, PrismaService,MlService],
})
export class ResolutionModule {}
