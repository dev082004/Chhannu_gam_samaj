/**
 * The request flow's progress between steps, kept in a signed, http-only cookie for 30 minutes.
 * Signing means a visitor can't change the family, kind or "verified" state by editing the cookie.
 */
import { cookies } from "next/headers";
import { getEnv } from "./env";
import { signPayload, verifyPayload } from "./crypto";

export const DRAFT_COOKIE = "cgs_req";
const MINUTES = 30;

export type Draft = {
  kind: "new_family" | "add_member" | "edit_member" | "remove_member" | "edit_family";
  fid: string | null;       // family id (internal), null for a new family
  fcode: string | null;
  vid: number | null;       // village id
  name?: string;
  relation?: string;
  phone?: string;           // the number staff will see: verified family number or callback number
  ver?: string;             // verification id
  verified?: boolean;
  dc?: string;              // test code, only with VERIFY_PROVIDER=dev
  exp: number;
};

export async function readDraft(): Promise<Draft | null> {
  const env = await getEnv();
  return verifyPayload<Draft>(env.SESSION_SECRET, (await cookies()).get(DRAFT_COOKIE)?.value);
}

export async function saveDraft(d: Omit<Draft, "exp">) {
  const env = await getEnv();
  const token = await signPayload(env.SESSION_SECRET, { ...d, exp: Date.now() + MINUTES * 60000 });
  (await cookies()).set(DRAFT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/request",
    maxAge: MINUTES * 60,
  });
}

export async function clearDraft() {
  (await cookies()).set(DRAFT_COOKIE, "", { path: "/request", maxAge: 0 });
}
