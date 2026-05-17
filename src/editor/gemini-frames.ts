/**
 * Genera frames de UI de QYRO usando Gemini Imagen 3.
 * Produce 4 imágenes por flow guardadas en output/images/frames/{flowId}/
 */
import * as fs from 'fs';
import * as path from 'path';
import { GoogleGenAI } from '@google/genai';
import { loadEnv, requireEnv } from '../utils/env-loader';
import { createLogger } from '../utils/logger';

loadEnv();
const log = createLogger('gemini-frames');

const FRAMES_DIR = path.join(process.cwd(), 'output', 'images', 'frames');

// ─── Prompts por flow ────────────────────────────────────────────────────────

const FLOW_PROMPTS: Record<string, string[]> = {
  onboarding: [
    `Mobile app UI screenshot, iPhone 14 Pro style, QYRO health and habits tracker app. Welcome screen showing "Bienvenido a QYRO" in bold white text, large electric blue gradient sphere in center, dark background #0A0A0F, subtitle "Tu mejor versión empieza aquí" in gray, glowing blue-purple gradient button "Empezar" at bottom. Clean minimal iOS design, no physical phone frame, just the screen UI. High quality, sharp, 9:16 aspect ratio.`,

    `Mobile app UI screenshot, iPhone style, QYRO app goal selection screen. Dark background, title "¿Cuál es tu objetivo?" in white, 4 goal cards with icons: Más energía (lightning bolt, blue), Mejor sueño (moon, purple), Perder peso (flame, orange), Reducir estrés (leaf, green). Cards have subtle glow, rounded corners. One card "Más energía" selected with electric blue border #29A8E0. Clean iOS design, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO habits setup screen. Dark background #0A0A0F, title "Elige tus hábitos" in white. List of habit items with toggle switches: Hidratación (blue water drop), Ejercicio (green running figure), Meditación (purple lotus), Sueño 8h (dark moon), Nutrición (orange apple). Toggle switches in electric blue when on. Minimal clean iOS design, progress indicator at top showing step 3 of 4, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO onboarding completion screen. Celebration moment: large animated checkmark circle in electric blue and purple gradient, "¡Todo listo!" in large white bold text, subtitle "Tu plan personalizado está listo" in light gray, user stats preview card showing first 3 habits with icons, big glowing gradient button "Ver mi plan" at bottom. Confetti dots in brand colors scattered. Dark background, 9:16 ratio.`,
  ],

  dashboard: [
    `Mobile app UI screenshot, QYRO dashboard home screen. Dark background #0A0A0F. Top shows greeting "Buenos días, Diego" and date. Large streak card "🔥 Día 14" with orange flame, electric blue accent, showing "Racha activa" subtitle. Below: 3 circular progress rings for today's habits completion percentages (Ejercicio 100%, Nutrición 80%, Sueño 90%) in blue/purple/green. Clean iOS minimal design, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO habits list for today. Dark background, title "Hábitos de hoy" with date. 4 habit items as cards: Beber 2L agua (blue, completed with checkmark, green tick), Ejercicio 30min (green, completed), Meditar 10min (purple, in progress, 60% ring), Dormir 8h (dark blue, pending). Cards show progress bars. Bottom navigation bar with 4 icons. Clean dark iOS design, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO weekly progress analytics screen. Dark background. Title "Tu semana" with week range. Large bar chart showing 7 days of habit completion percentages, bars in gradient from electric blue to purple. Below: 2 stat cards side by side - "Promedio" showing 87% in large blue text, "Mejor día" showing Martes with green badge. Smooth clean data visualization, iOS style, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO achievement unlocked screen. Dark premium design, centered achievement badge - large hexagonal medal with golden glow, text "Constancia de Hierro" in white, subtitle "14 días consecutivos" in gray. Below: motivational quote in italic white "El éxito es la suma de pequeños esfuerzos repetidos cada día." Share button and Continue button at bottom. Celebration atmosphere, 9:16 ratio.`,
  ],

  'ai-action': [
    `Mobile app UI screenshot, QYRO AI analysis loading screen. Dark background #0A0A0F with subtle animated particles. Center: QYRO logo with pulsing electric blue-purple gradient glow ring around it. Text below: "Tu IA está analizando tu semana..." in white, progress indicator. Small floating data cards with icons (sleep, exercise, nutrition) orbiting the center logo. Futuristic but clean iOS design, 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO AI insight card. Dark background, top label "💡 Insight de la semana" in electric blue. Large insight card with gradient border (blue to purple): title "Descubrimos algo importante" in white bold, body text in light gray "Cuando duermes menos de 7h, tu cumplimiento de hábitos baja un 34%. Esta semana dormiste 6.2h promedio." Below: two correlation stats shown as horizontal bars. AI badge "Powered by QYRO AI" at bottom of card. 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO AI personalized recommendation screen. Dark premium UI. Title "Tu plan para esta semana" with AI sparkle icon in electric blue. 3 recommendation cards stacked: Card 1 "Duerme 30 min antes" (moon icon, purple, high impact badge), Card 2 "Hidratación matutina" (water drop, blue, quick win badge), Card 3 "Caminata de 20 min" (steps icon, green, consistency badge). Each card shows expected impact percentage. Swipe arrows between cards. 9:16 ratio.`,

    `Mobile app UI screenshot, QYRO AI action confirmation. User has accepted recommendation. Screen shows: large animated checkmark in gradient circle (blue to purple), "¡Perfecto!" in large white text, "He añadido 'Dormir 30 min antes' a tus hábitos" in gray, preview of updated habit list with new item highlighted in blue glow. Bottom shows "Impacto esperado: +28% en rendimiento semanal" stat. Clean celebration design, 9:16 ratio.`,
  ],
};

