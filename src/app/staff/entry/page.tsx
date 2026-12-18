import Link from "next/link";
import { inScope, requireStaff } from "@/lib/auth";
import { all, first } from "@/lib/db";
import { getLang, bi, num, pickLang } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { formsT } from "@/lib/forms-text";
import { REMOVE_REASONS, REQUEST_KINDS } from "@/lib/constants";
import { activeVillages, allVillages, allZones } from "@/lib/queries";
import { villageNamer, type SP } from "@/lib/view";
import { isFamilyCode, isUuid, oneOf, param, type MemberInput } from "@/lib/validate";
import { todayIST } from "@/lib/format";
import { MemberFields } from "@/components/MemberFields";
import { submitEntry } from "../entry-actions";

export default async function Entry({ searchParams }: { searchParams: SP }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const f = formsT(lang);
  const kind = oneOf(param(sp.kind), REQUEST_KINDS);
  const code = param(sp.code);
  const e = param(sp.e);
  const ok = param(sp.ok);
  const ref = param(sp.ref);
  const villages = await allVillages();
  const vName = villageNamer(villages, lang);
  // Pickers offer only the samaj's active villages; older values still show by name.
  const vOpts = villages.filter((v) => v.is_active).map((v) => ({ id: v.id, name: vName(v.id) }));
  const myVillages = (await activeVillages()).filter((v) => inScope(me, v.id));

  const family = kind && kind !== "new_family" && isFamilyCode(code)
    ? await first<{ id: string; village_id: number; family_code: string; address_line: string; pincode: string; zone_id: number | null }>(
        "SELECT id, village_id, family_code, address_line, pincode, zone_id FROM families WHERE family_code = ? AND status = 'active'", code)
    : null;
  const familyOk = family && inScope(me, family.village_id);
  const members = familyOk
    ? await all<Record<string, unknown> & { id: string; member_code: string; full_name_gu: string }>(
        "SELECT * FROM members WHERE family_id = ? AND status = 'active' ORDER BY serial_no", family!.id)
    : [];
  const memberId = param(sp.member);
  const chosen = isUuid(memberId) ? members.find((m) => m.id === memberId) : undefined;
  const zones = (await allZones()).filter((z) => z.village_id === (family?.village_id ?? -1));
  const step2 = kind === "new_family" || (familyOk && (kind === "add_member" || kind === "edit_family" || chosen));

  const paper = (
    <fieldset className="card">
      <legend><strong>{s("paper_form")}</strong></legend>
      <div className="grid grid-2">
        <div><label htmlFor="given_by">{s("given_by")} *</label><input id="given_by" name="given_by" required maxLength={120} /></div>
        <div><label htmlFor="given_by_phone">{s("given_by_phone")}</label><input id="given_by_phone" name="given_by_phone" type="tel" inputMode="tel" maxLength={20} /></div>
        <div><label htmlFor="collected_on">{s("collected_on")}</label><input id="collected_on" name="collected_on" type="date" defaultValue={todayIST()} max={todayIST()} /></div>
      </div>
      <label className="check"><input type="checkbox" name="signed" required /> {s("signed_on_file")} *</label>
      <label htmlFor="note">{s("note")}</label>
      <textarea id="note" name="note" maxLength={400} rows={2} />
    </fieldset>
  );

  return (
    <>
      <h1>{s("entry")}</h1>
      <p>{me.role === "executive" && me.can_publish_directly ? s("entry_direct") : s("entry_intro")}</p>
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok, { ref })}</div>}
      {e && isSKey(e) && <div className="error" role="alert">{s(e)}</div>}

      <form method="get" className="card">
        <label htmlFor="kind">{s("kind")}</label>
        <select id="kind" name="kind" defaultValue={kind ?? ""} required>
          <option value="">{s("choose")}</option>
          {Object.entries(REQUEST_KINDS).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
        </select>
        <label htmlFor="code">{s("family_code")}</label>
        <input id="code" name="code" inputMode="numeric" pattern="\d{5}" maxLength={5} defaultValue={isFamilyCode(code) ? code : ""} />
        <button className="btn secondary" type="submit">{s("next")}</button>
      </form>

      {kind && kind !== "new_family" && code && !familyOk && <div className="error">{family ? s("err_scope") : s("family_not_found")}</div>}

      {familyOk && (kind === "edit_member" || kind === "remove_member") && (
        <form method="get" className="card">
          <input type="hidden" name="kind" value={kind} /><input type="hidden" name="code" value={code} />
          <label htmlFor="member">{s("member")}</label>
          <select id="member" name="member" defaultValue={chosen?.id ?? ""} required>
            <option value="">{s("choose")}</option>
            {members.map((m) => <option key={m.id} value={m.id}>{num(m.member_code, lang)} · {pickLang(m, "full_name", lang)}</option>)}
          </select>
          <button className="btn secondary" type="submit">{s("next")}</button>
        </form>
      )}

      {step2 && (
        <form action={submitEntry}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="code" value={family?.family_code ?? ""} />
          {family && <p className="muted">{s("family")} {num(family.family_code, lang)} · {vName(family.village_id)}</p>}

          {kind === "add_member" && <div className="card"><MemberFields prefix="m_" lang={lang} f={f} villages={vOpts} required showPrevCode /></div>}
          {kind === "edit_member" && chosen && (
            <div className="card">
              <input type="hidden" name="member_id" value={chosen.id} />
              <MemberFields prefix="m_" lang={lang} f={f} villages={vOpts} required d={chosen as unknown as Partial<MemberInput>} />
            </div>
          )}
          {kind === "remove_member" && chosen && (
            <div className="card">
              <input type="hidden" name="member_id" value={chosen.id} />
              <p><strong>{pickLang(chosen, "full_name", lang)}</strong> ({num(chosen.member_code, lang)})</p>
              <label htmlFor="reason">{s("reason")}</label>
              <select id="reason" name="reason" required><option value="">{s("choose")}</option>
                {Object.entries(REMOVE_REASONS).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}</select>
              <label htmlFor="new_family_code">{f("f_new_family")}</label>
              <input id="new_family_code" name="new_family_code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="off" />
            </div>
          )}
          {(kind === "edit_family" || kind === "new_family") && (
            <div className="card grid grid-2">
              {kind === "new_family" && (
                <div><label htmlFor="village_id">{s("village")} *</label>
                  <select id="village_id" name="village_id" required><option value="">{s("choose")}</option>
                    {myVillages.map((v) => <option key={v.id} value={v.id}>{vName(v.id)}</option>)}</select></div>
              )}
              {kind === "edit_family" && zones.length > 0 && (
                <div><label htmlFor="zone_id">{f("f_zone")}</label>
                  <select id="zone_id" name="zone_id" defaultValue={family?.zone_id ?? ""}><option value="">{s("choose")}</option>
                    {zones.map((z) => <option key={z.id} value={z.id}>{pickLang(z, "name", lang)}</option>)}</select></div>
              )}
              <div><label htmlFor="address_line">{s("address")}</label><input id="address_line" name="address_line" maxLength={200} defaultValue={family?.address_line ?? ""} /></div>
              <div><label htmlFor="pincode">{f("f_pincode")}</label><input id="pincode" name="pincode" inputMode="numeric" maxLength={6} defaultValue={family?.pincode ?? ""} /></div>
              {kind === "new_family" && <div><label htmlFor="family_mobile">{s("family_mobile")} *</label><input id="family_mobile" name="family_mobile" type="tel" inputMode="tel" required maxLength={20} /></div>}
            </div>
          )}
          {kind === "new_family" && [1, 2, 3, 4, 5, 6].map((n) => (
            <details key={n} className="card" open={n === 1}>
              <summary><strong>{n === 1 ? s("head_details") : `${s("member")} ${num(n, lang)}`}</strong></summary>
              <MemberFields prefix={`m${n}_`} lang={lang} f={f} villages={vOpts} required={n === 1} showPrevCode />
            </details>
          ))}
          {paper}
          <button className="btn" type="submit">{s("submit_entry")}</button>
          <p><Link href="/staff/entry">{s("back_queue").replace("←", "×")}</Link></p>
        </form>
      )}
    </>
  );
}
