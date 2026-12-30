import type { PrismaClient } from "~/prisma/generated/client";
import { getCalendarClient } from "./googleCalendar";

export interface SyncableEvent {
  id: string;
  googleCalendarEventId: string | null;
  title: string;
  description: string;
  location: string | null;
  startTime: Date;
  endTime: Date;
  isArchived: boolean;
}

export interface GoogleSyncResult {
  synced: boolean;
  skipped?: boolean;
  googleCalendarEventId?: string | null;
  error?: string;
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(
    process.env.NUXT_GOOGLE_CALENDAR_ID &&
      process.env.NUXT_GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.NUXT_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  );
}

function toGoogleRequestBody(dbEvent: SyncableEvent) {
  return {
    summary: dbEvent.title,
    description: dbEvent.description || "",
    location: dbEvent.location || undefined,
    start: {
      dateTime: dbEvent.startTime.toISOString(),
      timeZone: "UTC",
    },
    end: {
      dateTime: dbEvent.endTime.toISOString(),
      timeZone: "UTC",
    },
  };
}

function getGoogleErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const err = error as { code?: number; status?: number; response?: { status?: number } };
  return err.response?.status ?? err.status ?? err.code;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Best-effort mirror of a newly created DB event to Google Calendar.
 * Never throws: the database remains the source of truth.
 */
export async function syncEventCreateToGoogle(
  prisma: PrismaClient,
  dbEvent: SyncableEvent,
): Promise<GoogleSyncResult> {
  if (!isGoogleCalendarConfigured()) {
    return { synced: false, skipped: true };
  }

  try {
    const calendar = getCalendarClient();
    const response = await calendar.events.insert({
      calendarId: process.env.NUXT_GOOGLE_CALENDAR_ID!,
      requestBody: toGoogleRequestBody(dbEvent),
    });

    const googleId = response.data.id ?? null;
    if (googleId && googleId !== dbEvent.googleCalendarEventId) {
      await prisma.event.update({
        where: { id: dbEvent.id },
        data: { googleCalendarEventId: googleId },
      });
    }

    return { synced: true, googleCalendarEventId: googleId };
  } catch (error) {
    console.warn(
      `[google-calendar-sync] Failed to create mirrored event for DB event ${dbEvent.id}:`,
      getErrorMessage(error),
    );
    return { synced: false, error: getErrorMessage(error) };
  }
}

/**
 * Best-effort mirror of an updated DB event to Google Calendar.
 * Falls back to inserting if the mirrored event is missing (404/410) and the event is not archived.
 * Never throws: the database remains the source of truth.
 */
export async function syncEventUpdateToGoogle(
  prisma: PrismaClient,
  dbEvent: SyncableEvent,
): Promise<GoogleSyncResult> {
  if (!isGoogleCalendarConfigured()) {
    return { synced: false, skipped: true };
  }

  if (dbEvent.isArchived) {
    return syncEventDeleteFromGoogle(dbEvent);
  }

  // Legacy events created before decoupling reused the Google event ID as Event.id.
  const targetId = dbEvent.googleCalendarEventId ?? dbEvent.id;

  try {
    const calendar = getCalendarClient();
    await calendar.events.update({
      calendarId: process.env.NUXT_GOOGLE_CALENDAR_ID!,
      eventId: targetId,
      requestBody: toGoogleRequestBody(dbEvent),
    });

    if (!dbEvent.googleCalendarEventId) {
      await prisma.event.update({
        where: { id: dbEvent.id },
        data: { googleCalendarEventId: targetId },
      });
    }

    return { synced: true, googleCalendarEventId: targetId };
  } catch (error) {
    const status = getGoogleErrorStatus(error);
    if (status === 404 || status === 410) {
      return syncEventCreateToGoogle(prisma, dbEvent);
    }

    console.warn(
      `[google-calendar-sync] Failed to update mirrored event ${targetId} for DB event ${dbEvent.id}:`,
      getErrorMessage(error),
    );
    return { synced: false, error: getErrorMessage(error) };
  }
}

/**
 * Best-effort removal of an archived/deleted DB event from Google Calendar.
 * Treats 404/410 (already missing) as success.
 * Never throws: the database remains the source of truth.
 */
export async function syncEventDeleteFromGoogle(
  dbEvent: Pick<SyncableEvent, "id" | "googleCalendarEventId">,
): Promise<GoogleSyncResult> {
  if (!isGoogleCalendarConfigured()) {
    return { synced: false, skipped: true };
  }

  const targetId = dbEvent.googleCalendarEventId ?? dbEvent.id;

  try {
    const calendar = getCalendarClient();
    await calendar.events.delete({
      calendarId: process.env.NUXT_GOOGLE_CALENDAR_ID!,
      eventId: targetId,
    });
    return { synced: true, googleCalendarEventId: targetId };
  } catch (error) {
    const status = getGoogleErrorStatus(error);
    if (status === 404 || status === 410) {
      return { synced: true, googleCalendarEventId: targetId };
    }

    console.warn(
      `[google-calendar-sync] Failed to delete mirrored event ${targetId} for DB event ${dbEvent.id}:`,
      getErrorMessage(error),
    );
    return { synced: false, error: getErrorMessage(error) };
  }
}
