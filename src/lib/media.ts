/** Photo uploads to R2. Only real JPG, PNG or WebP files, checked by their first bytes, up to 3 MB. */
import { getEnv } from "./env";

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MEDIA_KEY = /^(events|event_photos|programs|carousel_slides|representatives)\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
export const MEDIA_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

function sniff(b: Uint8Array): "jpg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

/** Stores the file and returns its site path, or null when it is not an allowed photo. */
export async function storeImage(folder: string, file: File): Promise<string | null> {
  if (!file.size || file.size > MAX_IMAGE_BYTES) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniff(bytes);
  if (!ext) return null;
  const key = `${folder}/${crypto.randomUUID()}.${ext}`;
  if (!MEDIA_KEY.test(key)) return null;
  await (await getEnv()).MEDIA.put(key, bytes, { httpMetadata: { contentType: MEDIA_TYPES[ext] } });
  return `/media/${key}`;
}

/** Deletes an uploaded photo from R2. Only paths this site made (/media/...) are touched. */
export async function removeImage(path: string): Promise<void> {
  if (!path.startsWith("/media/")) return;
  const key = path.slice("/media/".length);
  if (!MEDIA_KEY.test(key)) return;
  await (await getEnv()).MEDIA.delete(key);
}
