import prisma from './prisma';
// this runs every 3 years and kills everything in the archive related to users

export async function purgeArchive() {
  const result = await prisma.$transaction(async (tx) => {
    const archivedUsers = await tx.user.findMany({
      where: { isArchived: true },
      select: { id: true },
    });
    const archivedUserIds = archivedUsers.map((u) => u.id);

    if (archivedUserIds.length === 0) {
      return { users: 0 };
    }

    // Delete reports referencing archived users
    await tx.report.deleteMany({
      where: {
        OR: [
          { reportedUserId: { in: archivedUserIds } },
          { reporterUserId: { in: archivedUserIds } },
        ],
      },
    });

    // Delete events created by archived users (and their dependents)
    const userEventIds = (
      await tx.event.findMany({ where: { userId: { in: archivedUserIds } }, select: { id: true } })
    ).map((e) => e.id);
    if (userEventIds.length) {
      await tx.order.updateMany({
        where: { pickupEventID: { in: userEventIds } },
        data: { pickupEventID: null },
      });
      await tx.eventImage.deleteMany({ where: { eventId: { in: userEventIds } } });
      await tx.signUp.deleteMany({ where: { eventId: { in: userEventIds } } });
      await tx.event.deleteMany({ where: { id: { in: userEventIds } } });
    }

    // Delete orders belonging to archived users (and their order items)
    const userOrderIds = (
      await tx.order.findMany({ where: { userId: { in: archivedUserIds } }, select: { id: true } })
    ).map((o) => o.id);
    if (userOrderIds.length) {
      await tx.orderItem.deleteMany({ where: { orderId: { in: userOrderIds } } });
      await tx.order.deleteMany({ where: { id: { in: userOrderIds } } });
    }

    // Delete remaining user-related records (Session & Account cascade automatically)
    await tx.signUp.deleteMany({ where: { userId: { in: archivedUserIds } } });
    await tx.notification.deleteMany({ where: { userId: { in: archivedUserIds } } });
    await tx.kid.deleteMany({ where: { demographicId: { in: archivedUserIds } } });
    await tx.demographics.deleteMany({ where: { userId: { in: archivedUserIds } } });

    const deletedUsers = await tx.user.deleteMany({ where: { id: { in: archivedUserIds } } });

    return { users: deletedUsers.count };
  });

  console.log('[cron] Archive purge complete:', result);
  return result;
}
