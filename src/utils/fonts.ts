/**
 * Descarga Inter Tight (Bold + ExtraBold) de Google Fonts para uso offline.
 * Los archivos se guardan en assets/fonts/ para que ffmpeg drawtext los use.
 * Solo descarga si no existen ya.
 */
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './logger';
import { retry } from './retry';

const log      = createLogger('fonts');
const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts');

// Google Fonts CSS v2 API — Inter Tight weights 700 y 800
const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Inter+Tight:wght@700;800&display=swap';

interface FontFile {
  name:    string;
  url?:    string;
  weight?: string;
}

function parseCssForUrls(css: string): FontFile[] {
  const results: FontFile[] = [];
  const urlRegex = /url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/g;
  const weightRegex = /font-weight:\s*(\d+)/;

  let chunk = '';
  let wt    = '700';

  for (const line of css.split('\n')) {
    chunk += line;
    const wmatch = line.match(weightRegex);
    if (wmatch) wt = wmatch[1];

    const umatch = urlRegex.exec(chunk);
    if (umatch) {
      const url = umatch[1];
      if (url.endsWith('.ttf') || url.includes('truetype')) {
        results.push({ name: `InterTight-w${wt}.ttf`, url, weight: wt });
      }
      chunk = '';
      urlRegex.lastIndex = 0;
    }
  }

  return results;
}

async function downloadFile(url: string, destPath: string): Promise<void> {
  const res = await axios.get<Buffer>(url, {
    responseType: 'arraybuffer',
    timeout:      30_000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; QYRO-font-downloader/1.0)' },
  });
  fs.writeFileSync(destPath, Buffer.from(res.data));
}

export const FONT_PATHS = {
  bold:      path.join(FONT_DIR, 'InterTight-Bold.ttf'),
  extraBold: path.join(FONT_DIR, 'InterTight-ExtraBold.ttf'),
} as const;

export async function ensureFonts(): Promise<void> {
  const allExist = Object.values(FONT_PATHS).every(p => fs.existsSync(p));
  if (allExist) {
    log.info('Fonts already present — skipping download');
    return;
  }

  log.info('Downloading Inter Tight from Google Fonts...');

  let css: string;
  try {
    const res = await retry(async () =>
      axios.get<string>(GOOGLE_FONTS_URL, {
        timeout: 15_000,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        },
      }),
      { maxAttempts: 3, baseDelayMs: 1000 }
    );
    css = res.data;
  } catch (err) {
    log.warn(`Could not fetch Google Fonts CSS: ${err instanceof Error ? err.message : String(err)}`);
    log.warn('Videos will use system fonts as fallback');
    return;
  }

  const fontFiles = parseCssForUrls(css);

  if (fontFiles.length === 0) {
    log.warn('No font URLs found in Google Fonts response — using system fonts');
    return;
  }

  for (const font of fontFiles) {
    if (!font.url) continue;

    const dest = font.weight === '800' ? FONT_PATHS.extraBold : FONT_PATHS.bold;
    if (fs.existsSync(dest)) continue;

    try {
      await retry(() => downloadFile(font.url!, dest), { maxAttempts: 3, baseDelayMs: 1000 });
      log.success(`Downloaded ${font.name} → ${dest}`);
    } catch (err) {
      log.warn(`Font download failed for ${font.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}
