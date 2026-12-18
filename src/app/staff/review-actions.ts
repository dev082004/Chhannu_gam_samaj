"use server";
/** Admin decisions on change requests. Each action checks the role and the request state itself. */
import { redirect } from "next/navigation";
import { first, run, nowIso } from "@/lib/db";
import { activeAdminCount, audit, inScope, requireStaff } from "@/lib/auth";
import { approveRequest } from "@/lib/requests";
import { isUuid, str } from "@/lib/validate";

async function load(fd: FormData) {
  const id = str(fd.get("id"), 40);
  if (!isUuid(id)) redirect("/staff");
  const req = await first<{ id: string; status: string; village_id: number | null; locked_by: string | null; locked_until: string | null; needs_call: number; call_confirmed_at: string | null; submitted_by_user_id: string | null }>(
    "SELECT id, status, village_id, locked_by, locked_until, needs_call, call_confirmed_at, submitted_by_user_id FROM change_requests WHERE id = ?", id);
  if (!req) redirect("/staff");
  return req;
}

const back = (id: string, q: string) => redirect(`/staff/requests/${id}?${q}`);
const lockedByOther = (r: { locked_by: string | null; locked_until: string | null }, me: string) =>
  !!r.locked_by && r.locked_by !== me && !!r.locked_until && r.locked_until > nowIso();

export async function approve(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const req = await load(fd);
  if (lockedByOther(req, me.id)) back(req.id, "e=err_locked");
  const res = await approveRequest(req.id, { id: me.id, display_name: me.display_name }, await activeAdminCount());
  if (!res.ok) {
    await audit({ actor: me, action: `approve_refused_${res.reason}`, entity: "change_request", entityId: req.id, changeRequestId: req.id });
    back(req.id, `e=err_${res.reason}`);
  }
  await audit({ actor: me, action: "approve", entity: "change_request", entityId: req.id, changeRequestId: req.id });
  back(req.id, "ok=approved_ok");
}

export async function reject(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const req = await load(fd);
  const reason = str(fd.get("reason"), 500);
  if (!reason) back(req.id, "e=err_reason");
  if (lockedByOther(req, me.id)) back(req.id, "e=err_locked");
  const res = await run(
    `UPDATE change_requests SET status = 'rejected', review_note = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?, locked_by = NULL, locked_until = NULL
     WHERE id = ? AND status IN ('pending','needs_info')`, reason, me.id, nowIso(), nowIso(), req.id);
  if (!res.meta.changes) back(req.id, "e=err_not_pending");
  await audit({ actor: me, action: "reject", entity: "change_request", entityId: req.id, changeRequestId: req.id, after: { reason } });
  back(req.id, "ok=rejected_ok");
}

export async function askForInfo(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const req = await load(fd);
  const note = str(fd.get("note"), 500);
  if (!note) back(req.id, "e=err_reason");
  const res = await run(
    "UPDATE change_requests SET status = 'needs_info', review_note = ?, updated_at = ?, locked_by = NULL, locked_until = NULL WHERE id = ? AND status = 'pending'",
    note, nowIso(), req.id);
  if (!res.meta.changes) back(req.id, "e=err_not_pending");
  await audit({ actor: me, action: "needs_info", entity: "change_request", entityId: req.id, changeRequestId: req.id, after: { note } });
  back(req.id, "ok=updated_ok");
}

export async function reopen(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const req = await load(fd);
  const res = await run("UPDATE change_requests SET status = 'pending', updated_at = ? WHERE id = ? AND status = 'needs_info'", nowIso(), req.id);
  if (!res.meta.changes) back(req.id, "e=err_not_pending");
  await audit({ actor: me, action: "reopen", entity: "change_request", entityId: req.id, changeRequestId: req.id });
  back(req.id, "ok=updated_ok");
}

/** A representative or admin phoned the family and confirmed the request is genuine. */
export async function confirmCall(fd: FormData) {
  const me = await requireStaff();
  const req = await load(fd);
  if (!inScope(me, req.village_id)) back(req.id, "e=err_scope");
  // Someone who sent the request cannot also be the one who confirms it by phone.
  if (req.submitted_by_user_id === me.id) back(req.id, "e=not_allowed");
  const res = await run(
    "UPDATE change_requests SET call_confirmed_by = ?, call_confirmed_at = ?, updated_at = ? WHERE id = ? AND status = 'pending' AND needs_call = 1 AND call_confirmed_at IS NULL",
    me.id, nowIso(), nowIso(), req.id);
  if (!res.meta.changes) back(req.id, "e=err_not_pending");
  await audit({ actor: me, action: "call_confirmed", entity: "change_request", entityId: req.id, changeRequestId: req.id });
  back(req.id, "ok=updated_ok");
}
