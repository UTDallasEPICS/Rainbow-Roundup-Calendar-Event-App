import { defineEventHandler, getRouterParam, readBody, createError } from "h3";
import { getCalendarClient } from "~/server/utils/googleCalendar";
import {
  formatEventForGoogle,
  formatEventForResponse,
} from "~/server/utils/eventFormatter.ts";
import { auth } from "~/server/auth";
import type { User } from "~/prisma/generated/client";

export default defineEventHandler(async (event) => {
  const session = await auth.api.getSession({
    headers: event.headers,
  });
  const user = session?.user as User | undefined;

  if (!user || !["SUPER", "ADMIN"].includes(user.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Unauthenticated",
    });
  }

  const eventId = getRouterParam(event, "id");
  if (!eventId) {
    throw createError({
      statusCode: 400,
      statusMessage: "Event ID is required",
    });
  }

  const body = await readBody(event);
  const calendar = getCalendarClient();

  try {
    const response = await calendar.events.update({
      calendarId: process.env.NUXT_GOOGLE_CALENDAR_ID!,
      eventId,
      requestBody: formatEventForGoogle({
        ...body,
        timeZone: "UTC",
      }),
    });

    return formatEventForResponse(response.data);
  } catch (error: unknown) {
    const err = error as { response?: { status?: number }; message?: string };
    if (err.response?.status === 404) {
      throw createError({
        statusCode: 404,
        statusMessage: "Event not found",
      });
    }

    console.error(
      `Error updating Google Calendar event with ID "${eventId}":`,
      error,
    );
    throw createError({
      statusCode: 500,
      statusMessage: "Failed to update event",
    });
  }
});
