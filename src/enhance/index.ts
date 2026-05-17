import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import * as sharp from 'sharp';
import { createLogger } from '../utils/logger';
import { retry, sleep } from '../utils/retry';
import { optionalEnv } from '../utils/env-loader';
import { ffmpeg } from '../utils/shell';

const log = createLogger('enhance');

const FINAL_DIR = path.join(process.cwd(), 'output', 'videos', 'final');

async function enhanceVideoSegmind(inputPath: string, outputPath: string, apiKey: string): Promise<void> {
  log.info(`Upscaling via Segmind Topaz: ${path.basename(inputPath)}`);

  const videoBuffer = fs.readFileSync(inputPath);
  const base64Video = videoBuffer.toString('base64');

  const jobRes = await retry(async () => {
    return axios.post(
      'https://api.segmind.com/v1/topaz-video-upscale',
      {
        video:      base64Video,
        model:      'Starlight Precise 2.5',
        scale:      2,
        output_fps: 30,
      },
      {
        headers: {
          'x-api-key':    apiKey,
          'Content-Type': 'application/json',
        },
        timeout: 60_000,
      }
    );
  }, { maxAttempts: 3, baseDelayMs: 3000 });

  const jobId = (jobRes.data as { job_id?: string }).job_id;
  if (!jobId) throw new Error('Segmind did not return a job_id');

  log.info(`Segmind job started: ${jobId} — polling...`);

  let outputUrl: string | null = null;
  for (let i = 0; i < 60; i++) {
    await sleep(5000);

    const statusRes = await axios.get(
      `https://api.segmind.com/v1/status/${jobId}`,
      { headers: { 'x-api-key': apiKey }, timeout: 15_000 }
    );

    const status = (statusRes.data as { status?: string; output?: string }).status;
    log.debug(`Job ${jobId} status: ${status}`);

    if (status === 'completed') {
      outputUrl = (statusRes.data as { output?: string }).output ?? null;
      break;
    }
    if (status === 'failed') {
      throw new Error(`Segmind job ${jobId} failed`);
    }
  }

  if (!outputUrl) throw new Error(`Segmind job ${jobId} timed out after 5 minutes`);

  const dlRes = await axios.get(outputUrl, { responseType: 'arraybuffer', timeout: 120_000 });
  fs.writeFileSync(outputPath, Buffer.from(dlRes.data as ArrayBuffer));
  log.success(`Segmind upscale complete → ${outputPath}`);
}

async function enhanceVideoFfmpeg(inputPath: string, outputPath: string): Promise<void> {
  log.warn(`Using ffmpeg lanczos fallback upscaling (lower quality than Topaz) for: ${path.basename(inputPath)}`);

  await ffmpeg([
    '-i', inputPath,
    '-vf', 'scale=iw*2:ih*2:flags=lanczos',
    '-c:v', 'libx264',
    '-crf', '18',
    '-preset', 'slow',
    '-c:a', 'copy',
    outputPath,
  ]);

  log.success(`Ffmpeg upscale → ${outputPath}`);
}

export async function enhanceVideo(inputPath: string, outputFilename: string): Promise<string> {
  const outputPath = path.join(FINAL_DIR, outputFilename);
  const segmindKey = optionalEnv('SEGMIND_API_KEY');

  if (segmindKey) {
    try {
      await enhanceVideoSegmind(inputPath, outputPath, segmindKey);
      return outputPath;
    } catch (err) {
      log.error(`Segmind failed: ${err instanceof Error ? err.message : String(err)} — falling back to ffmpeg`);
    }
  }

  await enhanceVideoFfmpeg(inputPath, outputPath);
  return outputPath;
}

export async function enhanceImage(inputPath: string, outputPath: string, width: number, height: number): Promise<void> {
  await (sharp as unknown as (input: string) => sharp.Sharp)(inputPath)
    .resize(width, height, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile(outputPath);

  log.success(`Image upscaled → ${outputPath}`);
}
