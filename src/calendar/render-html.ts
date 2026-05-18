import * as fs   from 'fs';
import * as path from 'path';
import type { ContentCalendar, ScheduledPost } from './index';

const PLATFORM_COLOR: Record<string, string> = {
  tiktok:             '#010101',
  instagram_feed:     '#E1306C',
  instagram_reels:    '#833AB4',
  instagram_stories:  '#F77737',
  facebook:           '#1877F2',
};
const PLATFORM_LABEL: Record<string, string> = {
  tiktok:             'TikTok',
  instagram_feed:     'IG Feed',
  instagram_reels:    'IG Reels',
  instagram_stories:  'Stories',
  facebook:           'Facebook',
};
const FLOW_EMOJI: Record<string, string> = {
  onboarding: '🚀', dashboard: '📊', 'ai-action': '🧠', mix: '🎯',
};

// ─── Embed images as base64; videos use absolute path ────────────────────────

function mediaToSrc(mediaPath: string): { src: string; isVideo: boolean } {
  const isVideo = mediaPath.endsWith('.mp4');
  if (isVideo) {
    return { src: `file://${mediaPath}`, isVideo: true };
  }
  if (fs.existsSync(mediaPath)) {
    const ext  = path.extname(mediaPath).slice(1).replace('jpg', 'jpeg');
    const data = fs.readFileSync(mediaPath).toString('base64');
    return { src: `data:image/${ext};base64,${data}`, isVideo: false };
  }
  return { src: '', isVideo: false };
}

// ─── Card HTML ────────────────────────────────────────────────────────────────

function postCard(p: ScheduledPost, idx: number): string {
  const color  = PLATFORM_COLOR[p.platform] ?? '#666';
  const label  = PLATFORM_LABEL[p.platform] ?? p.platform;
  const emoji  = FLOW_EMOJI[p.flow] ?? '';
  const { src, isVideo } = mediaToSrc(p.media_path);
  const fname  = path.basename(p.media_path);

  const thumb = src
    ? isVideo
      ? `<video class="post-thumb" src="${src}" muted preload="metadata" onclick="openModal(${idx})"></video>`
      : `<img  class="post-thumb" src="${src}" loading="lazy" onclick="openModal(${idx})" alt="${fname}">`
    : `<div class="post-thumb no-media">📎 ${fname}</div>`;

  const statusIcon = p.status === 'published' ? '✅' : p.status === 'failed' ? '❌' : p.status === 'approved' ? '👍' : p.status === 'rejected' ? '👎' : '⏰';

  return `
  <div class="post-card" id="card-${idx}" data-status="${p.status}" style="--accent:${color}">
    <div class="thumb-wrap">${thumb}
      <span class="platform-badge" style="background:${color}">${label}</span>
      <span class="status-badge">${statusIcon}</span>
    </div>
    <div class="post-meta">
      <span class="post-time">🕐 ${p.time}</span>
      <span class="post-flow">${emoji} ${p.flow} · ${p.type}</span>
    </div>
    <div class="post-caption-preview">${p.caption.slice(0, 100)}${p.caption.length > 100 ? '…' : ''}</div>
    ${p.hashtags.length ? `<div class="post-tags">${p.hashtags.slice(0,3).join(' ')}</div>` : ''}
    <div class="qc-buttons">
      <button class="btn-approve" onclick="setStatus(${idx},'approved')">👍 Aprobar</button>
      <button class="btn-reject"  onclick="setStatus(${idx},'rejected')">👎 Rechazar</button>
    </div>
  </div>`;
}

// ─── Modal HTML ───────────────────────────────────────────────────────────────

function modalData(posts: ScheduledPost[]): string {
  return JSON.stringify(posts.map((p, i) => {
    const { src, isVideo } = mediaToSrc(p.media_path);
    return {
      idx:      i,
      id:       p.id,
      platform: p.platform,
      type:     p.type,
      date:     p.date,
      time:     p.time,
      flow:     p.flow,
      caption:  p.caption,
      hashtags: p.hashtags,
      media:    src,
      isVideo,
      fname:    path.basename(p.media_path),
      status:   p.status,
    };
  }));
}

// ─── Main render ─────────────────────────────────────────────────────────────

