import type { Metadata } from "next";
import Link from "next/link";
import { getT, pickLang, bi, num } from "@/lib/i18n";
import { formsT, type FKey } from "@/lib/forms-text";
import { readDraft } from "@/lib/draft";
import { all } from "@/lib/db";
import { activeVillages, allVillages, allZones } from "@/lib/queries";
import { providerId } from "@/lib/verify";
import { maskPhone } from "@/lib/format";
import { turnstileSiteKey } from "@/lib/turnstile";
import { REMOVE_REASONS, REQUEST_KINDS } from "@/lib/constants";
import { MemberFields } from "@/components/MemberFields";
import { Turnstile } from "@/components/Turnstile";
import { CONSENT } from "@/lib/consent";
import { villageNamer, type SP } from "@/lib/view";
import { isFamilyCode, param } from "@/lib/validate";
import type { MemberInput } from "@/lib/validate";
import { startRequest, whoAreYou, enterCode, submitRequest, restart } from "./actions";

export const metadata: Metadata = { title: "માહિતી ઉમેરો / સુધારો", robots: { index: false, follow: false } };

const ERRORS = new Set(["rq_family_bad", "rq_fix_errors", "rq_expired", "rq_bot", "rq_code_wrong", "rq_code_expired", "rq_code_locked", "rq_nothing_changed"]);

