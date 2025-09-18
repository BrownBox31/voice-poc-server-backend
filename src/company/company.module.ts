import { Module } from '@nestjs/common';
import { CompanyService } from './company.service';
import { CompanyController } from './company.controller';
import { CaslModule } from '../casl/casl.module';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [CaslModule],
  controllers: [CompanyController],
  providers: [CompanyService, PrismaService],
})
export class CompanyModule {}
