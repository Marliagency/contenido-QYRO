/**
 * Ensambla frames de Gemini Imagen en videos MP4 con crossfades suaves.
 * Arregla el audio: usa aevalsrc=0 (silencio digital puro) → loudnorm correcto.
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';
import { ffmpeg } from '../utils/shell';
import { FONT_PATHS } from '../utils/fonts';

const log      = createLogger('assemble');
const RAW_DIR  = path.join(process.cwd(), 'output', 'videos', 'raw');
const EDIT_DIR = path.join(process.cwd(), 'output', 'videos', 'edited');
const LOGO     = path.join(process.cwd(), 'assets', 'logo', 'qyro_logo.png');

const FLOWS = ['onboarding', 'dashboard', 'ai-action'] as const;
type FlowId = typeof FLOWS[number];

const OVERLAYS: Record<FlowId, string> = {
  'onboarding': 'El primer paso hacia tu mejor versión',
  'dashboard':  'Tu progreso, visible cada día',
  'ai-action':  'Tu IA personal ya tiene un plan',
};

interface FormatSpec {
  id:       string;
  width:    number;
  height:   number;
  duration: number;
}

const FORMATS: FormatSpec[] = [
  { id: '9x16_15s', width: 1080, height: 1920, duration: 15 },
  { id: '9x16_30s', width: 1080, height: 1920, duration: 30 },
  { id: '1x1_15s',  width: 1080, height: 1080, duration: 15 },
  { id: '1x1_30s',  width: 1080, height: 1080, duration: 30 },
  { id: '16x9_15s', width: 1920, height: 1080, duration: 15 },
  { id: '16x9_30s', width: 1920, height: 1080, duration: 30 },
];

// ─── Crear video raw a partir de frames ──────────────────────────────────────

export async function framesToRaw(
  framePaths: string[],
  flowId:     string,
  duration:   number
): Promise<string> {
  const rawPath   = path.join(RAW_DIR, `${flowId}_raw.mp4`);
  const nFrames   = framePaths.length;
  // Each frame shown for (duration / nFrames) seconds, with 0.8s crossfade
  const frameDur  = duration / nFrames;
  const xfadeDur  = Math.min(0.8, frameDur * 0.3);

  fs.mkdirSync(RAW_DIR, { recursive: true });

  // Build filtergraph: scale each frame + xfade transitions
  const inputs: string[] = [];
  for (const fp of framePaths) inputs.push('-loop', '1', '-t', String(frameDur + xfadeDur), '-i', fp);

  // Build xfade chain: [0][1]xfade[x01]; [x01][2]xfade[x012]; ...
  let filterParts: string[] = [];
  let lastLabel = '[0:v]';

  for (let i = 1; i < nFrames; i++) {
    const offset = frameDur * i - xfadeDur * (i - 1);
    const outLabel = i === nFrames - 1 ? '[vout]' : `[x${i}]`;
    filterParts.push(
      `${lastLabel}[${i}:v]xfade=transition=fade:duration=${xfadeDur}:offset=${offset.toFixed(3)}${outLabel}`
    );
    lastLabel = outLabel;
  }

  // If only one frame, just scale it
  if (nFrames === 1) {
    filterParts = [`[0:v]scale=390:844,setsar=1[vout]`];
  }

  const args = [
    ...inputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[vout]',
    '-t', String(duration),
    '-r', '30',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-an',
    '-y', rawPath,
  ];

  await ffmpeg(args, { timeout: 120_000 });
  return rawPath;
}

// ─── Editar un raw en un formato final ───────────────────────────────────────

async function editVariant(
  rawPath: string,
  spec:    FormatSpec,
  flowId:  FlowId,
  overlay: string
): Promise<string> {
  const outPath = path.join(EDIT_DIR, `${flowId}_${spec.id}.mp4`);
  const { width, height, duration } = spec;

  const fadeOut   = duration - 0.5;
  const textStart = 3;
  const textEnd   = duration - 1;
  const logoStart = duration - 3;
  const logoW     = Math.round(width * 0.20);
  const logoX     = width - logoW - 20;
  const logoY     = height - Math.round(logoW * 0.35) - 20;

  const fontFile = fs.existsSync(FONT_PATHS.bold) ? `fontfile=${FONT_PATHS.bold}:` : '';
  const safeText = overlay.replace(/'/g, "\\'").replace(/:/g, '\\:');
  const fontSize = width === 1920 ? 62 : 52;
  const textY    = Math.round(height * 0.76);
  const gradH    = Math.round(height * 0.18);
  const gradY    = height - gradH;

  const hasLogo = fs.existsSync(LOGO);

  const vfBase = [
    `scale=${width}:${height}:force_original_aspect_ratio=decrease`,
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black`,
    `fade=t=in:st=0:d=0.4`,
    `fade=t=out:st=${fadeOut}:d=0.5`,
    height > width
      ? `zoompan=z='min(zoom+0.0002,1.04)':d=${duration * 30}:s=${width}x${height}:fps=30`
      : null,
    `drawbox=y=${gradY}:w=${width}:h=${gradH}:color=0x0A0A0F@0.75:t=fill`,
    `drawtext=${fontFile}text='${safeText}':fontsize=${fontSize}:fontcolor=white:` +
      `shadowcolor=0x29A8E0@0.8:shadowx=0:shadowy=3:` +
      `x=(w-text_w)/2:y=${textY}:` +
      `enable='between(t,${textStart},${textEnd})'`,
  ].filter(Boolean).join(',');

  const encFlags = [
    '-c:v', 'libx264', '-preset', 'slow',
    '-b:v', '8000k', '-minrate', '8000k', '-maxrate', '8000k', '-bufsize', '8000k',
    '-x264opts', 'nal-hrd=cbr:force-cfr=1',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k',
  ];

  // Ambient audio generated inline in filter_complex (no extra inputs needed).
  // sine=0 / aevalsrc=0 produce <10kbps AAC; señal real con osciladores → 190kbps.
  const audioChain =
    `sine=f=180:sample_rate=44100:d=${duration}[a1];` +
    `sine=f=270:sample_rate=44100:d=${duration}[a2];` +
    `sine=f=360:sample_rate=44100:d=${duration}[a3];` +
    `[a1][a2][a3]amix=inputs=3,volume=0.04,` +
    `afade=t=in:d=1.5,afade=t=out:st=${duration - 1.5}:d=1.5,` +
    `loudnorm=I=-18:TP=-2:LRA=11[aout]`;

  let args: string[];

  if (hasLogo) {
    const filter =
      `[0:v]${vfBase}[base];` +
      `[1:v]scale=${logoW}:-1,fade=t=in:st=${logoStart}:d=0.5[logo];` +
      `[base][logo]overlay=${logoX}:${logoY}:enable='gte(t,${logoStart})'[vout];` +
      audioChain;

    args = [
      '-i', rawPath,
      '-loop', '1', '-i', LOGO,
      '-filter_complex', filter,
      '-map', '[vout]', '-map', '[aout]',
      '-t', String(duration),
      ...encFlags,
      '-y', outPath,
    ];
  } else {
    const filter =
      `[0:v]${vfBase}[vout];` +
      audioChain;

    args = [
      '-i', rawPath,
      '-filter_complex', filter,
      '-map', '[vout]', '-map', '[aout]',
      '-t', String(duration),
      ...encFlags,
      '-y', outPath,
    ];
  }

  await ffmpeg(args, { timeout: 180_000 });
  return outPath;
}

// ─── Runner completo ──────────────────────────────────────────────────────────

export async function assembleAllFlows(
  frameMap: Record<string, string[]>
): Promise<Record<string, string>> {
  fs.mkdirSync(EDIT_DIR, { recursive: true });
  const results: Record<string, string> = {};

  for (const flowId of FLOWS) {
    const frames = frameMap[flowId];
    if (!frames?.length) {
      log.warn(`No frames for ${flowId} — skipping`);
      continue;
    }

    log.info(`Building raw for ${flowId} (${frames.length} frames)...`);

    // Build a 30s raw (longest needed); shorter variants cut with -t
    const rawPath = await framesToRaw(frames, flowId, 31);
    log.success(`  Raw: ${path.basename(rawPath)}`);

    for (const spec of FORMATS) {
      const key = `${flowId}_${spec.id}`;
      log.info(`  Editing ${key} (${spec.width}×${spec.height} ${spec.duration}s)...`);
      try {
        const out = await editVariant(rawPath, spec, flowId as FlowId, OVERLAYS[flowId as FlowId]);
        results[key] = out;
        log.success(`  → ${path.basename(out)}`);
      } catch (err) {
        log.error(`  Failed ${key}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return results;
}
