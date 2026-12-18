/**
 * Cloudflare Turnstile, the bot check on public forms (request flow, number reveals).
 * Off when TURNSTILE_SECRET_KEY is not set (local development). On the live site it must be set:
 * see README "Security setup".
 */
import { getEnv } from "./env";
import { clientIp } from "./request-info";

export async function turnstileSiteKey(): Promise<string> {
  const env = await getEnv();
  return env.TURNSTILE_SECRET_KEY ? (env.TURNSTILE_SITE_KEY ?? "") : "";
}

/** True when the token from the form is valid, or when Turnstile is switched off. */
export async function passBotCheck(token: FormDataEntryValue | null): Promise<boolean> {
  const env = await getEnv();
  // Off only in local development, or on the live site if someone deliberately sets ALLOW_NO_TURNSTILE=yes.
  if (!env.TURNSTILE_SECRET_KEY) return process.env.NODE_ENV !== "production" || env.ALLOW_NO_TURNSTILE === "yes";
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET_KEY);
  body.append("response", token);
  body.append("remoteip", await clientIp());
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
