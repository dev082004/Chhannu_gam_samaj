// Read-only queries for public pages. They return only the columns the public may see
// (docs/08-privacy-and-consent.md section 3). Phone numbers, addresses and birth dates stay out.
import { all, first } from "./db";
import { nowLocalIST } from "./format";
import { CAN_RECEIVE_FROM, EDUCATION_RANK } from "./constants";

export const PAGE_SIZE = 25;

export type Village = {
  id: number; name_gu: string; name_en: string; taluka_id: number | null; is_active: number;
  has_zones: number; neighbours: string; taluka_gu?: string; taluka_en?: string;
};
export type Zone = { id: number; village_id: number; name_gu: string; name_en: string; area_description_gu: string; area_description_en: string };
export type Rep = { id: string; village_id: number; zone_id: number | null; name_gu: string; name_en: string; role_gu: string; role_en: string; phone: string; whatsapp: string; photo_path: string | null };

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM site_settings");
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function activeVillages(): Promise<Village[]> {
  return all<Village>(
    `SELECT v.*, t.name_gu AS taluka_gu, t.name_en AS taluka_en FROM villages v
     LEFT JOIN talukas t ON t.id = v.taluka_id WHERE v.is_active = 1 AND v.is_samaj_village = 1 ORDER BY v.id`,
  );
}

/** All villages: used for vatan and mosal, which may point to inactive villages. */
export async function allVillages(): Promise<Village[]> {
  return all<Village>("SELECT * FROM villages ORDER BY id");
}

export async function activeVillageCount(): Promise<number> {
  return (await first<{ n: number }>("SELECT count(*) AS n FROM villages WHERE is_active = 1 AND is_samaj_village = 1"))?.n ?? 0;
}

export async function allZones(): Promise<Zone[]> {
  return all<Zone>("SELECT * FROM zones ORDER BY village_id, sort_order");
}

export async function allReps(): Promise<Rep[]> {
  return all<Rep>("SELECT id, village_id, zone_id, name_gu, name_en, role_gu, role_en, phone, whatsapp, photo_path FROM representatives WHERE active = 1 ORDER BY village_id, zone_id, sort_order");
}

// ---------- Content ----------
export type EventRow = Record<string, string | number | null> & { id: string; slug: string; starts_at: string; ends_at: string | null; type: string };

export async function upcomingEvents(limit: number): Promise<EventRow[]> {
  return all<EventRow>(
    `SELECT * FROM events WHERE published = 1 AND COALESCE(ends_at, starts_at) >= ? ORDER BY starts_at ASC LIMIT ?`,
    nowLocalIST(), limit,
  );
}
export async function pastEvents(limit: number): Promise<EventRow[]> {
  return all<EventRow>(
    `SELECT * FROM events WHERE published = 1 AND COALESCE(ends_at, starts_at) < ? ORDER BY starts_at DESC LIMIT ?`,
    nowLocalIST(), limit,
  );
}
export async function eventsFiltered(type?: string, year?: string): Promise<EventRow[]> {
  const where = ["published = 1"];
  const params: (string | number)[] = [];
  if (type) { where.push("type = ?"); params.push(type); }
  if (year && /^\d{4}$/.test(year)) { where.push("substr(starts_at, 1, 4) = ?"); params.push(year); }
  return all<EventRow>(`SELECT * FROM events WHERE ${where.join(" AND ")} ORDER BY starts_at DESC`, ...params);
}
export async function eventBySlug(slug: string) {
  const e = await first<EventRow>("SELECT * FROM events WHERE slug = ? AND published = 1", slug);
  if (!e) return null;
  const photos = await all<{ path: string; caption_gu: string; caption_en: string }>(
    "SELECT path, caption_gu, caption_en FROM event_photos WHERE event_id = ? ORDER BY sort_order", e.id);
  return { event: e, photos };
}
export const isUpcoming = (e: EventRow) => (e.ends_at || e.starts_at) >= nowLocalIST();

export type ProgramRow = Record<string, unknown> & { id: string; slug: string; status: string; category: string; deadline: string | null };
export type ProgramContact = { program_id: string; name_gu: string; name_en: string; role_gu: string; role_en: string; phone: string };

