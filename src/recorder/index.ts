import { chromium, devices } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';
import * as readline from 'readline';
import { createLogger } from '../utils/logger';
import { sleep } from '../utils/retry';
import { requireEnv, optionalEnv } from '../utils/env-loader';

const log = createLogger('recorder');

type Flow = 'onboarding' | 'dashboard' | 'ai-action';

const FLOWS: Flow[] = ['onboarding', 'dashboard', 'ai-action'];

const RAW_DIR = path.join(process.cwd(), 'output', 'videos', 'raw');

async function askQuestion(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer);
    });
  });
}

async function humanDelay(): Promise<void> {
  await sleep(800 + Math.random() * 400);
}

async function recordOnboarding(page: import('playwright').Page): Promise<void> {
  log.info('Recording ONBOARDING flow...');
  const appUrl = requireEnv('APP_URL');

  await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 30_000 });
  await humanDelay();

  await page.screenshot({ path: path.join(RAW_DIR, 'onboarding_frame1.png') });

  const welcomeBtn = page.locator('button').filter({ hasText: /empezar|get started|comenzar|start/i }).first();
  if (await welcomeBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await welcomeBtn.click();
    await humanDelay();
  }

  const habitSelectors = page.locator('[data-habit], .habit-option, [class*="habit"]');
  const count = await habitSelectors.count();
  if (count > 0) {
    await habitSelectors.first().click();
    await humanDelay();
    if (count > 1) {
      await habitSelectors.nth(1).click();
      await humanDelay();
    }
  }

  const nextBtn = page.locator('button').filter({ hasText: /siguiente|next|continuar|continue/i }).first();
  if (await nextBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await nextBtn.click();
    await humanDelay();
  }

  await page.screenshot({ path: path.join(RAW_DIR, 'onboarding_frame2.png') });
  log.success('ONBOARDING flow recorded');
}

async function recordDashboard(page: import('playwright').Page): Promise<void> {
  log.info('Recording DASHBOARD flow...');
  const appUrl = requireEnv('APP_URL');

  await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 30_000 });
  await humanDelay();

  const dashLinks = page.locator('a, button').filter({ hasText: /dashboard|inicio|home|hábitos|habits/i }).first();
  if (await dashLinks.isVisible({ timeout: 5000 }).catch(() => false)) {
    await dashLinks.click();
    await humanDelay();
  }

  await page.screenshot({ path: path.join(RAW_DIR, 'dashboard_frame1.png') });

  const streakEl = page.locator('[class*="streak"], [data-streak], [class*="racha"]').first();
  if (await streakEl.isVisible({ timeout: 3000 }).catch(() => false)) {
    await page.evaluate(el => el.scrollIntoView({ behavior: 'smooth' }), await streakEl.elementHandle());
    await sleep(1200);
  }

  await page.mouse.move(195, 400);
  await sleep(500);
  await page.mouse.move(195, 300);
  await sleep(800);

  await page.screenshot({ path: path.join(RAW_DIR, 'dashboard_frame2.png') });
  log.success('DASHBOARD flow recorded');
}

async function recordAiAction(page: import('playwright').Page): Promise<void> {
  log.info('Recording AI-ACTION flow...');
  const appUrl = requireEnv('APP_URL');

  await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 30_000 });
  await humanDelay();

  const aiLinks = page.locator('a, button').filter({ hasText: /ia|ai|insight|análisis|analiza|sugerencia|suggest/i }).first();
  if (await aiLinks.isVisible({ timeout: 5000 }).catch(() => false)) {
    await aiLinks.click();
    await humanDelay();
  }

  await page.screenshot({ path: path.join(RAW_DIR, 'ai-action_frame1.png') });

  const analyzeBtn = page.locator('button').filter({ hasText: /analiza|analyze|ver insight|mostrar/i }).first();
  if (await analyzeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await analyzeBtn.click();
    await sleep(2000);
  }

  await page.screenshot({ path: path.join(RAW_DIR, 'ai-action_frame2.png') });
  log.success('AI-ACTION flow recorded');
}

export async function recordFlows(): Promise<Record<Flow, string>> {
  const appUrl = requireEnv('APP_URL');
  log.info(`Launching Playwright → ${appUrl}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    ...devices['iPhone 14'],
    locale: 'es-ES',
    timezoneId: 'Europe/Madrid',
  });

  const page = await context.newPage();

  // Check if login is required
  try {
    await page.goto(appUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
    const loginForm = page.locator('input[type="email"], input[type="password"]').first();
    const needsLogin = await loginForm.isVisible({ timeout: 3000 }).catch(() => false);

    if (needsLogin) {
      const email    = optionalEnv('APP_EMAIL');
      const password = optionalEnv('APP_PASSWORD');

      if (!email || !password) {
        log.warn('La app requiere login pero APP_EMAIL / APP_PASSWORD no están en .env');
        const userEmail = await askQuestion('Introduce tu email: ');
        const userPass  = await askQuestion('Introduce tu contraseña: ');
        process.env['APP_EMAIL']    = userEmail;
        process.env['APP_PASSWORD'] = userPass;
      }

      await page.fill('input[type="email"]', process.env['APP_EMAIL']!);
      await humanDelay();
      await page.fill('input[type="password"]', process.env['APP_PASSWORD']!);
      await humanDelay();
      await page.keyboard.press('Enter');
      await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 15_000 });
      log.success('Login completado');
    }
  } catch (err) {
    log.warn(`Could not check login state: ${err instanceof Error ? err.message : String(err)}`);
  }

  const outputs: Record<Flow, string> = {} as Record<Flow, string>;

  for (const flow of FLOWS) {
    const outputPath = path.join(RAW_DIR, `${flow}_raw.mp4`);
    outputs[flow] = outputPath;

    log.info(`Starting screencast for flow: ${flow}`);

    // Use Playwright's built-in video recording
    const videoContext = await browser.newContext({
      ...devices['iPhone 14'],
      locale: 'es-ES',
      recordVideo: {
        dir:  RAW_DIR,
        size: { width: 390, height: 844 },
      },
    });

    const videoPage = await videoContext.newPage();

    try {
      if (flow === 'onboarding') await recordOnboarding(videoPage);
      if (flow === 'dashboard')  await recordDashboard(videoPage);
      if (flow === 'ai-action')  await recordAiAction(videoPage);
    } finally {
      await videoContext.close();
    }

    // Playwright saves video on context close; rename to our convention
    const recorded = fs.readdirSync(RAW_DIR).find(f => f.endsWith('.webm'));
    if (recorded) {
      const src  = path.join(RAW_DIR, recorded);
      const dest = path.join(RAW_DIR, `${flow}_raw.webm`);
      fs.renameSync(src, dest);
      outputs[flow] = dest;
      log.success(`Flow '${flow}' saved → ${dest}`);
    } else {
      log.warn(`No video file found for flow '${flow}' — check Playwright output`);
    }
  }

  await browser.close();
  return outputs;
}
