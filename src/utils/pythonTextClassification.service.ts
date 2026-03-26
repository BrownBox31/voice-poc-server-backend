import { Injectable, HttpException } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class MlService {
  private readonly mlServiceUrl =
    process.env.TEXT_CLASSIFICATION_SERVICE_URL || 'http://localhost:8002';

  private readonly defaultThreshold =
    Number(process.env.THRESHOLD) || 0.5;

  async predict(text: string, threshold?: number, topK = 3) {
    try {
      const response = await axios.post(`${this.mlServiceUrl}/predict`, {
        text,
        threshold: threshold ?? this.defaultThreshold,
        top_k: topK,
      });

      return response.data;
    } catch (error: any) {
      console.error('ML Service Error:', error.message);

      throw new HttpException('ML prediction service unavailable', 500);
    }
  }
}
