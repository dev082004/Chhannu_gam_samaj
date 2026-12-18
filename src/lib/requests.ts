/**
 * Creating change requests (public flow and staff entry) and applying them on approval
 * (docs/06-change-request-workflow.md). Nothing reaches the live tables except through approve().
 */
import { all, batch, first, nowIso, uuid } from "./db";
import { randomDigits } from "./crypto";
import { MEMBER_FIELDS, FAMILY_FIELDS } from "./constants";
import type { MemberInput } from "./validate";

export type Item = {
  target: "family" | "member";
  memberId?: string | null;
  action: "insert" | "update" | "remove";
  payload: Record<string, unknown>;
  previous?: Record<string, unknown>;
};

export async function newRefNo(): Promise<string> {
  const yy = new Date().getUTCFullYear().toString().slice(2);
  for (let i = 0; i < 6; i++) {
    const ref = `R-${yy}-${randomDigits(5)}`;
    if (!(await first("SELECT 1 FROM change_requests WHERE ref_no = ?", ref))) return ref;
  }
  throw new Error("could not make a request number");
}

export async function createChangeRequest(r: {
  kind: string;
  familyId: string | null;
  villageId: number | null;
  source: "public" | "executive" | "admin";
  requesterName: string;
  requesterRelation: string;
  requesterPhone: string;
  verificationId?: string | null;
  verificationMethod: string;
  needsCall: boolean;
  submittedBy?: string | null;
  note?: string;
  consent: boolean;
  status?: "pending" | "draft";
  items: Item[];
}): Promise<{ id: string; ref: string }> {
  const id = uuid();
  const ref = await newRefNo();
  const base = r.familyId
    ? (await first<{ live_version: number }>("SELECT live_version FROM families WHERE id = ?", r.familyId))?.live_version ?? 0
    : 0;
  await batch([
    {
      sql: `INSERT INTO change_requests (id, ref_no, kind, family_id, village_id, source, requester_name, requester_relation,
              requester_phone, verification_id, verification_method, needs_call, submitted_by_user_id, base_version, note,
              status, consent_given) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [id, ref, r.kind, r.familyId, r.villageId, r.source, r.requesterName, r.requesterRelation, r.requesterPhone,
        r.verificationId ?? null, r.verificationMethod, r.needsCall ? 1 : 0, r.submittedBy ?? null, base, r.note ?? "",
        r.status ?? "pending", r.consent ? 1 : 0],
    },
    ...r.items.map((it, n) => ({
      sql: `INSERT INTO change_request_items (id, change_request_id, target, member_id, action, payload, previous, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [uuid(), id, it.target, it.memberId ?? null, it.action, JSON.stringify(it.payload), JSON.stringify(it.previous ?? {}), n],
    })),
  ]);
  return { id, ref };
}

/** Only the fields that differ from the current record, with their old values. */
export function memberDiff(current: Record<string, unknown>, input: MemberInput) {
  const payload: Record<string, unknown> = {};
  const previous: Record<string, unknown> = {};
  for (const k of MEMBER_FIELDS) {
    if (!(k in input)) continue;
    const next = (input as Record<string, unknown>)[k];
    const cur = current[k] ?? (typeof next === "number" ? 0 : typeof next === "string" ? "" : null);
    if ((next ?? null) !== (cur ?? null) && !(next === "" && cur == null)) {
      payload[k] = next;
      previous[k] = current[k] ?? null;
    }
  }
  return { payload, previous };
}

export const searchName = (gu: string, en: string) => `${gu} ${en}`.toLowerCase().replace(/\s+/g, " ").trim();

// ---------- Approval ----------
type ApproveResult = { ok: true } | { ok: false; reason: "not_pending" | "version" | "needs_call" | "self" | "invalid" | "old_code" | "new_family_code" };

function pick(src: Record<string, unknown>, keys: readonly string[]) {
  const o: Record<string, unknown> = {};
  for (const k of keys) if (k in src) o[k] = src[k];
  return o;
}

async function nextFamilyCode(villageId: number): Promise<string> {
  const row = await first<{ n: number | null }>(
    "SELECT max(CAST(substr(family_code, 3, 3) AS INTEGER)) AS n FROM families WHERE village_id = ?", villageId);
  const n = (row?.n ?? 0) + 1;
  if (n > 999) throw new Error("family numbers for this village are used up");
  return `${String(villageId).padStart(2, "0")}${String(n).padStart(3, "0")}`;
}

async function nextSerial(familyId: string): Promise<number> {
  // Member numbers are never reused, even after a removal or a move.
  const row = await first<{ n: number | null }>("SELECT max(serial_no) AS n FROM members WHERE family_id = ?", familyId);
  const n = (row?.n ?? 0) + 1;
  if (n > 99) throw new Error("member numbers for this family are used up");
  return n;
}

