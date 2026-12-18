"use server";
/**
 * Staff sign-in, second factor, password and authenticator setup, sign-out.
 * Every export here is a public endpoint, so each one checks everything it needs itself.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { first, run, nowIso } from "@/lib/db";
import { audit, createSession, endSession, getStaffRaw, markSessionMfa, requireStaff } from "@/lib/auth";
import { TOTP_SETUP_COOKIE } from "@/lib/auth";
import { hashPassword, hmac, sha256, newTotpSecret, signPayload, verifyPassword, verifyPayload, verifyTotpStep } from "@/lib/crypto";
import { allow } from "@/lib/ratelimit";
import { ipHash } from "@/lib/request-info";
import { passBotCheck } from "@/lib/turnstile";
import { getEnv } from "@/lib/env";
import { str } from "@/lib/validate";

const LOCK_AFTER = 5; // wrong passwords in a row
const LOCK_MINUTES = 15;
// Used so that an unknown email takes as long as a known one (no hint about which emails exist).
const DUMMY_HASH = "pbkdf2$100000$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000";

async function secret() {
  const s = (await getEnv()).SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short");
  return s;
}

export async function signIn(fd: FormData) {
  const email = str(fd.get("email"), 200).toLowerCase();
  const password = typeof fd.get("password") === "string" ? String(fd.get("password")).slice(0, 200) : "";
  const ip = await ipHash();
  const acct = (await hmac(await secret(), `login:${email}`)).slice(0, 24);
  if (!(await allow(`login:ip:${ip}`, 10, 900)) || !(await allow(`login:acct:${acct}`, 30, 86400))) redirect("/staff/login?e=too_many");
  if (!(await passBotCheck(fd.get("cf-turnstile-response")))) redirect("/staff/login?e=bot");

  const row = email
    ? await first<{ id: string; password_hash: string; active: number; failed_logins: number; locked_until: string | null; totp_secret: string | null; display_name: string; role: string }>(
        "SELECT id, password_hash, active, failed_logins, locked_until, totp_secret, display_name, role FROM staff WHERE email = ?", email)
    : null;
  const ok = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  const locked = !!row?.locked_until && row.locked_until > nowIso();

  if (!row || !row.active || locked || !ok) {
    if (row && row.active && !locked && !ok) {
      const n = row.failed_logins + 1;
      const lockUntil = n >= LOCK_AFTER ? new Date(Date.now() + LOCK_MINUTES * 60000).toISOString() : null;
      await run("UPDATE staff SET failed_logins = ?, locked_until = ? WHERE id = ?", n >= LOCK_AFTER ? 0 : n, lockUntil, row.id);
      await audit({ actor: null, actorType: "system", action: lockUntil ? "login_locked" : "login_failed", entity: "staff", entityId: row.id });
    }
    redirect("/staff/login?e=failed");
  }

  await run("UPDATE staff SET failed_logins = 0, locked_until = NULL, last_login_at = ? WHERE id = ?", nowIso(), row.id);
  await run("DELETE FROM sessions WHERE expires_at < ?", nowIso());
  await createSession(row.id, !row.totp_secret);
  await audit({ actor: null, actorType: row.role === "admin" ? "admin" : "executive", action: "login_password", entity: "staff", entityId: row.id });
  redirect(row.totp_secret ? "/staff/login/code" : "/staff");
}

export async function enterStaffCode(fd: FormData) {
  const me = await getStaffRaw();
  if (!me) redirect("/staff/login");
  if (!me.totp_secret) redirect("/staff");
  if (!(await allow(`totp:${me.id}`, 5, 900))) redirect("/staff/login/code?e=too_many");
  const step = await verifyTotpStep(me.totp_secret, str(fd.get("code"), 10));
  if (step === null || step <= me.totp_last_step) {
    await audit({ actor: me, action: "login_code_failed", entity: "staff", entityId: me.id });
    redirect("/staff/login/code?e=code_wrong");
  }
  await run("UPDATE staff SET totp_last_step = ? WHERE id = ?", step, me.id);
  await markSessionMfa();
  await audit({ actor: me, action: "login_code", entity: "staff", entityId: me.id });
  redirect("/staff");
}

export async function signOut() {
  await endSession();
  redirect("/staff/login");
}

export async function changePassword(fd: FormData) {
  const me = await requireStaff({ setup: true });
  if (!(await allow(`pw:${me.id}`, 10, 3600))) redirect("/staff/security?e=too_many");
  const current = String(fd.get("current") ?? "").slice(0, 200);
  const next = String(fd.get("next") ?? "").slice(0, 200);
  const next2 = String(fd.get("next2") ?? "").slice(0, 200);
  if (next.length < 12 || next !== next2 || next.toLowerCase().includes(me.email.split("@")[0]) || next === current) redirect("/staff/security?e=pw_rules");
  const row = await first<{ password_hash: string }>("SELECT password_hash FROM staff WHERE id = ?", me.id);
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    await audit({ actor: me, action: "password_change_failed", entity: "staff", entityId: me.id });
    redirect("/staff/security?e=pw_wrong");
  }
  await run("UPDATE staff SET password_hash = ?, must_change_password = 0 WHERE id = ?", await hashPassword(next), me.id);
  // Signs out every other browser that had this account open.
  const keep = (await cookies()).get("cgs_staff")?.value;
  if (keep) {
    await run("DELETE FROM sessions WHERE staff_id = ? AND id <> ?", me.id, await sha256(keep));
  }
  await audit({ actor: me, action: "password_changed", entity: "staff", entityId: me.id });
  redirect("/staff/security?ok=pw_saved");
}

/** Makes a new authenticator key, kept in a short signed cookie until the first code proves it works. */
export async function startTotp() {
  const me = await requireStaff({ setup: true });
  if (me.totp_secret) redirect("/staff/security");
  const token = await signPayload(await secret(), { sid: me.id, key: newTotpSecret(), exp: Date.now() + 10 * 60000 });
  (await cookies()).set(TOTP_SETUP_COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/staff/security", maxAge: 600,
  });
  redirect("/staff/security");
}

export async function confirmTotp(fd: FormData) {
  const me = await requireStaff({ setup: true });
  if (me.totp_secret) redirect("/staff/security");
  if (!(await allow(`totp:${me.id}`, 5, 900))) redirect("/staff/security?e=too_many");
  const jar = await cookies();
  const pending = await verifyPayload<{ sid: string; key: string }>(await secret(), jar.get(TOTP_SETUP_COOKIE)?.value);
  if (!pending || pending.sid !== me.id) redirect("/staff/security");
  const step = await verifyTotpStep(pending.key, str(fd.get("code"), 10));
  if (step === null) redirect("/staff/security?e=code_wrong");
  await run("UPDATE staff SET totp_secret = ?, totp_last_step = ? WHERE id = ? AND totp_secret IS NULL", pending.key, step, me.id);
  jar.delete({ name: TOTP_SETUP_COOKIE, path: "/staff/security" });
  await markSessionMfa();
  await audit({ actor: me, action: "totp_enabled", entity: "staff", entityId: me.id });
  redirect("/staff/security?ok=totp_saved");
}
