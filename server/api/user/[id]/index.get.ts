import { auth } from "~/server/auth";
import { canViewUserDetails, profilePictureUrl, visibleUser } from "~/server/utils/userVisibility";
import type { User } from "~/types/session"
//import type { User } from "../../../../types/session"; // i commented this out because ../ is generally bad practice but using ~ which is shorthand for home directory (or in this case project root) is better practice because it doesn't change meaning when you move this file around. 

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, "id");

  const session = await auth.api.getSession({ headers: event.headers });
  const viewer = session?.user as User | undefined;
  if (!viewer) {
    throw createError({ statusCode: 401, statusMessage: "Not authenticated." });
  }

  const prisma = event.context.prisma;
  if (canViewUserDetails(viewer, id)) { // linter freaks out when id might be undefined but id cannot be undefined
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

    if (user) return { user: { ...user, profilePic: profilePictureUrl(user.profilePic), phoneNum: user.Demographic?.phoneNum ?? null, address: user.Demographic?.address ?? null } };
  } else {
    const user = await prisma.user.findUnique({
      where: { id, isBanned: false, isArchived: false },
      select: { id: true, firstname: true, lastname: true, profilePic: true, SignUps: true },
    });

    if (user) return { user: visibleUser(user, viewer) };
  }

  throw createError({ statusCode: 404, statusMessage: "User not found." });
});
