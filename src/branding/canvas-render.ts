/**
 * Renderizador de branding con node-canvas (fallback cuando Playwright no está disponible).
 * Genera los 4 templates × 5 variantes × 3 formatos = 60 imágenes.
 */
import { createCanvas, registerFont, type CanvasRenderingContext2D } from 'canvas';
import * as fs from 'fs';
import * as path from 'path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp') as typeof import('sharp');
import { createLogger } from '../utils/logger';

const log = createLogger('canvas');

const IMAGES_DIR = path.join(process.cwd(), 'output', 'images');
const FONT_DIR   = path.join(process.cwd(), 'assets', 'fonts');

// Colors
const C = {
  blue:   '#29A8E0',
  mid:    '#4B6FD4',
  purple: '#7B4FBF',
  dark:   '#0A0A0F',
  light:  '#F5F5F7',
  text:   '#1E1E1E',
  white:  '#FFFFFF',
} as const;

const W = 2160;
const H = 2160;

function tryRegisterFonts(): void {
  const boldPath = path.join(FONT_DIR, 'InterTight-Bold.ttf');
  const xboldPath = path.join(FONT_DIR, 'InterTight-ExtraBold.ttf');
  if (fs.existsSync(boldPath))  registerFont(boldPath,  { family: 'Inter Tight', weight: '700' });
  if (fs.existsSync(xboldPath)) registerFont(xboldPath, { family: 'Inter Tight', weight: '800' });
}

