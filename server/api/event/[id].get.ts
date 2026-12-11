import { isUserAdmin, visibleUser, visibleSignupWithUser } from "~/server/utils/userVisibility";

import { countEventAttendees } from "~/server/utils/eventSignupCounts";
import { defineEventHandler, getRouterParam, setResponseStatus } from "h3";
//import { getServerSession } from "#auth";
import { auth } from "~/server/auth"
import type { User } from "~/prisma/generated/client";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const id = getRouterParam(event, "id");
  const session = await auth.api.getSession({
                headers:  event.headers
            })
  const user = session?.user as User | undefined;
  try {
    if (id) {
      // Fetch a single event by ID with relations (admin and signUps)
      const singleEvent = await prisma.event.findUnique({
        where: { id }, //getRouterParam already defines id as a strisng no need to cast
        include: { User: true, SignUps: { include: { User: true } }, EventImages: true, }, // omit sensitive info
      });

      if (!singleEvent) {
        setResponseStatus(event, 404);
        return {
          error: `No event found with ID: ${id}`,
        };
      }

      if (singleEvent.isArchived && !isUserAdmin(user)) {
        setResponseStatus(event, 403);
        return { error: "Forbidden." };
      }

      const cc = countEventAttendees(singleEvent.SignUps);
      const rc = singleEvent.capacity == null ? null : Math.max(0, singleEvent.capacity - cc);

      setResponseStatus(event, 200);
      return {
        Event: {
          ...singleEvent,
          User: visibleUser(singleEvent.User, user),
          SignUps: singleEvent.SignUps.map(signup => visibleSignupWithUser(signup, user)),
          currentCapacity: cc,
          remainingCapacity: rc,
        },
      };
    } else {
      setResponseStatus(event, 400);
      return {
        error: "include an ID in your query next time dipshit", //never gonna see this in actual use case
      };
    }
    
  } catch (error) {
    setResponseStatus(event, 500);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Error fetching events: ${errorMessage}`,
    };
  }
});
/*
  if (id)
    const eventData = getUnique (id)
      if(!eventdata)
        return 404
      else
        return eventData
  else 
    return all events
*/
