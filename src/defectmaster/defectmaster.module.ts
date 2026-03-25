import { Module } from '@nestjs/common';
import { DefectmasterService } from './defectmaster.service';
import { DefectmasterController } from './defectmaster.controller';
import { PrismaService } from 'src/prisma/prisma.service';
import { CaslModule } from 'src/casl/casl.module';

@Module({
  imports: [CaslModule],
  controllers: [DefectmasterController],
  providers: [DefectmasterService, PrismaService],
})
export class DefectmasterModule {}
