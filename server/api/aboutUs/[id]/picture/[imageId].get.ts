import fs from "node:fs";
import fsPromises from "node:fs/promises";
import { imageContentType, isPictureId, memberPicturePath, memberPictureUrl } from "~/server/utils/memberPicture";

export default defineEventHandler(async (event) => {
  const memberId = getRouterParam(event, "id");
  const imageId = getRouterParam(event, "imageId");
  if (!memberId || !imageId || !isPictureId(memberId) || !isPictureId(imageId)) {
    throw createError({ statusCode: 400, statusMessage: "Valid member and image IDs are required" });
  }

  const member = await event.context.prisma.leadershipTeam.findUnique({
    where: { id: memberId },
    select: { picture: true },
  });
  if (member?.picture !== memberPictureUrl(memberId, imageId)) {
    throw createError({ statusCode: 404, statusMessage: "Member picture not found" });
  }

  const filePath = memberPicturePath(memberId, imageId);
  let file;
  try {
    file = await fsPromises.open(filePath, "r");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw createError({ statusCode: 404, statusMessage: "Member picture file not found" });
    }
    throw error;
  }
  const header = Buffer.alloc(12);
  try {
    await file.read(header, 0, header.length, 0);
  } finally {
    await file.close();
  }
  const contentType = imageContentType(header);
  if (!contentType) throw createError({ statusCode: 415, statusMessage: "Stored member picture has an unsupported format" });

  setHeader(event, "Content-Type", contentType);
  return sendStream(event, fs.createReadStream(filePath));
});
