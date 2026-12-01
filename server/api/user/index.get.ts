import { obscureSignupCounts } from "~/server/utils/eventSignupCounts";
import type { User } from "~/prisma/generated/client";
import { auth } from "~/server/auth";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const session = await auth.api.getSession({
                headers:  event.headers
            })
  const user = session?.user as User | undefined;
  try {
    const users = await prisma.user.findMany({
      where: {
        isBanned: false,
        isArchived: false,
      },
      include: {
        CreatedEvents: true,
        SignUps: true,
        Reports: true,
        PotentialOffenses: true,
      },
    });
    const canViewBreakdown = user?.role === "SUPER" || user?.role === "ADMIN";
    if (!canViewBreakdown) {
      users.forEach(iuser =>{
        iuser.email = "";
        iuser.phoneNum = "";
        iuser.role = "USER"
        iuser.emailNotif = false
        iuser.nativeNotif = false
        iuser.Reports = []
        iuser.CreatedEvents = []
        iuser.PotentialOffenses = []
        const epoch = new Date(0)
        iuser.createdAt = epoch
        iuser.updatedAt = epoch
      })
    }
    setResponseStatus(event, 200);
    return {
      Users: canViewBreakdown
        ? users
        : users.map(iuser => ({ ...iuser, SignUps: iuser.SignUps.map(obscureSignupCounts) })),
    };
  } catch (error) {
    setResponseStatus(event, 500);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Error fetching users: ${errorMessage}`,
    };
  }
});
