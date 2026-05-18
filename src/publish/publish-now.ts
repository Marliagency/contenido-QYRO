/**
 * Publica manualmente todos los posts de HOY (o un día específico).
 * Uso: npm run publish:now [-- --date 2025-06-01]
 */
import * as fs from 'fs';
import * as path from 'path';
import { loadEnv, requireEnv } from '../utils/env-loader';
import { createLogger } from '../utils/logger';
import { publishToInstagram } from './instagram';
import { publishToFacebook }  from './facebook';
import type { ContentCalendar } from '../calendar/index';

loadEnv();
const log = createLogger('publish-now');

const CALENDAR_PATH = path.join(process.cwd(), 'output', 'calendar', 'calendar.json');

function loadCalendar(): ContentCalendar {
  return JSON.parse(fs.readFileSync(CALENDAR_PATH, 'utf-8')) as ContentCalendar;
}

function saveCalendar(cal: ContentCalendar): void {
  fs.writeFileSync(CALENDAR_PATH, JSON.stringify(cal, null, 2));
}

async function main(): Promise<void> {
  const args    = process.argv.slice(2);
  const dateArg = args[args.indexOf('--date') + 1];
  const target  = dateArg ?? new Date().toISOString().split('T')[0]!;

  const cal   = loadCalendar();
  const posts = cal.posts.filter(p => p.date === target && p.status === 'scheduled');

  if (!posts.length) {
    log.info(`No scheduled posts for ${target}`);
    return;
  }

  log.info(`Publishing ${posts.length} posts for ${target}...`);

  const igCreds = {
    accessToken:  requireEnv('META_ACCESS_TOKEN'),
    igBusinessId: requireEnv('IG_BUSINESS_ID'),
  };
  const fbCreds = {
    accessToken: requireEnv('META_ACCESS_TOKEN'),
    pageId:      requireEnv('FB_PAGE_ID'),
  };

  for (const post of posts) {
    try {
      let postId: string;
      if (['instagram_feed','instagram_reels','instagram_stories'].includes(post.platform)) {
        postId = await publishToInstagram(post, igCreds);
      } else if (post.platform === 'facebook') {
        postId = await publishToFacebook(post, fbCreds);
      } else {
        log.warn(`${post.platform} not supported yet — skipping ${post.id}`);
        continue;
      }
      const idx = cal.posts.findIndex(p => p.id === post.id);
      cal.posts[idx]!.status       = 'published';
      cal.posts[idx]!.published_at = new Date().toISOString();
      cal.posts[idx]!.post_id      = postId;
      saveCalendar(cal);
      log.success(`✓ ${post.id} [${post.platform}] → ${postId}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log.error(`✗ ${post.id} [${post.platform}]: ${msg}`);
      const idx = cal.posts.findIndex(p => p.id === post.id);
      cal.posts[idx]!.status = 'failed';
      saveCalendar(cal);
    }
  }

  const updated = loadCalendar();
  const ok      = updated.posts.filter(p => p.date === target && p.status === 'published').length;
  log.success(`Done — ${ok}/${posts.length} published for ${target}`);
}

main().catch(e => { log.error(e.message); process.exit(1); });
