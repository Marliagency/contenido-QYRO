import * as path from 'path';
import * as fs from 'fs';
import { createLogger } from '../utils/logger';
import { ffmpeg } from '../utils/shell';
import type { AudioAssets } from '../audio/index';

const log = createLogger('editor');

const EDITED_DIR = path.join(process.cwd(), 'output', 'videos', 'edited');

type Duration = '15s' | '30s' | '60s';
type Ratio    = '9:16' | '1:1' | '16:9';

interface FormatSpec {
  ratio:     Ratio;
  width:     number;
  height:    number;
  durations: Duration[];
}

const FORMATS: FormatSpec[] = [
  { ratio: '9:16',  width: 1080, height: 1920, durations: ['15s', '30s', '60s'] },
  { ratio: '1:1',   width: 1080, height: 1080, durations: ['15s', '30s'] },
  { ratio: '16:9',  width: 1920, height: 1080, durations: ['15s', '30s'] },
];

function durationSec(d: Duration): number {
  return d === '15s' ? 15 : d === '30s' ? 30 : 60;
}

function ratioSlug(r: Ratio): string {
  return r.replace(':', 'x');
}

async function buildVideo(
  rawInput:    string,
  outputPath:  string,
  spec:        FormatSpec,
  duration:    Duration,
  voiceover:   string,
  music:       string,
  overlayText: string
): Promise<void> {
  const { width, height } = spec;
  const dur = durationSec(duration);
  const fadeOutStart = dur - 0.5;
  const textStart    = 3;
  const textEnd      = dur - 1;
  const logoStart    = dur - 3;
  const logoPath     = path.join(process.cwd(), 'assets', 'logo', 'qyro_logo.png');
  const logoWidth    = Math.round(width * 0.2);
  const logoX        = width - logoWidth - 20;
  const logoY        = height - Math.round(logoWidth * 0.4) - 20;

  const hasLogo = fs.existsSync(logoPath);
  if (!hasLogo) log.warn('Logo not found at assets/logo/qyro_logo.png — skipping logo overlay');

  const hasVoiceover = fs.existsSync(voiceover);
  const hasMusic     = fs.existsSync(music);

  // Build video filter chain
  const vfParts: string[] = [];

  // 1. Scale and pad to target format
  vfParts.push(`scale=${width}:${height}:force_original_aspect_ratio=decrease`);
  vfParts.push(`pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black`);

  // 2. Fade in/out
  vfParts.push(`fade=t=in:st=0:d=0.3`);
  vfParts.push(`fade=t=out:st=${fadeOutStart}:d=0.5`);

  // 3. Subtle zoom
  if (spec.ratio === '9:16') {
    vfParts.push(`zoompan=z='min(zoom+0.0003,1.03)':d=90:s=${width}x${height}:fps=30`);
  }

  // 4. Overlay text (after second 3)
  const safeText = overlayText.replace(/'/g, "\\'").replace(/:/g, '\\:');
  const fontFile = path.join(process.cwd(), 'assets', 'fonts', 'InterTight-Bold.ttf');
  const fontParam = fs.existsSync(fontFile) ? `fontfile=${fontFile}:` : '';
  const textY    = Math.round(height * 0.75);

  vfParts.push(
    `drawtext=${fontParam}text='${safeText}':` +
    `fontsize=52:fontcolor=white:` +
    `shadowcolor=#1E1E1E:shadowx=2:shadowy=2:` +
    `x=(w-text_w)/2:y=${textY}:` +
    `enable='between(t,${textStart},${textEnd})'`
  );

  // 5. Bottom gradient overlay (brand gradient)
  const gradientHeight = Math.round(height * 0.15);
  const gradientY      = height - gradientHeight;
  vfParts.push(
    `drawbox=y=${gradientY}:w=${width}:h=${gradientHeight}:` +
    `color=0x29A8E026:t=fill`
  );

  let ffArgs: string[];

  if (hasLogo) {
    const logoFilter =
      `[1:v]scale=${logoWidth}:-1,` +
      `fade=t=in:st=${logoStart}:d=0.5[logo];` +
      `[base][logo]overlay=${logoX}:${logoY}:enable='gte(t,${logoStart})'[out]`;

    const vf = vfParts.join(',') + '[base]';

    ffArgs = [
      '-i', rawInput,
      '-loop', '1', '-i', logoPath,
      '-filter_complex', `[0:v]${vf};${logoFilter}`,
      '-map', '[out]',
    ];
  } else {
    ffArgs = [
      '-i', rawInput,
      '-vf', vfParts.join(','),
    ];
  }

  // Audio mixing
  if (hasVoiceover && hasMusic) {
    ffArgs.push(
      '-i', voiceover,
      '-i', music,
      '-filter_complex',
      `[${hasLogo ? 2 : 1}:a]volume=-12dB[vo];[${hasLogo ? 3 : 2}:a]volume=-18dB[mu];[vo][mu]amix=inputs=2[aout]`,
      '-map', '[aout]'
    );
  } else if (hasVoiceover) {
    ffArgs.push('-i', voiceover, '-map', `${hasLogo ? 2 : 1}:a`, '-af', 'volume=-12dB');
  }

  ffArgs.push(
    '-t', String(dur),
    '-c:v', 'libx264',
    '-preset', 'slow',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    outputPath
  );

  await ffmpeg(ffArgs);
}

export interface EditedVideos {
  [key: string]: string;
}

export async function editFlow(
  flowId:   string,
  rawInput: string,
  audio:    AudioAssets,
  overlayText: string
): Promise<EditedVideos> {
  if (!fs.existsSync(rawInput)) {
    log.warn(`Raw input not found: ${rawInput} — skipping editing for ${flowId}`);
    return {};
  }

  const outputs: EditedVideos = {};

  for (const spec of FORMATS) {
    for (const dur of spec.durations) {
      const slug       = `${flowId}_${ratioSlug(spec.ratio)}_${dur}`;
      const outputPath = path.join(EDITED_DIR, `${slug}.mp4`);

      log.info(`Editing: ${slug}`);

      try {
        await buildVideo(
          rawInput,
          outputPath,
          spec,
          dur,
          audio.voiceover[dur],
          audio.music[dur],
          overlayText
        );
        outputs[slug] = outputPath;
        log.success(`Edited → ${outputPath}`);
      } catch (err) {
        log.error(`Failed to edit ${slug}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return outputs;
}
