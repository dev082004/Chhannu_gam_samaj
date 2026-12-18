"use server";
/** Saves and deletes site content (events, programs, photos, villages, representatives, site text). Admins only. */
import { redirect } from "next/navigation";
import { batch, first, run, uuid } from "@/lib/db";
import { audit, requireStaff } from "@/lib/auth";
import { ENTITIES, isEntity, type Entity, type Field } from "@/lib/content-config";
import { storeImage } from "@/lib/media";
import { normalizeIndianMobile } from "@/lib/format";
import { date, int, isUuid, oneOf, str } from "@/lib/validate";

type Val = string | number | null;

function readId(ent: Entity, v: FormDataEntryValue | null): string | number | null {
  const s = str(v, 80);
  if (!s) return null;
  if (ent.idKind === "uuid") return isUuid(s) ? s : null;
  if (ent.idKind === "int") return int(s, 1, 99999) ?? null;
  return /^[a-z0-9_]{1,40}$/.test(s) ? s : null;
}

async function readField(f: Field, fd: FormData, folder: string): Promise<{ ok: boolean; value: Val }> {
  const raw = fd.get(f.name);
  const s = str(raw, f.max ?? 200);
  const need = (ok: boolean, value: Val) => ({ ok: ok && (!f.required || (value !== null && value !== "")), value });
  switch (f.type) {
    case "text": case "textarea": return need(true, s);
    case "slug": return need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s), s);
    case "select": { const v = oneOf(raw, f.options ?? {}); return need(!!v || !s, v ?? null); }
    case "village": { const v = int(raw, 1, 99) ?? null; return need(v !== null || !s, v); }
    case "int": { const v = int(raw, f.min ?? 0, f.maxInt ?? 99999) ?? null; return need(v !== null || !s, v ?? (f.min === 0 ? 0 : null)); }
    case "bool": return { ok: true, value: raw === "on" ? 1 : 0 };
    case "date": { const v = date(raw); return need(v !== null || !s, v); }
    case "datetime": return need(!s || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s), s || null);
    case "url": return need(!s || (/^https:\/\/[^\s<>"']+$/.test(s) && URL.canParse(s)), s);
    // Links on photos stay inside this site: a path like /events, never an outside address.
    case "link": return need(!s || /^\/(?!\/)[a-z0-9\-/?=&#._]*$/i.test(s), s);
    case "phone": { if (!s) return need(true, ""); const p = normalizeIndianMobile(s); return need(!!p, p ?? ""); }
    case "image": {
      const file = fd.get(`${f.name}__file`);
      if (file instanceof File && file.size > 0) {
        const path = await storeImage(folder, file);
        return need(!!path, path);
      }
      return need(!s || /^\/(images|media)\/[a-z0-9_\-/]+\.(svg|jpg|jpeg|png|webp)$/i.test(s), s || null);
    }
  }
}

export async function saveContent(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const e = str(fd.get("entity"), 40);
  if (!isEntity(e)) redirect("/staff/content");
  const ent = ENTITIES[e];
  const id = readId(ent, fd.get("id"));
  const isNew = id === null;
  if (isNew && !ent.canCreate) redirect(`/staff/content?e=${e}`);
  const before = isNew ? null : await first<Record<string, Val>>(`SELECT * FROM ${ent.table} WHERE ${ent.key} = ?`, id);
  if (!isNew && !before) redirect(`/staff/content?e=${e}`);

  const values: Record<string, Val> = {};
  const bad: string[] = [];
  for (const f of ent.fields) {
    const r = await readField(f, fd, ent.table);
    if (!r.ok) bad.push(f.name); else values[f.name] = r.value;
  }
  const back = isNew ? `/staff/content/${e}/new` : `/staff/content/${e}/${encodeURIComponent(String(id))}`;
  if (bad.length) redirect(`${back}?bad=${encodeURIComponent(bad.join(","))}`);
  if ("slug" in values) {
    const clash = await first(`SELECT 1 FROM ${ent.table} WHERE slug = ? AND id <> ?`, values.slug, id ?? "");
    if (clash) redirect(`${back}?bad=slug`);
  }

  const cols = Object.keys(values);
  const hasUpdated = ["events", "programs"].includes(ent.table);
  let newId = id;
  try {
    if (isNew) {
      newId = ent.idKind === "uuid" ? uuid() : null;
      const idCols = newId ? [ent.key] : [];
      const res = await run(
        `INSERT INTO ${ent.table} (${[...idCols, ...cols].join(", ")}) VALUES (${[...idCols, ...cols].map(() => "?").join(", ")})`,
        ...(newId ? [newId] : []), ...cols.map((c) => values[c]));
      if (!newId) newId = Number(res.meta.last_row_id);
    } else {
      await run(
        `UPDATE ${ent.table} SET ${cols.map((c) => `${c} = ?`).join(", ")}${hasUpdated ? ", updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')" : ""} WHERE ${ent.key} = ?`,
        ...cols.map((c) => values[c]), id);
    }
  } catch {
    redirect(`${back}?bad=save`);
  }
  await audit({ actor: me, action: isNew ? "content_created" : "content_updated", entity: ent.table, entityId: String(newId), before, after: values });
  redirect(`/staff/content?e=${e}&ok=updated_ok`);
}

export async function deleteContent(fd: FormData) {
  const me = await requireStaff({ role: "admin" });
  const e = str(fd.get("entity"), 40);
  if (!isEntity(e) || !ENTITIES[e].canDelete || fd.get("confirm") !== "on") redirect("/staff/content");
  const ent = ENTITIES[e];
  const id = readId(ent, fd.get("id"));
  if (id === null) redirect(`/staff/content?e=${e}`);
  const before = await first<Record<string, Val>>(`SELECT * FROM ${ent.table} WHERE ${ent.key} = ?`, id);
  if (!before) redirect(`/staff/content?e=${e}`);
  const stmts = [{ sql: `DELETE FROM ${ent.table} WHERE ${ent.key} = ?`, params: [id] as Val[] }];
  if (ent.table === "events") stmts.unshift({ sql: "DELETE FROM event_photos WHERE event_id = ?", params: [id] });
  if (ent.table === "programs") stmts.unshift({ sql: "DELETE FROM program_contacts WHERE program_id = ?", params: [id] });
  await batch(stmts);
  await audit({ actor: me, action: "content_deleted", entity: ent.table, entityId: String(id), before });
  redirect(`/staff/content?e=${e}&ok=deleted`);
}
