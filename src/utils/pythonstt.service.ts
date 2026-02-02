import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import FormData from 'form-data';
import * as fs from 'fs';
import * as path from 'path';
import * as mime from 'mime-types';

@Injectable()
export class VoiceService {
  private fastApiUrl: string;
  private outputDir: string;

  constructor(private configService: ConfigService) {
    this.fastApiUrl = this.configService.get<string>('FAST_API_URL', { infer: true })!;
    this.outputDir = this.configService.get<string>('VOICE_OUTPUT_DIR', { infer: true })!;

  }

//   async processAudio(file: string) {

//     if (!fs.existsSync(file)) {
//         console.log(`Audio file not found at path: ${file}`);
//       throw new NotFoundException(`Audio file not found at path: ${file}`);
//     }

//     const fileStream = fs.createReadStream(file);

//     const formData = new FormData();

//     const mimeType = mime.lookup(file) || 'application/octet-stream';

//     formData.append('input_file', fileStream, {
//       filename: path.basename(file),
//       contentType: mimeType, 
//     });

//     output_dir always fixed from env
//     formData.append('output_dir', this.outputDir);
//     console.log('Sending to python API',this.outputDir);
//     const response = await axios.post(
//       this.fastApiUrl,
//       formData,
//       {
//         headers: {
//           ...formData.getHeaders(),
//         },
//         timeout:300000,
//         maxBodyLength: Infinity,
//       },
//     );
// console.log(response.data)
//     return response.data;
//   }
async processAudio(file: string) {
  if (!fs.existsSync(file)) {
    throw new NotFoundException(`Audio file not found at path: ${file}`);
  }
 
  const formData = new FormData();
  const mimeType = mime.lookup(file) || 'application/octet-stream';
 
  formData.append('input_file', fs.createReadStream(file), {
    filename: path.basename(file),
    contentType: mimeType,
  });
 
  formData.append('output_dir', this.outputDir);
 
  const response = await axios.post(this.fastApiUrl, formData, {
    headers: { ...formData.getHeaders() },
    timeout: 300000,
    maxBodyLength: Infinity,
  });
 
  const result = response.data;
 
  /* ===============================
     PASTE FILE TO OUTPUT DIR
     (DO NOT MODIFY RESPONSE)
     =============================== */
 
  const denoisedRelativePath = result?.denoised_audio;
  if (denoisedRelativePath) {
    const sourcePath = path.join(process.cwd(), denoisedRelativePath);
 
    if (fs.existsSync(sourcePath)) {
      // ensure output directory exists
      if (!fs.existsSync(this.outputDir)) {
        fs.mkdirSync(this.outputDir, { recursive: true });
      }
 
      const destinationPath = path.join(
        this.outputDir,
        path.basename(sourcePath),
      );
 
      // CUT + PASTE
      fs.renameSync(sourcePath, destinationPath);
    }
  }
 
  // 🔒 response is returned exactly as received
  return result;
}

}
