"use server";
/** Executives and admins type in signed paper forms. They become change requests like any other. */
import { redirect } from "next/navigation";
import { all, first, run } from "@/lib/db";
import { audit, inScope, requireStaff } from "@/lib/auth";
import { approveRequest, createChangeRequest, memberDiff, searchName, type Item } from "@/lib/requests";
import { REMOVE_REASONS, REQUEST_KINDS } from "@/lib/constants";
import { normalizeIndianMobile } from "@/lib/format";
import { date, int, isFamilyCode, isUuid, oneOf, readMember, readNewFamilyCode, readPrevCode, str } from "@/lib/validate";
import { uuid } from "@/lib/db";

export async function submitEntry(fd: FormData) {
  const me = await requireStaff();
  const kind = oneOf(fd.get("kind"), REQUEST_KINDS);
  const code = str(fd.get("code"), 5);
  const backTo = (e: string) => redirect(`/staff/entry?kind=${kind ?? ""}&code=${isFamilyCode(code) ? code : ""}&e=${e}`);
  if (!kind) redirect("/staff/entry");

  const givenBy = str(fd.get("given_by"), 120);
  const phoneRaw = str(fd.get("given_by_phone"), 20);
  const phone = phoneRaw ? normalizeIndianMobile(phoneRaw) : "";
  const collectedOn = date(fd.get("collected_on"));
  if (fd.get("signed") !== "on") backTo("signed_needed");
  if (givenBy.length < 2 || phone === null) backTo("bad_input");

  let family: { id: string; village_id: number; family_code: string } | null = null;
  if (kind !== "new_family") {
    if (!isFamilyCode(code)) backTo("family_not_found");
    family = await first("SELECT id, village_id, family_code FROM families WHERE family_code = ? AND status = 'active'", code);
    if (!family) backTo("family_not_found");
    if (!inScope(me, family!.village_id)) backTo("err_scope");
  }

  const items: Item[] = [];
  const dupNotes: string[] = [];
  const checkDup = async (name: string, villageId: number | null, familyId: string | null) => {
    const sn = searchName(name, "");
    const rows = await all<{ member_code: string }>(
      `SELECT m.member_code FROM members m JOIN families f ON f.id = m.family_id
       WHERE m.status = 'active' AND (m.search_name = ? OR m.search_name LIKE ? ESCAPE '\\') AND ${familyId ? "m.family_id = ?" : "f.village_id = ?"} LIMIT 5`,
      sn, sn.replace(/[\\%_]/g, (c) => `\\${c}`) + " %", familyId ?? villageId ?? 0);
    if (rows.length) dupNotes.push(`${name}: ${rows.map((r) => r.member_code).join(", ")}`);
  };

  if (kind === "add_member") {
    const { value, errors } = readMember(fd, "m_");
    const prev = readPrevCode(fd, "m_");
    if (errors.length || prev === null) backTo("bad_input");
    await checkDup(value.full_name_gu, null, family!.id);
    items.push({ target: "member", action: "insert", payload: prev ? { ...value, previous_member_code: prev } : value });
  } else if (kind === "edit_member" || kind === "remove_member") {
    const mid = str(fd.get("member_id"), 40);
    const m = isUuid(mid) ? await first<Record<string, unknown>>("SELECT * FROM members WHERE id = ? AND family_id = ? AND status = 'active'", mid, family!.id) : null;
    if (!m) backTo("bad_input");
    if (kind === "remove_member") {
      const reason = oneOf(fd.get("reason"), REMOVE_REASONS);
      const moveTo = reason === "married_out" ? readNewFamilyCode(fd) : "";
      if (!reason || moveTo === null) backTo("bad_input");
      items.push({ target: "member", memberId: mid, action: "remove", payload: moveTo ? { reason, new_family_code: moveTo } : { reason }, previous: { status: "active" } });
    } else {
      const { value, errors } = readMember(fd, "m_");
      if (errors.length) backTo("bad_input");
      // Staff see the whole record pre-filled, so a blank field here really means "clear it".
      const diff = memberDiff(m!, value);
      if (!Object.keys(diff.payload).length) backTo("bad_input");
      items.push({ target: "member", memberId: mid, action: "update", ...diff });
    }
  } else if (kind === "edit_family") {
    const cur = await first<Record<string, unknown>>("SELECT address_line, pincode, zone_id FROM families WHERE id = ?", family!.id);
    const next = { address_line: str(fd.get("address_line"), 200), pincode: str(fd.get("pincode"), 6).replace(/\D/g, ""), zone_id: int(fd.get("zone_id"), 1, 99999) ?? null };
    const payload: Record<string, unknown> = {};
    const previous: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(next)) if ((cur?.[k] ?? "") !== (v ?? "")) { payload[k] = v; previous[k] = cur?.[k] ?? null; }
    if (!Object.keys(payload).length) backTo("bad_input");
    items.push({ target: "family", action: "update", payload, previous });
  } else if (kind === "new_family") {
    const village = int(fd.get("village_id"), 1, 99);
    const mobile = normalizeIndianMobile(str(fd.get("family_mobile"), 20));
    if (!village || !mobile) backTo("bad_input");
    if (!(await first("SELECT 1 FROM villages WHERE id = ? AND is_active = 1", village!))) backTo("bad_input");
    if (!inScope(me, village)) backTo("err_scope");
    items.push({
      target: "family", action: "insert",
      payload: { village_id: village, zone_id: int(fd.get("zone_id"), 1, 99999) ?? null, address_line: str(fd.get("address_line"), 200), pincode: str(fd.get("pincode"), 6).replace(/\D/g, ""), family_mobile: mobile },
    });
    for (let n = 1; n <= 6; n++) {
      if (!str(fd.get(`m${n}_full_name_gu`), 120)) continue;
      const { value, errors } = readMember(fd, `m${n}_`);
      const prev = readPrevCode(fd, `m${n}_`);
      if (errors.length || prev === null) backTo("bad_input");
      if (n === 1) value.relation_to_head = "self";
      await checkDup(value.full_name_gu, village!, null);
      items.push({ target: "member", action: "insert", payload: prev ? { ...value, previous_member_code: prev } : value });
    }
    if (items.length < 2) backTo("bad_input");
  }

  const note = [
    `Paper form${collectedOn ? ` received ${collectedOn}` : ""}, signed form on file, entered by ${me.display_name}.`,
    dupNotes.length ? `Possible duplicates: ${dupNotes.join("; ")}.` : "",
    str(fd.get("note"), 400),
  ].filter(Boolean).join(" ");

  const { id, ref } = await createChangeRequest({
    kind, familyId: family?.id ?? null, villageId: family?.village_id ?? (items[0].payload.village_id as number),
    source: me.role === "admin" ? "admin" : "executive", requesterName: givenBy, requesterRelation: "",
    requesterPhone: phone || "", verificationMethod: "paper_form_staff", needsCall: false, submittedBy: me.id, note, consent: true, items,
  });
  if (family) {
    await run("INSERT INTO family_forms (id, family_id, collected_by_name, collected_by_user_id, collected_on, signed_paper_on_file, change_request_id) VALUES (?, ?, ?, ?, ?, 1, ?)",
      uuid(), family.id, me.display_name, me.id, collectedOn, id);
  }
  await audit({ actor: me, action: "entry_submitted", entity: "change_request", entityId: id, changeRequestId: id });

  // Trusted executives (can_publish_directly) publish at once, unless a possible duplicate needs an admin's eye.
  if (me.role === "executive" && me.can_publish_directly && !dupNotes.length) {
    const res = await approveRequest(id, { id: me.id, display_name: me.display_name }, 1, "executive");
    if (res.ok) {
      await audit({ actor: me, action: "auto_approved", entity: "change_request", entityId: id, changeRequestId: id });
      redirect(`/staff/entry?ok=entry_published&ref=${encodeURIComponent(ref)}`);
    }
  }
  redirect(`/staff/entry?ok=entry_sent&ref=${encodeURIComponent(ref)}`);
}
