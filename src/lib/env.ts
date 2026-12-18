import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Cloudflare bindings (D1, R2, vars, secrets) for the current request. */
export async function getEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareEnv;
}

export async function getDB(): Promise<D1Database> {
  return (await getEnv()).DB;
}

/**
 * The signing key for cookies, tokens and keyed hashes. Refuses to run with a missing, short or
 * example value, so a forgotten secret can never fall back to something guessable.
 */
export async function sessionSecret(): Promise<string> {
  const s = (await getEnv()).SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  if (process.env.NODE_ENV === "production" && s.startsWith("change-me")) throw new Error("SESSION_SECRET still has the example value");
  return s;
}
