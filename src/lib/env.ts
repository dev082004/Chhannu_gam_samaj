import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Cloudflare bindings (D1, R2, vars, secrets) for the current request. */
export async function getEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareEnv;
}

export async function getDB(): Promise<D1Database> {
  return (await getEnv()).DB;
}
