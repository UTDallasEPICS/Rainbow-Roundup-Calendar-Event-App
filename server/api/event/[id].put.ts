import {
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseStatus,
  createError,
} from "h3";
import { auth } from "~/server/auth";
import { syncEventUpdateToGoogle } from "~/server/utils/googleCalendarSync";
import type { User } from "../../../types/session";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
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

  const id = getRouterParam(event, "id");

  if (!id) {
    setResponseStatus(event, 400);
    return {
      error: "Event ID is required.",
    };
  }

  const body = await readBody(event);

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

    const updateData: {
      title?: string;
      description?: string;
      startTime?: Date;
      endTime?: Date;
      location?: string | null;
      capacity?: number | null;
      eventLat?: number | null;
      eventLong?: number | null;
    } = {};

    if (body.description !== undefined) {
      updateData.description = typeof body.description === "string" ? body.description : "";
    }
    if (body.title != null) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        setResponseStatus(event, 400);
        return { error: "Event title cannot be empty." };
      }
      updateData.title = body.title.trim();
    }

    const rawStart = body.startTime ?? body.start;
    if (rawStart != null) {
      const parsedStart = new Date(rawStart);
      if (Number.isNaN(parsedStart.getTime())) {
        setResponseStatus(event, 400);
        return { error: "Invalid startTime." };
      }
      updateData.startTime = parsedStart;
    }

    const rawEnd = body.endTime ?? body.end;
    if (rawEnd != null) {
      const parsedEnd = new Date(rawEnd);
      if (Number.isNaN(parsedEnd.getTime())) {
        setResponseStatus(event, 400);
        return { error: "Invalid endTime." };
      }
      updateData.endTime = parsedEnd;
    }

    const nextStartTime = updateData.startTime ?? existingEvent.startTime;
    const nextEndTime = updateData.endTime ?? existingEvent.endTime;
    if (nextStartTime >= nextEndTime) {
      setResponseStatus(event, 400);
      return {
        error: "EndTime must be after StartTime",
      };
    }

    if (body.location !== undefined) {
      updateData.location = typeof body.location === "string" ? body.location : null;
    }

    if (body.capacity !== undefined) {
      if (body.capacity === null || body.capacity === "") {
        updateData.capacity = null;
      } else {
        const parsedCapacity = Number(body.capacity);
        if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
          setResponseStatus(event, 400);
          return { error: "Capacity must be a positive whole number." };
        }
        updateData.capacity = parsedCapacity;
      }
    }

    if (body.eventLat !== undefined) updateData.eventLat = body.eventLat;
    if (body.eventLong !== undefined) updateData.eventLong = body.eventLong;

    const updatedEvent = await prisma.event.update({
      where: { id },
      data: updateData,
    });

    // Best-effort one-way mirror to Google Calendar after DB commit.
    const googleSync = await syncEventUpdateToGoogle(prisma, updatedEvent);
    const savedEvent =
      googleSync.googleCalendarEventId &&
      googleSync.googleCalendarEventId !== updatedEvent.googleCalendarEventId
        ? { ...updatedEvent, googleCalendarEventId: googleSync.googleCalendarEventId }
        : updatedEvent;

    setResponseStatus(event, 200);
    return {
      event: savedEvent,
      googleSync,
    };
  } catch (error) {
    setResponseStatus(event, 500);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Error updating event: ${errorMessage}`,
    };
  }
});
