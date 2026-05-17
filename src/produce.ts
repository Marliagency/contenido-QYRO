import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { loadEnv } from './utils/env-loader';
import { createLogger } from './utils/logger';
import { checkFfmpeg } from './utils/shell';

import { recordFlows }               from './recorder/index';
import { generateAllCopy }            from './copy/index';
import { generateAudioForFlow }       from './audio/index';
import { editFlow }                   from './editor/index';
import { enhanceVideo }               from './enhance/index';
import { transcribeAudio, burnCaptions } from './captions/index';
import { generateBrandingImages }     from './branding/index';
import { validateAll }                from './validate/index';
import { generateLifestylePrompts }   from './prompts/index';
import { getCachedCopy }              from './utils/copy-cache';
import { ensureFonts }                from './utils/fonts';
import type { Copy }                   from './copy/index';

const log = createLogger('produce');

// ─── Manifest types ──────────────────────────────────────────────────────────

interface AssetFiles {
  tiktok?:           string;
  instagram_reels?:  string;
  instagram_feed?:   string;
  meta_ads?:         string;
}

interface ManifestAsset {
  id:                 string;
  type:               'video_demo' | 'video_lifestyle_prompt' | 'image_branding';
  files:              AssetFiles;
  copy_file?:         string;
  captions_file?:     string;
  validation_status:  'passed' | 'failed' | 'skipped';
  validation_errors:  string[];
  ready_to_publish:   boolean;
}

