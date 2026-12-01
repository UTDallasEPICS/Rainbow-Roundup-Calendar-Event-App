import { obscureSignupCounts } from "~/server/utils/eventSignupCounts";
import type { PrismaClient, User } from "~/prisma/generated/client";
import { defineEventHandler, getQuery, setResponseStatus } from "h3";
import { auth } from "~/server/auth";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma as PrismaClient;
  const query = getQuery(event);
  const userId = query.userId as string;
  const eventId = query.eventId as string;
  const session = await auth.api.getSession({
        headers:  event.headers
    })
  const user = session?.user as User | undefined;

  try {
    if (!userId || !eventId) {
      setResponseStatus(event, 400);
      return {
        error: "Missing userId or eventId in query parameters",
      };
    }

    let includeSettings = {}
    
    if (!user || (!["SUPER", "ADMIN"].includes(user.role))) {
        includeSettings = { Event: true, User: {
            select: {
            id: true,
            firstname: true,
            lastname: true,
            profilePic: true
            }
        } }
    }
    else {
        includeSettings = { Event: true, User: true };
    }

    const signUp = await prisma.signUp.findUnique({
      where: {
        userId_eventId: { userId, eventId }, // compound key from schema
      },
      include: includeSettings,
    });

    if (!signUp) {
      setResponseStatus(event, 404);
      return {
        error: `No signup found for userId=${userId} and eventId=${eventId}`,
      };
    }
    const canViewBreakdown = user?.role === "SUPER" || user?.role === "ADMIN";

    setResponseStatus(event, 200);
    return {
      signUp: canViewBreakdown ? signUp : obscureSignupCounts(signUp),
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Failed to fetch signup: ${message}`,
    };
  }
});
