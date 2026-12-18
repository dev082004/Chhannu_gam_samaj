"use server";
import { sessionSecret } from "@/lib/env";
/**
 * Server actions for the public request flow. Next.js checks that each action call comes from this
 * site (Origin must match Host), so cross-site form posts are refused. Every step re-checks the
 * signed draft, validates input on the server and is rate limited.
 */
import { redirect } from "next/navigation";
import { first } from "@/lib/db";
import { readDraft, saveDraft, clearDraft, type Draft } from "@/lib/draft";
import { int, oneOf, str, isFamilyCode, readMember, isUuid, readPrevCode, readNewFamilyCode } from "@/lib/validate";
import { normalizeIndianMobile } from "@/lib/format";
import { allow } from "@/lib/ratelimit";
import { ipHash } from "@/lib/request-info";
import { passBotCheck } from "@/lib/turnstile";
import { providerId, startVerification, checkCode } from "@/lib/verify";
import { createChangeRequest, memberDiff, type Item } from "@/lib/requests";
import { REMOVE_REASONS } from "@/lib/constants";

const KINDS = ["new_family", "add_member", "edit_member", "remove_member", "edit_family"] as const;
const back = (e: string): never => redirect(`/request?e=${e}`);

export async function startRequest(fd: FormData) {
  const ip = await ipHash();
  if (!(await allow(`rq:start:${ip}`, 20, 3600))) back("too_many");
  const kind = oneOf(fd.get("kind"), KINDS);
  if (!kind) back("rq_fix_errors");
  let fam: { id: string; family_code: string; village_id: number } | null = null;
  if (kind !== "new_family") {
    const code = str(fd.get("family_code"), 5);
    if (!isFamilyCode(code)) back("rq_family_bad");
    fam = await first("SELECT id, family_code, village_id FROM public_families WHERE family_code = ?", code);
    if (!fam) back("rq_family_bad");
  }
  await saveDraft({ kind: kind!, fid: fam?.id ?? null, fcode: fam?.family_code ?? null, vid: fam?.village_id ?? null });
  redirect("/request");
}

export async function whoAreYou(fd: FormData) {
  const d = await readDraft();
  if (!d) back("rq_expired");
  const draft = d as Draft;
  const name = str(fd.get("name"), 80);
  const relation = str(fd.get("relation"), 40);
  if (name.length < 2 || relation.length < 2) back("rq_fix_errors");
  if (!(await passBotCheck(fd.get("cf-turnstile-response")))) back("rq_bot");
  const ip = await ipHash();
  const pid = await providerId();
  const contactId = str(fd.get("contact"), 40);

  // A code to one of the family's saved numbers, where a code provider is switched on.
  if (pid !== "representative" && draft.fid && contactId && contactId !== "callback" && isUuid(contactId)) {
    const c = await first<{ id: string; value: string }>(
      "SELECT id, value FROM family_contacts WHERE id = ? AND family_id = ? AND kind = 'mobile' AND can_verify = 1", contactId, draft.fid);
    if (!c) back("rq_fix_errors");
    const okLimits = (await allow(`otp:f:${draft.fid}`, 3, 3600)) && (await allow(`otp:fd:${draft.fid}`, 6, 86400)) && (await allow(`otp:ip:${ip}`, 10, 3600));
    if (!okLimits) back("too_many");
    const { verificationId, result } = await startVerification({ familyId: draft.fid, contactId: c!.id, phone: c!.value, ipHash: ip });
    if (result.kind === "enter_code") {
      await saveDraft({ ...draft, name, relation, phone: c!.value, ver: verificationId, verified: false, ...(result.devCode ? { dc: result.devCode } : {}) } as Draft);
      redirect("/request");
    }
    // Provider unavailable: fall through to a call-back.
  }

  const phone = normalizeIndianMobile(str(fd.get("callback"), 20));
  if (!phone) back("rq_fix_errors");
  await saveDraft({ ...draft, name, relation, phone: phone!, ver: undefined, verified: false });
  redirect("/request");
}

export async function enterCode(fd: FormData) {
  const d = await readDraft();
  if (!d?.ver) back("rq_expired");
  const draft = d as Draft;
  const result = await checkCode(draft.ver!, str(fd.get("code"), 10));
  if (result === "ok") {
    await saveDraft({ ...draft, verified: true });
    redirect("/request");
  }
  back(result === "wrong" ? "rq_code_wrong" : result === "locked" ? "rq_code_locked" : "rq_code_expired");
}

