import { Module, Global } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CaslModule } from '../casl/casl.module';
import { PrismaService } from '../prisma/prisma.service';

@Global()
@Module({
  controllers: [UserController],
  providers: [UserService, PrismaService],
  imports: [PrismaModule, CaslModule],
  exports: [UserService],
})
export class UserModule {}