export async function programs(opts: { homeOnly?: boolean; category?: string } = {}) {
  const where = ["published = 1"];
  const params: string[] = [];
  if (opts.homeOnly) where.push("show_on_home = 1");
  if (opts.category) { where.push("category = ?"); params.push(opts.category); }
  const rows = await all<ProgramRow>(`SELECT * FROM programs WHERE ${where.join(" AND ")} ORDER BY sort_order, title_gu`, ...params);
  const contacts = await all<ProgramContact>("SELECT * FROM program_contacts ORDER BY sort_order");
  return rows.map((p) => ({ ...p, contacts: contacts.filter((c) => c.program_id === p.id) }));
}

export async function carouselSlides() {
  return all<{ id: string; image_path: string; caption_gu: string; caption_en: string; link_url: string }>(
    "SELECT id, image_path, caption_gu, caption_en, link_url FROM carousel_slides WHERE active = 1 ORDER BY sort_order LIMIT 6");
}

export type FamilyListRow = {
  family_code: string; village_id: number; zone_id: number | null; head_gu: string; head_en: string; member_count: number;
};

// ---------- Directory (reads only the redacted public_* views) ----------
/** Hard cap on rows one visitor can page through in one search, to slow bulk copying. */
export const MAX_ROWS = 200;

function nameTerms(q: string): string[] {
  // Ignore honorific suffixes so "Rameshbhai" and "Ramesh" both match.
  return q.toLowerCase().replace(/(ભાઈ|બેન|કુમાર|bhai|ben|kumar)(?=\s|$)/g, "").replace(/[%_\\]/g, "")
    .split(/\s+/).filter((p) => p.length >= 2).slice(0, 4);
}

export async function publicFamilies(opts: { village?: number; zone?: number; q?: string; page?: number }) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts.village) { where.push("f.village_id = ?"); params.push(opts.village); }
  if (opts.zone) { where.push("f.zone_id = ?"); params.push(opts.zone); }
  const q = (opts.q ?? "").trim();
  if (/^\d{5}$/.test(q)) { where.push("f.family_code = ?"); params.push(q); }
  else if (/^\d{7}$/.test(q)) { where.push("f.family_code = ?"); params.push(q.slice(0, 5)); }
  else for (const p of nameTerms(q)) {
    where.push(`EXISTS (SELECT 1 FROM public_members m2 WHERE m2.family_id = f.id AND m2.search_name LIKE ? ESCAPE '\\')`);
    params.push(`%${p}%`);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  // "Load more" shows pages 1..page, capped at MAX_ROWS.
  const page = Math.max(1, Math.min(opts.page ?? 1, MAX_ROWS / PAGE_SIZE));
  const total = (await first<{ n: number }>(`SELECT count(*) AS n FROM public_families f ${w}`, ...params))?.n ?? 0;
  const rows = await all<FamilyListRow & { family_id: string }>(
    `SELECT f.id AS family_id, f.family_code, f.village_id, f.zone_id,
            h.full_name_gu AS head_gu, h.full_name_en AS head_en,
            (SELECT count(*) FROM public_members m WHERE m.family_id = f.id) AS member_count
     FROM public_families f LEFT JOIN public_members h ON h.id = f.head_member_id
     ${w} ORDER BY f.village_id, f.family_code LIMIT ?`,
    ...params, page * PAGE_SIZE,
  );
  const ids = rows.map((r) => r.family_id);
  const members = ids.length
    ? await all<{ family_id: string; full_name_gu: string; full_name_en: string; relation_to_head: string }>(
        `SELECT family_id, full_name_gu, full_name_en, relation_to_head FROM public_members
         WHERE relation_to_head <> 'self' AND family_id IN (${ids.map(() => "?").join(",")}) ORDER BY serial_no`, ...ids)
    : [];
  return {
    total,
    page,
    more: rows.length < Math.min(total, MAX_ROWS),
    capped: total > MAX_ROWS && rows.length >= MAX_ROWS,
    families: rows.map(({ family_id, ...r }) => ({ ...r, members: members.filter((m) => m.family_id === family_id) })),
  };
}

