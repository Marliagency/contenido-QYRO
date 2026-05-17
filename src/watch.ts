/**
 * Modo watcher — monitorea output/videos/raw/ en busca de nuevos archivos.
 * Cuando detecta un nuevo .mp4 o .webm, dispara automáticamente:
 *   copy → audio → edit → enhance → captions → validate
 *
 * Uso: npm run watch
 * Para salir: Ctrl+C
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './utils/logger';
import { loadEnv } from './utils/env-loader';
import { sleep } from './utils/retry';

const log = createLogger('watch');

const RAW_DIR    = path.join(process.cwd(), 'output', 'videos', 'raw');
const POLL_MS    = 5_000;
const FLOW_REGEX = /^(onboarding|dashboard|ai-action).*\.(mp4|webm)$/;

// Track which files have already been processed
const processed  = new Set<string>();

function isFlowFile(filename: string): string | null {
  const match = filename.match(/^(onboarding|dashboard|ai-action)/);
  return match ? match[1]! : null;
}

async function processNewFile(filename: string): Promise<void> {
  const flowId = isFlowFile(filename);
  if (!flowId) {
    log.warn(`Ignoring ${filename} — doesn't match a known flow name`);
    return;
  }

  log.info(`\nNew file detected: ${filename} (flow: ${flowId})`);
  log.info('Starting automated processing...\n');

  try {
    const { generateCopy }         = await import('./copy/index');
    const { getCachedCopy }        = await import('./utils/copy-cache');
    const { generateAudioForFlow } = await import('./audio/index');
    const { editFlow }             = await import('./editor/index');
    const { enhanceVideo }         = await import('./enhance/index');
    const { transcribeAudio, burnCaptions } = await import('./captions/index');
    const { validateVideo: vv2 }   = await import('./validate/index');
    const { checkFfmpeg }          = await import('./utils/shell');

    // 1. Copy (use cache if available)
    let copy = getCachedCopy(flowId);
    if (!copy) {
      log.info('[1/5] Generating copy...');
      copy = await generateCopy(flowId, 'video_demo', flowId as 'onboarding' | 'dashboard' | 'ai-action');
    } else {
      log.info('[1/5] Using cached copy');
    }

    // 2. Audio
    log.info('[2/5] Generating audio...');
    const audio = await generateAudioForFlow(flowId, copy);

    // 3. Edit
    const hasFfmpeg = await checkFfmpeg();
    let editedPaths: Record<string, string> = {};

    if (hasFfmpeg) {
      log.info('[3/5] Editing video variants...');
      const rawPath = path.join(RAW_DIR, filename);
      editedPaths = await editFlow(flowId, rawPath, audio, copy.overlay_text);
    } else {
      log.warn('[3/5] Skipping edit — ffmpeg not found');
    }

    // 4. Enhance + captions
    const finalPaths: string[] = [];
    for (const [slug, editedPath] of Object.entries(editedPaths)) {
      log.info(`[4/5] Enhancing ${slug}...`);
      const finalPath = await enhanceVideo(editedPath, `${slug}_final.mp4`);
      finalPaths.push(finalPath);

      if (audio.voiceover['15s']) {
        log.info(`[5/5] Burning captions for ${slug}...`);
        const srtPath  = await transcribeAudio(audio.voiceover['15s']);
        const platform: 'tiktok' | 'instagram_reels' =
          slug.includes('9x16') ? 'tiktok' : 'instagram_reels';

        await burnCaptions({
          platform,
          videoPath:  finalPath,
          srtPath,
          outputPath: finalPath.replace('_final.mp4', '_captioned.mp4'),
        });
      }
    }

    // 5. Validate
    if (hasFfmpeg && finalPaths.length > 0) {
      for (const fp of finalPaths) {
        const result = await vv2(fp);
        if (result.passed) {
          log.success(`Validated: ${path.basename(fp)}`);
        } else {
          log.error(`Validation failed: ${path.basename(fp)} — ${result.errors.join(', ')}`);
        }
      }
    }

    log.success(`\nFlow '${flowId}' processed successfully!`);
    log.info('Run npm run report to see updated status\n');

  } catch (err) {
    log.error(`Processing failed for ${filename}: ${err instanceof Error ? err.message : String(err)}`);
    if (err instanceof Error && err.stack) log.error(err.stack);
  }
}

async function scanRawDir(): Promise<void> {
  if (!fs.existsSync(RAW_DIR)) return;

  const files = fs.readdirSync(RAW_DIR).filter(f => FLOW_REGEX.test(f));

  for (const filename of files) {
    if (processed.has(filename)) continue;

    const filePath = path.join(RAW_DIR, filename);
    const stat     = fs.statSync(filePath);

    // Skip empty files
    if (stat.size < 1024) continue;

    // Wait 2s to ensure the file is fully written
    await sleep(2000);
    const stat2 = fs.statSync(filePath);
    if (stat2.size !== stat.size) continue; // Still being written

    processed.add(filename);
    await processNewFile(filename);
  }
}

async function watchLoop(): Promise<void> {
  loadEnv();

  log.info('═══════════════════════════════════════════════════');
  log.info('  QYRO Watch Mode');
  log.info(`  Monitoring: ${RAW_DIR}`);
  log.info(`  Poll interval: ${POLL_MS / 1000}s`);
  log.info('  Press Ctrl+C to stop');
  log.info('═══════════════════════════════════════════════════\n');

  // Pre-populate with existing files (don't re-process)
  if (fs.existsSync(RAW_DIR)) {
    fs.readdirSync(RAW_DIR)
      .filter(f => FLOW_REGEX.test(f))
      .forEach(f => processed.add(f));

    log.info(`Skipping ${processed.size} existing file(s) — only processing new arrivals`);
  }

  while (true) {
    await scanRawDir();
    await sleep(POLL_MS);
  }
}

process.on('SIGINT', () => {
  log.info('\nWatch mode stopped');
  process.exit(0);
});

watchLoop().catch(err => {
  createLogger('watch').error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
