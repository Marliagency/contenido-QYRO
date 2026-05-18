/**
 * Genera imágenes lifestyle con Higgsfield AI y las añade al calendario.
 * Uso: npx tsx src/higgsfield/run-higgsfield.ts [--prompt-id lifestyle_morning_habits]
 *
 * Si HIGGSFIELD_API_KEY no está configurada, genera una imagen placeholder
 * de muestra con los metadatos correctos para el calendario.
 */
import * as fs from 'fs';
import * as path from 'path';
import { loadEnv } from '../utils/env-loader';
import { createLogger } from '../utils/logger';
import { generateHiggsfieldImage, QYRO_HIGGSFIELD_PROMPTS } from './index';
import { generatePlaceholder } from './placeholder';
import type { ContentCalendar, ScheduledPost } from '../calendar/index';

loadEnv();
const log = createLogger('higgsfield');

const CALENDAR_PATH = path.join(process.cwd(), 'output', 'calendar', 'calendar.json');

function loadCalendar(): ContentCalendar {
  if (!fs.existsSync(CALENDAR_PATH)) {
    throw new Error('calendar.json not found. Run: npm run calendar');
  }
  return JSON.parse(fs.readFileSync(CALENDAR_PATH, 'utf-8')) as ContentCalendar;
}

function saveCalendar(cal: ContentCalendar): void {
  fs.writeFileSync(CALENDAR_PATH, JSON.stringify(cal, null, 2));
}

function nextPostId(cal: ContentCalendar): string {
  const maxId = cal.posts
    .map(p => parseInt(p.id.replace('post_', ''), 10))
    .filter(n => !isNaN(n))
    .reduce((m, n) => Math.max(m, n), 0);
  return `post_${String(maxId + 1).padStart(3, '0')}`;
}

function scheduleDate(cal: ContentCalendar): { date: string; time: string } {
  // Append after the last post in the calendar
  const lastDate = cal.posts
    .map(p => p.date)
    .sort()
    .pop() ?? cal.end_date;

  // Add 1 day after the last post
  const d = new Date(lastDate);
  d.setDate(d.getDate() + 1);
  return { date: d.toISOString().split('T')[0]!, time: '10:00' };
}

async function main(): Promise<void> {
  log.info('═══ QYRO Higgsfield Image Generator ═══');

  const args     = process.argv.slice(2);
  const promptId = args[args.indexOf('--prompt-id') + 1] ?? 'lifestyle_morning_habits';

  const promptDef = QYRO_HIGGSFIELD_PROMPTS.find(p => p.id === promptId);
  if (!promptDef) {
    const ids = QYRO_HIGGSFIELD_PROMPTS.map(p => p.id).join(', ');
    throw new Error(`Unknown prompt-id "${promptId}". Available: ${ids}`);
  }

  log.info(`Prompt: ${promptDef.title}`);

  const apiKey     = process.env['HIGGSFIELD_API_KEY'];
  const hasApiKey  = !!apiKey;
  const generatedFiles: Array<{ suffix: string; file_path: string; width: number; height: number }> = [];

  for (const fmt of promptDef.formats) {
    const filename = `higgsfield_${promptDef.id}_${fmt.suffix}.png`;

    if (hasApiKey) {
      log.info(`Generating via Higgsfield API — ${fmt.width}×${fmt.height}`);
      const result = await generateHiggsfieldImage(
        {
          prompt:          promptDef.prompt,
          negative_prompt: promptDef.negative_prompt,
          width:           fmt.width,
          height:          fmt.height,
          style:           'photorealistic',
        },
        filename,
        apiKey,
      );
      generatedFiles.push({ suffix: fmt.suffix, file_path: result.file_path, width: fmt.width, height: fmt.height });
    } else {
      log.warn('HIGGSFIELD_API_KEY not set — generating placeholder image');
      const file_path = await generatePlaceholder({
        promptTitle: promptDef.title,
        promptText:  promptDef.prompt,
        width:       fmt.width,
        height:      fmt.height,
        filename,
      });
      generatedFiles.push({ suffix: fmt.suffix, file_path, width: fmt.width, height: fmt.height });
    }
  }

  // ── Add to calendar ──────────────────────────────────────────────────────────
  log.info('Adding Higgsfield image to publication calendar...');

  const cal             = loadCalendar();
  const { date, time }  = scheduleDate(cal);

  const igFeedFile = generatedFiles.find(f => f.suffix.startsWith('instagram_feed'));
  const metaFile   = generatedFiles.find(f => f.suffix.startsWith('meta_ads'));

  const newPosts: ScheduledPost[] = [];

  if (igFeedFile) {
    newPosts.push({
      id:         nextPostId(cal),
      date,
      time,
      platform:   'instagram_feed',
      type:       'image',
      media_path: igFeedFile.file_path,
      caption:    `La imagen que tu día necesita ver.\n\nCada mañana es una nueva oportunidad para elegir quién quieres ser. QYRO está ahí desde el primer segundo. 💙\n\n¿Cuál es tu hábito #1 de esta semana?`,
      hashtags:   ['#QYRO', '#HiggsfieldAI', '#LifestylePhotography', '#HábitosSaludables', '#MejorVersión', '#IACreativa', '#ContentAI', '#DesarrolloPersonal'],
      hook:       'La imagen que tu día necesita ver.',
      cta:        'Descarga QYRO gratis',
      flow:       `higgsfield_${promptDef.id}`,
      status:     'scheduled',
    });
  }

  if (metaFile) {
    const metaPostId = nextPostId({ ...cal, posts: [...cal.posts, ...newPosts] });
    newPosts.push({
      id:         metaPostId,
      date,
      time:       '12:00',
      platform:   'facebook',
      type:       'image',
      media_path: metaFile.file_path,
      caption:    `Construye tus mejores hábitos con QYRO — la app de bienestar con IA que se adapta a tu vida real.\n\n✨ Imagen generada con Higgsfield AI\n\n#QYRO #HábitosSaludables #InteligenciaArtificial`,
      hashtags:   ['#QYRO', '#HábitosSaludables', '#InteligenciaArtificial'],
      flow:       `higgsfield_${promptDef.id}`,
      status:     'scheduled',
    });
  }

  cal.posts.push(...newPosts);
  cal.end_date = date > cal.end_date ? date : cal.end_date;

  // Update stats
  for (const p of newPosts) {
    cal.stats.total = (cal.stats.total ?? 0) + 1;
    cal.stats.by_platform[p.platform] = (cal.stats.by_platform[p.platform] ?? 0) + 1;
  }

  saveCalendar(cal);

  log.success(`\n✓ ${newPosts.length} post(s) added to calendar`);
  for (const p of newPosts) {
    log.info(`  → ${p.id} | ${p.platform} | ${p.date} ${p.time}`);
  }

  log.success(`\nFiles generated:`);
  for (const f of generatedFiles) {
    log.info(`  → ${f.file_path}`);
  }
}

main().catch(e => { log.error(e.message); process.exit(1); });
