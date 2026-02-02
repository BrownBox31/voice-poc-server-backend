import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VoiceService } from './pythonstt.service';

@Module({
  imports: [ConfigModule], // needed because VoiceService uses ConfigService
  providers: [VoiceService],
  exports: [VoiceService], // 👈 THIS is critical
})
export class VoiceModule {}
