import { Injectable, Logger } from '@nestjs/common';
import { join, dirname } from 'path';
import { promises as fs } from 'fs';

@Injectable()
export class LocalUploadService {
  private readonly logger = new Logger(LocalUploadService.name);

  private uploadRoot = join(process.cwd(), 'uploads');

  private async ensureDir(filePath: string) {
    await fs.mkdir(dirname(filePath), { recursive: true });
  }

  async uploadBuffer(
    key: string,
    buffer: Buffer,
  ): Promise<{ key: string; url: string }> {
    // key example: inspections/VIN123/original-123.wav
    const fullPath = join(this.uploadRoot, key);

    await this.ensureDir(fullPath);
    await fs.writeFile(fullPath, buffer);

    const url = `/uploads/${key.replace(/\\/g, '/')}`;

    this.logger.log(`Saved locally: ${key}`);

    return { key, url };
  }

  async getObject(key: string): Promise<Buffer> {
    const fullPath = join(this.uploadRoot, key);
    return fs.readFile(fullPath);
  }
}

