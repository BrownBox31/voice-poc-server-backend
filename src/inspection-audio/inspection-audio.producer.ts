import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  INSPECTION_AUDIO_QUEUE,
  INSPECTION_AUDIO_JOB,
} from './inspection-audio.constants';

// This is the exact shape of data your create() already has at enqueue time
export interface AudioJobPayload {
  inspectionId: number;   // inspectionCreated.id  from your create()
  audioUrl: string;       // inspection.audioUrl   (the saved file path)
  vin: string;            // vinNumber             from createInspectionDto
  sessionId: number;      // session.id            from your create()
}

@Injectable()
export class InspectionAudioProducer {
  private readonly logger = new Logger(InspectionAudioProducer.name);

  constructor(
    @InjectQueue(INSPECTION_AUDIO_QUEUE)
    private readonly audioQueue: Queue<AudioJobPayload>,
  ) {}

  async enqueue(payload: AudioJobPayload): Promise<void> {
    await this.audioQueue.add(
      INSPECTION_AUDIO_JOB.PROCESS,
      payload,
      {
        // jobId deduplication: if the same inspectionId is enqueued twice, second is ignored
        jobId: `inspection-${payload.inspectionId}`,
        attempts: 3,
        backoff: { type: 'exponential', delay: 3000 }, // 3s → 9s → 27s on retry
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    );
    this.logger.log(`Enqueued inspectionId=${payload.inspectionId}`);
  }
}