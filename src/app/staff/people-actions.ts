"use server";
/** Admin-only staff management (ADM-9). Changing an admin account needs can_manage_admins. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { first, run, uuid } from "@/lib/db";
import { audit, requireStaff, type Staff } from "@/lib/auth";
import { hashPassword, signPayload } from "@/lib/crypto";
import { getEnv, sessionSecret } from "@/lib/env";
import { normalizeIndianMobile } from "@/lib/format";
import { int, isUuid, oneOf, str } from "@/lib/validate";


const ALPHA = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function tempPassword() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => ALPHA[b % ALPHA.length]).join("");
}

/** The temporary password is shown once, from a short signed cookie, never in a URL or a log. */
async function flashPassword(email: string, pw: string) {
  const token = await signPayload(await sessionSecret(), { email, pw, exp: Date.now() + 120000 });
  (await cookies()).set("cgs_flash", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/staff/people", maxAge: 120 });
}

async function target(me: Staff, fd: FormData) {
  const id = str(fd.get("id"), 40);
  if (!isUuid(id)) redirect("/staff/people?e=bad_input");
  if (id === me.id) redirect("/staff/people?e=not_self");
  const t = await first<{ id: string; email: string; role: string }>("SELECT id, email, role FROM staff WHERE id = ?", id);
  if (!t) redirect("/staff/people?e=bad_input");
  if (t.role === "admin" && !me.can_manage_admins) redirect("/staff/people?e=not_allowed");
  return t;
}

export async function addStaff(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const email = str(fd.get("email"), 200).toLowerCase();
  const name = str(fd.get("display_name"), 80);
  const role = oneOf(fd.get("role"), ["admin", "executive"] as const);
  const phoneRaw = str(fd.get("phone"), 20);
  const phone = phoneRaw ? normalizeIndianMobile(phoneRaw) : "";
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(email) || name.length < 2 || !role || phone === null) redirect("/staff/people?e=bad_input");
  if (role === "admin" && !me.can_manage_admins) redirect("/staff/people?e=not_allowed");
  if (await first("SELECT 1 FROM staff WHERE email = ?", email)) redirect("/staff/people?e=email_taken");
  const scope = fd.getAll("scope").map((v) => int(v, 1, 99)).filter((v): v is number => !!v);
  const pw = tempPassword();
  const id = uuid();
  await run(
    `INSERT INTO staff (id, email, display_name, role, phone, password_hash, village_scope, can_publish_directly, must_change_password)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
    id, email, name, role!, phone || "", await hashPassword(pw), JSON.stringify(role === "admin" ? [] : [...new Set(scope)]),
    role === "executive" && fd.get("can_publish") === "on" ? 1 : 0);
  await audit({ actor: me, action: "staff_created", entity: "staff", entityId: id, after: { email, name, role, scope } });
  await flashPassword(email, pw);
  redirect("/staff/people?ok=1");
}

export async function setActive(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const t = await target(me, fd);
  const active = fd.get("active") === "1" ? 1 : 0;
  await run("UPDATE staff SET active = ? WHERE id = ?", active, t.id);
  if (!active) await run("DELETE FROM sessions WHERE staff_id = ?", t.id);
  await audit({ actor: me, action: active ? "staff_activated" : "staff_deactivated", entity: "staff", entityId: t.id });
  redirect("/staff/people?ok=updated_ok");
}

export async function resetPassword(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const t = await target(me, fd);
  const pw = tempPassword();
  await run("UPDATE staff SET password_hash = ?, must_change_password = 1, failed_logins = 0, locked_until = NULL WHERE id = ?", await hashPassword(pw), t.id);
  await run("DELETE FROM sessions WHERE staff_id = ?", t.id);
  await audit({ actor: me, action: "staff_password_reset", entity: "staff", entityId: t.id });
  await flashPassword(t.email, pw);
  redirect("/staff/people?ok=1");
}

export async function resetTotp(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const t = await target(me, fd);
  await run("UPDATE staff SET totp_secret = NULL, totp_last_step = 0 WHERE id = ?", t.id);
  await run("DELETE FROM sessions WHERE staff_id = ?", t.id);
  await audit({ actor: me, action: "staff_totp_reset", entity: "staff", entityId: t.id });
  redirect("/staff/people?ok=updated_ok");
}

export async function updateStaff(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const t = await target(me, fd);
  const scope = fd.getAll("scope").map((v) => int(v, 1, 99)).filter((v): v is number => !!v);
  const canPublish = t.role === "executive" && fd.get("can_publish") === "on" ? 1 : 0;
  const before = await first("SELECT village_scope, can_publish_directly FROM staff WHERE id = ?", t.id);
  await run("UPDATE staff SET village_scope = ?, can_publish_directly = ? WHERE id = ?", JSON.stringify(t.role === "admin" ? [] : [...new Set(scope)]), canPublish, t.id);
  await audit({ actor: me, action: "staff_updated", entity: "staff", entityId: t.id, before, after: { scope, canPublish } });
  redirect("/staff/people?ok=updated_ok");
}
