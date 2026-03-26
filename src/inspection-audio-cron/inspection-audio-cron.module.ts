import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { InspectionAudioCron } from './inspection-audio-cron.service';
import { PrismaModule } from '../prisma/prisma.module';
import { VoiceService } from '../utils/pythonstt.service';
import { PrismaService } from '../prisma/prisma.service';


@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
  ],
  providers: [
    PrismaService,
    InspectionAudioCron,
    VoiceService,
  ],
})
export class InspectionAudioCronModule {}
