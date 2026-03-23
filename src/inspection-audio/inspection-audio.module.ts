import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { INSPECTION_AUDIO_QUEUE } from './inspection-audio.constants';
import { InspectionAudioProducer } from './inspection-audio.producer';
import { InspectionAudioProcessor } from './inspection-audio.processor';
import { PrismaModule } from 'src/prisma/prisma.module';
import { VoiceService } from 'src/utils/pythonstt.service';
import { MlService } from 'src/utils/pythonTextClassification.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: INSPECTION_AUDIO_QUEUE }),
    PrismaModule,
  ],
  providers: [
    InspectionAudioProducer,
    InspectionAudioProcessor,
    VoiceService,
    MlService,
  ],
  exports: [InspectionAudioProducer], // exported so InspectionModule can inject it
})
export class InspectionAudioModule {}