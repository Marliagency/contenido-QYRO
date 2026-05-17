import { exec } from '../utils/shell';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';

const log = createLogger('validate');

const REPORTS_DIR = path.join(process.cwd(), 'output', 'reports');

interface VideoValidation {
  file:             string;
  passed:           boolean;
  errors:           string[];
  resolution?:      { width: number; height: number };
  bitrate_kbps?:    number;
  loudness_lufs?:   number;
  peak_dbfs?:       number;
  duration_s?:      number;
}

interface ImageValidation {
  file:       string;
  passed:     boolean;
  errors:     string[];
  width?:     number;
  height?:    number;
  size_mb?:   number;
}

interface FfprobeStream {
  codec_type?: string;
  width?: number;
  height?: number;
  bit_rate?: string;
}

interface FfprobeFormat {
  bit_rate?: string;
  duration?: string;
}

interface FfprobeOutput {
  streams: FfprobeStream[];
  format:  FfprobeFormat;
}

async function probeVideo(filePath: string): Promise<FfprobeOutput> {
  const { stdout } = await exec('ffprobe', [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_streams',
    '-show_format',
    filePath,
  ]);
  return JSON.parse(stdout) as FfprobeOutput;
}

async function measureLoudness(filePath: string): Promise<{ lufs: number; peak: number }> {
  try {
    const { stderr } = await exec('ffmpeg', [
      '-i', filePath,
      '-af', 'loudnorm=print_format=json',
      '-f', 'null',
      '-',
    ]);

    const jsonMatch = stderr.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
    if (!jsonMatch) return { lufs: -99, peak: -99 };

    const parsed = JSON.parse(jsonMatch[0]) as { input_i?: string; input_tp?: string };
    return {
      lufs: parseFloat(parsed.input_i ?? '-99'),
      peak: parseFloat(parsed.input_tp ?? '-99'),
    };
  } catch {
    return { lufs: -99, peak: -99 };
  }
}

export async function validateVideo(filePath: string): Promise<VideoValidation> {
  const result: VideoValidation = { file: filePath, passed: true, errors: [] };

  if (!fs.existsSync(filePath)) {
    result.passed = false;
    result.errors.push('File not found');
    return result;
  }

  let probe: FfprobeOutput;
  try {
    probe = await probeVideo(filePath);
  } catch (err) {
    result.passed = false;
    result.errors.push(`ffprobe failed: ${err instanceof Error ? err.message : String(err)}`);
    return result;
  }

  const videoStream = probe.streams.find(s => s.codec_type === 'video');
  if (!videoStream) {
    result.passed = false;
    result.errors.push('No video stream found');
    return result;
  }

  const width  = videoStream.width  ?? 0;
  const height = videoStream.height ?? 0;
  result.resolution = { width, height };

  const isVertical   = height > width;
  const isHorizontal = width > height;

  if (isVertical  && (width < 1080 || height < 1920)) {
    result.errors.push(`Resolution ${width}x${height} below minimum 1080x1920 (vertical)`);
    result.passed = false;
  }
  if (isHorizontal && (width < 1920 || height < 1080)) {
    result.errors.push(`Resolution ${width}x${height} below minimum 1920x1080 (horizontal)`);
    result.passed = false;
  }

  const bitrateStr = videoStream.bit_rate ?? probe.format.bit_rate ?? '0';
  const bitrateKbps = parseInt(bitrateStr, 10) / 1000;
  result.bitrate_kbps = bitrateKbps;

  if (bitrateKbps < 6000) {
    result.errors.push(`Bitrate ${bitrateKbps.toFixed(0)} kbps below minimum 6000 kbps (TikTok requirement)`);
    result.passed = false;
  }

  const duration = parseFloat(probe.format.duration ?? '0');
  result.duration_s = duration;

  if (duration < 10 || duration > 65) {
    result.errors.push(`Duration ${duration.toFixed(1)}s outside allowed range 10-65s`);
    result.passed = false;
  }

  const loudness = await measureLoudness(filePath);
  result.loudness_lufs = loudness.lufs;
  result.peak_dbfs     = loudness.peak;

  if (Math.abs(loudness.lufs - (-14)) > 1.5) {
    result.errors.push(`Loudness ${loudness.lufs.toFixed(1)} LUFS outside target -14 ±1.5 LUFS`);
    result.passed = false;
  }
  if (loudness.peak > -1) {
    result.errors.push(`Peak ${loudness.peak.toFixed(1)} dBFS exceeds maximum -1 dBFS`);
    result.passed = false;
  }

  return result;
}

export async function validateImage(filePath: string): Promise<ImageValidation> {
  const result: ImageValidation = { file: filePath, passed: true, errors: [] };

  if (!fs.existsSync(filePath)) {
    result.passed = false;
    result.errors.push('File not found');
    return result;
  }

  const stat = fs.statSync(filePath);
  const sizeMb = stat.size / (1024 * 1024);
  result.size_mb = sizeMb;

  if (sizeMb > 30) {
    result.errors.push(`File size ${sizeMb.toFixed(1)} MB exceeds 30 MB limit`);
    result.passed = false;
  }

  try {
    const { stdout } = await exec('identify', ['-format', '%wx%h', filePath]);
    const [w, h] = stdout.trim().split('x').map(Number);
    result.width  = w;
    result.height = h;

    const minSide = Math.min(w, h);
    if (minSide < 1080) {
      result.errors.push(`Minimum side ${minSide}px below required 1080px`);
      result.passed = false;
    }
  } catch {
    log.warn(`ImageMagick identify not available — skipping resolution check for ${path.basename(filePath)}`);
  }

  return result;
}

export async function validateAll(
  videoFiles: string[],
  imageFiles: string[]
): Promise<{ videos: VideoValidation[]; images: ImageValidation[]; allPassed: boolean }> {
  log.info(`Validating ${videoFiles.length} videos and ${imageFiles.length} images...`);

  const videos = await Promise.all(videoFiles.map(f => validateVideo(f)));
  const images = await Promise.all(imageFiles.map(f => validateImage(f)));

  const failedVideos = videos.filter(v => !v.passed);
  const failedImages = images.filter(i => !i.passed);

  if (failedVideos.length > 0) {
    log.error(`${failedVideos.length} videos failed validation:`);
    for (const v of failedVideos) {
      log.error(`  ${path.basename(v.file)}: ${v.errors.join(', ')}`);
    }
  }

  if (failedImages.length > 0) {
    log.error(`${failedImages.length} images failed validation:`);
    for (const i of failedImages) {
      log.error(`  ${path.basename(i.file)}: ${i.errors.join(', ')}`);
    }
  }

  const allPassed = failedVideos.length === 0 && failedImages.length === 0;

  const timestamp  = new Date().toISOString().replace(/[:.]/g, '-');
  const reportPath = path.join(REPORTS_DIR, `validation_${timestamp}.json`);
  fs.writeFileSync(reportPath, JSON.stringify({ videos, images, allPassed }, null, 2));
  log.info(`Validation report → ${reportPath}`);

  if (allPassed) {
    log.success('All assets passed validation');
  }

  return { videos, images, allPassed };
}
