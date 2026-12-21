import { useScheduler } from '#scheduler';
import { purgeArchive } from '../utils/purgeArchive';

export default defineNitroPlugin(() => {
  startArchiveScheduler();
});

function startArchiveScheduler() {
  console.log('[cron] Archive purge scheduler starting (runs every 3 years, does not run on startup)...');
  const scheduler = useScheduler();

  // Standard 5-field cron cannot express "every 3 years" directly, so check yearly on Jan 1 at midnight
  // and only execute when the year is divisible by 3. Never runs on startup.
  scheduler.run(async () => {
    const year = new Date().getFullYear();
    if (year % 3 !== 0) {
      return;
    }

    console.log(`[cron] Running 3-year archive purge for ${year}...`);
    try {
      await purgeArchive();
    } catch (err) {
      console.error('[cron] Error purging archive:', err);
    }
  }).cron('0 0 1 1 *', 'America/Chicago');
}
