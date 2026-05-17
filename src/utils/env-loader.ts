import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './logger';

const log = createLogger('env-loader');

export function loadEnv(): void {
  const envPath = path.join(process.cwd(), '.env');

  if (!fs.existsSync(envPath)) {
    log.warn('.env not found — copy .env.template to .env and fill in your API keys');
    return;
  }

  const lines = fs.readFileSync(envPath, 'utf-8').split('\n');

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;

    const idx = line.indexOf('=');
    if (idx === -1) continue;

    const key   = line.substring(0, idx).trim();
    const value = line.substring(idx + 1).trim().replace(/^["']|["']$/g, '');

    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }

  log.info('.env loaded');
}

export function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}. Check your .env file.`);
  }
  return value;
}

export function optionalEnv(key: string): string | undefined {
  return process.env[key] || undefined;
}
