import { defineEventHandler, readBody, setResponseStatus, createError } from "h3";
import { auth } from "~/server/auth";
import { createNewEventEmail } from "../../utils/createNewEventEmail";
import { getTransport } from "~/server/utils/getTransport";
import { syncEventCreateToGoogle } from "~/server/utils/googleCalendarSync";
import { resolve } from "path";
import type { User } from "../../../types/session";

const config = useRuntimeConfig();

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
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

  const rawStart = body.startTime ?? body.start;
  const rawEnd = body.endTime ?? body.end;
  const startTime = new Date(rawStart);
  const endTime = new Date(rawEnd);
  const currentTime = new Date();

  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    setResponseStatus(event, 400);
    return {
      error: "Valid startTime and endTime are required",
    };
  }

  if (startTime >= endTime) {
    setResponseStatus(event, 400);
    return {
      error: "EndTime must be after StartTime",
    };
  }

  if (startTime < currentTime) {
    setResponseStatus(event, 400);
    return {
      error: "Event start time cannot be in the past",
    };
  }

  if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
    setResponseStatus(event, 400);
    return {
      error: "Event title is required",
    };
  }

  let capacity: number | null = null;
  if (body.capacity !== undefined && body.capacity !== null && body.capacity !== "") {
    const parsedCapacity = Number(body.capacity);
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setResponseStatus(event, 400);
      return {
        error: "Capacity must be a positive whole number",
      };
    }
    capacity = parsedCapacity;
  }

  try {
    const newEvent = await prisma.event.create({
      data: {
        title: body.title.trim(),
        description: typeof body.description === "string" ? body.description : "",
        userId: user.id,
        eventLat: body.eventLat ?? null,
        eventLong: body.eventLong ?? null,
        location: typeof body.location === "string" ? body.location : null,
        startTime,
        endTime,
        capacity,
      },
    });

    // Best-effort one-way mirror to Google Calendar after DB commit.
    const googleSync = await syncEventCreateToGoogle(prisma, newEvent);
    const savedEvent =
      googleSync.googleCalendarEventId &&
      googleSync.googleCalendarEventId !== newEvent.googleCalendarEventId
        ? { ...newEvent, googleCalendarEventId: googleSync.googleCalendarEventId }
        : newEvent;

    // Best-effort email notification to verified users opted into emails.
    try {
      const transport = getTransport();
      const emailRecipients = await prisma.user.findMany({
        where: {
          emailNotif: true,
          emailVerified: true,
          role: "USER",
        },
        select: {
          email: true,
          firstname: true,
        },
      });

      const eventURL = `${config.url}/calendar`;
      const logoPath = resolve("public/images/318x146Logo.png");
      for (const recipient of emailRecipients) {
        const mailOptions = {
          to: recipient.email,
          from: config.smtpFrom || "rainbow-roundup@npts.tech",
          subject: "New Event from Rainbow Roundup",
          text: `Hey, Rainbow Roundup is hosting a new event! You can check it out here ${eventURL}`,
          html: createNewEventEmail(
            recipient.firstname,
            savedEvent.title,
            savedEvent.startTime.toISOString(),
            savedEvent.description,
            eventURL,
          ),
          attachments: [
            {
              filename: "318x146Logo.png",
              path: logoPath,
              cid: "logo",
            },
          ],
        };

        transport.sendMail(mailOptions, (err) => {
          if (err) {
            console.log(`Error sending email to ${recipient.email}:`, err);
          }
        });
      }
    } catch (emailError) {
      console.warn("Event created, but failed to queue notification emails:", emailError);
    }

    setResponseStatus(event, 200);
    return {
      data: savedEvent,
      googleSync,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    setResponseStatus(event, 500);
    return {
      error: `Error creating event: ${errorMessage}`,
    };
  }
});
