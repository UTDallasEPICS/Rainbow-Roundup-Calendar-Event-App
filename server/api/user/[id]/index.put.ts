
import { randomUUID } from "node:crypto";
import { maxKids, parseKidBirthYears } from "~/server/utils/parseKidBirthYears";
import { canViewUserDetails, isUserAdmin } from "~/server/utils/userVisibility";
import { auth } from "~/server/auth"
import type { User } from "../../../../types/session";

export default defineEventHandler(async (event) => {
  const prisma = event.context.prisma;
  // Debugging: Log the params to verify the URL structure
  const id = getRouterParam(event, 'id')

  if (!id) {
    setResponseStatus(event, 400)
    return {
      error: 'User ID is required to update the user.',
    };
  }

  const body = await readBody(event);

  try {
    const session = await auth.api.getSession({
          headers:  event.headers
    })
    const user = session?.user as User | undefined;

    if (!user || !canViewUserDetails(user, id)) {
      throw createError({
        statusCode: 403,
        statusMessage: "Unauthenticated",
      });
    }

    if (body.kids !== undefined && user.id !== id) {
      throw createError({ statusCode: 403, statusMessage: "Only the account owner can edit kids." });
    }

    if ((body.role && user.role !== "SUPER") || (body.isBanned != null && !isUserAdmin(user))) {
      throw createError({ statusCode: 403, statusMessage: "Forbidden." });
    }

    const kids = body.kids as { id?: string; birthYear: number | null }[] | undefined;
    if (kids !== undefined && (!Array.isArray(kids) || kids.length > maxKids || kids.some(kid =>
      !kid || typeof kid !== "object" || (kid.id !== undefined && typeof kid.id !== "string")
    ))) {
      throw createError({ statusCode: 400, statusMessage: "Invalid kids list." });
    }

    // Fetch the existing user before updating
    const existingUser = await prisma.user.findUnique({
      where: { id },
      include: { Demographic: { include: { kids: true } } },
    });

    if (!existingUser) {
      setResponseStatus(event, 404)
      return {
        error: `User with ID ${id} not found.`,
      };
    }

    const updateData: any = {};
    if(body.email) 
      updateData.email = body.email
    if(body.firstname) 
      updateData.firstname = body.firstname
    if(body.lastname) 
      updateData.lastname = body.lastname
    if (body.phoneNum !== undefined || body.address !== undefined || kids !== undefined) {
      const demographic = existingUser.Demographic;
      const phoneNum = body.phoneNum === undefined ? undefined : body.phoneNum?.trim() || null;
      const address = body.address === undefined ? undefined : body.address?.trim() || null;
      const additions: { id: string; birthDate: Date | null }[] = [];
      const edits: { where: { id: string }; data: { birthDate: Date | null } }[] = [];
      const removedKids = new Map(demographic?.kids.map(kid => [kid.id, kid]));

      if (kids) {
        const birthDates = parseKidBirthYears(kids.map(kid => kid.birthYear)) ?? [];
        for (const [index, kid] of kids.entries()) {
          const birthDate = birthDates[index];
          if (kid.id === undefined) {
            additions.push({ id: randomUUID(), birthDate });
            continue;
          }

          const existingKid = removedKids.get(kid.id);
          if (!existingKid) {
            throw createError({ statusCode: 400, statusMessage: "Invalid kid ID." });
          }
          removedKids.delete(kid.id);

          const oldYear = existingKid.birthDate?.getUTCFullYear() ?? null;
          if (oldYear !== kid.birthYear) {
            edits.push({ where: { id: kid.id }, data: { birthDate } });
          }
        }
      }

      const demographicUpdate = {
        phoneNum,
        address,
        ...(kids && {
          kids: {
            create: additions,
            update: edits,
            deleteMany: { id: { in: [...removedKids.keys()] } },
          },
        }),
      };
      updateData.Demographic = demographic ? { update: demographicUpdate } : {
        upsert: {
          create: { phoneNum, address, ...(kids && { kids: { create: additions } }) },
          update: demographicUpdate,
        },
      };
    }
    if(body.profilePic)
      updateData.profilePic = body.profilePic
    if(body.emailNotif != null) // This is a boolean, so a plain if statement won't work
      updateData.emailNotif = body.emailNotif
    if(body.nativeNotif != null) // This is a boolean, so a plain if statement won't work
      updateData.nativeNotif = body.nativeNotif
    if (body.role) 
      updateData.role = body.role;
    if (body.isBanned != null) 
      updateData.isBanned = body.isBanned
    // Perform the update
    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      ...(kids && {
        include: { Demographic: { select: { kids: { select: { id: true, birthDate: true } } } } },
      }),
    });
    setResponseStatus(event, 200)
    return {
      user: updatedUser,
    };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    setResponseStatus(event, 500)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return {
      error: `Error updating user: ${errorMessage}`,
    };
  }
});
