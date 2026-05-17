import { execFile } from 'child_process';
import { promisify } from 'util';
import { createLogger } from './logger';

const execFileAsync = promisify(execFile);
const log = createLogger('shell');

export async function exec(
  command: string,
  args: string[],
  opts: { cwd?: string; timeout?: number } = {}
): Promise<{ stdout: string; stderr: string }> {
  const cmdStr = `${command} ${args.join(' ')}`;
  log.debug(`$ ${cmdStr}`);

  try {
    const result = await execFileAsync(command, args, {
      cwd:     opts.cwd ?? process.cwd(),
      timeout: opts.timeout ?? 300_000,
      maxBuffer: 50 * 1024 * 1024,
    });
    return result as { stdout: string; stderr: string };
  } catch (err: unknown) {
    const e = err as { message?: string; stderr?: string; code?: number };
    throw new Error(
      `Command failed: ${cmdStr}\n` +
      `Code: ${e.code ?? 'unknown'}\n` +
      `Stderr: ${e.stderr ?? e.message ?? String(err)}`
    );
  }
}

export async function ffmpeg(args: string[], opts?: { cwd?: string; timeout?: number }): Promise<void> {
  await exec('ffmpeg', ['-y', ...args], opts);
}

export async function checkFfmpeg(): Promise<boolean> {
  try {
    await exec('ffmpeg', ['-version']);
    return true;
  } catch {
    return false;
  }
}
