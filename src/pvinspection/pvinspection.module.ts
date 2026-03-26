import { Module } from '@nestjs/common';
import { PvinspectionService } from './pvinspection.service';
import { PvinspectionController } from './pvinspection.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { CaslModule } from 'src/casl/casl.module';

@Module({
  imports: [CaslModule],
  providers: [PvinspectionService, PrismaService],
  controllers: [PvinspectionController],
})
export class PvinspectionModule {}
 