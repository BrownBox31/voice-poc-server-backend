import { Module } from '@nestjs/common';
import { InspectionService } from './inspection.service';
import { InspectionController } from './inspection.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';
import { VoiceService } from 'src/utils/pythonstt.service';
import { InspectionAudioModule } from 'src/inspection-audio/inspection-audio.module'

@Module({
  imports: [CaslModule,InspectionAudioModule],
  controllers: [InspectionController],
  providers: [InspectionService, PrismaService,VoiceService],
})
export class InspectionModule {}
