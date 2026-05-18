/**
 * Genera una imagen placeholder con metadatos de Higgsfield cuando no hay API key.
 * Usa sharp para crear una imagen SVG→PNG con diseño editorial QYRO.
 */
import * as fs from 'fs';
import * as path from 'path';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharp = require('sharp') as typeof import('sharp');
import { createLogger } from '../utils/logger';

const log     = createLogger('higgsfield');
const OUT_DIR = path.join(process.cwd(), 'output', 'images');

interface PlaceholderOpts {
  promptTitle: string;
  promptText:  string;
  width:       number;
  height:      number;
  filename:    string;
}

function buildSvg(opts: PlaceholderOpts): string {
  const { width, height, promptTitle, promptText } = opts;
  const cx = width / 2;
  const cy = height / 2;

  // Truncate prompt for display
  const shortPrompt = promptText.length > 120 ? promptText.slice(0, 117) + '...' : promptText;

  // Font sizes scale with image size
  const titleSize  = Math.round(width * 0.042);
  const subtitleSz = Math.round(width * 0.022);
  const labelSz    = Math.round(width * 0.018);
  const badgeSz    = Math.round(width * 0.016);

  const logoY      = cy - height * 0.18;
  const titleY     = cy - height * 0.04;
  const subtitleY  = cy + height * 0.04;
  const promptY    = cy + height * 0.13;
  const badgeY     = height - height * 0.06;

  // Wrap prompt text at ~55 chars per line for narrow, ~80 for wide
  const charsPerLine = width >= 1100 ? 90 : 60;
  const words  = shortPrompt.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).length > charsPerLine) {
      lines.push(line.trim());
      line = w;
    } else {
      line += ' ' + w;
    }
  }
  if (line.trim()) lines.push(line.trim());

  const lineHeight = labelSz * 1.5;
  const promptLines = lines.slice(0, 4).map((l, i) =>
    `<text x="${cx}" y="${promptY + i * lineHeight}" text-anchor="middle" font-size="${labelSz}" fill="#94a3b8" font-family="system-ui,sans-serif">${l}</text>`
  ).join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%"   stop-color="#0a0a14"/>
      <stop offset="50%"  stop-color="#0d1626"/>
      <stop offset="100%" stop-color="#080d1a"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%"   stop-color="#29A8E0"/>
      <stop offset="100%" stop-color="#0070b8"/>
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="${Math.round(width * 0.008)}" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" fill="url(#bg)"/>

  <!-- Subtle grid pattern -->
  <pattern id="grid" width="${Math.round(width * 0.05)}" height="${Math.round(width * 0.05)}" patternUnits="userSpaceOnUse">
    <path d="M ${Math.round(width * 0.05)} 0 L 0 0 0 ${Math.round(width * 0.05)}" fill="none" stroke="#ffffff08" stroke-width="1"/>
  </pattern>
  <rect width="${width}" height="${height}" fill="url(#grid)"/>

  <!-- Center glow circle -->
  <circle cx="${cx}" cy="${cy}" r="${Math.round(width * 0.35)}" fill="#29A8E015" filter="url(#glow)"/>

  <!-- QYRO logo text -->
  <text x="${cx}" y="${logoY}" text-anchor="middle" font-size="${Math.round(width * 0.085)}" font-weight="800"
    font-family="system-ui,sans-serif" letter-spacing="${Math.round(width * 0.025)}" fill="url(#accent)">QYRO</text>

  <!-- Divider line -->
  <rect x="${cx - width * 0.12}" y="${titleY - titleSize * 1.5}" width="${width * 0.24}" height="2" fill="url(#accent)" rx="1"/>

  <!-- Title -->
  <text x="${cx}" y="${titleY}" text-anchor="middle" font-size="${titleSize}" font-weight="700"
    font-family="system-ui,sans-serif" fill="#f1f5f9">${promptTitle}</text>

  <!-- Subtitle -->
  <text x="${cx}" y="${subtitleY}" text-anchor="middle" font-size="${subtitleSz}"
    font-family="system-ui,sans-serif" fill="#64748b">Imagen generada con Higgsfield AI</text>

  <!-- Prompt label -->
  <text x="${cx}" y="${promptY - labelSz * 1.8}" text-anchor="middle" font-size="${labelSz}"
    font-family="system-ui,sans-serif" fill="#334155" letter-spacing="2">PROMPT</text>
  ${promptLines}

  <!-- Bottom badge -->
  <rect x="${cx - width * 0.22}" y="${badgeY - badgeSz * 1.2}" width="${width * 0.44}" height="${badgeSz * 2}"
    rx="${badgeSz * 0.6}" fill="#29A8E015" stroke="#29A8E030" stroke-width="1"/>
  <text x="${cx}" y="${badgeY + badgeSz * 0.35}" text-anchor="middle" font-size="${badgeSz}"
    font-family="system-ui,sans-serif" fill="#29A8E0">✦  Higgsfield AI  ×  QYRO  ✦  ${width}×${height}</text>
</svg>`;
}

export async function generatePlaceholder(opts: PlaceholderOpts): Promise<string> {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const file_path = path.join(OUT_DIR, opts.filename.endsWith('.png') ? opts.filename : `${opts.filename}.png`);
  const svg       = buildSvg(opts);

  await sharp(Buffer.from(svg))
    .png({ quality: 90 })
    .toFile(file_path);

  log.success(`Placeholder saved → ${file_path}`);
  return file_path;
}
