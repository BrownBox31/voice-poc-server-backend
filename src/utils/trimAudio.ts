// async trimAudio(buffer: Buffer, startSec: number, endSec: number): Promise<Buffer> {
//     return new Promise((resolve, reject) => {
//         const input = new PassThrough();
//         input.end(buffer);
//
//         const output: Buffer[] = [];
//         const ff = ffmpeg(input)
//             .setStartTime(startSec)
//             .setDuration(endSec - startSec)
//             .format('wav')
//             .on('error', reject)
//             .on('end', () => resolve(Buffer.concat(output)))
//             .pipe();
//
//         ff.on('data', chunk => output.push(chunk));
//     });
// }
