import { Module } from '@nestjs/common';
import { WorklineService } from './workline.service';
import { WorklineController } from './workline.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';

@Module({
  imports: [CaslModule],
  controllers: [WorklineController],
  providers: [WorklineService, PrismaService],
})
export class WorklineModule {}