interface Manifest {
  generated_at:      string;
  session_id:        string;
  app:               string;
  assets:            ManifestAsset[];
  stats: {
    total_assets:      number;
    ready:             number;
    failed:            number;
    lifestyle_prompts: string;
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ensureDirs(): void {
  const dirs = [
    'output/videos/raw', 'output/videos/edited', 'output/videos/final',
    'output/images', 'output/copy', 'output/prompts',
    'output/captions', 'output/reports',
    'output/audio/voiceover', 'output/audio/music',
    'templates/html', 'assets/logo', 'assets/music', 'assets/fonts',
  ];
  for (const d of dirs) {
    fs.mkdirSync(path.join(process.cwd(), d), { recursive: true });
  }
}

function updateProgress(content: string): void {
  fs.writeFileSync(path.join(process.cwd(), 'PROGRESS.md'), content);
}

// ─── Pipeline ─────────────────────────────────────────────────────────────────

function parseFlags(): { skipRecord: boolean; skipAudio: boolean; skipEdit: boolean; only?: string } {
  const args = process.argv.slice(2);
  return {
    skipRecord: args.includes('--skip-record'),
    skipAudio:  args.includes('--skip-audio'),
    skipEdit:   args.includes('--skip-edit'),
    only:       args.find(a => a.startsWith('--only='))?.split('=')[1],
  };
}

export async function runPipeline(): Promise<void> {
  const sessionId = uuidv4();
  const startTime = Date.now();
  const flags     = parseFlags();

  log.info('═══════════════════════════════════════════════════');
  log.info('  QYRO Content Production Pipeline');
  log.info(`  Session: ${sessionId}`);
  if (flags.only) log.info(`  Mode: only=${flags.only}`);
  log.info('═══════════════════════════════════════════════════');

  loadEnv();
  ensureDirs();

  // Check prerequisites
  const hasFfmpeg = await checkFfmpeg();
  if (!hasFfmpeg) {
    log.warn('ffmpeg not found — video editing will fail. Install with:');
    log.warn('  macOS:  brew install ffmpeg');
    log.warn('  Ubuntu: sudo apt install ffmpeg');
    log.warn('  Windows: winget install ffmpeg');
  }

  const manifest: Manifest = {
    generated_at: new Date().toISOString(),
    session_id:   sessionId,
    app:          'QYRO',
    assets:       [],
    stats: { total_assets: 0, ready: 0, failed: 0, lifestyle_prompts: '' },
  };

  // ── Step 0: Download fonts ───────────────────────────────────────────────
  try {
    await ensureFonts();
  } catch (err) {
    log.warn(`Font download failed (non-fatal): ${err instanceof Error ? err.message : String(err)}`);
  }

  // ── Step 1: Generate lifestyle prompts (no APIs needed) ──────────────────
  log.info('\n[1/9] Generating lifestyle prompts...');
  try {
    const promptsPath = generateLifestylePrompts();
    manifest.stats.lifestyle_prompts = promptsPath;
    log.success('Lifestyle prompts generated');
  } catch (err) {
    log.error(`Prompts failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // ── Step 2: Generate all copy (with cache) ──────────────────────────────
  log.info('\n[2/9] Generating copy with Claude (cached if available)...');
  const forceRegen = process.argv.includes('--force-copy');
  let allCopy: Copy[] = [];
  try {
    const flows2 = ['onboarding', 'dashboard', 'ai-action'] as const;

    for (const flowId of flows2) {
      const cached = forceRegen ? null : getCachedCopy(flowId);
      if (cached) {
        allCopy.push(cached);
      }
    }

    const uncachedFlows = flows2.filter(f =>
      !allCopy.find(c => c.asset_id === f)
    );

    if (uncachedFlows.length > 0) {
      const fresh = await generateAllCopy();
      allCopy = [...allCopy, ...fresh.filter(c =>
        uncachedFlows.includes(c.asset_id as typeof flows2[number])
      )];
    }

    log.success(`Copy ready for ${allCopy.length} flows (${flows2.length - uncachedFlows.length} from cache)`);
  } catch (err) {
    log.error(`Copy generation failed: ${err instanceof Error ? err.message : String(err)}`);
    log.warn('Continuing without copy...');
  }

  // ── Step 3: Record app flows ─────────────────────────────────────────────
  log.info('\n[3/9] Recording app flows with Playwright...');
  let rawVideos: Record<string, string> = {};
  try {
    rawVideos = await recordFlows();
    log.success(`Recorded ${Object.keys(rawVideos).length} flows`);
  } catch (err) {
    log.error(`Recording failed: ${err instanceof Error ? err.message : String(err)}`);
    log.warn('Skipping recording — manually place .mp4/.webm files in output/videos/raw/');
  }

  // ── Steps 4–8: Per-flow processing ───────────────────────────────────────
  const flows = ['onboarding', 'dashboard', 'ai-action'] as const;

  for (const flow of flows) {
    log.info(`\n[4-8/9] Processing flow: ${flow}`);

    const copy = allCopy.find(c => c.asset_id === flow);
    const rawInput = rawVideos[flow];

    // Audio
    let audio;
    try {
      if (copy) {
        log.info(`  [audio] Generating voiceover and music...`);
        audio = await generateAudioForFlow(flow, copy);
      } else {
        log.warn(`  [audio] No copy for ${flow} — skipping audio`);
      }
    } catch (err) {
      log.error(`  [audio] Failed: ${err instanceof Error ? err.message : String(err)}`);
    }

    // Edit
    let editedVideos: Record<string, string> = {};
    if (hasFfmpeg && rawInput && audio) {
      try {
        log.info(`  [editor] Editing videos...`);
        editedVideos = await editFlow(
          flow,
          rawInput,
          audio,
          copy?.overlay_text ?? 'Tu mejor versión, hábito a hábito'
        );
      } catch (err) {
        log.error(`  [editor] Failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    // Enhance + captions per video
    for (const [slug, editedPath] of Object.entries(editedVideos)) {
      const finalFilename = `${slug}_final.mp4`;
      let   finalPath     = editedPath;

      try {
        log.info(`  [enhance] Upscaling ${slug}...`);
        finalPath = await enhanceVideo(editedPath, finalFilename);
      } catch (err) {
        log.error(`  [enhance] Failed for ${slug}: ${err instanceof Error ? err.message : String(err)}`);
      }

      let srtPath: string | undefined;
      if (audio?.voiceover?.['15s']) {
        try {
          log.info(`  [captions] Transcribing ${slug}...`);
          srtPath = await transcribeAudio(audio.voiceover['15s']);

          const captionedPath = finalPath.replace('_final.mp4', '_captioned.mp4');

          const platform = slug.includes('9x16') || slug.includes('9_16') ? 'tiktok'
            : slug.includes('16x9') || slug.includes('16_9') ? 'meta_ads'
            : 'instagram_reels';

          await burnCaptions({
            platform,
            videoPath:  finalPath,
            srtPath,
            outputPath: captionedPath,
          });

          finalPath = captionedPath;
        } catch (err) {
          log.error(`  [captions] Failed for ${slug}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      const asset: ManifestAsset = {
        id:   slug,
        type: 'video_demo',
        files: {
          tiktok:          slug.includes('9x16') ? finalPath : undefined,
          instagram_reels: slug.includes('9x16') ? finalPath : undefined,
          instagram_feed:  slug.includes('1x1')  ? finalPath : undefined,
          meta_ads:        slug.includes('16x9') ? finalPath : undefined,
        },
        copy_file:         copy ? path.join(process.cwd(), 'output', 'copy', `${flow}.json`) : undefined,
        captions_file:     srtPath,
        validation_status: 'skipped',
        validation_errors: [],
        ready_to_publish:  false,
      };

      manifest.assets.push(asset);
    }
  }

  // ── Step 7: Branding images ──────────────────────────────────────────────
  log.info('\n[7/9] Generating branding images...');
  try {
    const imagePaths = await generateBrandingImages();
    log.success(`Generated ${imagePaths.length} branding images`);

    for (const imgPath of imagePaths) {
      manifest.assets.push({
        id:                path.basename(imgPath, '.png'),
        type:              'image_branding',
        files:             { instagram_feed: imgPath },
        validation_status: 'skipped',
        validation_errors: [],
        ready_to_publish:  false,
      });
    }
  } catch (err) {
    log.error(`Branding failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // ── Step 8: Validate all ─────────────────────────────────────────────────
  log.info('\n[8/9] Validating all assets...');
  if (hasFfmpeg) {
    try {
      const videoFiles = manifest.assets
        .filter(a => a.type === 'video_demo')
        .flatMap(a => Object.values(a.files).filter((f): f is string => Boolean(f)));

      const imageFiles = manifest.assets
        .filter(a => a.type === 'image_branding')
        .flatMap(a => Object.values(a.files).filter((f): f is string => Boolean(f)));

      const { videos, images } = await validateAll(videoFiles, imageFiles);

      for (const vv of videos) {
        const asset = manifest.assets.find(a =>
          Object.values(a.files).includes(vv.file)
        );
        if (asset) {
          asset.validation_status  = vv.passed ? 'passed' : 'failed';
          asset.validation_errors  = vv.errors;
          asset.ready_to_publish   = vv.passed;
        }
      }

      for (const iv of images) {
        const asset = manifest.assets.find(a =>
          Object.values(a.files).includes(iv.file)
        );
        if (asset) {
          asset.validation_status  = iv.passed ? 'passed' : 'failed';
          asset.validation_errors  = iv.errors;
          asset.ready_to_publish   = iv.passed;
        }
      }
    } catch (err) {
      log.error(`Validation failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  } else {
    log.warn('Skipping validation — ffmpeg not available');
  }

  // ── Step 9: Manifest + Report ────────────────────────────────────────────
  log.info('\n[9/9] Writing manifest and report...');

  manifest.stats.total_assets = manifest.assets.length;
  manifest.stats.ready        = manifest.assets.filter(a => a.ready_to_publish).length;
  manifest.stats.failed       = manifest.assets.filter(a => a.validation_status === 'failed').length;

  fs.writeFileSync(
    path.join(process.cwd(), 'manifest.json'),
    JSON.stringify(manifest, null, 2)
  );

  try {
    const { generateReport } = await import('./report');
    const reportPath = generateReport();
    log.success(`HTML report → ${reportPath}`);
  } catch (err) {
    log.warn(`Report generation skipped: ${err instanceof Error ? err.message : String(err)}`);
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(0);

  const progressContent = `# QYRO Production Progress
> Última ejecución: ${new Date().toISOString()}
> Session: ${sessionId}
> Tiempo: ${elapsed}s

## Estado

| Assets totales | Listos | Fallaron |
|---------------|--------|---------|
| ${manifest.stats.total_assets} | ${manifest.stats.ready} | ${manifest.stats.failed} |

## Assets listos para publicar
${manifest.assets.filter(a => a.ready_to_publish).map(a => `- ✅ ${a.id} (${a.type})`).join('\n') || '- Ninguno todavía'}

## Assets con errores
${manifest.assets.filter(a => a.validation_status === 'failed').map(a => `- ❌ ${a.id}: ${a.validation_errors.join(', ')}`).join('\n') || '- Ninguno'}

## Próximos pasos
1. Revisar assets en \`/output/\`
2. Descargar prompts de lifestyle en \`/output/prompts/qyro_lifestyle_prompts.md\`
3. Generar videos lifestyle con Kling/Runway usando los prompts
4. Colocar los videos lifestyle en \`/output/videos/raw/\` y re-ejecutar

## Archivos clave
- Manifest: \`manifest.json\`
- Copy: \`output/copy/\`
- Videos finales: \`output/videos/final/\`
- Imágenes: \`output/images/\`
- Prompts: \`output/prompts/qyro_lifestyle_prompts.md\`
`;

  updateProgress(progressContent);

  log.info('\n═══════════════════════════════════════════════════');
  log.success(`Pipeline complete in ${elapsed}s`);
  log.info(`  Total assets:  ${manifest.stats.total_assets}`);
  log.success(`  Ready:         ${manifest.stats.ready}`);
  if (manifest.stats.failed > 0) {
    log.error(`  Failed:        ${manifest.stats.failed}`);
  }
  log.info(`  Manifest:      manifest.json`);
  log.info(`  Progress:      PROGRESS.md`);
  log.info('═══════════════════════════════════════════════════\n');
}

// Entry point
runPipeline().catch(err => {
  const log2 = createLogger('produce');
  log2.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  if (err instanceof Error && err.stack) {
    log2.error(err.stack);
  }
  process.exit(1);
});
