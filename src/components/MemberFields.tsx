import { type Lang, bi } from "@/lib/i18n";
import type { FT } from "@/lib/forms-text";
import { BLOOD_GROUPS, EDUCATION, GENDERS, MARITAL, OCCUPATIONS, RELATIONS } from "@/lib/constants";
import type { MemberInput } from "@/lib/validate";

type Opt = { id: number; name: string };

/** One member's fields. Used by the public request flow and the staff paper-form entry. */
export function MemberFields(props: {
  prefix?: string; lang: Lang; f: FT; villages: Opt[]; d?: Partial<MemberInput>; required?: boolean; errors?: string[];
  showOptIns?: boolean;
  /** Shows the "old member number" box, for a person joining this family from another samaj family. */
  showPrevCode?: boolean;
}) {
  const p = props.prefix ?? "";
  const d = props.d ?? {};
  const err = (k: string) => (props.errors?.includes(p + k) ? { "aria-invalid": true as const, style: { borderColor: "var(--danger)" } } : {});
  const sel = (name: string, list: Record<string, { gu: string; en: string }>, value?: string | null, extra?: React.ReactNode) => (
    <select id={p + name} name={p + name} defaultValue={value ?? ""} {...err(name)}>
      <option value="">{props.f("f_choose")}</option>
      {Object.entries(list).map(([k, v]) => <option key={k} value={k}>{bi(v, props.lang)}</option>)}
      {extra}
    </select>
  );
  const vSel = (name: string, value?: number | null) => (
    <select id={p + name} name={p + name} defaultValue={value ?? ""}>
      <option value="">{props.f("f_choose")}</option>
      {props.villages.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
    </select>
  );
  return (
    <div className="grid grid-2">
      <div><label htmlFor={p + "full_name_gu"}>{props.f("f_name_gu")}{props.required ? " *" : ""}</label>
        <input id={p + "full_name_gu"} name={p + "full_name_gu"} defaultValue={d.full_name_gu ?? ""} maxLength={120} required={props.required} lang="gu" {...err("full_name_gu")} /></div>
      <div><label htmlFor={p + "full_name_en"}>{props.f("f_name_en")}</label>
        <input id={p + "full_name_en"} name={p + "full_name_en"} defaultValue={d.full_name_en ?? ""} maxLength={120} lang="en" /></div>
      <div><label htmlFor={p + "relation_to_head"}>{props.f("f_relation")}{props.required ? " *" : ""}</label>{sel("relation_to_head", RELATIONS, d.relation_to_head)}</div>
      <div><label htmlFor={p + "gender"}>{props.f("f_gender")}</label>{sel("gender", GENDERS, d.gender)}</div>
      <div><label htmlFor={p + "birth_date"}>{props.f("f_birth_date")}</label>
        <input id={p + "birth_date"} name={p + "birth_date"} type="date" defaultValue={d.birth_date ?? ""} min="1900-01-01" /></div>
      <div><label htmlFor={p + "birth_year"}>{props.f("f_birth_year")}</label>
        <input id={p + "birth_year"} name={p + "birth_year"} inputMode="numeric" maxLength={4} defaultValue={d.birth_year ?? ""} /></div>
      <div><label htmlFor={p + "marital_status"}>{props.f("f_marital")}</label>{sel("marital_status", MARITAL, d.marital_status)}</div>
      <div><label htmlFor={p + "blood_group"}>{props.f("f_blood")}</label>
        <select id={p + "blood_group"} name={p + "blood_group"} defaultValue={d.blood_group ?? ""}>
          <option value="">{props.f("f_choose")}</option>
          {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
          <option value="unknown">{props.f("f_unknown")}</option>
        </select></div>
      <div><label htmlFor={p + "vatan_village_id"}>{props.f("f_vatan")}</label>{vSel("vatan_village_id", d.vatan_village_id)}
        <input aria-label={props.f("f_other_village")} placeholder={props.f("f_other_village")} name={p + "vatan_text"} defaultValue={d.vatan_text ?? ""} maxLength={80} style={{ marginTop: 6 }} /></div>
      <div><label htmlFor={p + "mosal_village_id"}>{props.f("f_mosal")}</label>{vSel("mosal_village_id", d.mosal_village_id)}
        <input aria-label={props.f("f_other_village")} placeholder={props.f("f_other_village")} name={p + "mosal_text"} defaultValue={d.mosal_text ?? ""} maxLength={80} style={{ marginTop: 6 }} /></div>
      <div><label htmlFor={p + "education_level"}>{props.f("f_education")}</label>{sel("education_level", EDUCATION, d.education_level)}
        <input aria-label={props.f("f_education_detail")} placeholder={props.f("f_education_detail")} name={p + "education_detail"} defaultValue={d.education_detail ?? ""} maxLength={120} style={{ marginTop: 6 }} /></div>
      <div><label htmlFor={p + "occupation_category"}>{props.f("f_occupation")}</label>{sel("occupation_category", OCCUPATIONS, d.occupation_category)}
        <input aria-label={props.f("f_occupation_detail")} placeholder={props.f("f_occupation_detail")} name={p + "occupation_detail"} defaultValue={d.occupation_detail ?? ""} maxLength={120} style={{ marginTop: 6 }} /></div>
      <div><label htmlFor={p + "current_city_text"}>{props.f("f_city")}</label>
        <input id={p + "current_city_text"} name={p + "current_city_text"} defaultValue={d.current_city_text ?? ""} maxLength={80} /></div>
      <div><label htmlFor={p + "mobile"}>{props.f("f_mobile")}</label>
        <input id={p + "mobile"} name={p + "mobile"} type="tel" inputMode="tel" defaultValue={d.mobile ?? ""} maxLength={20} autoComplete="off" {...err("mobile")} /></div>
      {props.showPrevCode && (
        <div style={{ gridColumn: "1 / -1" }}><label htmlFor={p + "previous_member_code"}>{props.f("f_prev_code")}</label>
          <input id={p + "previous_member_code"} name={p + "previous_member_code"} inputMode="numeric" pattern="[0-9]{7}" maxLength={7} autoComplete="off" {...err("previous_member_code")} /></div>
      )}
      {props.showOptIns !== false && (
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="check"><input type="checkbox" name={p + "show_in_matrimony"} defaultChecked={!!d.show_in_matrimony} /> {props.f("f_opt_matrimony")}</label>
          <label className="check"><input type="checkbox" name={p + "blood_donor_opt_in"} defaultChecked={!!d.blood_donor_opt_in} /> {props.f("f_opt_blood")}</label>
          <label className="check"><input type="checkbox" name={p + "show_phone"} defaultChecked={!!d.show_phone} /> {props.f("f_opt_phone")}</label>
        </div>
      )}
    </div>
  );
}
