import { useScheduler } from '#scheduler';
import { archiveInactiveUsers } from '../utils/archiveInactiveUsers';

export default defineNitroPlugin(() => {
  startInactiveUserArchiveScheduler();
});

function startInactiveUserArchiveScheduler() {
  console.log('[cron] Inactive user archive scheduler starting (runs daily at 3am)...');
  const scheduler = useScheduler();

  // Runs daily at 3:00 AM America/Chicago to avoid DST gaps/repeats and the midnight 3-year archive purge
  scheduler.run(async () => {
    console.log('[cron] Checking for inactive users to archive...');
    try {
      await archiveInactiveUsers();
    } catch (err) {
      console.error('[cron] Error archiving inactive users:', err);
    }
  }).cron('0 3 * * *', 'America/Chicago');
}
