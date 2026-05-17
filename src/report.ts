/**
 * Generates an HTML production report from manifest.json.
 * Run after `npm run produce` to get a visual summary.
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './utils/logger';

const log = createLogger('report');

interface ManifestAsset {
  id:                string;
  type:              string;
  files:             Record<string, string | undefined>;
  copy_file?:        string;
  captions_file?:    string;
  validation_status: string;
  validation_errors: string[];
  ready_to_publish:  boolean;
}

interface Manifest {
  generated_at: string;
  session_id:   string;
  app:          string;
  assets:       ManifestAsset[];
  stats: {
    total_assets:      number;
    ready:             number;
    failed:            number;
    lifestyle_prompts: string;
  };
}

function statusBadge(status: string): string {
  const map: Record<string, string> = {
    passed:  '#22c55e',
    failed:  '#ef4444',
    skipped: '#f59e0b',
  };
  const color = map[status] ?? '#6b7280';
  return `<span style="background:${color};color:white;padding:2px 10px;border-radius:12px;font-size:12px;font-weight:600">${status}</span>`;
}

function platformTag(platform: string): string {
  const colors: Record<string, string> = {
    tiktok:           '#010101',
    instagram_reels:  '#e1306c',
    instagram_feed:   '#833ab4',
    meta_ads:         '#1877f2',
  };
  const color = colors[platform] ?? '#6b7280';
  return `<span style="background:${color};color:white;padding:2px 8px;border-radius:8px;font-size:11px;margin-right:4px">${platform.replace('_', ' ')}</span>`;
}

function assetRow(a: ManifestAsset): string {
  const platforms = Object.entries(a.files)
    .filter(([, v]) => v)
    .map(([k]) => platformTag(k))
    .join('');

  const errors = a.validation_errors.length > 0
    ? `<div style="color:#ef4444;font-size:12px;margin-top:4px">${a.validation_errors.join(' · ')}</div>`
    : '';

  return `
    <tr style="border-bottom:1px solid #e5e7eb">
      <td style="padding:12px 16px">
        <div style="font-weight:600;color:#1E1E1E">${a.id}</div>
        <div style="font-size:12px;color:#6b7280">${a.type}</div>
      </td>
      <td style="padding:12px 16px">${platforms}</td>
      <td style="padding:12px 16px">${statusBadge(a.validation_status)}</td>
      <td style="padding:12px 16px">${a.ready_to_publish ? '✅ Listo' : '⏳ Pendiente'}${errors}</td>
    </tr>`;
}

export function generateReport(manifestPath?: string): string {
  const mPath = manifestPath ?? path.join(process.cwd(), 'manifest.json');

  if (!fs.existsSync(mPath)) {
    throw new Error(`manifest.json not found at ${mPath} — run npm run produce first`);
  }

  const manifest: Manifest = JSON.parse(fs.readFileSync(mPath, 'utf-8')) as Manifest;

  const videos   = manifest.assets.filter(a => a.type === 'video_demo');
  const branding = manifest.assets.filter(a => a.type === 'image_branding');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>QYRO — Production Report</title>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700;800&family=Inter:wght@400;500&display=swap" rel="stylesheet">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Inter',sans-serif;background:#F5F5F7;color:#1E1E1E;padding:40px 20px;min-height:100vh}
  .container{max-width:960px;margin:0 auto}
  .header{text-align:center;margin-bottom:48px}
  .logo{font-family:'Inter Tight',sans-serif;font-size:36px;font-weight:800;letter-spacing:-0.03em;
    background:linear-gradient(135deg,#29A8E0,#4B6FD4,#7B4FBF);-webkit-background-clip:text;
    -webkit-text-fill-color:transparent;background-clip:text;margin-bottom:8px}
  .subtitle{color:#6b7280;font-size:14px}
  .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:40px}
  .stat-card{background:white;border-radius:16px;padding:24px;text-align:center;
    box-shadow:0 1px 3px rgba(0,0,0,0.08)}
  .stat-num{font-family:'Inter Tight',sans-serif;font-size:40px;font-weight:800;
    letter-spacing:-0.03em;background:linear-gradient(135deg,#29A8E0,#7B4FBF);
    -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text}
  .stat-label{font-size:13px;color:#6b7280;margin-top:4px;font-weight:500}
  .section{background:white;border-radius:16px;margin-bottom:24px;overflow:hidden;
    box-shadow:0 1px 3px rgba(0,0,0,0.08)}
  .section-header{padding:20px 24px;border-bottom:1px solid #f3f4f6;display:flex;
    align-items:center;gap:12px}
  .section-title{font-family:'Inter Tight',sans-serif;font-size:18px;font-weight:700}
  table{width:100%;border-collapse:collapse}
  th{text-align:left;padding:12px 16px;font-size:12px;font-weight:600;color:#6b7280;
    text-transform:uppercase;letter-spacing:0.05em;border-bottom:2px solid #f3f4f6}
  .meta{margin-top:32px;text-align:center;font-size:13px;color:#9ca3af}
  .prompts-link{display:inline-block;margin-top:16px;padding:12px 24px;
    background:linear-gradient(135deg,#29A8E0,#7B4FBF);color:white;
    border-radius:12px;text-decoration:none;font-weight:600;font-family:'Inter Tight',sans-serif}
  .empty{padding:40px;text-align:center;color:#9ca3af;font-size:14px}
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="logo">QYRO</div>
    <div class="subtitle">Production Report · Session ${manifest.session_id.substring(0, 8)}... · ${new Date(manifest.generated_at).toLocaleString('es-ES')}</div>
  </div>

  <div class="stats">
    <div class="stat-card">
      <div class="stat-num">${manifest.stats.total_assets}</div>
      <div class="stat-label">Assets totales</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="background:linear-gradient(135deg,#22c55e,#16a34a);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${manifest.stats.ready}</div>
      <div class="stat-label">Listos</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="background:linear-gradient(135deg,#ef4444,#dc2626);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${manifest.stats.failed}</div>
      <div class="stat-label">Fallaron</div>
    </div>
    <div class="stat-card">
      <div class="stat-num">${videos.length + branding.length}</div>
      <div class="stat-label">Total generados</div>
    </div>
  </div>

  <div class="section">
    <div class="section-header">
      <span style="font-size:20px">🎬</span>
      <div class="section-title">Videos Demo (${videos.length})</div>
    </div>
    ${videos.length > 0 ? `
    <table>
      <thead><tr>
        <th>Asset</th><th>Plataformas</th><th>Validación</th><th>Estado</th>
      </tr></thead>
      <tbody>${videos.map(assetRow).join('')}</tbody>
    </table>` : '<div class="empty">Sin videos generados aún. Ejecuta <code>npm run produce</code></div>'}
  </div>

  <div class="section">
    <div class="section-header">
      <span style="font-size:20px">🎨</span>
      <div class="section-title">Branding (${branding.length})</div>
    </div>
    ${branding.length > 0 ? `
    <table>
      <thead><tr>
        <th>Asset</th><th>Plataformas</th><th>Validación</th><th>Estado</th>
      </tr></thead>
      <tbody>${branding.map(assetRow).join('')}</tbody>
    </table>` : '<div class="empty">Sin imágenes generadas aún.</div>'}
  </div>

  ${manifest.stats.lifestyle_prompts ? `
  <div class="section">
    <div class="section-header">
      <span style="font-size:20px">✨</span>
      <div class="section-title">Prompts de Lifestyle</div>
    </div>
    <div style="padding:24px;text-align:center">
      <p style="color:#6b7280;margin-bottom:16px">10 prompts listos para Kling 3.0 / Runway Gen-3</p>
      <a class="prompts-link" href="output/prompts/qyro_lifestyle_prompts.md">Ver prompts →</a>
    </div>
  </div>` : ''}

  <div class="meta">
    Generado por QYRO Content Production System · ${new Date(manifest.generated_at).toISOString()}
  </div>
</div>
</body>
</html>`;

  const outPath = path.join(process.cwd(), 'output', 'reports', 'report.html');
  fs.writeFileSync(outPath, html);
  log.success(`Report saved → ${outPath}`);
  return outPath;
}

// Direct execution
try {
  const p = generateReport();
  console.log(`\nOpen in browser: file://${p}\n`);
} catch (err) {
  createLogger('report').error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
