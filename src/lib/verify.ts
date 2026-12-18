/**
 * Confirming who is making a change, without a login (docs/05-identity-verification.md).
 *
 * The phone check is pluggable. Set VERIFY_PROVIDER in wrangler.jsonc:
 *   representative    no code; every public request waits for a representative call (default, free)
 *   dev               the code is shown on screen; for local testing only
 *   whatsapp_reverse  NOT BUILT (Dev's decision, Dec 18). Slot kept so it can be added later:
 *                     the site would show a code, the family sends it from the saved number on WhatsApp,
 *                     and a signed webhook confirms it. Until then it behaves like "representative".
 *   sms               NOT BUILT. Slot for an Indian SMS OTP provider (needs DLT registration).
 *
 * To add a provider, implement VerifyProvider and add it to PROVIDERS.
 */
import { cookies } from "next/headers";
import { getEnv } from "./env";
import { first, run, nowIso, uuid } from "./db";
import { randomDigits, sha256, hmac, signPayload, verifyPayload, safeEqual } from "./crypto";
import { maskPhone } from "./format";

export const VERIFY_COOKIE = "cgs_verify";
const CODE_MINUTES = 10;
const TOKEN_MINUTES = 30;
const MAX_TRIES = 5;

export type StartResult =
  | { kind: "enter_code"; devCode?: string }
  | { kind: "send_from_phone"; waLink: string } // for a future WhatsApp provider; the code is never returned
  | { kind: "unavailable" };

export interface VerifyProvider {
  id: string;
  /** Called after a verification row with a fresh code exists. */
  start(v: { id: string; phone: string; code: string; env: CloudflareEnv }): Promise<StartResult>;
}

const devProvider: VerifyProvider = {
  id: "dev",
  async start({ code }) {
    return { kind: "enter_code", devCode: code };
  },
};

/**
 * Not built yet: keep returning "unavailable" so the flow falls back to a representative call.
 * When it is built, it must verify the webhook signature (X-Hub-Signature-256) before trusting
 * any inbound message, and match the sender's number by hash only.
 */
const whatsappReverse: VerifyProvider = {
  id: "whatsapp_reverse",
  async start() {
    return { kind: "unavailable" };
  },
};

const smsProvider: VerifyProvider = {
  id: "sms",
  async start() {
    // Plug in an Indian OTP provider here once DLT registration is done (docs/05 section 6).
    return { kind: "unavailable" };
  },
};

const PROVIDERS: Record<string, VerifyProvider> = {
  dev: devProvider,
  whatsapp_reverse: whatsappReverse,
  sms: smsProvider,
};

export async function providerId(): Promise<string> {
  const env = await getEnv();
  const id = env.VERIFY_PROVIDER || "representative";
  return PROVIDERS[id] ? id : "representative";
}

/** Keyed hash of a phone number, so stored hashes can't be reversed by trying every number. */
export async function phoneHash(phone: string) {
  const env = await getEnv();
  return hmac(env.SESSION_SECRET, `phone:${phone}`);
}

/** Creates a verification for one saved family number and starts the provider. */
export async function startVerification(args: {
  familyId: string | null;
  contactId: string | null;
  phone: string;
  ipHash: string;
  purpose?: string;
}): Promise<{ verificationId: string; result: StartResult }> {
  const env = await getEnv();
  const pid = await providerId();
  // "dev" shows the code on screen, so it must never run on the live site.
  if (pid === "dev" && process.env.NODE_ENV === "production" && env.ALLOW_DEV_VERIFY !== "yes") {
    throw new Error("VERIFY_PROVIDER=dev is for local testing only");
  }
  const provider = PROVIDERS[pid];
  const id = uuid();
  const code = randomDigits(6);
  await run(
    `INSERT INTO verifications (id, channel, destination_hash, destination_masked, family_id, contact_id, purpose,
       code_hash, expires_at, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    pid,
    await phoneHash(args.phone),
    maskPhone(args.phone),
    args.familyId,
    args.contactId,
    args.purpose ?? "change_request",
    await sha256(`${id}:${code}`),
    new Date(Date.now() + CODE_MINUTES * 60000).toISOString(),
    args.ipHash,
  );
  const result = provider ? await provider.start({ id, phone: args.phone, code, env }) : { kind: "unavailable" as const };
  return { verificationId: id, result };
}

/** Checks a typed code. Returns "ok", "wrong", "expired" or "locked". */
export async function checkCode(verificationId: string, code: string): Promise<"ok" | "wrong" | "expired" | "locked"> {
  const v = await first<{ code_hash: string; attempts: number; expires_at: string; verified_at: string | null }>(
    "SELECT code_hash, attempts, expires_at, verified_at FROM verifications WHERE id = ?",
    verificationId,
  );
  if (!v) return "expired";
  if (v.verified_at) return "ok";
  if (v.attempts >= MAX_TRIES) return "locked";
  if (v.expires_at < nowIso()) return "expired";
  const ok = safeEqual(v.code_hash, await sha256(`${verificationId}:${code.replace(/\D/g, "")}`));
  if (!ok) {
    await run("UPDATE verifications SET attempts = attempts + 1 WHERE id = ?", verificationId);
    return v.attempts + 1 >= MAX_TRIES ? "locked" : "wrong";
  }
  await run("UPDATE verifications SET verified_at = ? WHERE id = ?", nowIso(), verificationId);
  return "ok";
}

export async function isVerified(verificationId: string): Promise<boolean> {
  const v = await first<{ verified_at: string | null }>("SELECT verified_at FROM verifications WHERE id = ?", verificationId);
  return !!v?.verified_at;
}

// ---------- The short-lived token that lets a verified family send requests ----------
export type FamilyToken = { fid: string | null; vid: string; method: string; phone: string; exp: number };

export async function issueFamilyToken(t: Omit<FamilyToken, "exp">) {
  const env = await getEnv();
  const exp = Date.now() + TOKEN_MINUTES * 60000;
  const token = await signPayload(env.SESSION_SECRET, { ...t, exp });
  (await cookies()).set(VERIFY_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: TOKEN_MINUTES * 60,
  });
}

export async function readFamilyToken(): Promise<FamilyToken | null> {
  const env = await getEnv();
  return verifyPayload<FamilyToken>(env.SESSION_SECRET, (await cookies()).get(VERIFY_COOKIE)?.value);
}

export async function clearFamilyToken() {
  (await cookies()).delete(VERIFY_COOKIE);
}