// ─── Generador principal ──────────────────────────────────────────────────────

export async function generateFrames(flowId: string): Promise<string[]> {
  const apiKey = requireEnv('GEMINI_API_KEY');
  const ai = new GoogleGenAI({ apiKey });

  const outDir = path.join(FRAMES_DIR, flowId);
  fs.mkdirSync(outDir, { recursive: true });

  const prompts = FLOW_PROMPTS[flowId];
  if (!prompts) throw new Error(`Unknown flow: ${flowId}`);

  const paths: string[] = [];

  for (let i = 0; i < prompts.length; i++) {
    const framePath = path.join(outDir, `frame_${i}.png`);

    if (fs.existsSync(framePath)) {
      log.info(`  Frame ${i} cached — skipping`);
      paths.push(framePath);
      continue;
    }

    log.info(`  Generating frame ${i + 1}/${prompts.length} for ${flowId}...`);

    const response = await ai.models.generateImages({
      model: 'imagen-3.0-generate-002',
      prompt: prompts[i]!,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/png',
        aspectRatio: '9:16',
      },
    });

    const img = response.generatedImages?.[0];
    if (!img?.image?.imageBytes) {
      throw new Error(`No image returned for frame ${i} of ${flowId}`);
    }

    const buf = Buffer.from(img.image.imageBytes as string, 'base64');
    fs.writeFileSync(framePath, buf);
    log.success(`  → frame_${i}.png (${Math.round(buf.length / 1024)}KB)`);
    paths.push(framePath);

    // Rate limit: 1 req/s for Imagen
    if (i < prompts.length - 1) await new Promise(r => setTimeout(r, 1200));
  }

  return paths;
}

export async function generateAllFrames(): Promise<Record<string, string[]>> {
  const flows = ['onboarding', 'dashboard', 'ai-action'];
  const result: Record<string, string[]> = {};

  for (const flowId of flows) {
    log.info(`Generating frames for ${flowId}...`);
    result[flowId] = await generateFrames(flowId);
  }

  return result;
}
