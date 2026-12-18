import { headers } from "next/headers";

/** True when a POST came from this site's own pages (blocks cross-site form posts and scripted abuse from other sites). */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  const host = h.get("x-forwarded-host") || h.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
