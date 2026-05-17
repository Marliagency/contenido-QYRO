import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';
import { retry } from '../utils/retry';
import { requireEnv } from '../utils/env-loader';

const log = createLogger('copy');

const VoiceoverScriptSchema = z.object({
  '15s': z.string(),
  '30s': z.string(),
  '60s': z.string(),
});

const PlatformCopySchema = z.object({
  tiktok: z.object({
    hook:      z.string(),
    caption:   z.string(),
    hashtags:  z.array(z.string()),
    cta:       z.string(),
  }),
  instagram_reels: z.object({
    caption:      z.string(),
    hashtags:     z.array(z.string()),
    stories_poll: z.string(),
  }),
  instagram_feed: z.object({
    caption:               z.string(),
    first_comment_hashtags: z.array(z.string()),
  }),
  meta_ads: z.object({
    headline_a:      z.string(),
    headline_b:      z.string(),
    primary_text_a:  z.string(),
    primary_text_b:  z.string(),
    description:     z.string(),
  }),
});

export const CopySchema = z.object({
  asset_id:          z.string(),
  asset_type:        z.enum(['video_demo', 'image_branding']),
  voiceover_script:  VoiceoverScriptSchema,
  overlay_text:      z.string(),
  image_copy: z.object({
    headline: z.string(),
    subtext:  z.string(),
  }),
  platform_copy: PlatformCopySchema,
});

export type Copy = z.infer<typeof CopySchema>;

const SYSTEM_PROMPT = `Eres experto en marketing de apps móviles para Gen Z y Millennials.
Escribes copy para QYRO, un habit & life tracker con IA para mejorar
alimentación, entrenamiento y hábitos. La marca es premium, limpia,
aspiracional — estética Apple. Tono: motivador pero no agresivo,
inteligente, cercano. El usuario tiene 18-35 años y quiere mejorar
su vida pero ha fracasado con otras apps por ser complicadas o aburridas.
Idioma: español de España. Sin emojis en exceso. Hooks que generen
curiosidad o identidad, no miedo.`;

type FlowType = 'onboarding' | 'dashboard' | 'ai-action';

const FLOW_CONTEXT: Record<FlowType, string> = {
  'onboarding':  'Flujo de bienvenida y configuración inicial de hábitos. El usuario descubre QYRO por primera vez.',
  'dashboard':   'Pantalla principal con hábitos del día, progreso visual y streaks. El usuario ve sus logros diarios.',
  'ai-action':   'La IA de QYRO analiza el progreso del usuario y ofrece sugerencias personalizadas. El momento más "wow" de la app.',
};

function buildUserPrompt(assetId: string, assetType: 'video_demo' | 'image_branding', flow: FlowType): string {
  return `Genera copy completo para este asset de QYRO:

Asset ID: ${assetId}
Tipo: ${assetType}
Contexto del flujo: ${FLOW_CONTEXT[flow]}

Devuelve EXACTAMENTE este JSON (sin markdown, sin explicaciones adicionales):

{
  "asset_id": "${assetId}",
  "asset_type": "${assetType}",
  "voiceover_script": {
    "15s": "[texto voiceover 14 segundos hablados — natural, fluido]",
    "30s": "[texto voiceover 29 segundos — desarrolla el beneficio principal]",
    "60s": "[texto voiceover 59 segundos — storytelling completo]"
  },
  "overlay_text": "[frase corta para overlay del video, máx 8 palabras]",
  "image_copy": {
    "headline": "[título principal, máx 6 palabras, gradiente de marca]",
    "subtext": "[texto secundario, máx 15 palabras]"
  },
  "platform_copy": {
    "tiktok": {
      "hook": "[primeras 4-6 palabras, gancho máximo]",
      "caption": "[máx 150 chars, coloquial]",
      "hashtags": ["#QYRO", "#HabitTracker", "#Hábitos", "#Rutinas", "#Productividad", "#DesarrolloPersonal", "#Fitness", "#Alimentación", "#VidaSaludable", "#AutoMejora", "#Bienestar", "#MindSet", "#GenZ", "#AppDeHábitos", "#CambioDeVida"],
      "cta": "[llamada a acción natural]"
    },
    "instagram_reels": {
      "caption": "[hasta 300 chars, storytelling corto]",
      "hashtags": ["20 hashtags mezcla nicho+viral+branded"],
      "stories_poll": "[pregunta con dos opciones separadas por / ]"
    },
    "instagram_feed": {
      "caption": "[storytelling hasta 600 chars, primera línea es el hook]",
      "first_comment_hashtags": ["25 hashtags adicionales"]
    },
    "meta_ads": {
      "headline_a": "[máx 40 chars, beneficio directo]",
      "headline_b": "[máx 40 chars, variante con pregunta]",
      "primary_text_a": "[máx 125 chars, problema → solución]",
      "primary_text_b": "[máx 125 chars, social proof o IA como diferenciador]",
      "description": "[máx 30 chars, refuerza CTA]"
    }
  }
}`;
}

export async function generateCopy(
  assetId: string,
  assetType: 'video_demo' | 'image_branding',
  flow: FlowType
): Promise<Copy> {
  log.info(`Generating copy for asset: ${assetId}`);

  const client = new Anthropic({ apiKey: requireEnv('ANTHROPIC_API_KEY') });

  const rawText = await retry(async () => {
    const message = await client.messages.create({
      model:      'claude-sonnet-4-20250514',
      max_tokens: 2048,
      temperature: 0.8,
      system:  SYSTEM_PROMPT,
      messages: [{
        role:    'user',
        content: buildUserPrompt(assetId, assetType, flow),
      }],
    });

    const content = message.content[0];
    if (content.type !== 'text') throw new Error('Unexpected response type from Claude');
    return content.text;
  }, { maxAttempts: 3, baseDelayMs: 2000 });

  let parsed: unknown;
  try {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in Claude response');
    parsed = JSON.parse(jsonMatch[0]);
  } catch (err) {
    throw new Error(`Failed to parse Claude response as JSON: ${err instanceof Error ? err.message : String(err)}\nRaw: ${rawText.substring(0, 500)}`);
  }

  const validated = CopySchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(`Copy validation failed: ${validated.error.message}`);
  }

  const outPath = path.join(process.cwd(), 'output', 'copy', `${assetId}.json`);
  fs.writeFileSync(outPath, JSON.stringify(validated.data, null, 2));
  log.success(`Copy saved → ${outPath}`);

  return validated.data;
}

export async function generateAllCopy(): Promise<Copy[]> {
  const flows: Array<{ id: string; type: 'video_demo'; flow: FlowType }> = [
    { id: 'onboarding', type: 'video_demo', flow: 'onboarding' },
    { id: 'dashboard',  type: 'video_demo', flow: 'dashboard' },
    { id: 'ai-action',  type: 'video_demo', flow: 'ai-action' },
  ];

  const results: Copy[] = [];
  for (const { id, type, flow } of flows) {
    const copy = await generateCopy(id, type, flow);
    results.push(copy);
  }
  return results;
}