function gradientText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number
): void {
  ctx.save();
  ctx.font = `800 ${fontSize}px 'Inter Tight', Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const grad = ctx.createLinearGradient(x - maxWidth / 2, y, x + maxWidth / 2, y);
  grad.addColorStop(0,    C.blue);
  grad.addColorStop(0.5,  C.mid);
  grad.addColorStop(1,    C.purple);

  ctx.fillStyle = grad;

  // Word wrap
  const words = text.split(' ');
  let line    = '';
  const lines: string[] = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  lines.push(line);

  const lineH = fontSize * 1.15;
  const totalH = lines.length * lineH;
  const startY = y - totalH / 2 + lineH / 2;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i]!, x, startY + i * lineH);
  }
  ctx.restore();
}

function fillText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  color: string,
  weight: string = '400',
  align: CanvasTextAlign = 'center'
): void {
  ctx.save();
  ctx.font = `${weight} ${fontSize}px 'Inter Tight', Arial`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const words = text.split(' ');
  let line    = '';
  const lines: string[] = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  lines.push(line);

  const lineH = fontSize * 1.5;
  const totalH = lines.length * lineH;
  const startY = y - totalH / 2 + lineH / 2;

  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i]!, x, startY + i * lineH, maxWidth);
  }
  ctx.restore();
}

function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.font = `800 ${size}px 'Inter Tight', Arial`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  const grad = ctx.createLinearGradient(x - size * 2, y, x, y);
  grad.addColorStop(0, C.blue);
  grad.addColorStop(1, C.purple);
  ctx.fillStyle = grad;
  ctx.fillText('QYRO', x, y);
  ctx.restore();
}

function drawGradientLine(ctx: CanvasRenderingContext2D, cx: number, y: number, w: number, h: number): void {
  const grad = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, y);
  grad.addColorStop(0, C.blue);
  grad.addColorStop(1, C.purple);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y, w, h, h / 2);
  ctx.fill();
}

// ─── Template renderers ───────────────────────────────────────────────────────

interface CopyData { headline: string; subtext: string; stat?: string; streak?: number }

function renderFeatureHighlight(copy: CopyData, isDark: boolean): Buffer {
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');
  const bg     = isDark ? C.dark : C.light;
  const muted  = isDark ? 'rgba(245,245,247,0.6)' : 'rgba(30,30,30,0.55)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Ambient glow
  const glow = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W*0.6);
  glow.addColorStop(0, isDark ? 'rgba(75,111,212,0.10)' : 'rgba(41,168,224,0.05)');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Corner accents
  ctx.strokeStyle = C.blue;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.moveTo(80, 200); ctx.lineTo(80, 80); ctx.lineTo(200, 80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(80, H-200); ctx.lineTo(80, H-80); ctx.lineTo(200, H-80); ctx.stroke();
  ctx.globalAlpha = 1;

  // Eyebrow
  ctx.font = '600 36px Arial';
  ctx.fillStyle = C.blue;
  ctx.textAlign = 'center';
  ctx.fillText('QYRO · HABIT TRACKER', W/2, H*0.32);

  // Headline
  gradientText(ctx, copy.headline, W/2, H*0.44, W - 280, 122);

  // Divider
  drawGradientLine(ctx, W/2, H*0.545, 120, 6);

  // Subtext
  fillText(ctx, copy.subtext, W/2, H*0.63, W - 280, 54, muted, '400');

  // Logo
  drawLogo(ctx, W - 90, H - 90, 62);

  return canvas.toBuffer('image/png');
}

function renderSocialProof(copy: CopyData, isDark: boolean): Buffer {
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');
  const bg     = isDark ? C.dark : C.light;
  const textC  = isDark ? C.white : C.text;
  const muted  = isDark ? 'rgba(245,245,247,0.55)' : 'rgba(30,30,30,0.5)';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner blobs
  const b1 = ctx.createRadialGradient(W*0.15, H*0.85, 0, W*0.15, H*0.85, W*0.4);
  b1.addColorStop(0, 'rgba(41,168,224,0.07)'); b1.addColorStop(1, 'transparent');
  ctx.fillStyle = b1; ctx.fillRect(0, 0, W, H);

  const b2 = ctx.createRadialGradient(W*0.85, H*0.15, 0, W*0.85, H*0.15, W*0.4);
  b2.addColorStop(0, 'rgba(123,79,191,0.07)'); b2.addColorStop(1, 'transparent');
  ctx.fillStyle = b2; ctx.fillRect(0, 0, W, H);

  // Pill tag
  const tagText = 'Respaldado por la ciencia';
  ctx.font = '600 34px Arial';
  const tagW = ctx.measureText(tagText).width + 64;
  const tagX = W/2 - tagW/2;
  const tagY = H*0.22 - 28;
  const grad = ctx.createLinearGradient(tagX, tagY, tagX + tagW, tagY);
  grad.addColorStop(0, C.blue); grad.addColorStop(1, C.purple);
  ctx.fillStyle = grad;
  ctx.beginPath(); (ctx as unknown as {roundRect: (x:number,y:number,w:number,h:number,r:number)=>void}).roundRect(tagX, tagY, tagW, 60, 30); ctx.fill();
  ctx.fillStyle = C.white;
  ctx.textAlign = 'center';
  ctx.fillText(tagText, W/2, tagY + 30);

  // Big stat
  gradientText(ctx, copy.stat ?? '21', W/2, H*0.38, W - 200, 300);

  // Headline
  fillText(ctx, copy.headline, W/2, H*0.57, W - 280, 90, textC, '700');

  // Divider
  ctx.globalAlpha = 0.45;
  drawGradientLine(ctx, W/2, H*0.645, 100, 5);
  ctx.globalAlpha = 1;

  // Subtext
  fillText(ctx, copy.subtext, W/2, H*0.71, W - 280, 52, muted, '400');

  drawLogo(ctx, W - 90, H - 90, 62);
  return canvas.toBuffer('image/png');
}

function renderQuoteCard(copy: CopyData, isDark: boolean): Buffer {
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');
  const textC  = isDark ? C.white : C.text;
  const muted  = isDark ? 'rgba(245,245,247,0.4)' : 'rgba(30,30,30,0.45)';

  ctx.fillStyle = isDark ? C.dark : C.light;
  ctx.fillRect(0, 0, W, H);

  // Radial ambient
  const glow = ctx.createRadialGradient(W/2, H*0.4, 0, W/2, H*0.4, W*0.65);
  glow.addColorStop(0, 'rgba(75,111,212,0.10)'); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // Dot grid decoration
  ctx.globalAlpha = 0.12;
  const dotColor = C.blue;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(W - 200 + c * 40, 120 + r * 40, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Big quote mark
  ctx.font = '800 280px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const qgrad = ctx.createLinearGradient(120, 200, 500, 200);
  qgrad.addColorStop(0, C.blue); qgrad.addColorStop(1, C.purple);
  ctx.fillStyle = qgrad;
  ctx.globalAlpha = 0.75;
  ctx.fillText('"', 120, 180);
  ctx.globalAlpha = 1;

  // Quote text
  ctx.textBaseline = 'middle';
  gradientText(ctx, copy.headline, W/2, H*0.46, W - 240, 96);

  // Divider
  drawGradientLine(ctx, W/2, H*0.575, 160, 6);

  // Attribution
  ctx.font = 'italic 300 46px Arial';
  ctx.fillStyle = muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(copy.subtext, W/2, H*0.64);

  drawLogo(ctx, W - 90, H - 90, 62);
  return canvas.toBuffer('image/png');
}

function renderStreakCard(copy: CopyData, isDark: boolean): Buffer {
  const canvas = createCanvas(W, H);
  const ctx    = canvas.getContext('2d');
  const textC  = isDark ? C.white : C.text;
  const streak = copy.streak ?? 7;

  ctx.fillStyle = isDark ? C.dark : C.light;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W/2, H*0.35, 0, W/2, H*0.35, W*0.55);
  glow.addColorStop(0, 'rgba(41,168,224,0.08)'); glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  // Fire emoji as text
  ctx.font = '180px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🔥', W/2, H*0.22);

  // Streak number
  gradientText(ctx, String(streak), W/2, H*0.37, W - 200, 240);

  // Label
  fillText(ctx, copy.headline, W/2, H*0.48, W - 200, 82, textC, '700');

  // Dots
  const total   = Math.min(streak + 9, 30);
  const dotSize = 62;
  const gap     = 18;
  const cols    = 10;
  const startX  = W/2 - (cols * (dotSize + gap)) / 2 + dotSize/2;
  const startY  = H*0.575;

  for (let i = 0; i < total; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx  = startX + col * (dotSize + gap);
    const cy  = startY + row * (dotSize + gap + 8);

    if (i < streak) {
      const dg = ctx.createLinearGradient(cx - dotSize/2, cy, cx + dotSize/2, cy);
      dg.addColorStop(0, C.blue); dg.addColorStop(1, C.purple);
      ctx.fillStyle = dg;
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, dotSize/2, 0, Math.PI * 2);
    ctx.fill();
  }

  // CTA
  ctx.globalAlpha = 1;
  const ctaGrad = ctx.createLinearGradient(W*0.25, H*0.8, W*0.75, H*0.8);
  ctaGrad.addColorStop(0, C.blue); ctaGrad.addColorStop(1, C.purple);
  ctx.fillStyle = ctaGrad;
  ctx.font = '600 70px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(copy.subtext, W/2, H*0.80);

  drawLogo(ctx, W - 90, H - 90, 62);
  return canvas.toBuffer('image/png');
}

// ─── Export pipeline ──────────────────────────────────────────────────────────

interface ExportSpec { name: string; width: number; height: number }

const EXPORT_SPECS: ExportSpec[] = [
  { name: 'instagram_feed',    width: 1080, height: 1080 },
  { name: 'instagram_stories', width: 1080, height: 1920 },
  { name: 'meta_ads',          width: 1200, height:  628 },
];

async function savePng(buffer: Buffer, filePath: string): Promise<void> {
  fs.writeFileSync(filePath, buffer);
}

async function exportVariants(sourceBuffer: Buffer, template: string, idx: number): Promise<string[]> {
  const paths: string[] = [];
  const sourcePath = path.join(IMAGES_DIR, `${template}_v${idx + 1}_source.png`);
  await savePng(sourceBuffer, sourcePath);
  paths.push(sourcePath);

  for (const spec of EXPORT_SPECS) {
    const outPath = path.join(IMAGES_DIR, `${template}_v${idx + 1}_${spec.name}_${spec.width}x${spec.height}.png`);
    await sharp(sourceBuffer)
      .resize(spec.width, spec.height, { kernel: 'lanczos3', fit: 'cover' })
      .png({ quality: 100, compressionLevel: 6 })
      .toFile(outPath);
    paths.push(outPath);
  }

  return paths;
}

// Template data
const VARIANTS = {
  feature_highlight: [
    { headline: 'Tu mejor hábito empieza hoy',           subtext: 'QYRO entiende tu vida y te ayuda a construir la mejor versión de ti mismo.' },
    { headline: 'Una app. Todos tus hábitos.',            subtext: 'Alimentación, entrenamiento y rutinas en un solo lugar, con IA que aprende de ti.' },
    { headline: 'La IA que sí te conoce',                 subtext: 'No más planes genéricos. QYRO se adapta a tu vida real, no a la ideal.' },
    { headline: 'Consistencia sin esfuerzo extra',         subtext: 'Cuando la IA trabaja por ti, tú solo tienes que aparecer.' },
    { headline: 'Hábito a hábito, versión a versión',     subtext: 'El cambio real no viene de un día perfecto. Viene de muchos días suficientemente buenos.' },
  ],
  social_proof: [
    { headline: 'días para crear un hábito', subtext: 'La neurociencia lo confirma. QYRO lo hace posible.', stat: '21' },
    { headline: 'días hasta automatizarlo',  subtext: 'Hasta que no necesites recordarlo. Hasta que sea tú.', stat: '66' },
    { headline: 'más productivo cada año',   subtext: 'Las matemáticas del 1% diario. El poder del hábito compuesto.', stat: '37×' },
    { headline: 'minutos al día',            subtext: 'Es todo lo que necesita QYRO para conocerte y guiarte.', stat: '5' },
    { headline: 'hábitos. Una vida distinta.', subtext: 'Alimentación, ejercicio, descanso. El triángulo que lo cambia todo.', stat: '3' },
  ],
  quote_card: [
    { headline: 'No eres lo que haces un día. Eres lo que haces cada día.',  subtext: '— James Clear, Atomic Habits' },
    { headline: 'El secreto es que no hay secreto. Solo constancia.',        subtext: '— QYRO Team' },
    { headline: 'Pequeños pasos. Dirección correcta. Tiempo suficiente.',    subtext: '— Filosofía QYRO' },
    { headline: 'Un hábito es una decisión que ya tomaste.',                  subtext: '— QYRO' },
    { headline: 'La disciplina es libertad elegida.',                        subtext: '— QYRO Team' },
  ],
  streak_card: [
    { headline: '7 días seguidos',  subtext: 'Construye la tuya', streak: 7 },
    { headline: '14 días seguidos', subtext: 'El hábito ya es tuyo', streak: 14 },
    { headline: '21 días seguidos', subtext: 'Ahora es automático', streak: 21 },
    { headline: '30 días seguidos', subtext: 'Eres imparable', streak: 30 },
    { headline: '66 días seguidos', subtext: 'Es parte de ti', streak: 66 },
  ],
} as const;

type TemplateName = keyof typeof VARIANTS;

const RENDERERS: Record<TemplateName, (copy: CopyData, isDark: boolean) => Buffer> = {
  feature_highlight: renderFeatureHighlight,
  social_proof:      renderSocialProof,
  quote_card:        renderQuoteCard,
  streak_card:       renderStreakCard,
};

export async function renderAllBranding(): Promise<string[]> {
  tryRegisterFonts();
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  const allPaths: string[] = [];
  const templates = Object.keys(VARIANTS) as TemplateName[];
  const darkOpts  = [true, false, true, false, true];

  for (const template of templates) {
    const variants = VARIANTS[template] as readonly CopyData[];
    const renderer = RENDERERS[template];

    for (let i = 0; i < variants.length; i++) {
      const isDark = darkOpts[i] ?? (i % 2 === 0);
      log.info(`Rendering ${template} v${i + 1} (${isDark ? 'dark' : 'light'})...`);

      try {
        const buf   = renderer(variants[i]!, isDark);
        const paths = await exportVariants(buf, template, i);
        allPaths.push(...paths);
        log.success(`${template} v${i + 1} → ${paths.length} files`);
      } catch (err) {
        log.error(`Failed ${template} v${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return allPaths;
}
