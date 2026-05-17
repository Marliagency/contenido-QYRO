import { z } from 'zod';

export const AssetFilesSchema = z.object({
  tiktok:           z.string().optional(),
  instagram_reels:  z.string().optional(),
  instagram_feed:   z.string().optional(),
  meta_ads:         z.string().optional(),
});

export const ManifestAssetSchema = z.object({
  id:                 z.string(),
  type:               z.enum(['video_demo', 'video_lifestyle_prompt', 'image_branding']),
  files:              AssetFilesSchema,
  copy_file:          z.string().optional(),
  captions_file:      z.string().optional(),
  validation_status:  z.enum(['passed', 'failed', 'skipped']),
  validation_errors:  z.array(z.string()),
  ready_to_publish:   z.boolean(),
});

export const ManifestSchema = z.object({
  generated_at:  z.string().datetime(),
  session_id:    z.string().uuid(),
  app:           z.literal('QYRO'),
  assets:        z.array(ManifestAssetSchema),
  stats: z.object({
    total_assets:      z.number().int().nonnegative(),
    ready:             z.number().int().nonnegative(),
    failed:            z.number().int().nonnegative(),
    lifestyle_prompts: z.string(),
  }),
});

export type ManifestAsset = z.infer<typeof ManifestAssetSchema>;
export type Manifest      = z.infer<typeof ManifestSchema>;

export function validateManifest(raw: unknown): Manifest {
  const result = ManifestSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid manifest.json: ${result.error.message}`);
  }
  return result.data;
}
