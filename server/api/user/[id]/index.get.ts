import { auth } from "~/server/auth";
import { canViewUserDetails, profilePictureUrl, visibleUser } from "~/server/utils/userVisibility";
import type { User } from "../../../../types/session";

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "User ID is required." });
  }

  const session = await auth.api.getSession({ headers: event.headers });
  const viewer = session?.user as User | undefined;
  if (!viewer) {
    throw createError({ statusCode: 401, statusMessage: "Not authenticated." });
  }

  const prisma = event.context.prisma;
  if (canViewUserDetails(viewer, id)) {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        Demographic: { include: { kids: true } },
        CreatedEvents: true,
        SignUps: true,
        Reports: true,
        PotentialOffenses: true,
      },
    });

    if (user) return { user: { ...user, profilePic: profilePictureUrl(user.profilePic), phoneNum: user.Demographic?.phoneNum ?? null } };
  } else {
    const user = await prisma.user.findUnique({
      where: { id, isBanned: false, isArchived: false },
      select: { id: true, firstname: true, lastname: true, profilePic: true, SignUps: true },
    });

    if (user) return { user: visibleUser(user, viewer) };
  }

  throw createError({ statusCode: 404, statusMessage: "User not found." });
});