export async function submitRequest(fd: FormData) {
  const d = await readDraft();
  if (!d?.phone || !d.name) back("rq_expired");
  const draft = d as Draft;
  if (fd.get("consent") !== "on") back("rq_fix_errors");
  if (!(await passBotCheck(fd.get("cf-turnstile-response")))) back("rq_bot");
  const ip = await ipHash();
  if (!(await allow(`rq:submit:${ip}`, 10, 3600))) back("too_many");

  // A "verified" draft must point at a real, recent, confirmed check for this same family.
  let verified = false;
  if (draft.verified && draft.ver) {
    const v = await first<{ verified_at: string | null; family_id: string | null; created_at: string }>(
      "SELECT verified_at, family_id, created_at FROM verifications WHERE id = ?", draft.ver);
    verified = !!v?.verified_at && v.family_id === draft.fid && Date.parse(v.created_at) > Date.now() - 40 * 60000;
  }

  const items: Item[] = [];
  if (draft.kind === "add_member") {
    const { value, errors } = readMember(fd, "m_");
    const prev = readPrevCode(fd, "m_");
    if (errors.length || prev === null) back("rq_fix_errors");
    items.push({ target: "member", action: "insert", payload: prev ? { ...value, previous_member_code: prev } : value });
  } else if (draft.kind === "edit_member" || draft.kind === "remove_member") {
    const code = str(fd.get("member_code"), 7);
    const m = await first<Record<string, unknown>>(
      "SELECT m.* FROM members m JOIN public_members pm ON pm.id = m.id WHERE m.member_code = ? AND m.family_id = ?", code, draft.fid);
    if (!m) back("rq_fix_errors");
    if (draft.kind === "remove_member") {
      const reason = oneOf(fd.get("reason"), REMOVE_REASONS);
      const moveTo = reason === "married_out" ? readNewFamilyCode(fd) : "";
      if (!reason || moveTo === null) back("rq_fix_errors");
      items.push({ target: "member", memberId: String(m!.id), action: "remove", payload: moveTo ? { reason, new_family_code: moveTo } : { reason }, previous: { status: "active" } });
    } else {
      const { value, errors } = readMember(fd, "m_");
      if (errors.length) back("rq_fix_errors");
      // Blank optional fields mean "no change" here, because the public form is not pre-filled with private values.
      const typed = Object.fromEntries(Object.entries(value).filter(([k, v]) => v !== "" && v !== null && !(k === "show_phone" && v === 0))) as typeof value;
      const diff = memberDiff(m!, { ...typed } as typeof value);
      if (!Object.keys(diff.payload).length) back("rq_nothing_changed");
      items.push({ target: "member", memberId: String(m!.id), action: "update", ...diff });
    }
  } else if (draft.kind === "edit_family") {
    const payload: Record<string, unknown> = {};
    const address = str(fd.get("address_line"), 200);
    const pincode = str(fd.get("pincode"), 6);
    const zone = int(fd.get("zone_id"), 1, 99999);
    if (address) payload.address_line = address;
    if (/^\d{6}$/.test(pincode)) payload.pincode = pincode;
    if (zone) payload.zone_id = zone;
    if (!Object.keys(payload).length) back("rq_nothing_changed");
    items.push({ target: "family", action: "update", payload });
  } else if (draft.kind === "new_family") {
    const village = int(fd.get("village_id"), 1, 99);
    const mobile = normalizeIndianMobile(str(fd.get("family_mobile"), 20));
    if (!village || !mobile) back("rq_fix_errors");
    const ok = await first("SELECT 1 FROM villages WHERE id = ? AND is_active = 1", village!);
    if (!ok) back("rq_fix_errors");
    items.push({
      target: "family", action: "insert",
      payload: { village_id: village, zone_id: int(fd.get("zone_id"), 1, 99999) ?? null, address_line: str(fd.get("address_line"), 200), pincode: str(fd.get("pincode"), 6).replace(/\D/g, ""), family_mobile: mobile },
    });
    for (let n = 1; n <= 8; n++) {
      if (!str(fd.get(`m${n}_full_name_gu`), 120)) continue;
      const { value, errors } = readMember(fd, `m${n}_`);
      const prev = readPrevCode(fd, `m${n}_`);
      if (errors.length || prev === null) back("rq_fix_errors");
      if (n === 1) value.relation_to_head = "self";
      items.push({ target: "member", action: "insert", payload: prev ? { ...value, previous_member_code: prev } : value });
    }
    if (items.length < 2) back("rq_fix_errors");
  }

  const needsCall = !verified || draft.kind === "new_family" || draft.kind === "edit_family";
  const { ref } = await createChangeRequest({
    kind: draft.kind,
    familyId: draft.fid,
    villageId: draft.vid ?? (items[0]?.payload.village_id as number) ?? null,
    source: "public",
    requesterName: draft.name!,
    requesterRelation: draft.relation ?? "",
    requesterPhone: draft.phone!,
    verificationId: verified ? draft.ver : null,
    verificationMethod: verified ? `code_${await providerId()}` : "representative_call",
    needsCall,
    note: str(fd.get("note"), 500),
    consent: true,
    items,
  });
  await clearDraft();
  redirect(`/request/done?ref=${encodeURIComponent(ref)}${needsCall ? "&call=1" : ""}`);
}

export async function restart() {
  await clearDraft();
  redirect("/request");
}

/** Status check: the request number and the mobile given in it, both needed. */
export async function lookupStatus(fd: FormData) {
  const ip = await ipHash();
  if (!(await allow(`rq:status:${ip}`, 10, 3600))) redirect("/request/status?e=too_many");
  const ref = str(fd.get("ref"), 12).toUpperCase();
  const phone = normalizeIndianMobile(str(fd.get("phone"), 20));
  if (!/^R-\d{2}-\d{5}$/.test(ref) || !phone) redirect("/request/status?e=rq_status_none");
  const row = await first<{ ref_no: string }>("SELECT ref_no FROM change_requests WHERE ref_no = ? AND requester_phone = ?", ref, phone);
  if (!row) redirect("/request/status?e=rq_status_none");
  // The result is shown only from this signed one-time redirect, not by typing the ref in the URL.
  const { signPayload } = await import("@/lib/crypto");
  const { getEnv } = await import("@/lib/env");
  const token = await signPayload(await sessionSecret(), { ref, exp: Date.now() + 5 * 60000 });
  redirect(`/request/status?t=${encodeURIComponent(token)}`);
}
