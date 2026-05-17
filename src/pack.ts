/**
 * Platform packager — organiza los assets finales en carpetas por plataforma
 * y genera un ZIP listo para entregar a un social media manager.
 *
 * Estructura del ZIP:
 *   qyro_content_[fecha]/
 *     TikTok/
 *       onboarding_9x16_15s_final.mp4
 *       onboarding_9x16_15s.srt
 *       onboarding_copy.json       ← solo el copy de TikTok
 *     Instagram_Reels/
 *     Instagram_Feed/
 *     Meta_Ads/
 *     Branding/
 *     PROMPTS_LIFESTYLE.md
 *     COPY_OVERVIEW.md
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './utils/logger';
import { loadEnv } from './utils/env-loader';
import { ManifestSchema, type Manifest } from './utils/manifest-schema';

const log = createLogger('pack');

const PLATFORM_DIRS: Record<string, string> = {
  tiktok:          'TikTok',
  instagram_reels: 'Instagram_Reels',
  instagram_feed:  'Instagram_Feed',
  meta_ads:        'Meta_Ads',
};

function copyFile(src: string, destDir: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(destDir, { recursive: true });
  const dest = path.join(destDir, path.basename(src));
  fs.copyFileSync(src, dest);
}

function extractPlatformCopy(copyPath: string, platform: string): string {
  try {
    const raw  = JSON.parse(fs.readFileSync(copyPath, 'utf-8')) as Record<string, unknown>;
    const pc   = (raw['platform_copy'] as Record<string, unknown>)?.[platform];
    const vo   = (raw['voiceover_script'] as Record<string, unknown>);
    const ot   = raw['overlay_text'] as string | undefined;

    return JSON.stringify({ platform_copy: pc, voiceover_script: vo, overlay_text: ot }, null, 2);
  } catch {
    return '{}';
  }
}

function buildCopyOverview(manifest: Manifest, packDir: string): void {
  const lines: string[] = [
    '# QYRO — Copy Overview',
    `> Generado el ${new Date().toLocaleDateString('es-ES')}`,
    '',
  ];

  const videoAssets = manifest.assets.filter(a => a.type === 'video_demo');

  for (const asset of videoAssets) {
    if (!asset.copy_file || !fs.existsSync(asset.copy_file)) continue;

    const copy = JSON.parse(fs.readFileSync(asset.copy_file, 'utf-8')) as Record<string, unknown>;
    const pc   = copy['platform_copy'] as Record<string, Record<string, unknown>> | undefined;
    const vo   = copy['voiceover_script'] as Record<string, string> | undefined;

    lines.push(`## ${asset.id.toUpperCase()}`);
    lines.push('');

    if (vo) {
      lines.push('### Voiceover Scripts');
      for (const [dur, text] of Object.entries(vo)) {
        lines.push(`**${dur}:** ${text}`);
        lines.push('');
      }
    }

    if (pc?.tiktok) {
      const tk = pc.tiktok as Record<string, string | string[]>;
      lines.push('### TikTok');
      lines.push(`**Hook:** ${tk['hook']}`);
      lines.push(`**Caption:** ${tk['caption']}`);
      lines.push(`**CTA:** ${tk['cta']}`);
      lines.push(`**Hashtags:** ${(tk['hashtags'] as string[]).join(' ')}`);
      lines.push('');
    }

    if (pc?.instagram_reels) {
      const ig = pc.instagram_reels as Record<string, string | string[]>;
      lines.push('### Instagram Reels');
      lines.push(`**Caption:** ${ig['caption']}`);
      lines.push(`**Stories Poll:** ${ig['stories_poll']}`);
      lines.push('');
    }

    if (pc?.meta_ads) {
      const ma = pc.meta_ads as Record<string, string>;
      lines.push('### Meta Ads');
      lines.push(`**Headline A:** ${ma['headline_a']}`);
      lines.push(`**Headline B:** ${ma['headline_b']}`);
      lines.push(`**Text A:** ${ma['primary_text_a']}`);
      lines.push(`**Text B:** ${ma['primary_text_b']}`);
      lines.push('');
    }

    lines.push('---');
    lines.push('');
  }

  fs.writeFileSync(path.join(packDir, 'COPY_OVERVIEW.md'), lines.join('\n'));
}

export async function packContent(): Promise<string> {
  loadEnv();

  const manifestPath = path.join(process.cwd(), 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('manifest.json not found — run npm run produce first');
  }

  const raw      = JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as unknown;
  const manifest = ManifestSchema.parse(raw);

  const dateStr  = new Date().toISOString().split('T')[0]!;
  const packDir  = path.join(process.cwd(), 'output', `qyro_content_${dateStr}`);

  log.info(`Creating content package in ${packDir}...`);

  // Create platform directories
  const dirs = [
    ...Object.values(PLATFORM_DIRS),
    'Branding',
  ];
  for (const d of dirs) {
    fs.mkdirSync(path.join(packDir, d), { recursive: true });
  }

  let copied = 0;

  for (const asset of manifest.assets) {
    if (asset.type === 'image_branding') {
      for (const filePath of Object.values(asset.files)) {
        if (!filePath) continue;
        copyFile(filePath, path.join(packDir, 'Branding'));
        copied++;
      }
      continue;
    }

    // Video assets
    for (const [platform, filePath] of Object.entries(asset.files)) {
      if (!filePath) continue;

      const platformDir = path.join(packDir, PLATFORM_DIRS[platform] ?? platform);

      // Copy video
      copyFile(filePath, platformDir);
      copied++;

      // Copy SRT for this platform (Meta Ads only gets SRT)
      if (asset.captions_file) {
        const srtDest = platform === 'meta_ads' ? platformDir : undefined;
        if (srtDest) copyFile(asset.captions_file, srtDest);
      }

      // Write platform-specific copy snippet
      if (asset.copy_file && fs.existsSync(asset.copy_file)) {
        const copySnippet = extractPlatformCopy(asset.copy_file, platform);
        const copyDest    = path.join(platformDir, `${asset.id}_copy.json`);
        fs.writeFileSync(copyDest, copySnippet);
      }
    }
  }

  // Add lifestyle prompts
  const promptsPath = manifest.stats.lifestyle_prompts;
  if (promptsPath && fs.existsSync(promptsPath)) {
    fs.copyFileSync(promptsPath, path.join(packDir, 'PROMPTS_LIFESTYLE.md'));
  }

  // Build copy overview
  buildCopyOverview(manifest, packDir);

  // Write package manifest
  fs.writeFileSync(
    path.join(packDir, 'package_info.json'),
    JSON.stringify({
      generated_at:   new Date().toISOString(),
      session_id:     manifest.session_id,
      assets_packed:  copied,
      ready_assets:   manifest.stats.ready,
      total_assets:   manifest.stats.total_assets,
    }, null, 2)
  );

  log.success(`Package created → ${packDir}`);
  log.info(`Files packed: ${copied}`);
  log.info(`Assets ready: ${manifest.stats.ready} / ${manifest.stats.total_assets}`);

  return packDir;
}

// Direct execution
packContent()
  .then(dir => {
    console.log(`\n✅ Content package ready:\n   ${dir}\n`);
  })
  .catch(err => {
    createLogger('pack').error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
