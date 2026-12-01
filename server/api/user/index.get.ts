import { auth } from "~/server/auth";
import { isUserAdmin, profilePictureUrl, visibleUser } from "~/server/utils/userVisibility";
import type { User } from "../../../types/session";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const session = await auth.api.getSession({ headers: event.headers });
  const viewer = session?.user as User | undefined;
  const where = { isBanned: false, isArchived: false };
  const fullProfile = {
    Demographic: { include: { kids: true } },
    CreatedEvents: true,
    SignUps: true,
    Reports: true,
    PotentialOffenses: true,
  } as const;

  if (isUserAdmin(viewer)) {
    const users = await prisma.user.findMany({ where, include: fullProfile });
    return { Users: users.map(user => ({ ...user, profilePic: profilePictureUrl(user.profilePic), phoneNum: user.Demographic?.phoneNum ?? null })) };
  }

  const users = await prisma.user.findMany({
    where,
    select: { id: true, firstname: true, lastname: true, profilePic: true, SignUps: true },
  });
  const ownUser = viewer && await prisma.user.findFirst({
    where: { ...where, id: viewer.id },
    include: fullProfile,
  });

  return {
    Users: users.map(user => ownUser?.id === user.id
      ? { ...ownUser, profilePic: profilePictureUrl(ownUser.profilePic), phoneNum: ownUser.Demographic?.phoneNum ?? null }
      : visibleUser(user, undefined)),
  };
});
