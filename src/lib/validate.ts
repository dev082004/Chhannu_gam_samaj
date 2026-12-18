/**
 * Input checks for everything that comes from a form or a URL. Every value is checked on the
 * server, whatever the browser did. Unknown fields are dropped; nothing is passed to SQL except
 * as a bound parameter.
 */
import { BLOOD_GROUPS, EDUCATION, GENDERS, MARITAL, OCCUPATIONS, RELATIONS } from "./constants";
import { normalizeIndianMobile } from "./format";

export function str(v: unknown, max = 200): string {
  if (typeof v !== "string") return "";
  // Drop control characters and invisible direction marks that can be used to disguise text.
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, max);
}

export function int(v: unknown, min: number, max: number): number | undefined {
  const s = typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
  if (typeof s !== "string" || !/^\d{1,9}$/.test(s)) return undefined;
  const n = Number(s);
  return n >= min && n <= max ? n : undefined;
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[] | Record<T, unknown>): T | undefined {
  const s = typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
  const list = Array.isArray(allowed) ? allowed : Object.keys(allowed);
  return typeof s === "string" && (list as string[]).includes(s) ? (s as T) : undefined;
}

export function param(v: string | string[] | undefined): string {
  return str(Array.isArray(v) ? v[0] : v, 100);
}

export const isFamilyCode = (s: string) => /^\d{5}$/.test(s);
export const isMemberCode = (s: string) => /^\d{7}$/.test(s);
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);

export function date(v: unknown): string | null {
  const s = str(v, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s) && s >= "1900-01-01" ? s : null;
}

export type MemberInput = {
  full_name_gu: string; full_name_en: string; relation_to_head: string; gender: string | null;
  birth_date: string | null; birth_year: number | null; marital_status: string | null;
  vatan_village_id: number | null; vatan_text: string; mosal_village_id: number | null; mosal_text: string;
  education_level: string | null; education_detail: string; blood_group: string | null;
  occupation_category: string | null; occupation_detail: string; current_city_text: string; mobile: string;
  show_in_matrimony: number; blood_donor_opt_in: number; show_phone: number;
};

/** Reads one member from form fields named `${prefix}field`. Returns the values and any field errors. */
export function readMember(fd: FormData, prefix = ""): { value: MemberInput; errors: string[] } {
  const g = (k: string) => fd.get(prefix + k);
  const errors: string[] = [];
  const name = str(g("full_name_gu"), 120);
  if (name.length < 2) errors.push("full_name_gu");
  const relation = oneOf(g("relation_to_head"), RELATIONS);
  if (!relation) errors.push("relation_to_head");
  const birthDate = date(g("birth_date"));
  const birthYear = birthDate ? null : int(g("birth_year"), 1900, new Date().getFullYear()) ?? null;
  const mobileRaw = str(g("mobile"), 20);
  const mobile = mobileRaw ? normalizeIndianMobile(mobileRaw) : "";
  if (mobileRaw && !mobile) errors.push("mobile");
  const village = (k: string) => int(g(k), 1, 99) ?? null;
  return {
    errors,
    value: {
      full_name_gu: name,
      full_name_en: str(g("full_name_en"), 120),
      relation_to_head: relation ?? "other",
      gender: oneOf(g("gender"), GENDERS) ?? null,
      birth_date: birthDate,
      birth_year: birthYear,
      marital_status: oneOf(g("marital_status"), MARITAL) ?? null,
      vatan_village_id: village("vatan_village_id"),
      vatan_text: str(g("vatan_text"), 80),
      mosal_village_id: village("mosal_village_id"),
      mosal_text: str(g("mosal_text"), 80),
      education_level: oneOf(g("education_level"), EDUCATION) ?? null,
      education_detail: str(g("education_detail"), 120),
      blood_group: oneOf(g("blood_group"), [...BLOOD_GROUPS, "unknown"] as const) ?? null,
      occupation_category: oneOf(g("occupation_category"), OCCUPATIONS) ?? null,
      occupation_detail: str(g("occupation_detail"), 120),
      current_city_text: str(g("current_city_text"), 80),
      mobile: mobile || "",
      show_in_matrimony: g("show_in_matrimony") === "on" ? 1 : 0,
      blood_donor_opt_in: g("blood_donor_opt_in") === "on" ? 1 : 0,
      show_phone: g("show_phone") === "on" ? 1 : 0,
    },
  };
}

/** Optional link to the person's earlier record in another samaj family. "" = none; null = typed but not 7 digits. */
export function readPrevCode(fd: FormData, prefix = ""): string | null {
  const raw = String(fd.get(prefix + "previous_member_code") ?? "").trim();
  if (!raw) return "";
  const v = raw.replace(/\D/g, "");
  return isMemberCode(v) ? v : null;
}

/** Optional family a member married into. "" = none; null = typed but not 5 digits. */
export function readNewFamilyCode(fd: FormData): string | null {
  const raw = String(fd.get("new_family_code") ?? "").trim();
  if (!raw) return "";
  const v = raw.replace(/\D/g, "");
  return isFamilyCode(v) ? v : null;
}
