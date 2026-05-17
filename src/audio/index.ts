import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from '../utils/logger';
import { retry } from '../utils/retry';
import { requireEnv } from '../utils/env-loader';
import { ffmpeg } from '../utils/shell';
import type { Copy } from '../copy/index';

const log = createLogger('audio');

const VOICEOVER_DIR = path.join(process.cwd(), 'output', 'audio', 'voiceover');
const MUSIC_DIR     = path.join(process.cwd(), 'output', 'audio', 'music');

const MUSIC_PROMPT =
  'Minimal electronic, motivational, clean, Apple-style product ad music, no vocals, ' +
  'uplifting but calm, perfect for lifestyle app advertisement';

async function selectVoice(client: ElevenLabsClient): Promise<string> {
  log.info('Fetching available voices from ElevenLabs...');

  const voices = await client.voices.getAll();

  const preferred = voices.voices.find(v => {
    const desc = ((v.description ?? '') + ' ' + (v.labels ? Object.values(v.labels).join(' ') : '')).toLowerCase();
    return (desc.includes('young') || desc.includes('joven')) &&
           (desc.includes('male') || desc.includes('masculin')) &&
           !desc.includes('female') && !desc.includes('femenin');
  });

  if (preferred?.voiceId) {
    log.info(`Selected voice: ${preferred.name} (${preferred.voiceId})`);
    return preferred.voiceId;
  }

  const fallback = voices.voices[0];
  if (!fallback?.voiceId) throw new Error('No voices available in ElevenLabs account');

  log.warn(`No matching voice found — using first available: ${fallback.name}`);
  return fallback.voiceId;
}

async function generateVoiceover(
  client: ElevenLabsClient,
  voiceId: string,
  text: string,
  outputPath: string
): Promise<void> {
  log.info(`Generating voiceover → ${path.basename(outputPath)}`);

  const audioStream = await retry(async () => {
    return client.textToSpeech.convert(voiceId, {
      text,
      modelId: 'eleven_multilingual_v2',
      voiceSettings: {
        stability:       0.5,
        similarityBoost: 0.75,
        style:           0.3,
        useSpeakerBoost: true,
      },
    });
  }, { maxAttempts: 3, baseDelayMs: 2000 });

  const chunks: Buffer[] = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
  }
  fs.writeFileSync(outputPath, Buffer.concat(chunks));
  log.success(`Voiceover saved → ${outputPath}`);
}

async function generateMusic(client: ElevenLabsClient, durationSeconds: number): Promise<string> {
  const outputPath = path.join(MUSIC_DIR, `music_${durationSeconds}s.mp3`);

  if (fs.existsSync(outputPath)) {
    log.info(`Music already exists: ${outputPath}`);
    return outputPath;
  }

  log.info(`Generating ${durationSeconds}s music track...`);

  const response = await retry(async () => {
    return (client as unknown as {
      textToSoundEffects: {
        convert: (opts: { text: string; duration_seconds: number }) => Promise<AsyncIterable<Uint8Array>>;
      };
    }).textToSoundEffects.convert({
      text:             MUSIC_PROMPT,
      duration_seconds: durationSeconds,
    });
  }, { maxAttempts: 3, baseDelayMs: 3000 });

  const chunks: Buffer[] = [];
  for await (const chunk of response) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  fs.writeFileSync(outputPath, Buffer.concat(chunks));
  log.success(`Music saved → ${outputPath}`);
  return outputPath;
}

async function normalizeAudio(inputPath: string, outputPath: string): Promise<void> {
  await ffmpeg([
    '-i', inputPath,
    '-af', 'loudnorm=I=-14:TP=-1:LRA=11',
    outputPath,
  ]);
  log.success(`Normalized → ${outputPath}`);
}

export interface AudioAssets {
  voiceover: Record<'15s' | '30s' | '60s', string>;
  music:     Record<'15s' | '30s' | '60s', string>;
}

export async function generateAudioForFlow(flowId: string, copy: Copy): Promise<AudioAssets> {
  const client  = new ElevenLabsClient({ apiKey: requireEnv('ELEVENLABS_API_KEY') });
  const voiceId = await selectVoice(client);

  const durations: Array<'15s' | '30s' | '60s'> = ['15s', '30s', '60s'];
  const voiceoverPaths = {} as Record<'15s' | '30s' | '60s', string>;
  const musicPaths     = {} as Record<'15s' | '30s' | '60s', string>;

  for (const dur of durations) {
    const script = copy.voiceover_script[dur];
    const rawPath = path.join(VOICEOVER_DIR, `${flowId}_${dur}_raw.mp3`);
    const normPath = path.join(VOICEOVER_DIR, `${flowId}_${dur}.mp3`);

    await generateVoiceover(client, voiceId, script, rawPath);
    await normalizeAudio(rawPath, normPath);
    voiceoverPaths[dur] = normPath;

    const durationSec = dur === '15s' ? 15 : dur === '30s' ? 30 : 60;
    const musicPath = await generateMusic(client, durationSec);
    musicPaths[dur] = musicPath;
  }

  return { voiceover: voiceoverPaths, music: musicPaths };
}
