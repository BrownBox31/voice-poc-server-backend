import * as fs from 'fs';
import * as path from 'path';
import { S3Service } from './uploadToS3.service'; // adjust the path as needed

async function saveFileToDisk(fileBuffer: Buffer, fileName: string) {
  const downloadsDir = path.join(__dirname, 'downloads');

  // Ensure "downloads" folder exists
  if (!fs.existsSync(downloadsDir)) {
    fs.mkdirSync(downloadsDir);
  }

  const filePath = path.join(downloadsDir, fileName);

  return new Promise<void>((resolve, reject) => {
    fs.writeFile(filePath, fileBuffer, (err) => {
      if (err) {
        console.error('Error writing file:', err);
        return reject(new Error('Failed to save the file'));
      }
      console.log(`✅ File saved successfully at ${filePath}`);
      resolve();
    });
  });
}

async function main() {
  // Create S3 service instance
  const s3Service = new S3Service();

  // Example key — replace with your actual S3 key
  const fileKey = 'inspection1HGCM82633A123457.all-boys';

  try {
    // 1️⃣ Fetch from S3
    const fileBuffer = await s3Service.getObject(fileKey);

    // 2️⃣ Save locally
    await saveFileToDisk(fileBuffer, 'downloaded-audio.wav');

    // 3️⃣ Process the buffer
    processFile(fileBuffer);
  } catch (err) {
    console.error('Error in main:', err);
  }
}

function processFile(buffer: Buffer) {
  const base64String = buffer.toString('base64');
  console.log('Base64 Encoded File:', base64String);
}

// Run the async main
main();
