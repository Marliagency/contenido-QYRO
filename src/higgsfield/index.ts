/**
 * Higgsfield AI — generación de imágenes cinematográficas para QYRO.
 * Higgsfield genera imágenes photorealistic de estilo lifestyle/editorial.
 * API: https://api.higgsfield.ai
 *
 * Uso: import { generateHiggsfieldImage } from './src/higgsfield';
 */
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';
import { createLogger } from '../utils/logger';

const log     = createLogger('higgsfield');
const OUT_DIR = path.join(process.cwd(), 'output', 'images');

const HIGGSFIELD_API = 'https://api.higgsfield.ai/v1';

export interface HiggsfieldOptions {
  prompt:           string;
  negative_prompt?: string;
  width:            number;
  height:           number;
  style?:           'photorealistic' | 'cinematic' | 'editorial';
  samples?:         number;
}

export interface HiggsfieldResult {
  id:        string;
  file_path: string;
  prompt:    string;
  width:     number;
  height:    number;
}

// ─── API call ──────────────────────────────────────────────────────────────────

async function callHiggsfieldAPI(
  apiKey: string,
  opts:   HiggsfieldOptions,
): Promise<Buffer> {
  log.info(`Generating image — ${opts.width}×${opts.height} — "${opts.prompt.slice(0, 60)}..."`);

  const response = await axios.post(
    `${HIGGSFIELD_API}/images/generate`,
    {
      prompt:          opts.prompt,
      negative_prompt: opts.negative_prompt ?? 'blurry, low quality, watermark, text, logo, distorted',
      width:           opts.width,
      height:          opts.height,
      style:           opts.style ?? 'photorealistic',
      num_images:      opts.samples ?? 1,
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type':  'application/json',
      },
      timeout: 120_000,
    },
  );

  const imageUrl: string = response.data?.images?.[0]?.url ?? response.data?.url;
  if (!imageUrl) {
    throw new Error(`Higgsfield API returned no image URL. Response: ${JSON.stringify(response.data)}`);
  }

  log.info(`Downloading generated image from Higgsfield...`);
  const imgResp = await axios.get(imageUrl, { responseType: 'arraybuffer', timeout: 60_000 });
  return Buffer.from(imgResp.data);
}

// ─── Public API ────────────────────────────────────────────────────────────────

export async function generateHiggsfieldImage(
  opts:     HiggsfieldOptions,
  filename: string,
  apiKey?:  string,
): Promise<HiggsfieldResult> {
  const key = apiKey ?? process.env['HIGGSFIELD_API_KEY'];
  if (!key) {
    throw new Error('HIGGSFIELD_API_KEY not set. Add it to .env');
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file_path = path.join(OUT_DIR, filename.endsWith('.png') ? filename : `${filename}.png`);

  const imageBuffer = await callHiggsfieldAPI(key, opts);
  fs.writeFileSync(file_path, imageBuffer);

  const id = path.basename(file_path, '.png');
  log.success(`Image saved → ${file_path}`);

  return { id, file_path, prompt: opts.prompt, width: opts.width, height: opts.height };
}

// ─── QYRO lifestyle prompts para Higgsfield ────────────────────────────────────

export const QYRO_HIGGSFIELD_PROMPTS = [
  {
    id:       'lifestyle_morning_habits',
    title:    'Mañana con QYRO — hábitos matutinos',
    prompt:   'Young person in their late 20s, waking up in a minimalist sunlit bedroom, holding a smartphone showing a habit tracking app. Warm golden morning light streaming through sheer curtains. Serene and determined expression. Clean, editorial lifestyle photography. Shot on medium format camera, shallow depth of field. Color palette: warm whites, soft beige, electric blue accent from phone screen.',
    negative_prompt: 'text overlay, watermark, stock photo look, oversaturated, artificial pose',
    formats: [
      { suffix: 'instagram_feed_1080x1080',   width: 1080, height: 1080 },
      { suffix: 'instagram_stories_1080x1920', width: 1080, height: 1920 },
      { suffix: 'meta_ads_1200x628',           width: 1200, height: 628  },
    ],
  },
  {
    id:       'lifestyle_workout_streak',
    title:    'Racha activa — entrenamiento',
    prompt:   'Fit person in athletic wear checking their phone after a run in a clean urban park at golden hour. The phone screen shows a streak counter. Candid lifestyle shot, not posed. Cinematic composition. High-end sportswear brand aesthetic. Film grain, natural lighting.',
    negative_prompt: 'gym equipment, indoors, flat lighting, stock photo',
    formats: [
      { suffix: 'instagram_feed_1080x1080',   width: 1080, height: 1080 },
      { suffix: 'instagram_stories_1080x1920', width: 1080, height: 1920 },
      { suffix: 'meta_ads_1200x628',           width: 1200, height: 628  },
    ],
  },
  {
    id:       'lifestyle_mindful_evening',
    title:    'Reflexión nocturna — cierre del día',
    prompt:   'Person sitting cross-legged on a couch in a cozy, dimly lit apartment at night, reviewing their day on a glowing smartphone. A warm lamp in the background. Calm and introspective mood. Intimate lifestyle photography. Cinematic color grading, deep shadows, warm accent light.',
    negative_prompt: 'bright daylight, crowded space, text, logo',
    formats: [
      { suffix: 'instagram_feed_1080x1080',   width: 1080, height: 1080 },
      { suffix: 'instagram_stories_1080x1920', width: 1080, height: 1920 },
      { suffix: 'meta_ads_1200x628',           width: 1200, height: 628  },
    ],
  },
];
