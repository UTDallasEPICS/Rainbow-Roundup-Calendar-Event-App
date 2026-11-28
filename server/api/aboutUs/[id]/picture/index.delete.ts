import fs from "node:fs/promises";
import { auth } from "~/server/auth";
import type { User } from "~/types/session";
import { isPictureId, memberPicturePath, storedPictureId } from "~/server/utils/memberPicture";

export default defineEventHandler(async (event) => {
  const session = await auth.api.getSession({ headers: event.headers });
  const user = session?.user as User | undefined;

  /** 
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER")) {
    throw createError({ statusCode: 403, statusMessage: "Only admins can remove member pictures" });
  }
    */

  const memberId = getRouterParam(event, "id");
  if (!memberId || !isPictureId(memberId)) {
    throw createError({ statusCode: 400, statusMessage: "Valid member ID is required" });
  }
  const member = await event.context.prisma.leadershipTeam.findUnique({ where: { id: memberId } });
  if (!member) throw createError({ statusCode: 404, statusMessage: "Member not found" });

  const updatedMember = await event.context.prisma.leadershipTeam.update({
    where: { id: memberId },
    data: { picture: null },
  });
  const imageId = storedPictureId(memberId, member.picture);
  if (imageId) {
    await fs.unlink(memberPicturePath(memberId, imageId)).catch((error) => {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("Could not remove member picture file:", error);
    });
  }
  return updatedMember;
});
