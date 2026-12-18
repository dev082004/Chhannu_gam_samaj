import { headers } from "next/headers";
import { hmac } from "./crypto";
import { getEnv } from "./env";

/** The visitor's IP as Cloudflare reports it. Never stored or logged. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/**
 * A keyed hash of the visitor's IP, for rate limits. Keyed with SESSION_SECRET so the
 * stored value can't be turned back into an IP by trying every address.
 */
export async function ipHash(): Promise<string> {
  const env = await getEnv();
  return (await hmac(env.SESSION_SECRET, `ip:${await clientIp()}`)).slice(0, 32);
}
