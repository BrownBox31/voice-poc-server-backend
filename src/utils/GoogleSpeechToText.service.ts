import { Injectable, Logger } from '@nestjs/common';
import { Storage } from '@google-cloud/storage';
import { protos, SpeechClient } from '@google-cloud/speech';

protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding.LINEAR16;

@Injectable()
export class GoogleSpeechService {
  private readonly logger = new Logger(GoogleSpeechService.name);
  private storage: Storage;
  private speechClient: SpeechClient;
  private gcsBucketName: string;

  constructor() {
    this.storage = new Storage();
    this.speechClient = new SpeechClient({
      projectId: 'cogent-splicer-456808-u1',
      keyFileName: '62228fba1e8b606dc9bf67febac725b017b8a689',
    });
    this.gcsBucketName = process.env.GCLOUD_BUCKET_NAME || ''; // optional GCS bucket for temporary audio
  }

  // upload buffer to GCS (optional if you upload to S3 and provide an HTTPS URL; longRunning requires GCS URI)
  async uploadBufferToGcs(buffer: Buffer, destPath: string): Promise<string> {
    if (!this.gcsBucketName) throw new Error('GCLOUD_BUCKET_NAME not set');
    const bucket = this.storage.bucket(this.gcsBucketName);
    const file = bucket.file(destPath);
    await file.save(buffer, {
      resumable: false,
      contentType: 'audio/wav',
      metadata: { cacheControl: 'no-cache' },
    });
    const gcsUri = `gs://${this.gcsBucketName}/${destPath}`;
    this.logger.log(`Uploaded to GCS: ${gcsUri}`);
    return gcsUri;
  }

  // Long-running recognize from GCS URI; returns full transcript and words with timestamps
  async transcribeGcsUri(gcsUri: string, languageCode = 'en-US') {
    const request = {
      audio: { uri: gcsUri },
      // Use v1 config:
      config: {
        encoding:
          protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding
            .LINEAR16, // change if you send different format
        //sample_rate_hertz: Number(process.env.SAMPLE_RATE_HZ),
        languageCode,
        enableWordTimeOffsets: true,
        // model: 'default' // or 'video'/'phone_call' depending on audio
      },
    };

    const [operation] = await this.speechClient.longRunningRecognize(request);
    const [response] = await operation.promise();

    // Aggregate transcript and word timestamps
    let fullTranscript = '';
    const words: Array<{ word: string; startTime: number; endTime: number }> =
      [];

    for (const result of response.results || []) {
      const alternative = result.alternatives?.[0];
      if (!alternative) continue;
      fullTranscript += (alternative.transcript || '') + '\n';

      // words info
      const wordInfos = alternative.words || [];
      for (const wi of wordInfos) {
        // convert protos to seconds (startTime may be missing)
        const start =
          parseFloat(`${wi.startTime?.seconds || 0}`) +
          parseFloat(`${wi.startTime?.nanos || 0}`) / 1e9;
        const end =
          parseFloat(`${wi.endTime?.seconds || 0}`) +
          parseFloat(`${wi.endTime?.nanos || 0}`) / 1e9;
        words.push({ word: wi.word || '', startTime: start, endTime: end });
      }
    }

    return { transcript: fullTranscript.trim(), words };
  }

  async transcribeAudioBuffer(
    buffer: Buffer,
    // encoding: string,
    // sampleRateHertz: number,
    languageCode: string = 'en-US',
  ) {
    // Prepare the request
    const audio = {
      content: buffer.toString('base64'),
    };

    const config: protos.google.cloud.speech.v1.IRecognitionConfig = {
      encoding:
        protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding.LINEAR16,
      //sampleRateHertz: Number(process.env.SAMPLE_RATE_HZ),
      languageCode: languageCode,
      enableWordTimeOffsets: true, // Enable word timestamps
    };

    const request = {
      config: config,
      audio: audio,
    };

    try {
      // Make the transcription request
      const [response]: any = await this.speechClient.recognize(request);
      const transcript: any = response.results
        .map((result: any) => result.alternatives[0].transcript)
        .join('\n');

      // Collect word-level timestamps
      console.log('response is ', response);
      console.log('transcript ', transcript);
      const words: Array<{ word: string; startTime: number; endTime: number }> =
        [];
      for (const result of response.results || []) {
        const alternative = result.alternatives?.[0];
        if (!alternative) continue;

        for (const wi of alternative.words || []) {
          const start =
            parseFloat(`${wi.startTime?.seconds || 0}`) +
            parseFloat(`${wi.startTime?.nanos || 0}`) / 1e9;
          const end =
            parseFloat(`${wi.endTime?.seconds || 0}`) +
            parseFloat(`${wi.endTime?.nanos || 0}`) / 1e9;
          words.push({ word: wi.word || '', startTime: start, endTime: end });
        }
      }

      return { transcript: transcript.trim(), words };
    } catch (err) {
      // Log and handle errors
      console.error('Error during transcription:', err);
      throw new Error('Failed to transcribe audio');
    }
  }
}
