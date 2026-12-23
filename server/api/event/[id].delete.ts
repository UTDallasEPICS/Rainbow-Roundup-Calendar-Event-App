import { defineEventHandler, getRouterParam, setResponseStatus, createError } from "h3";
import { auth } from "~/server/auth";
import { syncEventDeleteFromGoogle } from "~/server/utils/googleCalendarSync";
import type { User } from "../../../types/session";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const id = getRouterParam(event, "id");
  const session = await auth.api.getSession({
    headers: event.headers,
  });

  const user = session?.user as User | undefined;

  if (!user?.role || (user.role !== "SUPER" && user.role !== "ADMIN")) {
    throw createError({
      statusMessage: "Unauthenticated",
      statusCode: 403,
    });
  }

  if (!id) {
    setResponseStatus(event, 400);
    return {
      error: "Event ID is required.",
    };
  }

  try {
    const existingEvent = await prisma.event.findUnique({
      where: { id },
    });

    if (!existingEvent) {
      setResponseStatus(event, 404);
      return {
        error: `No event found with ID: ${id}`,
      };
    }

    await prisma.signUp.deleteMany({ where: { eventId: id } });

    const archivedEvent = await prisma.event.update({
      where: { id },
      data: {
        isArchived: true,
      },
    });

    // Best-effort removal from Google Calendar after DB archive succeeds.
    const googleSync = await syncEventDeleteFromGoogle(existingEvent);

    setResponseStatus(event, 200);
    return {
      message: "Event archived successfully",
      event: archivedEvent,
      googleSync,
    };
  } catch (error) {
    setResponseStatus(event, 500);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Error deleting event: ${errorMessage}`,
    };
  }
});
