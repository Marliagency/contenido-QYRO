import * as path from 'path';
import * as fs from 'fs';
import * as sharp from 'sharp';
import { createLogger } from '../utils/logger';

const log = createLogger('branding');

const TEMPLATES_DIR = path.join(process.cwd(), 'templates', 'html');
const IMAGES_DIR    = path.join(process.cwd(), 'output', 'images');

type Template = 'feature_highlight' | 'social_proof' | 'quote_card' | 'streak_card';

interface CopyVariant {
  headline: string;
  subtext:  string;
  stat?:    string;
  quote?:   string;
  streak?:  number;
}

const COPY_VARIANTS: Record<Template, CopyVariant[]> = {
  feature_highlight: [
    { headline: 'Tu mejor hábito empieza hoy',           subtext: 'QYRO entiende tu vida y te ayuda a construir la mejor versión de ti mismo.' },
    { headline: 'Una app. Todos tus hábitos.',            subtext: 'Alimentación, entrenamiento y rutinas en un solo lugar, con IA que aprende de ti.' },
    { headline: 'La IA que sí te conoce',                 subtext: 'No más planes genéricos. QYRO se adapta a tu vida real, no a la ideal.' },
    { headline: 'Consistencia sin esfuerzo extra',         subtext: 'Cuando la IA trabaja por ti, tú solo tienes que aparecer.' },
    { headline: 'Hábito a hábito, versión a versión',     subtext: 'El cambio real no viene de un día perfecto. Viene de muchos días suficientemente buenos.' },
  ],
  social_proof: [
    { headline: '21 días para cambiar un hábito', subtext: 'La ciencia lo dice. QYRO lo hace posible.', stat: '21 días' },
    { headline: '66 días para automatizarlo',     subtext: 'Hasta que no necesites recordarlo. Hasta que sea tú.', stat: '66 días' },
    { headline: '1% mejor cada día',              subtext: 'Al año, eres 37 veces mejor. Las matemáticas del hábito.', stat: '37×' },
    { headline: '5 minutos al día',               subtext: 'Es todo lo que necesita QYRO para conocerte y guiarte.', stat: '5 min' },
    { headline: '3 hábitos. 1 vida distinta.',   subtext: 'Alimentación, ejercicio, descanso. El triángulo que lo cambia todo.', stat: '3×1' },
  ],
  quote_card: [
    { headline: 'No eres lo que haces un día. Eres lo que haces cada día.', subtext: '— James Clear, Atomic Habits', quote: 'No eres lo que haces un día.' },
    { headline: 'El secreto es que no hay secreto. Solo constancia.',       subtext: '— QYRO Team', quote: 'Solo constancia.' },
    { headline: 'Pequeños pasos. Dirección correcta. Tiempo suficiente.',   subtext: '— Filosofía QYRO', quote: 'Dirección correcta.' },
    { headline: 'Un hábito es una decisión que ya tomaste.',                subtext: '— QYRO', quote: 'Una decisión ya tomada.' },
    { headline: 'La disciplina es libertad elegida.',                       subtext: '— QYRO Team', quote: 'Libertad elegida.' },
  ],
  streak_card: [
    { headline: '7 días seguidos',  subtext: 'Construye la tuya', streak: 7 },
    { headline: '14 días seguidos', subtext: 'El hábito ya es tuyo', streak: 14 },
    { headline: '21 días seguidos', subtext: 'Ahora es automático', streak: 21 },
    { headline: '30 días seguidos', subtext: 'Eres imparable', streak: 30 },
    { headline: '66 días seguidos', subtext: 'Es parte de ti', streak: 66 },
  ],
};

interface ExportSpec {
  name:   string;
  width:  number;
  height: number;
}

const EXPORT_SPECS: ExportSpec[] = [
  { name: 'instagram_feed',   width: 1080, height: 1080 },
  { name: 'instagram_stories', width: 1080, height: 1920 },
  { name: 'meta_ads',         width: 1200, height: 628 },
];