export type PublicMember = {
  member_code: string; serial_no: number; full_name_gu: string; full_name_en: string; relation_to_head: string;
  gender: string | null; age: number | null; is_minor: number; marital_status: string | null;
  vatan_village_id: number | null; vatan_text: string; mosal_village_id: number | null; mosal_text: string;
  education_level: string | null; education_detail: string; blood_group: string | null;
  occupation_category: string | null; occupation_detail: string; current_city_text: string;
};

const PUBLIC_MEMBER_COLS = `member_code, serial_no, full_name_gu, full_name_en, relation_to_head, gender, age, is_minor,
  marital_status, vatan_village_id, vatan_text, mosal_village_id, mosal_text, education_level, education_detail,
  blood_group, occupation_category, occupation_detail, current_city_text`;

export async function publicFamilyDetail(code: string) {
  if (!/^\d{5}$/.test(code)) return null;
  const f = await first<{ id: string; family_code: string; village_id: number; zone_id: number | null; updated_at: string }>(
    "SELECT id, family_code, village_id, zone_id, updated_at FROM public_families WHERE family_code = ?", code);
  if (!f) return null;
  const members = await all<PublicMember>(
    `SELECT ${PUBLIC_MEMBER_COLS} FROM public_members WHERE family_id = ? ORDER BY serial_no`, f.id);
  return { family: { family_code: f.family_code, village_id: f.village_id, zone_id: f.zone_id, updated_at: f.updated_at }, members };
}

// ---------- Matrimony ----------
export type MatrimonyFilters = {
  gender?: string; ageFrom?: number; ageTo?: number; marital?: string; edu?: string;
  village?: number; vatan?: number; mosal?: number; occupation?: string; city?: string; page?: number;
};

export async function matrimonySearch(f: MatrimonyFilters) {
  // Legal age to marry: 21 for men, 18 for women (MAT-2).
  const where = ["m.show_in_matrimony = 1", "m.marital_status IS NOT NULL", "m.marital_status <> 'married'",
    "m.age >= CASE WHEN m.gender = 'male' THEN 21 ELSE 18 END"];
  const params: (string | number)[] = [];
  if (f.gender === "male" || f.gender === "female") { where.push("m.gender = ?"); params.push(f.gender); }
  if (f.ageFrom) { where.push("m.age >= ?"); params.push(f.ageFrom); }
  if (f.ageTo) { where.push("m.age <= ?"); params.push(f.ageTo); }
  if (f.marital) { where.push("m.marital_status = ?"); params.push(f.marital); }
  if (f.village) { where.push("fa.village_id = ?"); params.push(f.village); }
  if (f.vatan) { where.push("m.vatan_village_id = ?"); params.push(f.vatan); }
  if (f.mosal) { where.push("m.mosal_village_id = ?"); params.push(f.mosal); }
  if (f.occupation) { where.push("m.occupation_category = ?"); params.push(f.occupation); }
  if (f.city) { where.push("m.current_city_text LIKE ? ESCAPE '\\'"); params.push(`%${f.city.replace(/[%_\\]/g, "")}%`); }
  if (f.edu && EDUCATION_RANK[f.edu] !== undefined) {
    const ok = Object.entries(EDUCATION_RANK).filter(([, r]) => r >= EDUCATION_RANK[f.edu!]).map(([k]) => k);
    where.push(`m.education_level IN (${ok.map(() => "?").join(",")})`); params.push(...ok);
  }
  const w = where.join(" AND ");
  const page = Math.max(1, Math.min(f.page ?? 1, MAX_ROWS / PAGE_SIZE));
  const total = (await first<{ n: number }>(
    `SELECT count(*) AS n FROM public_members m JOIN public_families fa ON fa.id = m.family_id WHERE ${w}`, ...params))?.n ?? 0;
  const results = await all<{
    id: string; member_code: string; family_code: string; full_name_gu: string; full_name_en: string; gender: string;
    age: number; marital_status: string; village_id: number; vatan_village_id: number | null; mosal_village_id: number | null;
    vatan_text: string; mosal_text: string; education_level: string | null; education_detail: string;
    occupation_category: string | null; occupation_detail: string; current_city_text: string;
  }>(
    `SELECT m.id, m.member_code, fa.family_code, m.full_name_gu, m.full_name_en, m.gender, m.age, m.marital_status,
            fa.village_id, m.vatan_village_id, m.mosal_village_id, m.vatan_text, m.mosal_text, m.education_level,
            m.education_detail, m.occupation_category, m.occupation_detail, m.current_city_text
     FROM public_members m JOIN public_families fa ON fa.id = m.family_id
     WHERE ${w} ORDER BY m.age, m.member_code LIMIT ?`, ...params, page * PAGE_SIZE);
  return { total, page, more: results.length < Math.min(total, MAX_ROWS), results };
}

