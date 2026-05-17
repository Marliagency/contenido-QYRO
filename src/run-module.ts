/**
 * CLI runner for individual modules.
 * Usage: npx tsx src/run-module.ts <module>
 * Modules: prompts | copy | branding | record | check | pack | fonts
 */
import { loadEnv } from './utils/env-loader';
import { createLogger } from './utils/logger';

const log = createLogger('runner');
loadEnv();

const module_ = process.argv[2];

async function main(): Promise<void> {
  switch (module_) {
    case 'prompts': {
      const { generateLifestylePrompts } = await import('./prompts/index');
      generateLifestylePrompts();
      break;
    }
    case 'copy': {
      const { generateAllCopy } = await import('./copy/index');
      await generateAllCopy();
      break;
    }
    case 'branding': {
      const { generateBrandingImages } = await import('./branding/index');
      await generateBrandingImages();
      break;
    }
    case 'record': {
      const { recordFlows } = await import('./recorder/index');
      await recordFlows();
      break;
    }
    case 'check': {
      const { runPreflight } = await import('./check');
      await runPreflight();
      break;
    }
    case 'pack': {
      const { packContent } = await import('./pack');
      await packContent();
      break;
    }
    case 'fonts': {
      const { ensureFonts } = await import('./utils/fonts');
      await ensureFonts();
      break;
    }
    default:
      log.error(`Unknown module: ${module_}`);
      log.info('Available: prompts | copy | branding | record | check | pack | fonts');
      process.exit(1);
  }
}

main().catch(err => {
  log.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
