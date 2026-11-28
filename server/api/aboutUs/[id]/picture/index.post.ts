import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { auth } from "~/server/auth";
import type { User } from "~/types/session";
import { imageContentType, isPictureId, memberPicturePath, memberPictureUrl, storedPictureId } from "~/server/utils/memberPicture";

export default defineEventHandler(async (event) => {
  const session = await auth.api.getSession({ headers: event.headers });
  const user = session?.user as User | undefined;

  /** 
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER")) {
    throw createError({ statusCode: 403, statusMessage: "Only admins can upload member pictures" });
  }
    */

  const memberId = getRouterParam(event, "id");
  if (!memberId || !isPictureId(memberId)) {
    throw createError({ statusCode: 400, statusMessage: "Valid member ID is required" });
  }
  const member = await event.context.prisma.leadershipTeam.findUnique({ where: { id: memberId } });
  if (!member) throw createError({ statusCode: 404, statusMessage: "Member not found" });

  const form = await readMultipartFormData(event);
  const fileParts = form?.filter((part) => part.filename !== undefined) || [];
  const file = fileParts.find((part) => part.name === "file");
  if (fileParts.length !== 1 || !file) {
    throw createError({ statusCode: 400, statusMessage: 'Upload exactly one picture using the "file" field' });
  }
  if (!file.data.length || file.data.length > 5 * 1024 * 1024) {
    throw createError({ statusCode: 400, statusMessage: "Picture must be between 1 byte and 5 MB" });
  }
  const detectedType = imageContentType(file.data);
  if (!detectedType || detectedType !== file.type) {
    throw createError({ statusCode: 415, statusMessage: "Picture must be a JPEG, PNG, WebP, or GIF image" });
  }

  const imageId = randomUUID();
  const filePath = memberPicturePath(memberId, imageId);
  const picture = memberPictureUrl(memberId, imageId);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, file.data, { flag: "wx" });

  let updatedMember;
  try {
    updatedMember = await event.context.prisma.leadershipTeam.update({
      where: { id: memberId },
      data: { picture },
    });
  } catch (error) {
    await fs.unlink(filePath).catch((cleanupError) => console.error("Could not remove failed member picture upload:", cleanupError));
    throw error;
  }

  const previousImageId = storedPictureId(memberId, member.picture);
  if (previousImageId) {
    await fs.unlink(memberPicturePath(memberId, previousImageId)).catch((error) => {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") console.error("Could not remove replaced member picture:", error);
    });
  }

  setResponseStatus(event, 201);
  return updatedMember;
});