// ---------- Blood ----------
/** Donors only; phone numbers are not part of this result. They are shown one at a time by /api/reveal. */
export async function bloodSearch(group: string, villageId: number | undefined, compatible: boolean) {
  const groups = compatible ? CAN_RECEIVE_FROM[group] ?? [group] : [group];
  const rows = await all<{
    id: string; member_code: string; family_code: string; full_name_gu: string; full_name_en: string;
    blood_group: string; village_id: number; current_city_text: string;
  }>(
    `SELECT m.id, m.member_code, fa.family_code, m.full_name_gu, m.full_name_en, m.blood_group, fa.village_id, m.current_city_text
     FROM public_members m JOIN public_families fa ON fa.id = m.family_id
     WHERE m.blood_donor_opt_in = 1 AND m.blood_group IN (${groups.map(() => "?").join(",")})
     ORDER BY m.full_name_gu LIMIT ?`,
    ...groups, MAX_ROWS,
  );
  let neighbours: number[] = [];
  if (villageId) {
    const v = await first<{ neighbours: string }>("SELECT neighbours FROM villages WHERE id = ?", villageId);
    try { const n = JSON.parse(v?.neighbours ?? "[]"); neighbours = Array.isArray(n) ? n.map(Number) : []; } catch { neighbours = []; }
  }
  const donors = rows
    .map((r) => ({ ...r, band: !villageId ? "rest" : r.village_id === villageId ? "same" : neighbours.includes(r.village_id) ? "near" : "rest", exact: r.blood_group === group }))
    .sort((a, b) => Number(b.exact) - Number(a.exact));
  return {
    same: donors.filter((d) => d.band === "same"),
    near: donors.filter((d) => d.band === "near"),
    rest: donors.filter((d) => d.band === "rest"),
  };
}

/**
 * The one number to show for a donor or a matrimony profile, read only after the rate limit and
 * bot check in /api/reveal. Matrimony shows the head's number (MAT-4); blood shows the donor's own
 * number when they chose that, otherwise the family's main number (decision D3).
 */
export async function contactFor(memberId: string, kind: "blood" | "matrimony"): Promise<string | null> {
  const m = await first<{ family_id: string; show_phone: number; mobile: string; blood_donor_opt_in: number; show_in_matrimony: number }>(
    `SELECT pm.family_id, m.show_phone, m.mobile, pm.blood_donor_opt_in, pm.show_in_matrimony
     FROM public_members pm JOIN members m ON m.id = pm.id WHERE pm.id = ?`, memberId);
  if (!m) return null;
  if (kind === "blood" && !m.blood_donor_opt_in) return null;
  if (kind === "matrimony" && !m.show_in_matrimony) return null;
  if (kind === "blood" && m.show_phone && m.mobile) return m.mobile;
  if (kind === "matrimony") {
    const head = await first<{ mobile: string; show_phone: number }>(
      "SELECT h.mobile, h.show_phone FROM families f JOIN members h ON h.id = f.head_member_id WHERE f.id = ?", m.family_id);
    if (head?.show_phone && head.mobile) return head.mobile;
  }
  const c = await first<{ value: string }>(
    "SELECT value FROM family_contacts WHERE family_id = ? AND kind = 'mobile' ORDER BY is_primary DESC LIMIT 1", m.family_id);
  return c?.value ?? null;
}
