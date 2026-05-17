import * as fs from 'fs';
import * as path from 'path';

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS' | 'DEBUG';

const COLORS: Record<LogLevel, string> = {
  INFO:    '\x1b[36m',
  WARN:    '\x1b[33m',
  ERROR:   '\x1b[31m',
  SUCCESS: '\x1b[32m',
  DEBUG:   '\x1b[90m',
};
const RESET = '\x1b[0m';
const BOLD  = '\x1b[1m';

function timestamp(): string {
  return new Date().toISOString().replace('T', ' ').substring(0, 19);
}

function formatLine(level: LogLevel, module: string, message: string): string {
  return `[${timestamp()}] [${level.padEnd(7)}] [${module.padEnd(12)}] ${message}`;
}

function write(level: LogLevel, module: string, message: string): void {
  const line = formatLine(level, module, message);
  const color = COLORS[level];
  const prefix = level === 'ERROR' ? `${BOLD}${color}` : color;
  process.stdout.write(`${prefix}${line}${RESET}\n`);

  const logDir = path.join(process.cwd(), 'output', 'reports');
  if (fs.existsSync(logDir)) {
    fs.appendFileSync(path.join(logDir, 'run.log'), line + '\n');
  }
}

export function createLogger(module: string) {
  return {
    info:    (msg: string) => write('INFO',    module, msg),
    warn:    (msg: string) => write('WARN',    module, msg),
    error:   (msg: string) => write('ERROR',   module, msg),
    success: (msg: string) => write('SUCCESS', module, msg),
    debug:   (msg: string) => write('DEBUG',   module, msg),
  };
}