/**
 * Applies an approved request in one D1 batch (one transaction): live rows, audit rows, request status.
 * The caller has already checked that the staff member is an admin.
 */
export async function approveRequest(
  requestId: string, admin: { id: string; display_name: string }, adminCount: number, actorType: "admin" | "executive" = "admin",
): Promise<ApproveResult> {
  const req = await first<{
    id: string; kind: string; family_id: string | null; village_id: number | null; status: string; base_version: number;
    needs_call: number; call_confirmed_at: string | null; submitted_by_user_id: string | null; requester_phone: string;
  }>("SELECT * FROM change_requests WHERE id = ?", requestId);
  if (!req || req.status !== "pending") return { ok: false, reason: "not_pending" };
  if (req.needs_call && !req.call_confirmed_at) return { ok: false, reason: "needs_call" };
  if (req.submitted_by_user_id === admin.id && adminCount > 1) return { ok: false, reason: "self" };
  const items = await all<{ target: string; member_id: string | null; action: string; payload: string }>(
    "SELECT target, member_id, action, payload FROM change_request_items WHERE change_request_id = ? ORDER BY sort_order", requestId);

  const now = nowIso();
  const stmts: { sql: string; params: (string | number | null)[] }[] = [];
  const auditRow = (action: string, entity: string, entityId: string, before: unknown, after: unknown) =>
    stmts.push({
      sql: `INSERT INTO audit_log (actor_type, actor_id, actor_name, action, entity, entity_id, change_request_id, before, after)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [actorType, admin.id, admin.display_name, action, entity, entityId, requestId, before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after)],
    });

  // First statement of the batch: aborts the whole transaction (json('x') raises an error) if another
  // admin approved this request or changed the family since we read it.
  stmts.push({
    sql: `SELECT CASE WHEN (SELECT status FROM change_requests WHERE id = ?) = 'pending'
            AND (? IS NULL OR (SELECT live_version FROM families WHERE id = ?) = ?) THEN 1 ELSE json('stale') END`,
    params: [requestId, req.family_id, req.family_id, req.base_version],
  });

  let familyId = req.family_id;
  let familyCode: string | null = null;
  let villageId = req.village_id;

  if (familyId) {
    const fam = await first<{ live_version: number; family_code: string; village_id: number }>(
      "SELECT live_version, family_code, village_id FROM families WHERE id = ?", familyId);
    if (!fam) return { ok: false, reason: "invalid" };
    if (fam.live_version !== req.base_version) return { ok: false, reason: "version" };
    familyCode = fam.family_code;
    villageId = fam.village_id;
    // Guard against a second approval racing this one: the version must still match when the batch runs.
    stmts.push({ sql: "UPDATE families SET live_version = live_version + 1, updated_at = ? WHERE id = ?", params: [now, familyId] });
  }

  let serial = familyId ? await nextSerial(familyId) : 1;
  let headId: string | null = null;

  for (const it of items) {
    let payload: Record<string, unknown>;
    try { payload = JSON.parse(it.payload); } catch { return { ok: false, reason: "invalid" }; }

    if (it.target === "family" && it.action === "insert") {
      villageId = Number(payload.village_id);
      if (!Number.isInteger(villageId) || villageId < 1 || villageId > 99) return { ok: false, reason: "invalid" };
      familyId = uuid();
      familyCode = await nextFamilyCode(villageId);
      const f = pick(payload, FAMILY_FIELDS);
      stmts.push({
        sql: `INSERT INTO families (id, family_code, village_id, zone_id, address_line, post_office, taluka, district, pincode, landline)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [familyId, familyCode, villageId, (f.zone_id as number) ?? null, String(f.address_line ?? ""), String(f.post_office ?? ""),
          String(f.taluka ?? ""), String(f.district ?? ""), String(f.pincode ?? ""), String(f.landline ?? "")],
      });
      const mobile = typeof payload.family_mobile === "string" ? payload.family_mobile : req.requester_phone;
      if (mobile) {
        stmts.push({ sql: "INSERT INTO family_contacts (id, family_id, kind, value, is_primary, can_verify) VALUES (?, ?, 'mobile', ?, 1, 1)", params: [uuid(), familyId, mobile] });
      }
      auditRow("insert", "family", familyId, null, { ...f, family_code: familyCode });
      continue;
    }
    if (!familyId || !familyCode) return { ok: false, reason: "invalid" };

    if (it.target === "family" && it.action === "update") {
      const f = pick(payload, FAMILY_FIELDS);
      const before = await first<Record<string, unknown>>("SELECT * FROM families WHERE id = ?", familyId);
      const cols = Object.keys(f);
      if (cols.length) {
        stmts.push({ sql: `UPDATE families SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, params: [...cols.map((c) => (f[c] as string | number | null) ?? null), familyId] });
      }
      auditRow("update", "family", familyId, before ? pick(before, cols) : null, f);
    }

    if (it.target === "member" && it.action === "insert") {
      const m = pick(payload, MEMBER_FIELDS);
      const id = uuid();
      const code = `${familyCode}${String(serial).padStart(2, "0")}`;
      const cols = Object.keys(m);
      stmts.push({
        sql: `INSERT INTO members (id, family_id, member_code, serial_no, search_name${cols.map((c) => `, ${c}`).join("")})
              VALUES (?, ?, ?, ?, ?${cols.map(() => ", ?").join("")})`,
        params: [id, familyId, code, serial, searchName(String(m.full_name_gu ?? ""), String(m.full_name_en ?? "")), ...cols.map((c) => (m[c] as string | number | null) ?? null)],
      });
      if (m.relation_to_head === "self" && !headId) headId = id;
      serial++;
      auditRow("insert", "member", id, null, { ...m, member_code: code });

      // Joining from another samaj family (marriage or a move): link the two records and mark the old one moved_out.
      const prevCode = typeof payload.previous_member_code === "string" ? payload.previous_member_code : "";
      if (prevCode) {
        const old = await first<{ id: string; family_id: string; status: string; moved_to_family_id: string | null }>(
          "SELECT id, family_id, status, moved_to_family_id FROM members WHERE member_code = ?", prevCode);
        if (!old || old.family_id === familyId) return { ok: false, reason: "old_code" };
        if (old.status !== "active" && old.status !== "moved_out") return { ok: false, reason: "old_code" };
        stmts.push({ sql: "UPDATE members SET previous_member_id = ? WHERE id = ?", params: [old.id, id] });
        stmts.push({ sql: "UPDATE members SET status = 'moved_out', moved_to_family_id = ?, updated_at = ? WHERE id = ?", params: [familyId, now, old.id] });
        // The old family changed too, so requests prepared against its earlier version must be checked again.
        stmts.push({ sql: "UPDATE families SET live_version = live_version + 1, updated_at = ? WHERE id = ?", params: [now, old.family_id] });
        auditRow("update", "member", old.id, { status: old.status, moved_to_family_id: old.moved_to_family_id },
          { status: "moved_out", moved_to_family_id: familyId, new_member_code: code });
      }
    }

    if (it.target === "member" && it.action === "update" && it.member_id) {
      const m = pick(payload, MEMBER_FIELDS);
      const before = await first<Record<string, unknown>>("SELECT * FROM members WHERE id = ? AND family_id = ?", it.member_id, familyId);
      if (!before) return { ok: false, reason: "invalid" };
      const cols = Object.keys(m);
      if (cols.length) {
        const name = searchName(String(m.full_name_gu ?? before.full_name_gu), String(m.full_name_en ?? before.full_name_en));
        stmts.push({
          sql: `UPDATE members SET ${cols.map((c) => `${c} = ?`).join(", ")}, search_name = ?, updated_at = ? WHERE id = ?`,
          params: [...cols.map((c) => (m[c] as string | number | null) ?? null), name, now, it.member_id],
        });
      }
      auditRow("update", "member", it.member_id, pick(before, cols), m);
    }

    if (it.target === "member" && it.action === "remove" && it.member_id) {
      const reason = String(payload.reason ?? "other");
      const status = reason === "deceased" ? "deceased" : reason === "married_out" || reason === "moved_out" ? "moved_out" : "removed";
      // Married into another samaj family: remember which one, so the two records can be linked.
      let movedTo: string | null = null;
      const newFamilyCode = typeof payload.new_family_code === "string" ? payload.new_family_code : "";
      if (newFamilyCode) {
        const nf = await first<{ id: string }>("SELECT id FROM families WHERE family_code = ? AND status = 'active'", newFamilyCode);
        if (!nf || nf.id === familyId) return { ok: false, reason: "new_family_code" };
        movedTo = nf.id;
      }
      // Never a hard delete: the record stays, with a status, and leaves public lists.
      stmts.push({
        sql: "UPDATE members SET status = ?, moved_to_family_id = COALESCE(?, moved_to_family_id), updated_at = ? WHERE id = ? AND family_id = ?",
        params: [status, movedTo, now, it.member_id, familyId],
      });
      auditRow("remove", "member", it.member_id, { status: "active" }, { status, reason, ...(movedTo ? { moved_to_family_id: movedTo, new_family_code: newFamilyCode } : {}) });
    }
  }

  if (headId) stmts.push({ sql: "UPDATE families SET head_member_id = ? WHERE id = ?", params: [headId, familyId] });
  stmts.push({
    sql: "UPDATE change_requests SET status = 'approved', family_id = ?, village_id = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?, locked_by = NULL, locked_until = NULL WHERE id = ? AND status = 'pending'",
    params: [familyId, villageId, admin.id, now, now, requestId],
  });
  try {
    await batch(stmts);
  } catch (e) {
    if (String(e).includes("malformed JSON")) return { ok: false, reason: "version" };
    throw e;
  }
  return { ok: true };
}
