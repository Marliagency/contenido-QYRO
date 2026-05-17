import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';
import { retry } from '../utils/retry';
import { requireEnv } from '../utils/env-loader';
import { ffmpeg } from '../utils/shell';

const log = createLogger('captions');

const CAPTIONS_DIR = path.join(process.cwd(), 'output', 'captions');

type Platform = 'tiktok' | 'instagram_reels' | 'meta_ads';

interface SrtEntry {
  index: number;
  start: string;
  end:   string;
  text:  string;
}

function secondsToSrt(s: number): string {
  const h  = Math.floor(s / 3600);
  const m  = Math.floor((s % 3600) / 60);
  const sc = Math.floor(s % 60);
  const ms = Math.round((s - Math.floor(s)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sc).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

function buildSrt(entries: SrtEntry[]): string {
  return entries.map(e =>
    `${e.index}\n${e.start} --> ${e.end}\n${e.text}\n`
  ).join('\n');
}

function wrapWords(text: string, maxWords: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += maxWords) {
    lines.push(words.slice(i, i + maxWords).join(' '));
  }
  return lines;
}

export async function transcribeAudio(audioPath: string): Promise<string> {
  log.info(`Transcribing: ${path.basename(audioPath)}`);

  const client = new OpenAI({ apiKey: requireEnv('OPENAI_API_KEY') });

  const transcript = await retry(async () => {
    const params = {
      file:            fs.createReadStream(audioPath),
      model:           'whisper-1' as const,
      language:        'es',
      response_format: 'verbose_json' as const,
      timestamp_granularities: ['word'] as ['word'],
    };
    return client.audio.transcriptions.create(params as unknown as Parameters<typeof client.audio.transcriptions.create>[0]);
  }, { maxAttempts: 3, baseDelayMs: 2000 });

  const srtPath = path.join(CAPTIONS_DIR, `${path.basename(audioPath, path.extname(audioPath))}.srt`);

  type WordEntry = { word: string; start: number; end: number };
  const words: WordEntry[] = (transcript as unknown as { words?: WordEntry[] }).words ?? [];

  if (words.length > 0) {
    const MAX_WORDS = 6;
    const entries: SrtEntry[] = [];
    let idx = 1;
    let i   = 0;

    while (i < words.length) {
      const chunk    = words.slice(i, i + MAX_WORDS);
      const start    = chunk[0].start;
      const end      = chunk[chunk.length - 1].end;
      const text     = chunk.map(w => w.word).join(' ');

      entries.push({ index: idx++, start: secondsToSrt(start), end: secondsToSrt(end), text });
      i += MAX_WORDS;
    }

    fs.writeFileSync(srtPath, buildSrt(entries));
  } else {
    const text = (transcript as unknown as { text?: string }).text ?? '';
    const words2 = wrapWords(text, 6);
    const entries: SrtEntry[] = words2.map((line, i) => ({
      index: i + 1,
      start: secondsToSrt(i * 2),
      end:   secondsToSrt((i + 1) * 2),
      text:  line,
    }));
    fs.writeFileSync(srtPath, buildSrt(entries));
  }

  log.success(`SRT saved → ${srtPath}`);
  return srtPath;
}

interface BurnOptions {
  platform:   Platform;
  videoPath:  string;
  srtPath:    string;
  outputPath: string;
}

export async function burnCaptions(opts: BurnOptions): Promise<void> {
  const { platform, videoPath, srtPath, outputPath } = opts;

  if (platform === 'meta_ads') {
    log.info(`Meta Ads: exporting .srt only (no burning) → ${srtPath}`);
    return;
  }

  let subtitleFilter: string;

  if (platform === 'tiktok') {
    subtitleFilter =
      `subtitles=${srtPath}:force_style='` +
      `FontName=Inter Tight,FontSize=52,Bold=1,PrimaryColour=&Hffffff,` +
      `OutlineColour=&H000000,Outline=3,Shadow=0,` +
      `BackColour=&H59000000,BorderStyle=3,` +
      `Alignment=2,MarginV=280'`;
  } else {
    subtitleFilter =
      `subtitles=${srtPath}:force_style='` +
      `FontName=Inter Tight,FontSize=42,Bold=1,PrimaryColour=&H4B6FD4,` +
      `OutlineColour=&H000000,Outline=2,Shadow=0,` +
      `Alignment=2,MarginV=230'`;
  }

  await ffmpeg([
    '-i', videoPath,
    '-vf', subtitleFilter,
    '-c:a', 'copy',
    outputPath,
  ]);

  log.success(`Captions burned → ${outputPath}`);
}
