import * as fs from 'fs';
import * as path from 'path';
import { generateCalendar, saveCalendar } from './index';
import { renderCalendarHtml } from './render-html';
import { createLogger } from '../utils/logger';

const log = createLogger('calendar');

const args      = process.argv.slice(2);
const startDate = args[args.indexOf('--start') + 1];

log.info('Generating QYRO content calendar...');
const cal = generateCalendar(startDate);
saveCalendar(cal);

const html     = renderCalendarHtml(cal);
const htmlPath = path.join(process.cwd(), 'output', 'calendar', 'calendar.html');
fs.writeFileSync(htmlPath, html);

log.success(`Calendar HTML → ${htmlPath}`);
log.success(`Total posts: ${cal.stats.total}`);
log.info('By platform:');
for (const [pl, n] of Object.entries(cal.stats.by_platform)) {
  log.info(`  ${pl}: ${n}`);
}
log.info('By week:');
for (const [wk, n] of Object.entries(cal.stats.by_week)) {
  log.info(`  ${wk}: ${n}`);
}
log.info(`\nStart: ${cal.start_date}  End: ${cal.end_date}`);
log.info('\nNext steps:');
log.info('  1. Add credentials to .env (META_ACCESS_TOKEN, IG_BUSINESS_ID, FB_PAGE_ID)');
log.info('  2. npm run scheduler   ← publica automáticamente en su hora');
log.info('  3. npm run publish:now ← publica posts pendientes de HOY manualmente');