function generateFeatureHighlightHtml(copy: CopyVariant, isDark: boolean): string {
  const bg      = isDark ? '#0A0A0F' : '#F5F5F7';
  const textCol = isDark ? '#F5F5F7' : '#1E1E1E';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  width: 2160px; height: 2160px;
  background: ${bg};
  font-family: 'Inter Tight', sans-serif;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 120px;
}
.headline {
  font-size: 128px; font-weight: 800;
  letter-spacing: -0.03em; line-height: 1.1;
  background: linear-gradient(135deg, #29A8E0, #4B6FD4, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
  text-align: center; margin-bottom: 60px;
}
.subtext {
  font-size: 56px; font-weight: 400;
  color: ${textCol}; opacity: 0.7;
  text-align: center; line-height: 1.5;
  max-width: 1600px;
  font-family: 'Inter', sans-serif;
}
.logo-area {
  position: absolute; bottom: 80px; right: 80px;
  font-family: 'Inter Tight', sans-serif;
  font-size: 60px; font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
.decoration {
  width: 120px; height: 6px;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  border-radius: 3px; margin: 60px auto;
}
</style>
</head>
<body>
  <div class="headline">${copy.headline}</div>
  <div class="decoration"></div>
  <div class="subtext">${copy.subtext}</div>
  <div class="logo-area">QYRO</div>
</body>
</html>`;
}

function generateSocialProofHtml(copy: CopyVariant, isDark: boolean): string {
  const bg      = isDark ? '#0A0A0F' : '#F5F5F7';
  const textCol = isDark ? '#F5F5F7' : '#1E1E1E';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800;900&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  width: 2160px; height: 2160px;
  background: ${bg};
  font-family: 'Inter Tight', sans-serif;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 120px;
}
.stat {
  font-size: 260px; font-weight: 900;
  letter-spacing: -0.05em; line-height: 1;
  background: linear-gradient(135deg, #29A8E0, #4B6FD4, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text; margin-bottom: 40px;
}
.headline {
  font-size: 96px; font-weight: 700;
  letter-spacing: -0.03em; line-height: 1.2;
  color: ${textCol}; text-align: center;
  margin-bottom: 40px;
}
.subtext {
  font-size: 52px; color: ${textCol}; opacity: 0.6;
  text-align: center; font-family: 'Inter', sans-serif;
}
.logo-area {
  position: absolute; bottom: 80px;
  font-family: 'Inter Tight', sans-serif;
  font-size: 56px; font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
</style>
</head>
<body>
  <div class="stat">${copy.stat ?? ''}</div>
  <div class="headline">${copy.headline}</div>
  <div class="subtext">${copy.subtext}</div>
  <div class="logo-area">QYRO</div>
</body>
</html>`;
}

function generateQuoteCardHtml(copy: CopyVariant, isDark: boolean): string {
  const bg      = isDark ? '#0A0A0F' : '#F5F5F7';
  const textCol = isDark ? '#F5F5F7' : '#1E1E1E';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800&family=Inter:wght@400;500;300i&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  width: 2160px; height: 2160px;
  background: ${bg};
  background-image: radial-gradient(ellipse at 50% 50%, rgba(75,111,212,0.08) 0%, transparent 70%);
  font-family: 'Inter Tight', sans-serif;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 160px;
}
.quote-mark {
  font-size: 320px; font-weight: 800; line-height: 0.5;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text; margin-bottom: 60px;
  align-self: flex-start;
}
.quote-text {
  font-size: 96px; font-weight: 700;
  letter-spacing: -0.03em; line-height: 1.25;
  color: ${textCol}; text-align: center;
  margin-bottom: 80px;
}
.decoration {
  width: 160px; height: 6px;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  border-radius: 3px; margin-bottom: 60px;
}
.attribution {
  font-size: 48px; font-weight: 300;
  font-style: italic; color: ${textCol}; opacity: 0.5;
  font-family: 'Inter', sans-serif;
}
.logo-area {
  position: absolute; bottom: 80px; right: 80px;
  font-family: 'Inter Tight', sans-serif;
  font-size: 56px; font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
</style>
</head>
<body>
  <div class="quote-mark">"</div>
  <div class="quote-text">${copy.headline}</div>
  <div class="decoration"></div>
  <div class="attribution">${copy.subtext}</div>
  <div class="logo-area">QYRO</div>
</body>
</html>`;
}

function generateStreakCardHtml(copy: CopyVariant, isDark: boolean): string {
  const bg      = isDark ? '#0A0A0F' : '#F5F5F7';
  const textCol = isDark ? '#F5F5F7' : '#1E1E1E';
  const streak  = copy.streak ?? 7;

  const dots = Array.from({ length: Math.min(streak, 30) }, (_, i) => {
    const filled  = i < streak;
    const opacity = filled ? 1 : 0.2;
    return `<div style="width:60px;height:60px;border-radius:50%;background:${filled ? 'linear-gradient(135deg,#29A8E0,#7B4FBF)' : '#888'};opacity:${opacity};margin:8px;flex-shrink:0;"></div>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800;900&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  width: 2160px; height: 2160px;
  background: ${bg};
  font-family: 'Inter Tight', sans-serif;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 120px;
  gap: 60px;
}
.fire { font-size: 200px; margin-bottom: -30px; }
.streak-number {
  font-size: 220px; font-weight: 900;
  letter-spacing: -0.05em; line-height: 1;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
.streak-label {
  font-size: 80px; font-weight: 700;
  color: ${textCol}; letter-spacing: -0.03em;
}
.dots {
  display: flex; flex-wrap: wrap;
  justify-content: center; max-width: 1600px;
}
.cta {
  font-size: 64px; font-weight: 600;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
.logo-area {
  position: absolute; bottom: 80px;
  font-family: 'Inter Tight', sans-serif;
  font-size: 56px; font-weight: 800;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #29A8E0, #7B4FBF);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  background-clip: text;
}
</style>
</head>
<body>
  <div class="fire">🔥</div>
  <div class="streak-number">${streak}</div>
  <div class="streak-label">${copy.headline}</div>
  <div class="dots">${dots}</div>
  <div class="cta">${copy.subtext}</div>
  <div class="logo-area">QYRO</div>
</body>
</html>`;
}

const HTML_GENERATORS: Record<Template, (copy: CopyVariant, isDark: boolean) => string> = {
  feature_highlight: generateFeatureHighlightHtml,
  social_proof:      generateSocialProofHtml,
  quote_card:        generateQuoteCardHtml,
  streak_card:       generateStreakCardHtml,
};

async function renderHtmlToImage(htmlPath: string, outputPath: string): Promise<void> {
  try {
    const { chromium } = await import('playwright');
    const browser  = await chromium.launch({ headless: true });
    const page     = await browser.newPage();
    await page.setViewportSize({ width: 2160, height: 2160 });
    await page.goto(`file://${htmlPath}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: outputPath, fullPage: false });
    await browser.close();
  } catch (err) {
    throw new Error(`Puppeteer/Playwright render failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function exportVariants(sourcePng: string, template: Template, variantIdx: number): Promise<void> {
  for (const spec of EXPORT_SPECS) {
    const filename = `${template}_v${variantIdx + 1}_${spec.name}_${spec.width}x${spec.height}.png`;
    const outPath  = path.join(IMAGES_DIR, filename);

    await (sharp as unknown as (input: string) => sharp.Sharp)(sourcePng)
      .resize(spec.width, spec.height, { kernel: 'lanczos3', fit: 'cover' })
      .png({ quality: 100, compressionLevel: 6 })
      .toFile(outPath);

    log.success(`Exported → ${filename}`);
  }
}

export async function generateBrandingImages(): Promise<string[]> {
  const templates: Template[] = ['feature_highlight', 'social_proof', 'quote_card', 'streak_card'];
  const outputPaths: string[] = [];

  for (const template of templates) {
    const variants   = COPY_VARIANTS[template];
    const generator  = HTML_GENERATORS[template];
    const isDarkOpts = [true, false, true, false, true];

    for (let i = 0; i < variants.length; i++) {
      const isDark   = isDarkOpts[i] ?? (i % 2 === 0);
      const html     = generator(variants[i], isDark);
      const htmlPath = path.join(TEMPLATES_DIR, `${template}_v${i + 1}.html`);
      const pngPath  = path.join(IMAGES_DIR, `${template}_v${i + 1}_source.png`);

      fs.writeFileSync(htmlPath, html);
      log.info(`Rendering ${template} v${i + 1}...`);

      try {
        await renderHtmlToImage(htmlPath, pngPath);
        await exportVariants(pngPath, template, i);
        outputPaths.push(pngPath);
      } catch (err) {
        log.error(`Render failed for ${template}_v${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  return outputPaths;
}
