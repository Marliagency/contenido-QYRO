/**
 * Scheduler automático — lee calendar.json y publica los posts en su hora.
 * Ejecutar con: npx tsx src/publish/scheduler.ts
 * Corre continuamente, revisando cada minuto qué posts deben publicarse ahora.
 */
import * as fs from 'fs';
import * as path from 'path';
import { loadEnv, requireEnv } from '../utils/env-loader';
import { createLogger } from '../utils/logger';
import { publishToInstagram } from './instagram';
import { publishToFacebook }  from './facebook';
import type { ContentCalendar, ScheduledPost } from '../calendar/index';

loadEnv();
const log          = createLogger('scheduler');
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

function nowStr(): { date: string; time: string } {
  const now = new Date();
  const date = now.toISOString().split('T')[0]!;
  const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  return { date, time };
}

function isDue(post: ScheduledPost): boolean {
  const { date, time } = nowStr();
  return post.date === date && post.time === time && post.status === 'scheduled';
}

async function publishPost(
  post:  ScheduledPost,
  cal:   ContentCalendar
): Promise<void> {
  const igCreds = {
    accessToken:  requireEnv('META_ACCESS_TOKEN'),
    igBusinessId: requireEnv('IG_BUSINESS_ID'),
  };
  const fbCreds = {
    accessToken: requireEnv('META_ACCESS_TOKEN'),
    pageId:      requireEnv('FB_PAGE_ID'),
  };

  try {
    let postId: string;

    if (post.platform === 'instagram_feed' || post.platform === 'instagram_reels' || post.platform === 'instagram_stories') {
      postId = await publishToInstagram(post, igCreds);
    } else if (post.platform === 'facebook') {
      postId = await publishToFacebook(post, fbCreds);
    } else {
      log.warn(`Platform ${post.platform} not yet supported — skipping`);
      return;
    }

    // Update calendar status
    const idx = cal.posts.findIndex(p => p.id === post.id);
    if (idx !== -1) {
      cal.posts[idx]!.status       = 'published';
      cal.posts[idx]!.published_at = new Date().toISOString();
      cal.posts[idx]!.post_id      = postId;
      saveCalendar(cal);
    }

    log.success(`✓ ${post.id} published on ${post.platform} — ${postId}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(`✗ ${post.id} failed on ${post.platform}: ${msg}`);

    const idx = cal.posts.findIndex(p => p.id === post.id);
    if (idx !== -1) {
      cal.posts[idx]!.status = 'failed';
      saveCalendar(cal);
    }
  }
}

async function tick(): Promise<void> {
  const cal   = loadCalendar();
  const due   = cal.posts.filter(isDue);

  if (due.length === 0) return;

  log.info(`${due.length} post(s) due — publishing...`);
  for (const post of due) {
    await publishPost(post, cal);
  }
}

async function run(): Promise<void> {
  log.info('═══ QYRO Scheduler started ═══');
  log.info(`Calendar: ${CALENDAR_PATH}`);

  const cal = loadCalendar();
  const pending = cal.posts.filter(p => p.status === 'scheduled').length;
  log.info(`${pending} posts scheduled across ${Object.keys(cal.stats.by_platform).join(', ')}`);
  log.info('Checking every minute...\n');

  // Run immediately once, then every 60s
  await tick();
  setInterval(tick, 60_000);
}

run().catch(e => { log.error(e.message); process.exit(1); });
