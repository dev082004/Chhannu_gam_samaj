import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { first, run, nowIso, uuid } from "./db";
import { randomToken, sha256 } from "./crypto";

export const STAFF_COOKIE = "cgs_staff";
export const TOTP_SETUP_COOKIE = "cgs_totp_setup";
const SESSION_HOURS = 12; // NFR-8

export type Staff = {
  id: string;
  email: string;
  display_name: string;
  role: "admin" | "executive";
  phone: string;
  active: number;
  village_scope: string;
  can_publish_directly: number;
  can_manage_admins: number;
  totp_secret: string | null;
  totp_last_step: number;
  must_change_password: number;
  mfa_ok: number;
};

const STAFF_COLS = `s.id, s.email, s.display_name, s.role, s.phone, s.active, s.village_scope, s.can_publish_directly,
  s.can_manage_admins, s.totp_secret, s.totp_last_step, s.must_change_password`;

export function villageScope(s: Staff): number[] {
  try {
    const v = JSON.parse(s.village_scope);
    return Array.isArray(v) ? v.map(Number) : [];
  } catch {
    return [];
  }
}

export function inScope(s: Staff, villageId: number | null | undefined): boolean {
  if (s.role === "admin") return true;
  const scope = villageScope(s);
  return scope.length === 0 || (villageId != null && scope.includes(villageId));
}

export async function createSession(staffId: string, mfaOk: boolean) {
  // A fresh random token every sign-in; any old cookie in this browser is replaced.
  await endSession();
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_HOURS * 3600 * 1000);
  await run(
    "INSERT INTO sessions (id, staff_id, expires_at, mfa_ok) VALUES (?, ?, ?, ?)",
    await sha256(token),
    staffId,
    expires.toISOString(),
    mfaOk ? 1 : 0,
  );
  (await cookies()).set(STAFF_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires,
  });
}

export async function markSessionMfa() {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (token) await run("UPDATE sessions SET mfa_ok = 1 WHERE id = ?", await sha256(token));
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE id = ?", await sha256(token));
  jar.delete(STAFF_COOKIE);
}

/** The signed-in staff member, or null. Does not check the second factor. */
export async function getStaffRaw(): Promise<Staff | null> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return null;
  const row = await first<Staff & { expires_at: string }>(
    `SELECT ${STAFF_COLS}, x.mfa_ok, x.expires_at FROM sessions x JOIN staff s ON s.id = x.staff_id
     WHERE x.id = ?`,
    await sha256(token),
  );
  if (!row || row.expires_at < nowIso() || !row.active) return null;
  return row;
}

/** The signed-in staff member who has passed the second factor where needed. */
export async function getStaff(): Promise<Staff | null> {
  const s = await getStaffRaw();
  if (!s) return null;
  if (s.totp_secret && !s.mfa_ok) return null;
  return s;
}

/**
 * Use at the top of every staff page and action.
 * Admins must have a second factor (ADM-1); they are sent to set one up first.
 */
export async function requireStaff(opts: { role?: "admin"; setup?: boolean } = {}): Promise<Staff> {
  const raw = await getStaffRaw();
  if (!raw) redirect("/staff/login");
  if (raw.totp_secret && !raw.mfa_ok) redirect("/staff/login/code");
  // The security page itself is reachable before these two are done (setup: true).
  if (!opts.setup && (raw.must_change_password || (raw.role === "admin" && !raw.totp_secret))) redirect("/staff/security");
  if (opts.role === "admin" && raw.role !== "admin") redirect("/staff");
  return raw;
}

export async function activeAdminCount(): Promise<number> {
  return (await first<{ n: number }>("SELECT count(*) AS n FROM staff WHERE role = 'admin' AND active = 1"))?.n ?? 0;
}

export async function audit(entry: {
  actor: Staff | null;
  actorType?: "admin" | "executive" | "system" | "public";
  action: string;
  entity: string;
  entityId?: string | null;
  changeRequestId?: string | null;
  before?: unknown;
  after?: unknown;
}) {
  await run(
    `INSERT INTO audit_log (actor_type, actor_id, actor_name, action, entity, entity_id, change_request_id, before, after)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    entry.actorType ?? entry.actor?.role ?? "system",
    entry.actor?.id ?? null,
    entry.actor?.display_name ?? "",
    entry.action,
    entry.entity,
    entry.entityId ?? null,
    entry.changeRequestId ?? null,
    entry.before === undefined ? null : JSON.stringify(entry.before),
    entry.after === undefined ? null : JSON.stringify(entry.after),
  );
}

export { uuid };
