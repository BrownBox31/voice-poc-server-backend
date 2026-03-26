import { Injectable, Logger } from '@nestjs/common';
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { fromEnv } from '@aws-sdk/credential-providers';
import { Readable } from 'stream';

const REGION = process.env.AWS_REGION || 'ap-south-1';
const BUCKET_NAME: string = process.env.AWS_BUCKET_NAME || 'voice-poc-bucket';

@Injectable()
export class S3Service {
  readonly bucketName: string;
  private readonly logger = new Logger(S3Service.name);
  private client: S3Client;

  constructor() {
    this.client = new S3Client({
      region: REGION,
      credentials: fromEnv(),
    });
    this.bucketName = BUCKET_NAME;
    if (!this.bucketName) {
      throw new Error('AWS_BUCKET_NAME is not defined');
    }
  }

  async uploadBuffer(
    key: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<{ key: string; url: string }> {
    const uploadParams = {
      Bucket: this.bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType || 'application/octet-stream',
    };

    const parallelUpload = new Upload({
      client: this.client,
      params: uploadParams,
      leavePartsOnError: false,
    });

    try {
      const result = await parallelUpload.done();
      this.logger.log(`Uploaded ${key} to s3`);
      // Construct HTTPS URL (public) – adjust if you use private objects + presigned URLs
      const url = `https://${this.bucketName}.s3.${REGION}.amazonaws.com/${encodeURIComponent(key)}`;
      return { key, url };
    } catch (err) {
      this.logger.error('S3 upload failed', err as any);
      throw err;
    }
  }

  // async getObjectBuffer(key: string): Promise<Buffer> {
  //   const cmd = new GetObjectCommand({ Bucket: this.bucketName, Key: key });
  //   const res = await this.client.send(cmd);
  //   const body = res.Body as any;
  //   if (!body) throw new Error('S3 object has no body');
  //   // convert stream to buffer
  //   const chunks: Buffer[] = [];
  //   return new Promise((resolve, reject) => {
  //     body.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  //     body.on('end', () => resolve(Buffer.concat(chunks)));
  //     body.on('error', reject);
  //   });
  // }

  async getObject(key: string): Promise<Buffer> {
    const { Body } = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      }),
    );

    if (!Body) {
      throw new Error(`S3 object not found: ${key}`);
    }

    if (Body instanceof Readable) {
      const chunks: Buffer[] = [];
      return new Promise((resolve, reject) => {
        Body.on('data', (chunk: Buffer) => chunks.push(chunk));
        Body.on('end', () => resolve(Buffer.concat(chunks)));
        Body.on('error', reject);
      });
    }

    // If it's not a stream, convert it another way (browser or non-Node env)
    const blob = Body as Blob;
    return Buffer.from(await blob.arrayBuffer());
  }
}
