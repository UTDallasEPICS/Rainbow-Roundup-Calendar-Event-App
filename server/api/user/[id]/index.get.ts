/*
There is an issue in how user: singleUser is being returned and what [id].vue is picking up.
Cannot log in properly, profile page is not working, and data is not being populated for user.
SEEMS TO BE FIXED: 6/28
*/

import { obscureSignupCounts } from "~/server/utils/eventSignupCounts";
import { auth } from "~/server/auth"
import type { User } from "../../../types/session";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  const id = getRouterParam(event, "id");
  const session = await auth.api.getSession({
      headers:  event.headers
  })
  const currentUser = session?.user as User | undefined;
  // DEBUGGING
  // console.log('debug: ', currentUser)
  // console.log('trying to access id data')

  try {
    let singleUser;
    if (id) {
      // make sure user that tries to access is authenticated and has a role
      if (!currentUser) {
        setResponseStatus(event, 401);
        return {
          error: "Not authenticated.",
        };
      }
      // users with privileges have access to all data displayed
      if (id === currentUser.id) {
        // Allow users to view their own full profile
        singleUser = await prisma.user.findUnique({
          where: { id },
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
            Demographic: {
              select: {
                phoneNum: true,
                kids: { select: { id: true, birthDate: true } },
              },
            },
            role: true,
            profilePic: true,
            SignUps: true,
            emailNotif: true,
            nativeNotif:true,
          },
        });
      } else if (currentUser.role === "ADMIN" || currentUser.role === "SUPER") {
        // Allow admin/super to view full profile of others
        singleUser = await prisma.user.findUnique({
          where: { id },
          include: {
            CreatedEvents: true,
            SignUps: true,
            Reports: true,
            PotentialOffenses: true,
            Demographic: { select: { phoneNum: true } },
          },
        });
      } else {
        // Basic public fields only
        singleUser = await prisma.user.findUnique({
          where: { 
            id,
            isBanned: false,
            isArchived: false
           },
          select: {
            id: true,
            firstname: true,
            lastname: true,
            profilePic: true,
            SignUps: true,
          },
        });
      }

      if (!singleUser) {
        setResponseStatus(event, 404);
        return {
          error: `No user found with ID: ${id}`,
        };
      }
      if ("Demographic" in singleUser) {
        const { Demographic, ...user } = singleUser;
        return {
          user: {
            ...user,
            phoneNum: Demographic?.phoneNum ?? null,
            ...(id === currentUser.id && { Demographic }),
          },
        };
      }

      setResponseStatus(event, 200);
      return {
        user: { ...singleUser, SignUps: singleUser.SignUps.map(obscureSignupCounts) },
      };
    } else {
      setResponseStatus(event, 400);
      return {
        error: "Include an ID in your query next time, dipshit.",
      };
    }
  } catch (error) {
    setResponseStatus(event, 500);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    return {
      error: `Error fetching user(s): ${errorMessage}`,
    };
  }
});
