import { createLogger } from './utils/logger';
import { checkFfmpeg } from './utils/shell';
import { loadEnv, optionalEnv } from './utils/env-loader';
import * as fs from 'fs';
import * as path from 'path';

const log = createLogger('check');

interface CheckResult {
  name:    string;
  ok:      boolean;
  detail?: string;
}

async function checkFfmpegInstalled(): Promise<CheckResult> {
  const ok = await checkFfmpeg();
  return { name: 'ffmpeg', ok, detail: ok ? undefined : 'Install: brew install ffmpeg (macOS) / sudo apt install ffmpeg (Ubuntu)' };
}

async function checkChromium(): Promise<CheckResult> {
  try {
    const { chromium } = await import('playwright');
    const browser = await chromium.launch({ headless: true });
    await browser.close();
    return { name: 'Playwright Chromium', ok: true };
  } catch (err) {
    return {
      name:   'Playwright Chromium',
      ok:     false,
      detail: `Run: npm run setup — ${err instanceof Error ? err.message.split('\n')[0] : String(err)}`,
    };
  }
}

async function checkApiKey(name: string, envKey: string, required: boolean): Promise<CheckResult> {
  const val = optionalEnv(envKey);
  if (!val) {
    return {
      name,
      ok:     !required,
      detail: required
        ? `Missing ${envKey} in .env — required`
        : `Missing ${envKey} in .env — optional (some features disabled)`,
    };
  }
  // Minimal format check
  const ok = val.length > 10;
  return { name, ok, detail: ok ? `${envKey} = ${val.substring(0, 8)}...` : `${envKey} looks invalid` };
}

async function checkLogo(): Promise<CheckResult> {
  const logoPath = path.join(process.cwd(), 'assets', 'logo', 'qyro_logo.png');
  const ok = fs.existsSync(logoPath);
  return {
    name:   'Logo asset',
    ok,
    detail: ok
      ? `Found at assets/logo/qyro_logo.png`
      : 'Place your logo at assets/logo/qyro_logo.png (PNG recommended)',
  };
}

async function checkAppUrl(): Promise<CheckResult> {
  const url = optionalEnv('APP_URL');
  if (!url) {
    return { name: 'APP_URL', ok: false, detail: 'Set APP_URL in .env' };
  }
  try {
    const axios = (await import('axios')).default;
    const res = await axios.get(url, { timeout: 10_000, validateStatus: () => true });
    const ok = res.status < 500;
    return { name: 'APP_URL reachable', ok, detail: `${url} → HTTP ${res.status}` };
  } catch (err) {
    return { name: 'APP_URL reachable', ok: false, detail: `Cannot reach ${url}: ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function checkOutputDirs(): Promise<CheckResult> {
  const required = [
    'output/videos/raw', 'output/videos/edited', 'output/videos/final',
    'output/audio/voiceover', 'output/audio/music',
    'output/images', 'output/copy', 'output/captions',
    'output/prompts', 'output/reports',
    'templates/html',
  ];
  const missing = required.filter(d => !fs.existsSync(path.join(process.cwd(), d)));
  if (missing.length > 0) {
    missing.forEach(d => fs.mkdirSync(path.join(process.cwd(), d), { recursive: true }));
  }
  return { name: 'Output directories', ok: true, detail: 'All directories ready' };
}

function printResult(r: CheckResult): void {
  const icon   = r.ok ? '✅' : '❌';
  const status = r.ok ? '\x1b[32mOK\x1b[0m' : '\x1b[31mFAIL\x1b[0m';
  const detail = r.detail ? ` \x1b[90m— ${r.detail}\x1b[0m` : '';
  process.stdout.write(`  ${icon} ${status}  ${r.name}${detail}\n`);
}

export async function runPreflight(): Promise<boolean> {
  loadEnv();

  log.info('\n════════════════════════════════════════');
  log.info('  QYRO — Preflight Check');
  log.info('════════════════════════════════════════\n');

  const checks = await Promise.all([
    checkOutputDirs(),
    checkFfmpegInstalled(),
    checkChromium(),
    checkLogo(),
    checkApiKey('Claude (Anthropic)',     'ANTHROPIC_API_KEY',  true),
    checkApiKey('ElevenLabs',             'ELEVENLABS_API_KEY', true),
    checkApiKey('OpenAI (Whisper)',        'OPENAI_API_KEY',     true),
    checkApiKey('Segmind Topaz (upscale)', 'SEGMIND_API_KEY',   false),
    checkAppUrl(),
  ]);

  process.stdout.write('\n');
  for (const r of checks) printResult(r);

  const failed   = checks.filter(r => !r.ok);
  const required = checks.filter(r => !r.ok && r.name !== 'Segmind Topaz (upscale)' && r.name !== 'Logo asset');

  process.stdout.write('\n');
  if (required.length === 0) {
    log.success('All required checks passed — ready to produce!\n');
    log.info('Run: npm run produce\n');
  } else {
    log.error(`${required.length} required check(s) failed — fix the issues above before running\n`);
  }
  if (failed.length > 0 && required.length === 0) {
    log.warn(`${failed.length} optional item(s) missing (won't block production)\n`);
  }

  return required.length === 0;
}

// Direct execution
runPreflight().then(ok => process.exit(ok ? 0 : 1)).catch(err => {
  createLogger('check').error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
