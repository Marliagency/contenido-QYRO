/**
 * Runner de edición directo — usa los raws y copy existentes sin APIs.
 */
import * as path from 'path';
import * as fs from 'fs';
import { createLogger } from '../utils/logger';
import { ffmpeg } from '../utils/shell';
import { FONT_PATHS } from '../utils/fonts';

const log      = createLogger('editor');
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

  // Font for drawtext
  const fontFile = fs.existsSync(FONT_PATHS.bold) ? `fontfile=${FONT_PATHS.bold}:` : '';
  const safeText = overlay.replace(/'/g, "\\'").replace(/:/g, '\\:');
  const fontSize = width === 1920 ? 62 : 52;
  const textY    = Math.round(height * 0.76);

  // Bottom gradient overlay (draw a semi-transparent teal rect)
  const gradH = Math.round(height * 0.15);
  const gradY = height - gradH;

  const hasLogo = fs.existsSync(LOGO);

  // Base video filter (scale + pad + fades + zoom + text + gradient box)
  const vfBase = [
    `scale=${width}:${height}:force_original_aspect_ratio=decrease`,
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black`,
    `fade=t=in:st=0:d=0.3`,
    `fade=t=out:st=${fadeOut}:d=0.5`,
    height > width
      ? `zoompan=z='min(zoom+0.0002,1.03)':d=${duration * 30}:s=${width}x${height}:fps=30`
      : null,
    `drawbox=y=${gradY}:w=${width}:h=${gradH}:color=0x29A8E026:t=fill`,
    `drawtext=${fontFile}text='${safeText}':fontsize=${fontSize}:fontcolor=white:` +
      `shadowcolor=0x1E1E1E:shadowx=2:shadowy=2:` +
      `x=(w-text_w)/2:y=${textY}:` +
      `enable='between(t,${textStart},${textEnd})'`,
  ].filter(Boolean).join(',');

  // Encoder flags: true CBR @ 8 Mbps (TikTok ≥6 Mbps)
  const encFlags = [
    '-c:v', 'libx264', '-preset', 'slow',
    '-b:v', '8000k', '-minrate', '8000k', '-maxrate', '8000k', '-bufsize', '8000k',
    '-x264opts', 'nal-hrd=cbr:force-cfr=1',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k',
  ];

  // Ambient audio inline in filter_complex: 3 sine oscillators → ~190kbps AAC.
  // sine=0 / aevalsrc=0 codifican <10kbps; señal real con osciladores → bitrate válido.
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
      outPath,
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
      outPath,
    ];
  }

  await ffmpeg(args, { timeout: 120_000 });
  return outPath;
}

export async function editAllFlows(): Promise<Record<string, string>> {
  fs.mkdirSync(EDIT_DIR, { recursive: true });
  const results: Record<string, string> = {};

  for (const flowId of FLOWS) {
    const rawPath = path.join(RAW_DIR, `${flowId}_raw.mp4`);
    if (!fs.existsSync(rawPath)) {
      log.warn(`Raw not found for ${flowId} — skipping`);
      continue;
    }

    for (const spec of FORMATS) {
      const key = `${flowId}_${spec.id}`;
      log.info(`Editing ${key} (${spec.width}×${spec.height} ${spec.duration}s)...`);
      try {
        const out = await editVariant(rawPath, spec, flowId, OVERLAYS[flowId]);
        results[key] = out;
        log.success(`→ ${path.basename(out)}`);
      } catch (err) {
        log.error(`Failed ${key}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return results;
}

// Direct run
editAllFlows()
  .then(r => log.success(`Done — ${Object.keys(r).length} videos edited`))
  .catch(e => { log.error(e.message); process.exit(1); });
