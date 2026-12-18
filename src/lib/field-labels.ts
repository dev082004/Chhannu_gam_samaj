import type { FKey, FT } from "./forms-text";
import type { Lang } from "./i18n";
import { bi } from "./i18n";
import { BLOOD_GROUPS, EDUCATION, GENDERS, MARITAL, OCCUPATIONS, RELATIONS, REMOVE_REASONS } from "./constants";

const LABEL: Record<string, FKey> = {
  full_name_gu: "f_name_gu", full_name_en: "f_name_en", relation_to_head: "f_relation", gender: "f_gender",
  birth_date: "f_birth_date", birth_year: "f_birth_year", marital_status: "f_marital", vatan_village_id: "f_vatan",
  vatan_text: "f_vatan", mosal_village_id: "f_mosal", mosal_text: "f_mosal", education_level: "f_education",
  education_detail: "f_education_detail", blood_group: "f_blood", occupation_category: "f_occupation",
  occupation_detail: "f_occupation_detail", current_city_text: "f_city", work_location: "f_city", mobile: "f_mobile",
  show_in_matrimony: "f_opt_matrimony", blood_donor_opt_in: "f_opt_blood", show_phone: "f_opt_phone",
  village_id: "f_village", zone_id: "f_zone", address_line: "f_address", pincode: "f_pincode",
  previous_member_code: "f_prev_code", new_family_code: "f_new_family",
};

export function fieldLabel(f: FT, key: string): string {
  return LABEL[key] ? f(LABEL[key]) : key.replaceAll("_", " ");
}

/** A stored value as words, for the side-by-side review. */
export function fieldValue(key: string, v: unknown, lang: Lang, villageName: (id: number) => string): string {
  if (v === null || v === undefined || v === "") return "—";
  const lists: Record<string, Record<string, { gu: string; en: string }>> = {
    relation_to_head: RELATIONS, gender: GENDERS, marital_status: MARITAL, education_level: EDUCATION,
    occupation_category: OCCUPATIONS, reason: REMOVE_REASONS,
  };
  if (lists[key]) return bi(lists[key][String(v)], lang) || String(v);
  if (key.endsWith("village_id")) return villageName(Number(v));
  if (["show_in_matrimony", "blood_donor_opt_in", "show_phone"].includes(key)) return v ? (lang === "en" ? "Yes" : "હા") : (lang === "en" ? "No" : "ના");
  if (key === "blood_group" && !(BLOOD_GROUPS as readonly string[]).includes(String(v))) return "—";
  return String(v);
}
