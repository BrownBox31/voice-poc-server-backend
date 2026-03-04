import { Module } from '@nestjs/common';
import { ModelService } from './model.service';
import { ModelController } from './model.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';
import { AuthModule } from '../auth/auth.module';
// import { WebsocketModule } from '../websocket/websocket.module';
// import { WebsocketGateway } from '../websocket/websocket.gateway';

@Module({
  imports: [CaslModule, AuthModule],
  controllers: [ModelController],
  providers: [ModelService, PrismaService],
})
export class ModelModule {}
