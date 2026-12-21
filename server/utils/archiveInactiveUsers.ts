import moment from 'moment-timezone';
import prisma from './prisma';

const INACTIVE_YEARS = 3;

export async function archiveInactiveUsers() {
  const cutoff = moment.tz('America/Chicago').subtract(INACTIVE_YEARS, 'years').toDate();

  const result = await prisma.$transaction(async (tx) => {
    const inactiveUsers = await tx.user.findMany({
      where: {
        isArchived: false,
        lastLoginAt: { lt: cutoff },
      },
      select: { id: true },
    });
    const inactiveUserIds = inactiveUsers.map((u) => u.id);

    if (inactiveUserIds.length === 0) {
      return { users: 0 };
    }

    await tx.signUp.deleteMany({ where: { userId: { in: inactiveUserIds } } });
    await tx.session.deleteMany({ where: { userId: { in: inactiveUserIds } } });

    const archivedUsers = await tx.user.updateMany({
      where: { id: { in: inactiveUserIds } },
      data: { isArchived: true },
    });

    return { users: archivedUsers.count };
  });

  console.log(`[cron] Inactive user archive complete (cutoff: ${cutoff.toISOString()}):`, result);
  return result;
}