export function renderCalendarHtml(cal: ContentCalendar): string {
  const byDate: Record<string, ScheduledPost[]> = {};
  for (const p of cal.posts) (byDate[p.date] ??= []).push(p);

  const startMs   = new Date(cal.start_date).getTime();
  const weeks: Record<string, string[]> = {};
  let globalIdx   = 0;

  for (const [date, posts] of Object.entries(byDate).sort()) {
    const dayN  = Math.floor((new Date(date).getTime() - startMs) / 86400000);
    const wk    = `Semana ${Math.floor(dayN / 7) + 1}`;
    const dLabel = new Date(date + 'T12:00:00')
      .toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    const cards = posts.map(p => postCard(p, globalIdx++)).join('');
    const day = `
      <div class="day-block">
        <div class="day-header">${dLabel} <span class="day-count">${posts.length} posts</span></div>
        <div class="day-posts">${cards}</div>
      </div>`;
    (weeks[wk] ??= []).push(day);
  }

  const weekSections = Object.entries(weeks).map(([wk, days]) => `
    <section class="week-section">
      <h2 class="week-title">${wk}
        <span class="week-badge">${cal.stats.by_week[wk] ?? 0} posts</span>
      </h2>
      <div class="week-grid">${days.join('')}</div>
    </section>`).join('');

  const statsRow = Object.entries(cal.stats.by_platform)
    .sort((a,b) => b[1]-a[1])
    .map(([pl, n]) => `<div class="stat-chip" style="border-color:${PLATFORM_COLOR[pl]??'#666'}">
      <span style="color:${PLATFORM_COLOR[pl]??'#666'}">${PLATFORM_LABEL[pl]??pl}</span>
      <strong>${n}</strong></div>`).join('');

  const postsJson = modalData(cal.posts);

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>QYRO — Control de Calidad de Contenido</title>
<style>
:root{--blue:#29A8E0;--purple:#7B4FBF;--dark:#0A0A0F;--card:#13131A;--border:#1E1E2E;--text:#F5F5F7;--muted:#888;--green:#22c55e;--red:#ef4444;--yellow:#f59e0b}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--dark);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,'Inter',sans-serif;padding:0 0 60px}

/* Header */
header{text-align:center;padding:40px 24px 28px;border-bottom:1px solid var(--border);position:sticky;top:0;background:var(--dark);z-index:100;backdrop-filter:blur(10px)}
h1{font-size:1.8rem;background:linear-gradient(135deg,var(--blue),var(--purple));-webkit-background-clip:text;-webkit-text-fill-color:transparent}
header p{color:var(--muted);font-size:.85rem;margin-top:6px}

/* Filter bar */
.filter-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:16px 24px;border-bottom:1px solid var(--border)}
.filter-btn{padding:5px 14px;border-radius:20px;border:1.5px solid var(--border);background:transparent;color:var(--text);cursor:pointer;font-size:.82rem;transition:.2s}
.filter-btn:hover,.filter-btn.active{background:var(--blue);border-color:var(--blue);color:#fff}

/* Stats */
.stats-bar{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:20px 24px}
.stat-chip{padding:6px 14px;border-radius:20px;border:1.5px solid;font-size:.82rem;display:flex;gap:8px;align-items:center}
.total-chip{padding:8px 20px;border-radius:20px;background:linear-gradient(135deg,var(--blue),var(--purple));font-weight:700;font-size:.95rem}

/* QC summary bar */
.qc-bar{display:flex;gap:16px;justify-content:center;padding:8px 24px;font-size:.82rem}
.qc-bar span{color:var(--muted)}
.qc-bar .approved{color:var(--green)}
.qc-bar .rejected{color:var(--red)}
.qc-bar .pending {color:var(--yellow)}

/* Main layout */
main{padding:24px;max-width:1400px;margin:0 auto}
.week-section{margin-bottom:48px}
.week-title{font-size:1.2rem;color:var(--blue);padding-bottom:10px;margin-bottom:16px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px}
.week-badge{font-size:.78rem;color:var(--muted);font-weight:400;background:var(--card);padding:3px 10px;border-radius:10px;border:1px solid var(--border)}
.week-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}

/* Day block */
.day-block{background:var(--card);border-radius:12px;padding:14px;border:1px solid var(--border)}
.day-header{font-weight:600;font-size:.85rem;color:var(--blue);margin-bottom:12px;text-transform:capitalize;display:flex;justify-content:space-between;align-items:center}
.day-count{font-size:.75rem;color:var(--muted);font-weight:400;background:var(--dark);padding:2px 8px;border-radius:10px}
.day-posts{display:flex;flex-direction:column;gap:10px}

/* Post card */
.post-card{background:var(--dark);border-radius:10px;overflow:hidden;border:1px solid var(--border);border-top:3px solid var(--accent);transition:.2s;cursor:default}
.post-card[data-status="approved"]{border-color:var(--green)}
.post-card[data-status="rejected"]{border-color:var(--red);opacity:.6}
.post-card[data-status="published"]{border-color:var(--blue)}

/* Thumbnail */
.thumb-wrap{position:relative;background:#111;overflow:hidden}
.post-thumb{width:100%;display:block;cursor:pointer;transition:.15s;max-height:220px;object-fit:cover}
.post-thumb:hover{opacity:.85;transform:scale(1.02)}
video.post-thumb{cursor:pointer}
.no-media{height:100px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:.82rem;background:#111}
.platform-badge{position:absolute;top:8px;left:8px;padding:3px 8px;border-radius:4px;font-size:.7rem;font-weight:700;color:#fff}
.status-badge{position:absolute;top:8px;right:8px;font-size:1rem;background:rgba(0,0,0,.5);border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center}

/* Card body */
.post-meta{display:flex;justify-content:space-between;padding:8px 10px 2px;font-size:.75rem;color:var(--muted)}
.post-flow{color:var(--muted)}
.post-caption-preview{padding:4px 10px 6px;font-size:.8rem;color:#ccc;line-height:1.4}
.post-tags{padding:0 10px 6px;font-size:.72rem;color:var(--blue);opacity:.8}
.qc-buttons{display:flex;gap:6px;padding:8px 10px;border-top:1px solid var(--border)}
.btn-approve,.btn-reject{flex:1;padding:5px;border:none;border-radius:6px;font-size:.78rem;cursor:pointer;transition:.15s}
.btn-approve{background:rgba(34,197,94,.15);color:var(--green)}
.btn-approve:hover{background:rgba(34,197,94,.3)}
.btn-reject{background:rgba(239,68,68,.15);color:var(--red)}
.btn-reject:hover{background:rgba(239,68,68,.3)}

/* Modal */
.modal-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:1000;backdrop-filter:blur(8px)}
.modal-overlay.open{display:flex;align-items:center;justify-content:center}
.modal{background:var(--card);border-radius:16px;width:90vw;max-width:900px;max-height:92vh;overflow:hidden;display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--border)}
@media(max-width:640px){.modal{grid-template-columns:1fr;max-height:95vh;overflow-y:auto}}
.modal-media{background:#000;display:flex;align-items:center;justify-content:center;min-height:300px}
.modal-media img,.modal-media video{max-width:100%;max-height:70vh;object-fit:contain}
.modal-info{padding:20px;overflow-y:auto;display:flex;flex-direction:column;gap:12px}
.modal-close{position:absolute;top:16px;right:16px;background:rgba(255,255,255,.1);border:none;color:#fff;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:1.1rem;display:flex;align-items:center;justify-content:center;z-index:10}
.modal-overlay{position:fixed}
.modal-title{font-size:1rem;font-weight:700;color:var(--text)}
.modal-platform{display:inline-block;padding:3px 10px;border-radius:4px;font-size:.75rem;font-weight:700;color:#fff;margin-bottom:4px}
.modal-caption{font-size:.85rem;color:#ccc;line-height:1.5;white-space:pre-wrap;background:var(--dark);padding:10px;border-radius:8px;border:1px solid var(--border);max-height:160px;overflow-y:auto}
.modal-tags{font-size:.78rem;color:var(--blue);line-height:1.6}
.modal-fname{font-size:.75rem;color:var(--muted);font-family:monospace;background:var(--dark);padding:6px;border-radius:4px}
.modal-nav{display:flex;gap:8px;margin-top:auto}
.modal-nav button{flex:1;padding:8px;border:1px solid var(--border);background:var(--dark);color:var(--text);border-radius:8px;cursor:pointer;font-size:.82rem}
.modal-nav button:hover{border-color:var(--blue);color:var(--blue)}
.modal-qc{display:flex;gap:8px}
.modal-qc button{flex:1;padding:8px;border:none;border-radius:8px;font-size:.85rem;cursor:pointer;font-weight:600;transition:.15s}
.modal-approve{background:rgba(34,197,94,.2);color:var(--green)}
.modal-approve:hover{background:rgba(34,197,94,.4)}
.modal-reject{background:rgba(239,68,68,.2);color:var(--red)}
.modal-reject:hover{background:rgba(239,68,68,.4)}

/* Hidden cards */
.post-card.hidden{display:none}
</style>
</head>
<body>

<header>
  <h1>QYRO — Control de Calidad</h1>
  <p>${cal.start_date} → ${cal.end_date} &nbsp;·&nbsp; ${cal.stats.total} publicaciones · 4 semanas</p>
</header>

<div class="filter-bar">
  <button class="filter-btn active" onclick="filterBy('all')">Todos</button>
  <button class="filter-btn" onclick="filterBy('tiktok')" style="--c:#010101">TikTok</button>
  <button class="filter-btn" onclick="filterBy('instagram_feed')">IG Feed</button>
  <button class="filter-btn" onclick="filterBy('instagram_reels')">IG Reels</button>
  <button class="filter-btn" onclick="filterBy('instagram_stories')">Stories</button>
  <button class="filter-btn" onclick="filterBy('facebook')">Facebook</button>
  <button class="filter-btn" onclick="filterBy('video')">📹 Videos</button>
  <button class="filter-btn" onclick="filterBy('image')">🖼 Imágenes</button>
  <button class="filter-btn" onclick="filterBy('pending')">⏰ Pendientes</button>
  <button class="filter-btn" onclick="filterBy('approved')">👍 Aprobados</button>
  <button class="filter-btn" onclick="filterBy('rejected')">👎 Rechazados</button>
</div>

<div class="stats-bar">
  <div class="total-chip">📅 ${cal.stats.total} posts totales</div>
  ${Object.entries(cal.stats.by_platform).sort((a,b)=>b[1]-a[1])
    .map(([pl,n])=>`<div class="stat-chip" style="border-color:${PLATFORM_COLOR[pl]??'#666'}">
      <span style="color:${PLATFORM_COLOR[pl]??'#666'}">${PLATFORM_LABEL[pl]??pl}</span><strong>${n}</strong>
    </div>`).join('')}
</div>
<div class="qc-bar" id="qcBar">
  <span>QC: </span>
  <span class="approved">👍 0 aprobados</span>
  <span class="rejected">👎 0 rechazados</span>
  <span class="pending">⏰ ${cal.stats.total} pendientes</span>
</div>

<main>${weekSections}</main>

<!-- Modal -->
<div class="modal-overlay" id="modal" onclick="closeModalOutside(event)">
  <button class="modal-close" onclick="closeModal()">✕</button>
  <div class="modal" id="modalBox">
    <div class="modal-media" id="modalMedia"></div>
    <div class="modal-info">
      <div>
        <span class="modal-platform" id="modalPlatform"></span>
        <div class="modal-title" id="modalTitle"></div>
      </div>
      <div class="modal-caption" id="modalCaption"></div>
      <div class="modal-tags"   id="modalTags"></div>
      <div class="modal-fname"  id="modalFname"></div>
      <div class="modal-qc">
        <button class="modal-approve" onclick="setStatusFromModal('approved')">👍 Aprobar</button>
        <button class="modal-reject"  onclick="setStatusFromModal('rejected')">👎 Rechazar</button>
      </div>
      <div class="modal-nav">
        <button onclick="navModal(-1)">← Anterior</button>
        <button onclick="navModal(1)">Siguiente →</button>
      </div>
    </div>
  </div>
</div>

<script>
const POSTS = ${postsJson};
const COLORS = ${JSON.stringify(PLATFORM_COLOR)};
const LABELS = ${JSON.stringify(PLATFORM_LABEL)};
let currentIdx = 0;
let qcState = {};

// Load saved QC state from localStorage
const STORAGE_KEY = 'qyro_qc_${cal.generated_at.slice(0,10)}';
try { qcState = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch(e) {}

// Apply saved states on load
Object.entries(qcState).forEach(([id, status]) => {
  const post = POSTS.find(p => p.id === id);
  if (post) {
    post.status = status;
    const card = document.getElementById('card-' + post.idx);
    if (card) card.dataset.status = status;
    updateStatusBadge(post.idx, status);
  }
});
updateQcBar();

// ── Filters ──────────────────────────────────────────────────────────────────
function filterBy(type) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');

  document.querySelectorAll('.post-card').forEach((card, i) => {
    const p = POSTS[i];
    let show = true;
    if (type === 'all')      show = true;
    else if (type === 'video')   show = p.isVideo;
    else if (type === 'image')   show = !p.isVideo;
    else if (type === 'pending') show = !qcState[p.id] || qcState[p.id] === 'scheduled';
    else if (type === 'approved')show = qcState[p.id] === 'approved';
    else if (type === 'rejected')show = qcState[p.id] === 'rejected';
    else show = p.platform === type;
    card.classList.toggle('hidden', !show);
  });
}

// ── QC Status ─────────────────────────────────────────────────────────────────
function setStatus(idx, status) {
  const p = POSTS[idx];
  p.status = status;
  qcState[p.id] = status;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(qcState));
  const card = document.getElementById('card-' + idx);
  if (card) card.dataset.status = status;
  updateStatusBadge(idx, status);
  updateQcBar();
}

function setStatusFromModal(status) {
  setStatus(currentIdx, status);
  updateModalQcButtons(status);
}

function updateStatusBadge(idx, status) {
  const card = document.getElementById('card-' + idx);
  if (!card) return;
  const badge = card.querySelector('.status-badge');
  if (!badge) return;
  const icons = { approved:'👍', rejected:'👎', published:'✅', failed:'❌', scheduled:'⏰' };
  badge.textContent = icons[status] || '⏰';
}

function updateQcBar() {
  const approved = Object.values(qcState).filter(s => s === 'approved').length;
  const rejected = Object.values(qcState).filter(s => s === 'rejected').length;
  const pending  = POSTS.length - approved - rejected;
  const bar = document.getElementById('qcBar');
  if (bar) bar.innerHTML = \`
    <span>QC: </span>
    <span class="approved">👍 \${approved} aprobados</span>
    <span class="rejected">👎 \${rejected} rechazados</span>
    <span class="pending">⏰ \${pending} pendientes</span>
  \`;
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(idx) {
  currentIdx = idx;
  const p    = POSTS[idx];
  document.getElementById('modal').classList.add('open');

  // Media
  const media = document.getElementById('modalMedia');
  if (p.isVideo) {
    media.innerHTML = \`<video controls autoplay src="\${p.media}" style="max-width:100%;max-height:70vh"></video>\`;
  } else if (p.media) {
    media.innerHTML = \`<img src="\${p.media}" style="max-width:100%;max-height:70vh;object-fit:contain" alt="\${p.fname}">\`;
  } else {
    media.innerHTML = \`<div style="color:#888;padding:40px">No media</div>\`;
  }

  // Info
  const pl = document.getElementById('modalPlatform');
  pl.textContent  = LABELS[p.platform] || p.platform;
  pl.style.background = COLORS[p.platform] || '#666';
  document.getElementById('modalTitle').textContent   = \`\${p.date} \${p.time} · \${p.type}\`;
  document.getElementById('modalCaption').textContent = p.caption;
  document.getElementById('modalTags').textContent    = p.hashtags.join(' ');
  document.getElementById('modalFname').textContent   = p.fname;
  updateModalQcButtons(qcState[p.id] || p.status);
}

function updateModalQcButtons(status) {
  const approve = document.querySelector('.modal-approve');
  const reject  = document.querySelector('.modal-reject');
  if (!approve || !reject) return;
  approve.style.opacity = status === 'approved' ? '1' : '0.6';
  reject.style.opacity  = status === 'rejected' ? '1' : '0.6';
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  const v = document.querySelector('#modalMedia video');
  if (v) v.pause();
}

function closeModalOutside(e) {
  if (e.target.id === 'modal') closeModal();
}

function navModal(dir) {
  const next = (currentIdx + dir + POSTS.length) % POSTS.length;
  openModal(next);
}

document.addEventListener('keydown', e => {
  if (!document.getElementById('modal').classList.contains('open')) return;
  if (e.key === 'Escape')     closeModal();
  if (e.key === 'ArrowRight') navModal(1);
  if (e.key === 'ArrowLeft')  navModal(-1);
  if (e.key === 'a')          setStatusFromModal('approved');
  if (e.key === 'r')          setStatusFromModal('rejected');
});
</script>
</body>
</html>`;
}
