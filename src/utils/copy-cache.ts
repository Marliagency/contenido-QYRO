/**
 * Cache de copy generado por Claude.
 * Evita llamadas redundantes a la API en re-ejecuciones del pipeline.
 * El cache se invalida si el schema del JSON no valida (versión de copy diferente).
 */
import * as fs from 'fs';
import * as path from 'path';
import { createLogger } from './logger';
import { CopySchema, type Copy } from '../copy/index';

const log = createLogger('copy-cache');

const COPY_DIR = path.join(process.cwd(), 'output', 'copy');

export function getCachedCopy(flowId: string): Copy | null {
  const filePath = path.join(COPY_DIR, `${flowId}.json`);

  if (!fs.existsSync(filePath)) return null;

  try {
    const raw     = fs.readFileSync(filePath, 'utf-8');
    const parsed  = JSON.parse(raw) as unknown;
    const result  = CopySchema.safeParse(parsed);

    if (!result.success) {
      log.warn(`Cached copy for '${flowId}' is outdated — will regenerate`);
      return null;
    }

    log.info(`Cache hit for '${flowId}' → skipping Claude API call`);
    return result.data;
  } catch {
    return null;
  }
}

export function hasCachedCopy(flowId: string): boolean {
  return getCachedCopy(flowId) !== null;
}

export function clearCopyCache(flowId?: string): void {
  if (flowId) {
    const p = path.join(COPY_DIR, `${flowId}.json`);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
      log.info(`Cache cleared for '${flowId}'`);
    }
  } else {
    const files = fs.readdirSync(COPY_DIR).filter(f => f.endsWith('.json'));
    for (const f of files) fs.unlinkSync(path.join(COPY_DIR, f));
    log.info(`Copy cache cleared (${files.length} files)`);
  }
}
