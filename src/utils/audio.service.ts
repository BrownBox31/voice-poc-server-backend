import { Injectable } from '@nestjs/common';
import { Storage } from '@google-cloud/storage';
import { protos, SpeechClient } from '@google-cloud/speech';

@Injectable()
export class GoogleSpeechService {
  // private readonly logger = new Logger(GoogleSpeechService.name);
  private storage: Storage;
  private speechClient: SpeechClient;
  private gcsBucketName: string;

  constructor() {
    this.storage = new Storage();
    this.speechClient = new SpeechClient();
    this.gcsBucketName = process.env.GCLOUD_BUCKET_NAME || '';
  }

  async uploadBufferToGcs(buffer: Buffer, destPath: string): Promise<string> {
    console.log('inside uplaodBuffertoGcs');
    if (!this.gcsBucketName) throw new Error('GCLOUD_BUCKET_NAME not set');
    const bucket = this.storage.bucket(this.gcsBucketName);
    const file = bucket.file(destPath);
    await file.save(buffer, {
      resumable: false,
      contentType: 'audio/wav',
      metadata: { cacheControl: 'no-cache' },
    });
    const gcsUri = `gs://${this.gcsBucketName}/${destPath}`;
    // this.logger.log(`Uploaded to GCS: ${gcsUri}`);
    return gcsUri;
  }

  async transcribeGcsUri(gcsUri: string, languageCode = 'en-US') {
    const request: protos.google.cloud.speech.v1.ILongRunningRecognizeRequest =
      {
        audio: { uri: gcsUri },
        config: {
          encoding:
            protos.google.cloud.speech.v1.RecognitionConfig.AudioEncoding
              .LINEAR16,
          languageCode,
          enableWordTimeOffsets: true,
        },
      };

    const [operation] = await this.speechClient.longRunningRecognize(request);
    const [response] = await operation.promise();

    let fullTranscript = '';
    const words: Array<{ word: string; startTime: number; endTime: number }> =
      [];

    for (const result of response.results || []) {
      const alternative = result.alternatives?.[0];
      if (!alternative) continue;
      fullTranscript += (alternative.transcript || '') + '\n';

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
      sampleRateHertz: 16000,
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
      const transcript = response.results
        .map((result: any) => result.alternatives[0].transcript)
        .join('\n');

      // Collect word-level timestamps
      const words: Array<{ word: string; startTime: number; endTime: number }> =
        [];
      for (const result of response.results || []) {
        const alternative: any = result.alternatives?.[0];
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
