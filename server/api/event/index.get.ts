// gets **UNARCHIVED** events

import { countEventAttendees, obscureSignupCounts } from "~/server/utils/eventSignupCounts";
import type { User } from "~/prisma/generated/client";
import { auth } from "~/server/auth";
export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const session = await auth.api.getSession({
              headers:  event.headers
          })
  const user = session?.user as User | undefined;

  try {
    // Simple query first - no includes
    const events = await prisma.event.findMany({
      where: {
        isArchived: false
      },
      include: {
        User: true, // Event creator
        SignUps: {
          include: {
            User: { select: { id: true, firstname: true, profilePic: true } },
          },
        }, // Who signed up
      },
      orderBy: {
        startTime: "desc",
      },
    });

    console.log('Events found:', events.length); // Debug log
    const canViewBreakdown = user?.role === "SUPER" || user?.role === "ADMIN";
    const out = events.map((e) => {
      const cc = countEventAttendees(e.SignUps);
      const rc = e.capacity == null ? null : Math.max(0, e.capacity - cc);

      return {
        ...e,
        SignUps: canViewBreakdown ? e.SignUps : e.SignUps.map(obscureSignupCounts),
        currentCapacity: cc,     
        remainingCapacity: rc,   
      };
    });

    return out;  
    //return events; is now return out bc events is from prisma and out has computed capacity
  } catch (error) {
    console.error('Prisma error:', error); // Debug log
    setResponseStatus(event, 500);
    return {
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

































// export default defineEventHandler(async (event) => {
//   const prisma = event.context.prisma;

//   try {
//     const events = await prisma.event.findMany({
//       include: {
//         User: true, // Event creator
//         SignUps: {
//           include: {
//             User: { select: { id: true, firstname: true, profilePic: true } },
//           },
//         }, // Who signed up
//       },
//       orderBy: {
//         startTime: "asc", // Optional: sort upcoming events first
//       },
//     });

//     return events;
//   } catch (error) {
//     setResponseStatus(event, 500);
//     const errorMessage =
//       error instanceof Error ? error.message : "Unknown error occurred";
//     return {
//       success: false,
//       error: `Error fetching events: ${errorMessage}`,
//     };
//   }
// });
