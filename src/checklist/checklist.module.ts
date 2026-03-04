import { Module } from '@nestjs/common';
import { ChecklistService } from './checklist.service';
import { ChecklistController } from './checklist.controller';
import { PrismaService } from '../prisma/prisma.service';
import { CaslModule } from '../casl/casl.module';
// import { WebsocketModule } from '../websocket/websocket.module';
// import { WebsocketGateway } from '../websocket/websocket.gateway';

@Module({
  imports: [CaslModule],
  controllers: [ChecklistController],
  providers: [ChecklistService, PrismaService],
})
export class ChecklistModule {}
