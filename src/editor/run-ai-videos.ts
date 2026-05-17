/**
 * Genera videos de alta calidad: Gemini Imagen → ffmpeg assembler.
 * Uso: npx tsx src/editor/run-ai-videos.ts [--flow onboarding]
 */
import { loadEnv } from '../utils/env-loader';
import { createLogger } from '../utils/logger';
import { generateAllFrames, generateFrames } from './gemini-frames';
import { assembleAllFlows } from './assemble-video';
import * as fs from 'fs';

loadEnv();
const log = createLogger('run-ai-videos');

async function main(): Promise<void> {
  const args   = process.argv.slice(2);
  const flowArg = args[args.indexOf('--flow') + 1];

  log.info('═══ QYRO AI Video Generator ═══');
  log.info('Step 1: Generating app UI frames with Gemini Imagen 3...');

  let frameMap: Record<string, string[]>;

  if (flowArg) {
    frameMap = { [flowArg]: await generateFrames(flowArg) };
  } else {
    frameMap = await generateAllFrames();
  }

  const totalFrames = Object.values(frameMap).reduce((s, f) => s + f.length, 0);
  log.success(`Generated ${totalFrames} frames across ${Object.keys(frameMap).length} flows`);

  log.info('Step 2: Assembling frames into videos with ffmpeg...');
  const results = await assembleAllFlows(frameMap);

  log.success(`\nDone — ${Object.keys(results).length} videos assembled`);
  log.info('Output: output/videos/edited/');

  // Quick summary
  for (const [key, p] of Object.entries(results)) {
    const size = fs.statSync(p).size;
    log.info(`  ${key}: ${(size / 1_048_576).toFixed(1)} MB`);
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
