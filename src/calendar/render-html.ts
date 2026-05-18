import type { ContentCalendar, ScheduledPost } from './index';

const PLATFORM_COLOR: Record<string, string> = {
  tiktok:              '#010101',
  instagram_feed:      '#E1306C',
  instagram_reels:     '#833AB4',
  instagram_stories:   '#F77737',
  facebook:            '#1877F2',
};

const PLATFORM_LABEL: Record<string, string> = {
  tiktok:              'TikTok',
  instagram_feed:      'IG Feed',
  instagram_reels:     'IG Reels',
  instagram_stories:   'Stories',
  facebook:            'Facebook',
};

const FLOW_EMOJI: Record<string, string> = {
  onboarding: '🚀',
  dashboard:  '📊',
  'ai-action':'🧠',
  mix:        '🎯',
};

function postCard(p: ScheduledPost): string {
  const color = PLATFORM_COLOR[p.platform] ?? '#666';
  const label = PLATFORM_LABEL[p.platform] ?? p.platform;
  const emoji = FLOW_EMOJI[p.flow] ?? '';
  const media = p.media_path.split('/').pop()!;
  const cap   = p.caption.slice(0, 90) + (p.caption.length > 90 ? '…' : '');

  return `
    <div class="post-card" style="border-left: 4px solid ${color}">
      <div class="post-header">
        <span class="platform-badge" style="background:${color}">${label}</span>
        <span class="post-time">${p.time}</span>
        <span class="post-status ${p.status}">${p.status === 'published' ? '✓' : p.status === 'failed' ? '✗' : '⏰'}</span>
      </div>
      <div class="post-flow">${emoji} ${p.flow} · ${p.type}</div>
      <div class="post-media">📎 ${media}</div>
      <div class="post-caption">${cap}</div>
      ${p.hashtags.length ? `<div class="post-tags">${p.hashtags.slice(0,4).join(' ')}</div>` : ''}
    </div>`;
}

export function renderCalendarHtml(cal: ContentCalendar): string {
  // Group posts by date
  const byDate: Record<string, ScheduledPost[]> = {};
  for (const p of cal.posts) {
    (byDate[p.date] ??= []).push(p);
  }

  const weeks: Record<string, string[]> = {};
  const startMs = new Date(cal.start_date).getTime();

  for (const [date, posts] of Object.entries(byDate).sort()) {
    const dayN = Math.floor((new Date(date).getTime() - startMs) / 86400000);
    const wk   = `Semana ${Math.floor(dayN / 7) + 1}`;
    const dayLabel = new Date(date + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    const dayBlock = `
      <div class="day-block">
        <div class="day-header">${dayLabel}</div>
        <div class="day-posts">${posts.map(postCard).join('')}</div>
      </div>`;

    (weeks[wk] ??= []).push(dayBlock);
  }

  const weekSections = Object.entries(weeks).map(([wk, days]) => `
    <section class="week-section">
      <h2 class="week-title">${wk} <span class="week-count">${days.length} días · ${cal.stats.by_week[wk] ?? 0} posts</span></h2>
      <div class="week-days">${days.join('')}</div>
    </section>`).join('');

  const statsRow = Object.entries(cal.stats.by_platform)
    .sort((a,b) => b[1]-a[1])
    .map(([pl, n]) => `<div class="stat-chip" style="border-color:${PLATFORM_COLOR[pl] ?? '#666'}">${PLATFORM_LABEL[pl] ?? pl}: <strong>${n}</strong></div>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>QYRO — Calendario de Contenido</title>
<style>
  :root {
    --blue:   #29A8E0;
    --purple: #7B4FBF;
    --dark:   #0A0A0F;
    --card:   #13131A;
    --border: #1E1E2E;
    --text:   #F5F5F7;
    --muted:  #888;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--dark); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; padding: 24px; }
  header { text-align: center; padding: 40px 0 32px; border-bottom: 1px solid var(--border); margin-bottom: 32px; }
  header h1 { font-size: 2rem; background: linear-gradient(135deg, var(--blue), var(--purple)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
  header p { color: var(--muted); margin-top: 8px; }
  .stats-bar { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-bottom: 40px; }
  .stat-chip { padding: 6px 14px; border-radius: 20px; border: 1.5px solid; font-size: 0.85rem; color: var(--text); }
  .total-chip { padding: 8px 20px; border-radius: 20px; background: linear-gradient(135deg, var(--blue), var(--purple)); font-weight: 700; font-size: 1rem; }
  .week-section { margin-bottom: 48px; }
  .week-title { font-size: 1.3rem; color: var(--blue); border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 20px; }
  .week-count { font-size: 0.85rem; color: var(--muted); font-weight: 400; margin-left: 10px; }
  .week-days { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
  .day-block { background: var(--card); border-radius: 12px; padding: 16px; border: 1px solid var(--border); }
  .day-header { font-weight: 600; font-size: 0.9rem; color: var(--blue); margin-bottom: 12px; text-transform: capitalize; }
  .day-posts { display: flex; flex-direction: column; gap: 10px; }
  .post-card { background: var(--dark); border-radius: 8px; padding: 12px; border: 1px solid var(--border); }
  .post-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .platform-badge { padding: 2px 8px; border-radius: 4px; font-size: 0.72rem; font-weight: 700; color: white; }
  .post-time { font-size: 0.8rem; color: var(--muted); margin-left: auto; }
  .post-status { font-size: 0.85rem; }
  .post-status.published { color: #22c55e; }
  .post-status.failed    { color: #ef4444; }
  .post-status.scheduled { color: var(--muted); }
  .post-flow  { font-size: 0.78rem; color: var(--muted); margin-bottom: 4px; }
  .post-media { font-size: 0.78rem; color: var(--purple); margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .post-caption { font-size: 0.82rem; color: #ccc; line-height: 1.4; margin-bottom: 4px; }
  .post-tags { font-size: 0.75rem; color: var(--blue); opacity: 0.8; }
  footer { text-align: center; padding: 32px 0; color: var(--muted); font-size: 0.85rem; border-top: 1px solid var(--border); margin-top: 40px; }
  @media (max-width: 600px) { .week-days { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<header>
  <h1>QYRO — Calendario de Contenido</h1>
  <p>${cal.start_date} → ${cal.end_date} &nbsp;·&nbsp; Generado ${new Date(cal.generated_at).toLocaleDateString('es-ES')}</p>
</header>

<div class="stats-bar">
  <div class="total-chip">📅 ${cal.stats.total} publicaciones totales</div>
  ${statsRow}
</div>

${weekSections}

<footer>
  QYRO Content System · ${cal.stats.total} posts · 4 semanas · 5 plataformas
</footer>
</body>
</html>`;
}
