/**
 * Generador de calendario de contenido QYRO — 4 semanas, todas las plataformas.
 * Lee los assets existentes y crea un schedule JSON + HTML visual.
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';

const log      = createLogger('calendar');
const CWD      = process.cwd();
const EDIT_DIR = path.join(CWD, 'output', 'videos', 'edited');
const IMG_DIR  = path.join(CWD, 'output', 'images');
const COPY_DIR = path.join(CWD, 'output', 'copy');
const OUT_DIR  = path.join(CWD, 'output', 'calendar');

export type Platform = 'instagram_feed' | 'instagram_reels' | 'instagram_stories' | 'facebook' | 'tiktok';
export type ContentType = 'video' | 'image' | 'story' | 'reel';

export interface ScheduledPost {
  id:           string;
  date:         string;       // ISO date YYYY-MM-DD
  time:         string;       // HH:MM
  platform:     Platform;
  type:         ContentType;
  media_path:   string;
  caption:      string;
  hashtags:     string[];
  hook?:        string;
  cta?:         string;
  flow:         string;
  status:       'scheduled' | 'published' | 'failed';
  published_at?: string;
  post_id?:     string;
}

export interface ContentCalendar {
  generated_at: string;
  brand:        string;
  start_date:   string;
  end_date:     string;
  posts:        ScheduledPost[];
  stats: {
    total:    number;
    by_platform: Record<string, number>;
    by_week:  Record<string, number>;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function fmt(date: Date): string {
  return date.toISOString().split('T')[0]!;
}

function loadCopy(flowId: string): Record<string, unknown> {
  const p = path.join(COPY_DIR, `${flowId}.json`);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf-8')) : {};
}

function hashtags(copy: Record<string, unknown>, platform: string): string[] {
  const pc = copy['platform_copy'] as Record<string, Record<string, unknown>>;
  const h = pc?.[platform]?.['hashtags'] as string[] | undefined;
  return h ?? ['#QYRO', '#HábitosSaludables', '#DesarrolloPersonal'];
}

// ─── Calendar generator ───────────────────────────────────────────────────────

export function generateCalendar(startDateStr?: string): ContentCalendar {
  const start = startDateStr ? new Date(startDateStr) : (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1); // Tomorrow
    return d;
  })();

  const posts: ScheduledPost[] = [];
  let id = 1;

  const mkId = () => `post_${String(id++).padStart(3, '0')}`;

  const onboarding = loadCopy('onboarding');
  const dashboard  = loadCopy('dashboard');
  const aiAction   = loadCopy('ai-action');

  const pc = (c: Record<string, unknown>, p: string) =>
    (c['platform_copy'] as Record<string, Record<string, unknown>>)?.[p] ?? {};

  // ── SEMANA 1: Onboarding — Presentación de QYRO ──────────────────────────

  // Día 1 — Lunes: TikTok + IG Reels (video onboarding 15s)
  posts.push({
    id: mkId(), date: fmt(start), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'onboarding_9x16_15s.mp4'),
    caption: `${pc(onboarding,'tiktok')['hook'] as string}\n\n${pc(onboarding,'tiktok')['caption'] as string}`,
    hashtags: hashtags(onboarding, 'tiktok'),
    hook: pc(onboarding,'tiktok')['hook'] as string,
    cta: pc(onboarding,'tiktok')['cta'] as string,
    flow: 'onboarding', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(start), time: '11:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'onboarding_9x16_15s.mp4'),
    caption: pc(onboarding,'instagram_reels')['caption'] as string,
    hashtags: hashtags(onboarding, 'instagram_reels'),
    flow: 'onboarding', status: 'scheduled',
  });

  // Día 1 — Stories IG
  posts.push({
    id: mkId(), date: fmt(start), time: '18:00',
    platform: 'instagram_stories', type: 'story',
    media_path: path.join(IMG_DIR, 'feature_highlight_v1_instagram_stories_1080x1920.png'),
    caption: '¿Ya conoces QYRO? 👆 Desliza',
    hashtags: [], flow: 'onboarding', status: 'scheduled',
  });

  // Día 2 — Martes: IG Feed + Facebook (imagen)
  const d2 = addDays(start, 1);
  posts.push({
    id: mkId(), date: fmt(d2), time: '10:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'feature_highlight_v1_instagram_feed_1080x1080.png'),
    caption: pc(onboarding,'instagram_feed')['caption'] as string,
    hashtags: (pc(onboarding,'instagram_feed')['first_comment_hashtags'] as string[]) ?? [],
    flow: 'onboarding', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(d2), time: '12:00',
    platform: 'facebook', type: 'image',
    media_path: path.join(IMG_DIR, 'feature_highlight_v1_meta_ads_1200x628.png'),
    caption: `${pc(onboarding,'instagram_feed')['caption'] as string}\n\n#QYRO #HábitosSaludables`,
    hashtags: ['#QYRO', '#HábitosSaludables'],
    flow: 'onboarding', status: 'scheduled',
  });

  // Día 3 — Miércoles: TikTok 30s
  const d3 = addDays(start, 2);
  posts.push({
    id: mkId(), date: fmt(d3), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'onboarding_9x16_30s.mp4'),
    caption: `${pc(onboarding,'tiktok')['hook'] as string}\n\n${pc(onboarding,'tiktok')['caption'] as string}`,
    hashtags: hashtags(onboarding, 'tiktok'),
    hook: pc(onboarding,'tiktok')['hook'] as string,
    flow: 'onboarding', status: 'scheduled',
  });

  // Día 4 — Jueves: Quote card
  const d4 = addDays(start, 3);
  posts.push({
    id: mkId(), date: fmt(d4), time: '11:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'quote_card_v1_instagram_feed_1080x1080.png'),
    caption: 'El primer paso no tiene que ser perfecto. Solo tiene que existir. 💙\n\n¿Cuál es tu hábito #1 para esta semana?',
    hashtags: ['#QYRO', '#Motivación', '#HábitosSaludables', '#MindSet'],
    flow: 'onboarding', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(d4), time: '18:00',
    platform: 'instagram_stories', type: 'story',
    media_path: path.join(IMG_DIR, 'feature_highlight_v2_instagram_stories_1080x1920.png'),
    caption: pc(onboarding,'instagram_reels')['stories_poll'] as string,
    hashtags: [], flow: 'onboarding', status: 'scheduled',
  });

  // Día 5 — Viernes: Reels + Facebook video
  const d5 = addDays(start, 4);
  posts.push({
    id: mkId(), date: fmt(d5), time: '09:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'onboarding_9x16_30s.mp4'),
    caption: pc(onboarding,'instagram_reels')['caption'] as string,
    hashtags: hashtags(onboarding, 'instagram_reels'),
    flow: 'onboarding', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(d5), time: '17:00',
    platform: 'facebook', type: 'video',
    media_path: path.join(EDIT_DIR, 'onboarding_16x9_15s.mp4'),
    caption: `🚀 Presentamos QYRO — tu compañero de hábitos con IA.\n\n${pc(onboarding,'instagram_feed')['caption'] as string}`,
    hashtags: ['#QYRO', '#HábitosSaludables', '#InteligenciaArtificial'],
    flow: 'onboarding', status: 'scheduled',
  });

  // ── SEMANA 2: Dashboard — Progreso y constancia ───────────────────────────

  const w2 = addDays(start, 7);

  posts.push({
    id: mkId(), date: fmt(w2), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'dashboard_9x16_15s.mp4'),
    caption: `${pc(dashboard,'tiktok')['hook'] as string}\n\n${pc(dashboard,'tiktok')['caption'] as string}`,
    hashtags: hashtags(dashboard, 'tiktok'),
    hook: pc(dashboard,'tiktok')['hook'] as string,
    cta: pc(dashboard,'tiktok')['cta'] as string,
    flow: 'dashboard', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w2), time: '11:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'dashboard_9x16_15s.mp4'),
    caption: pc(dashboard,'instagram_reels')['caption'] as string,
    hashtags: hashtags(dashboard, 'instagram_reels'),
    flow: 'dashboard', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w2), time: '19:00',
    platform: 'instagram_stories', type: 'story',
    media_path: path.join(IMG_DIR, 'streak_card_v1_instagram_stories_1080x1920.png'),
    caption: pc(dashboard,'instagram_reels')['stories_poll'] as string,
    hashtags: [], flow: 'dashboard', status: 'scheduled',
  });

  const w2d2 = addDays(w2, 1);
  posts.push({
    id: mkId(), date: fmt(w2d2), time: '10:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'streak_card_v1_instagram_feed_1080x1080.png'),
    caption: pc(dashboard,'instagram_feed')['caption'] as string,
    hashtags: (pc(dashboard,'instagram_feed')['first_comment_hashtags'] as string[]) ?? [],
    flow: 'dashboard', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w2d2), time: '12:00',
    platform: 'facebook', type: 'image',
    media_path: path.join(IMG_DIR, 'streak_card_v1_meta_ads_1200x628.png'),
    caption: `La constancia es el secreto. 🔥\n\n${pc(dashboard,'instagram_feed')['caption'] as string}`,
    hashtags: ['#QYRO', '#Constancia', '#RachaActiva'],
    flow: 'dashboard', status: 'scheduled',
  });

  const w2d3 = addDays(w2, 2);
  posts.push({
    id: mkId(), date: fmt(w2d3), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'dashboard_9x16_30s.mp4'),
    caption: `${pc(dashboard,'tiktok')['hook'] as string}\n\n${pc(dashboard,'tiktok')['caption'] as string}`,
    hashtags: hashtags(dashboard, 'tiktok'),
    flow: 'dashboard', status: 'scheduled',
  });

  const w2d4 = addDays(w2, 3);
  posts.push({
    id: mkId(), date: fmt(w2d4), time: '11:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'social_proof_v1_instagram_feed_1080x1080.png'),
    caption: '¿Cuántos días llevas con tu racha activa? Comparte tu número en los comentarios 👇',
    hashtags: ['#QYRO', '#RachaActiva', '#Constancia', '#HábitosDiarios'],
    flow: 'dashboard', status: 'scheduled',
  });

  const w2d5 = addDays(w2, 4);
  posts.push({
    id: mkId(), date: fmt(w2d5), time: '09:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'dashboard_9x16_30s.mp4'),
    caption: pc(dashboard,'instagram_reels')['caption'] as string,
    hashtags: hashtags(dashboard, 'instagram_reels'),
    flow: 'dashboard', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w2d5), time: '17:00',
    platform: 'facebook', type: 'video',
    media_path: path.join(EDIT_DIR, 'dashboard_16x9_15s.mp4'),
    caption: pc(dashboard,'instagram_feed')['caption'] as string,
    hashtags: ['#QYRO', '#Progreso', '#HábitosSaludables'],
    flow: 'dashboard', status: 'scheduled',
  });

  // ── SEMANA 3: AI Action — Inteligencia personalizada ─────────────────────

  const w3 = addDays(start, 14);

  posts.push({
    id: mkId(), date: fmt(w3), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'ai-action_9x16_15s.mp4'),
    caption: `${pc(aiAction,'tiktok')['hook'] as string}\n\n${pc(aiAction,'tiktok')['caption'] as string}`,
    hashtags: hashtags(aiAction, 'tiktok'),
    hook: pc(aiAction,'tiktok')['hook'] as string,
    cta: pc(aiAction,'tiktok')['cta'] as string,
    flow: 'ai-action', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w3), time: '11:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'ai-action_9x16_15s.mp4'),
    caption: pc(aiAction,'instagram_reels')['caption'] as string,
    hashtags: hashtags(aiAction, 'instagram_reels'),
    flow: 'ai-action', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w3), time: '19:00',
    platform: 'instagram_stories', type: 'story',
    media_path: path.join(IMG_DIR, 'feature_highlight_v3_instagram_stories_1080x1920.png'),
    caption: pc(aiAction,'instagram_reels')['stories_poll'] as string,
    hashtags: [], flow: 'ai-action', status: 'scheduled',
  });

  const w3d2 = addDays(w3, 1);
  posts.push({
    id: mkId(), date: fmt(w3d2), time: '10:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'feature_highlight_v3_instagram_feed_1080x1080.png'),
    caption: pc(aiAction,'instagram_feed')['caption'] as string,
    hashtags: (pc(aiAction,'instagram_feed')['first_comment_hashtags'] as string[]) ?? [],
    flow: 'ai-action', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w3d2), time: '12:00',
    platform: 'facebook', type: 'image',
    media_path: path.join(IMG_DIR, 'feature_highlight_v3_meta_ads_1200x628.png'),
    caption: pc(aiAction,'instagram_feed')['caption'] as string,
    hashtags: ['#QYRO', '#InteligenciaArtificial', '#IAPersonal'],
    flow: 'ai-action', status: 'scheduled',
  });

  const w3d3 = addDays(w3, 2);
  posts.push({
    id: mkId(), date: fmt(w3d3), time: '09:00',
    platform: 'tiktok', type: 'video',
    media_path: path.join(EDIT_DIR, 'ai-action_9x16_30s.mp4'),
    caption: `${pc(aiAction,'tiktok')['hook'] as string}\n\n${pc(aiAction,'tiktok')['caption'] as string}`,
    hashtags: hashtags(aiAction, 'tiktok'),
    flow: 'ai-action', status: 'scheduled',
  });

  const w3d4 = addDays(w3, 3);
  posts.push({
    id: mkId(), date: fmt(w3d4), time: '11:00',
    platform: 'instagram_feed', type: 'image',
    media_path: path.join(IMG_DIR, 'quote_card_v3_instagram_feed_1080x1080.png'),
    caption: 'La IA de QYRO no te da consejos genéricos. Te da LOS TUYOS. 🧠✨\n\n¿Confiarías en una IA para mejorar tus hábitos?',
    hashtags: ['#QYRO', '#IAPersonal', '#InteligenciaArtificial', '#HábitosSaludables'],
    flow: 'ai-action', status: 'scheduled',
  });

  const w3d5 = addDays(w3, 4);
  posts.push({
    id: mkId(), date: fmt(w3d5), time: '09:00',
    platform: 'instagram_reels', type: 'reel',
    media_path: path.join(EDIT_DIR, 'ai-action_9x16_30s.mp4'),
    caption: pc(aiAction,'instagram_reels')['caption'] as string,
    hashtags: hashtags(aiAction, 'instagram_reels'),
    flow: 'ai-action', status: 'scheduled',
  });
  posts.push({
    id: mkId(), date: fmt(w3d5), time: '17:00',
    platform: 'facebook', type: 'video',
    media_path: path.join(EDIT_DIR, 'ai-action_16x9_15s.mp4'),
    caption: pc(aiAction,'instagram_feed')['caption'] as string,
    hashtags: ['#QYRO', '#InteligenciaArtificial', '#HábitosSaludables'],
    flow: 'ai-action', status: 'scheduled',
  });

  // ── SEMANA 4: Mix engagement + cierre ────────────────────────────────────

  const w4 = addDays(start, 21);

  const mixPosts = [
    { day: 0, pl: 'tiktok' as Platform,            media: 'onboarding_9x16_15s.mp4',   isVideo: true,  caption: `🔥 ¿Ya descargaste QYRO? Enlace en bio.\n\n${pc(onboarding,'tiktok')['caption'] as string}`, ht: hashtags(onboarding,'tiktok') },
    { day: 1, pl: 'instagram_feed' as Platform,    media: 'social_proof_v2_instagram_feed_1080x1080.png', isVideo: false, caption: '4 semanas de contenido QYRO. Un solo objetivo: ayudarte a ser tu mejor versión. 💙', ht: ['#QYRO','#4Semanas','#HábitosSaludables'] },
    { day: 1, pl: 'facebook' as Platform,          media: 'feature_highlight_v5_meta_ads_1200x628.png', isVideo: false, caption: 'Descarga QYRO gratis y empieza tu mejor versión hoy. 💙', ht: ['#QYRO','#HábitosSaludables'] },
    { day: 2, pl: 'tiktok' as Platform,            media: 'dashboard_9x16_15s.mp4',    isVideo: true,  caption: `${pc(dashboard,'tiktok')['hook'] as string}\n\n${pc(dashboard,'tiktok')['caption'] as string}`, ht: hashtags(dashboard,'tiktok') },
    { day: 2, pl: 'instagram_stories' as Platform, media: 'streak_card_v2_instagram_stories_1080x1920.png', isVideo: false, caption: '¿Cuál es tu hábito favorito en QYRO?', ht: [] },
    { day: 3, pl: 'instagram_reels' as Platform,   media: 'ai-action_9x16_15s.mp4',   isVideo: true,  caption: pc(aiAction,'instagram_reels')['caption'] as string, ht: hashtags(aiAction,'instagram_reels') },
    { day: 4, pl: 'instagram_feed' as Platform,    media: 'quote_card_v5_instagram_feed_1080x1080.png', isVideo: false, caption: 'Gracias por 4 semanas increíbles. La mejor versión de ti empieza con un hábito. 💙 #QYRO', ht: ['#QYRO','#GraciasComundad','#HábitosSaludables'] },
    { day: 4, pl: 'tiktok' as Platform,            media: 'ai-action_9x16_30s.mp4',   isVideo: true,  caption: `${pc(aiAction,'tiktok')['hook'] as string}\n\n${pc(aiAction,'tiktok')['caption'] as string}`, ht: hashtags(aiAction,'tiktok') },
  ];

  for (const mp of mixPosts) {
    const mediaPath = mp.isVideo
      ? path.join(EDIT_DIR, mp.media)
      : path.join(IMG_DIR, mp.media);
    posts.push({
      id: mkId(),
      date: fmt(addDays(w4, mp.day)),
      time: mp.day % 2 === 0 ? '09:00' : '11:00',
      platform: mp.pl,
      type: mp.isVideo ? (mp.pl === 'instagram_reels' ? 'reel' : mp.pl === 'instagram_stories' ? 'story' : 'video') : (mp.pl === 'instagram_stories' ? 'story' : 'image'),
      media_path: mediaPath,
      caption: mp.caption,
      hashtags: mp.ht,
      flow: 'mix',
      status: 'scheduled',
    });
  }

  // ── Stats ─────────────────────────────────────────────────────────────────

  const byPlatform: Record<string, number> = {};
  const byWeek: Record<string, number>     = {};

  for (const p of posts) {
    byPlatform[p.platform] = (byPlatform[p.platform] ?? 0) + 1;
    const wk = `Semana ${Math.ceil((new Date(p.date).getTime() - start.getTime()) / (7 * 86400000) + 0.01)}`;
    byWeek[wk] = (byWeek[wk] ?? 0) + 1;
  }

  const endDate = posts.reduce((max, p) => p.date > max ? p.date : max, posts[0]!.date);

  return {
    generated_at: new Date().toISOString(),
    brand:        'QYRO',
    start_date:   fmt(start),
    end_date:     endDate,
    posts:        posts.sort((a, b) => `${a.date}${a.time}` > `${b.date}${b.time}` ? 1 : -1),
    stats: { total: posts.length, by_platform: byPlatform, by_week: byWeek },
  };
}

export function saveCalendar(cal: ContentCalendar): string {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const p = path.join(OUT_DIR, 'calendar.json');
  fs.writeFileSync(p, JSON.stringify(cal, null, 2));
  log.success(`Calendar saved → ${p}`);
  return p;
}
