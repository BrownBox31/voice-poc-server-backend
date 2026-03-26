import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { PrismaService } from './prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import tokenConfig from '../config/tokens.config';
import winstonConfig from '../config/logger.config';
import { WinstonModule } from 'nest-winston';
import { ModelModule } from './model/model.module';
import { InspectionModule } from './inspection/inspection.module';
import { ChecklistModule } from './checklist/checklist.module';
import { ResolutionModule } from './resolution/resolution.module';
import 'reflect-metadata';
import { WorklineModule } from './workline/workline.module';
import { WorkstationModule } from './workstation/workstation.module';
import { CompanyModule } from './company/company.module';
import { PlantModule } from './plant/plant.module';
import { ScheduleModule } from '@nestjs/schedule';
import { InspectionAudioCron } from './inspection-audio-cron/inspection-audio-cron.service';
import { VoiceModule } from './utils/pythonstt.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { MlService } from 'src/utils/pythonTextClassification.service';
import { ReworkStationModule } from './rework-station/rework-station.module';
import { PvinspectionModule } from './pvinspection/pvinspection.module';
import { BullModule } from '@nestjs/bullmq';
import { InspectionAudioModule } from './inspection-audio/inspection-audio.module';
import { DefectmasterModule } from './defectmaster/defectmaster.module';
@Module({

  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [tokenConfig],
    }),
    WinstonModule.forRoot(winstonConfig),
    AuthModule,
    UserModule,
    ModelModule,
    InspectionModule,
    ChecklistModule,
    ResolutionModule,
    WorklineModule,
    WorkstationModule,
    CompanyModule,
    PlantModule,
    VoiceModule,
    ScheduleModule.forRoot(),
    AnalyticsModule,
    ReworkStationModule,
    PvinspectionModule,
    DefectmasterModule,
        // ADD THIS — BullMQ global Redis connection
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD || undefined,
      },
    }),

    InspectionAudioModule,
  ],
  controllers: [AppController],
  providers: [AppService, PrismaService, JwtService, MlService,InspectionAudioCron],
})
export class AppModule {}
