import path from "node:path";

export function isPictureId(value: string): boolean {
  const groups = value.split("-");
  const groupLengths = [8, 4, 4, 4, 12];
  const hexDigits = "0123456789abcdefABCDEF";

  return groups.length === groupLengths.length && groups.every((group, index) =>
    group.length === groupLengths[index] &&
    [...group].every((character) => hexDigits.includes(character))
  );
}

export function memberPictureUrl(memberId: string, imageId: string): string {
  return `/api/aboutUs/${encodeURIComponent(memberId)}/picture/${imageId}`;
}

export function storedPictureId(memberId: string, picture: string | null): string | null {
  const prefix = `/api/aboutUs/${encodeURIComponent(memberId)}/picture/`;
  if (!picture?.startsWith(prefix)) return null;
  const imageId = picture.slice(prefix.length);
  return isPictureId(imageId) ? imageId : null;
}

export function memberPicturePath(memberId: string, imageId: string): string {
  const config = useRuntimeConfig();
  const configuredPath: unknown = config.public.uploadStoragePath;
  const uploadRoot = typeof configuredPath === "string" && configuredPath.trim()
    ? configuredPath
    : " ";
  return path.resolve(uploadRoot, "leadershipTeam", memberId, imageId);
}

export function imageContentType(data: Uint8Array): string | null {
  const bytes = Buffer.from(data);
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6))) return "image/gif";
  return null;
}
