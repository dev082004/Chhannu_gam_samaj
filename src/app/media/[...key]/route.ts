import { getEnv } from "@/lib/env";
import { MEDIA_KEY, MEDIA_TYPES } from "@/lib/media";

/** Serves uploaded photos from R2. Only keys made by storeImage(), always as an image, never as a page. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!MEDIA_KEY.test(key)) return new Response("Not found", { status: 404 });
  const obj = await (await getEnv()).MEDIA.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  const ext = key.split(".").pop() as string;
  return new Response(obj.body, {
    headers: {
      "Content-Type": MEDIA_TYPES[ext],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": "inline",
    },
  });
}
