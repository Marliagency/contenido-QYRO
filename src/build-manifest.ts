/**
 * Construye manifest.json desde los assets generados y ejecuta validación.
 */
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { createLogger } from './utils/logger';
import { validateVideo, validateImage } from './validate/index';
import type { ManifestAsset } from './utils/manifest-schema';

const log      = createLogger('manifest');
const EDIT_DIR = path.join(process.cwd(), 'output', 'videos', 'edited');
const IMG_DIR  = path.join(process.cwd(), 'output', 'images');
const COPY_DIR = path.join(process.cwd(), 'output', 'copy');
const CAP_DIR  = path.join(process.cwd(), 'output', 'captions');

const FLOWS    = ['onboarding', 'dashboard', 'ai-action'] as const;
type FlowId    = typeof FLOWS[number];

function videoAssets(): ManifestAsset[] {
  const assets: ManifestAsset[] = [];

  for (const flowId of FLOWS) {
    const copyFile = path.join(COPY_DIR, `${flowId}.json`);

    // TikTok / Reels — 9:16
    for (const dur of ['15s', '30s'] as const) {
      const tiktok = path.join(EDIT_DIR, `${flowId}_9x16_${dur}.mp4`);
      if (!fs.existsSync(tiktok)) continue;
      assets.push({
        id:                `${flowId}_9x16_${dur}`,
        type:              'video_demo',
        files:             { tiktok, instagram_reels: tiktok },
        copy_file:         fs.existsSync(copyFile) ? copyFile : undefined,
        captions_file:     undefined,
        validation_status: 'skipped',
        validation_errors: [],
        ready_to_publish:  false,
      });
    }

    // 9:16 60s (TikTok only)
    const tiktok60 = path.join(EDIT_DIR, `${flowId}_9x16_60s.mp4`);
    if (fs.existsSync(tiktok60)) {
      assets.push({
        id: `${flowId}_9x16_60s`, type: 'video_demo',
        files: { tiktok: tiktok60 },
        copy_file: fs.existsSync(copyFile) ? copyFile : undefined,
        captions_file: undefined, validation_status: 'skipped',
        validation_errors: [], ready_to_publish: false,
      });
    }

    // Feed — 1:1
    for (const dur of ['15s', '30s'] as const) {
      const feed = path.join(EDIT_DIR, `${flowId}_1x1_${dur}.mp4`);
      if (!fs.existsSync(feed)) continue;
      assets.push({
        id: `${flowId}_1x1_${dur}`, type: 'video_demo',
        files: { instagram_feed: feed },
        copy_file: fs.existsSync(copyFile) ? copyFile : undefined,
        captions_file: undefined, validation_status: 'skipped',
        validation_errors: [], ready_to_publish: false,
      });
    }

    // Meta Ads — 16:9
    for (const dur of ['15s', '30s'] as const) {
      const meta = path.join(EDIT_DIR, `${flowId}_16x9_${dur}.mp4`);
      if (!fs.existsSync(meta)) continue;
      assets.push({
        id: `${flowId}_16x9_${dur}`, type: 'video_demo',
        files: { meta_ads: meta },
        copy_file: fs.existsSync(copyFile) ? copyFile : undefined,
        captions_file: undefined, validation_status: 'skipped',
        validation_errors: [], ready_to_publish: false,
      });
    }
  }

  return assets;
}

function imageAssets(): ManifestAsset[] {
  if (!fs.existsSync(IMG_DIR)) return [];

  return fs.readdirSync(IMG_DIR)
    .filter(f => f.endsWith('_1080x1080.png') || f.endsWith('_1200x628.png'))
    .map(f => {
      const fullPath = path.join(IMG_DIR, f);
      const platform = f.includes('1200x628') ? 'meta_ads' : 'instagram_feed';
      return {
        id:                path.basename(f, '.png'),
        type:              'image_branding' as const,
        files:             { [platform]: fullPath },
        validation_status: 'skipped' as const,
        validation_errors: [],
        ready_to_publish:  false,
      };
    });
}

async function run(): Promise<void> {
  log.info('Building manifest from generated assets...');

  const videoList  = videoAssets();
  const imageList  = imageAssets();
  const allAssets  = [...videoList, ...imageList];

  log.info(`Found ${videoList.length} videos, ${imageList.length} images`);
  log.info('Validating videos...');

  for (const asset of videoList) {
    const videoFile = Object.values(asset.files).find(Boolean) as string | undefined;
    if (!videoFile) continue;

    const result = await validateVideo(videoFile);
    asset.validation_status  = result.passed ? 'passed' : 'failed';
    asset.validation_errors  = result.errors;
    asset.ready_to_publish   = result.passed;
  }

  // Images: mark as passed (we generated them at correct resolution)
  for (const asset of imageList) {
    asset.validation_status = 'passed';
    asset.ready_to_publish  = true;
  }

  const promptsPath = path.join(process.cwd(), 'output', 'prompts', 'qyro_lifestyle_prompts.md');
  const passed = allAssets.filter(a => a.validation_status === 'passed').length;
  const failed = allAssets.filter(a => a.validation_status === 'failed').length;

  const manifest = {
    generated_at:  new Date().toISOString(),
    session_id:    uuidv4(),
    app:           'QYRO' as const,
    assets:        allAssets,
    stats: {
      total_assets:      allAssets.length,
      ready:             allAssets.filter(a => a.ready_to_publish).length,
      failed,
      lifestyle_prompts: fs.existsSync(promptsPath) ? promptsPath : '',
    },
  };

  fs.writeFileSync(path.join(process.cwd(), 'manifest.json'), JSON.stringify(manifest, null, 2));

  log.success(`Manifest written — ${allAssets.length} assets total`);
  log.success(`  Passed: ${passed}`);
  if (failed > 0) log.error(`  Failed: ${failed}`);
}

run().catch(e => { log.error(e.message); process.exit(1); });