export default async function RequestPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const f = formsT(lang);
  const draft = await readDraft();
  const e = param(sp.e);
  const errorText = e === "too_many" ? t("too_many") : ERRORS.has(e) ? f(e as FKey) : "";
  const siteKey = await turnstileSiteKey();
  const step = !draft ? 1 : !draft.phone ? 2 : draft.ver && !draft.verified ? 3 : 4;
  const totalSteps = 4;

  const header = (
    <>
      <h1>{f("rq_title")}</h1>
      <p className="muted">{t("step_of", { a: step, b: totalSteps })}{draft && ` · ${bi(REQUEST_KINDS[draft.kind], lang)}${draft.fcode ? ` · ${num(draft.fcode, lang)}` : ""}`}</p>
      <div className="steps" aria-hidden>{[1, 2, 3, 4].map((n) => <span key={n} className={n <= step ? "on" : ""} />)}</div>
      {errorText && <div className="error" role="alert">{errorText}</div>}
    </>
  );
  const startOver = draft && (
    <form action={restart}><button className="btn secondary small" type="submit">{f("rq_start_over")}</button></form>
  );

  // Step 1: what, and which family
  if (step === 1) {
    const pre = param(sp.family);
    return (
      <>
        {header}
        <p>{f("rq_intro")}</p>
        <form action={startRequest} className="card">
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend><strong>{f("rq_what")}</strong></legend>
            {Object.entries(REQUEST_KINDS).map(([k, v], i) => (
              <label key={k} className="check"><input type="radio" name="kind" value={k} defaultChecked={pre ? k === "add_member" : i === 0} required /> {bi(v, lang)}</label>
            ))}
          </fieldset>
          <label htmlFor="family_code">{f("rq_family_code")}</label>
          <input id="family_code" name="family_code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} defaultValue={isFamilyCode(pre) ? pre : ""} />
          <p className="small muted">{f("rq_family_code_help")} <Link href="/members">{f("rq_find_family")}</Link></p>
          <button className="btn" type="submit">{t("next")}</button>
        </form>
        <p><Link href="/request/status">{f("rq_status_title")}</Link></p>
      </>
    );
  }

  // Step 2: who are you, and how we confirm
  if (step === 2) {
    const pid = await providerId();
    const contacts = draft!.fid && pid !== "representative"
      ? await all<{ id: string; value: string }>("SELECT id, value FROM family_contacts WHERE family_id = ? AND kind = 'mobile' AND can_verify = 1", draft!.fid)
      : [];
    return (
      <>
        {header}
        <form action={whoAreYou} className="card">
          <h2 style={{ marginTop: 0 }}>{f("rq_who")}</h2>
          <label htmlFor="name">{f("rq_your_name")}</label>
          <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
          <label htmlFor="relation">{f("rq_your_relation")}</label>
          <input id="relation" name="relation" required minLength={2} maxLength={40} />
          <h2>{f("rq_check_title")}</h2>
          {contacts.length > 0 ? (
            <>
              <p>{f("rq_pick_number")}</p>
              {contacts.map((c, i) => (
                <label key={c.id} className="check"><input type="radio" name="contact" value={c.id} defaultChecked={i === 0} /> <span className="code">{maskPhone(c.value)}</span></label>
              ))}
              <label className="check"><input type="radio" name="contact" value="callback" /> {f("rq_use_callback")}</label>
            </>
          ) : (
            <p className="notice">{f("rq_no_code")}</p>
          )}
          <label htmlFor="callback">{f("rq_callback")}</label>
          <input id="callback" name="callback" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" required={contacts.length === 0} />
          <p className="small muted">{f("rq_callback_help")}</p>
          <Turnstile siteKey={siteKey} lang={lang} />
          <button className="btn" type="submit">{contacts.length ? f("rq_send_code") : t("next")}</button>
        </form>
        {startOver}
      </>
    );
  }

  // Step 3: the code
  if (step === 3) {
    return (
      <>
        {header}
        <form action={enterCode} className="card">
          <label htmlFor="code">{f("rq_enter_code")} ({maskPhone(draft!.phone ?? "")})</label>
          <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
          {draft!.dc && process.env.NODE_ENV !== "production" && <p className="notice">{f("rq_dev_code")} <strong className="code">{draft!.dc}</strong></p>}
          <button className="btn" type="submit">{t("next")}</button>
        </form>
        {startOver}
      </>
    );
  }

  // Step 4: details, consent, send
  const [villages, every, zones] = await Promise.all([activeVillages(), allVillages(), allZones()]);
  const vname = villageNamer(every, lang);
  const vOpts = villages.map((v) => ({ id: v.id, name: vname(v.id) }));
  const members = draft!.fid
    ? await all<MemberInput & { member_code: string }>(
        "SELECT member_code, full_name_gu, full_name_en, relation_to_head, gender, marital_status, education_level, education_detail, occupation_category, occupation_detail, current_city_text, blood_group, vatan_village_id, vatan_text, mosal_village_id, mosal_text, show_in_matrimony, blood_donor_opt_in FROM public_members WHERE family_id = ? ORDER BY serial_no",
        draft!.fid)
    : [];
  const chosen = param(sp.m);
  const editing = members.find((m) => m.member_code === chosen);
  const famZones = zones.filter((z) => z.village_id === draft!.vid);
  const consent = (
    <div className="card">
      <p>{CONSENT[lang]}</p>
      <label className="check"><input type="checkbox" name="consent" required /> {f("rq_consent_label")}</label>
      <label htmlFor="note">{f("rq_note")}</label>
      <textarea id="note" name="note" maxLength={500} />
      <Turnstile siteKey={siteKey} lang={lang} />
      <button className="btn saffron" type="submit">{f("rq_send")}</button>
    </div>
  );

  return (
    <>
      {header}
      {draft!.verified && <p className="success">{f("rq_verified")}</p>}

      {draft!.kind === "edit_member" && !editing && (
        <form method="get" className="card">
          <label htmlFor="m">{f("rq_pick_member")}</label>
          <select id="m" name="m" required>
            {members.map((m) => <option key={m.member_code} value={m.member_code}>{pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)} ({num(m.member_code, lang)})</option>)}
          </select>
          <button className="btn" type="submit">{t("next")}</button>
        </form>
      )}

      {(draft!.kind !== "edit_member" || editing) && (
        <form action={submitRequest}>
          {draft!.kind === "add_member" && (
            <div className="member-box">
              <h2 style={{ marginTop: 0 }}>{f("rq_new_member")}</h2>
              <MemberFields prefix="m_" lang={lang} f={f} villages={vOpts} required showPrevCode />
            </div>
          )}
          {draft!.kind === "edit_member" && editing && (
            <div className="member-box">
              <input type="hidden" name="member_code" value={editing.member_code} />
              <h2 style={{ marginTop: 0 }}>{pickLang({ n_gu: editing.full_name_gu, n_en: editing.full_name_en }, "n", lang)}</h2>
              <MemberFields prefix="m_" lang={lang} f={f} villages={vOpts} d={editing} required />
            </div>
          )}
          {draft!.kind === "remove_member" && (
            <div className="member-box">
              <label htmlFor="member_code">{f("rq_pick_member")}</label>
              <select id="member_code" name="member_code" required>
                {members.map((m) => <option key={m.member_code} value={m.member_code}>{pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)} ({num(m.member_code, lang)})</option>)}
              </select>
              <label htmlFor="reason">{f("rq_reason")}</label>
              <select id="reason" name="reason" required>
                {Object.entries(REMOVE_REASONS).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
              </select>
              <label htmlFor="new_family_code">{f("f_new_family")}</label>
              <input id="new_family_code" name="new_family_code" inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="off" />
            </div>
          )}
          {draft!.kind === "edit_family" && (
            <div className="member-box">
              <h2 style={{ marginTop: 0 }}>{f("rq_family_details")}</h2>
              {famZones.length > 0 && (
                <>
                  <label htmlFor="zone_id">{f("f_zone")}</label>
                  <select id="zone_id" name="zone_id"><option value="">{f("f_choose")}</option>{famZones.map((z) => <option key={z.id} value={z.id}>{pickLang(z, "name", lang)}</option>)}</select>
                </>
              )}
              <label htmlFor="address_line">{f("f_address")}</label>
              <textarea id="address_line" name="address_line" maxLength={200} />
              <label htmlFor="pincode">{f("f_pincode")}</label>
              <input id="pincode" name="pincode" inputMode="numeric" maxLength={6} />
            </div>
          )}
          {draft!.kind === "new_family" && (
            <>
              <div className="member-box">
                <h2 style={{ marginTop: 0 }}>{f("rq_family_details")}</h2>
                <label htmlFor="village_id">{f("f_village")} *</label>
                <select id="village_id" name="village_id" required>
                  <option value="">{f("f_choose")}</option>
                  {villages.map((v) => <option key={v.id} value={v.id}>{vname(v.id)}</option>)}
                </select>
                <label htmlFor="family_mobile">{f("rq_family_mobile")} *</label>
                <input id="family_mobile" name="family_mobile" type="tel" inputMode="tel" maxLength={20} required defaultValue={draft!.phone ?? ""} />
                <label htmlFor="address_line">{f("f_address")}</label>
                <textarea id="address_line" name="address_line" maxLength={200} />
                <label htmlFor="pincode">{f("f_pincode")}</label>
                <input id="pincode" name="pincode" inputMode="numeric" maxLength={6} />
              </div>
              <h2>{f("rq_members")}</h2>
              <p className="muted">{f("rq_head_first")}</p>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <details key={n} className="member-box" open={n <= 2}>
                  <summary><strong>{f("rq_member_n", { n })}{n === 1 ? ` (${bi({ gu: "વડા", en: "head" }, lang)})` : ""}</strong></summary>
                  <MemberFields prefix={`m${n}_`} lang={lang} f={f} villages={vOpts} required={n === 1} d={n === 1 ? { relation_to_head: "self" } : undefined} showPrevCode />
                </details>
              ))}
            </>
          )}
          {consent}
        </form>
      )}
      {startOver}
    </>
  );
}
