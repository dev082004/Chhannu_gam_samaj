import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { all, first } from "@/lib/db";
import { getLang, bi } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { ENTITIES, childrenOf, isEntity, type Field } from "@/lib/content-config";
import { allVillages } from "@/lib/queries";
import { villageNamer, type SP } from "@/lib/view";
import { isUuid, param } from "@/lib/validate";
import { deleteContent, saveContent } from "../../../content-actions";

export default async function EditContent({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: SP }) {
  await requireStaff({ role: "admin" });
  const { entity, id: rawId } = await params;
  if (!isEntity(entity)) redirect("/staff/content");
  const ent = ENTITIES[entity];
  const id = decodeURIComponent(rawId);
  const isNew = id === "new";
  if (isNew && !ent.canCreate) redirect(`/staff/content?e=${entity}`);
  const idOk = ent.idKind === "uuid" ? isUuid(id) : ent.idKind === "int" ? /^\d{1,5}$/.test(id) : /^[a-z0-9_]{1,40}$/.test(id);
  if (!isNew && !idOk) redirect(`/staff/content?e=${entity}`);
  const row = isNew ? {} : await first<Record<string, string | number | null>>(`SELECT * FROM ${ent.table} WHERE ${ent.key} = ?`, id);
  if (!row) redirect(`/staff/content?e=${entity}`);
  const sp = await searchParams;
  // A part (event photo, program contact) is always opened from its parent's page.
  let parentId: string | null = null;
  let parentTitle = "";
  if (ent.parent) {
    const pent = ENTITIES[ent.parent.entity];
    parentId = isNew ? param(sp.parent) : String(row[ent.parent.col] ?? "");
    const prow = isUuid(parentId) ? await first<Record<string, string | null>>(`SELECT ${pent.titleCol} AS t FROM ${pent.table} WHERE ${pent.key} = ?`, parentId) : null;
    if (!prow) redirect("/staff/content");
    parentTitle = String(prow.t ?? "");
  }
  const kids = isNew ? [] : await Promise.all(childrenOf(entity).map(async (c) => {
    const ch = ENTITIES[c];
    const rows = await all<{ k: string; title: string | null }>(
      `SELECT ${ch.key} AS k, ${ch.titleCol} AS title FROM ${ch.table} WHERE ${ch.parent!.col} = ? ORDER BY ${ch.order} LIMIT 200`, id);
    return { c, ch, rows };
  }));
  const ok = param(sp.ok);
  const lang = await getLang();
  const s = staffT(lang);
  const bad = new Set(param(sp.bad).split(",").filter(Boolean));
  const villages = await allVillages();
  const vName = villageNamer(villages, lang);
  const val = (f: Field) => row[f.name] ?? (isNew && f.type === "bool" ? 1 : "");

  const input = (f: Field) => {
    const common = { id: f.name, name: f.name, required: f.required && f.type !== "image", "aria-invalid": bad.has(f.name) || undefined };
    const v = val(f);
    switch (f.type) {
      case "textarea": return <textarea {...common} defaultValue={String(v)} maxLength={f.max} rows={f.max && f.max > 1000 ? 8 : 3} />;
      case "select": return <select {...common} defaultValue={String(v)}><option value="">{s("choose")}</option>
        {Object.entries(f.options ?? {}).map(([k, o]) => <option key={k} value={k}>{bi(o, lang)}</option>)}</select>;
      case "village": return <select {...common} defaultValue={String(v)}><option value="">{s("choose")}</option>
        {villages.filter((x) => x.is_active || String(x.id) === String(v)).map((x) => <option key={x.id} value={x.id}>{vName(x.id)}</option>)}</select>;
      case "bool": return <input type="checkbox" id={f.name} name={f.name} defaultChecked={!!v} />;
      case "int": return <input {...common} inputMode="numeric" defaultValue={String(v)} maxLength={5} />;
      case "date": return <input {...common} type="date" defaultValue={String(v)} />;
      case "datetime": return <input {...common} type="datetime-local" defaultValue={String(v)} />;
      case "url": return <input {...common} type="url" defaultValue={String(v)} maxLength={f.max} placeholder="https://" />;
      case "phone": return <input {...common} type="tel" defaultValue={String(v)} maxLength={20} />;
      case "image": return (
        <>
          {v ? <img src={String(v)} alt="" style={{ maxWidth: 240, display: "block", marginBottom: 6 }} /> : null}
          <input type="file" id={`${f.name}__file`} name={`${f.name}__file`} accept="image/jpeg,image/png,image/webp" aria-label={s("upload")} />
          <p className="small muted">{s("upload")}</p>
          <input {...common} defaultValue={String(v)} maxLength={200} aria-label={s("or_path")} placeholder={s("or_path")} />
        </>
      );
      default: return <input {...common} defaultValue={String(v)} maxLength={f.max} />;
    }
  };

  return (
    <>
      <p>{ent.parent
        ? <Link href={`/staff/content/${ent.parent.entity}/${parentId}`}>← {parentTitle}</Link>
        : <Link href={`/staff/content?e=${entity}`}>← {bi(ent.label, lang)}</Link>}</p>
      <h1>{isNew ? `${s("add_new")} · ${bi(ent.label, lang)}` : String(row[ent.titleCol] || bi(ent.label, lang))}</h1>
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok)}</div>}
      {bad.size > 0 && <div className="error" role="alert">{bad.has("image_path") || bad.has("cover_photo") ? s("bad_image") + " " : ""}{s("fix_fields", { f: [...bad].join(", ") })}</div>}
      <form action={saveContent} className="card">
        <input type="hidden" name="entity" value={entity} />
        {!isNew && <input type="hidden" name="id" value={id} />}
        {isNew && parentId && <input type="hidden" name="parent" value={parentId} />}
        {ent.fields.map((f) => (
          <div key={f.name} style={{ marginBottom: 12 }}>
            {f.type === "bool"
              ? <label className="check">{input(f)} {bi(f.label, lang)}</label>
              : <><label htmlFor={f.type === "image" ? `${f.name}__file` : f.name}>{bi(f.label, lang)}{f.required ? " *" : ""}</label>{input(f)}</>}
          </div>
        ))}
        <button className="btn" type="submit">{s("save")}</button>
      </form>
      {kids.map(({ c, ch, rows }) => (
        <section key={c} className="card">
          <h2 style={{ marginTop: 0 }}>{bi(ch.label, lang)}</h2>
          {rows.length === 0 && <p className="muted">{s("none_yet")}</p>}
          <ul className="plain">
            {rows.map((r) => <li key={r.k}><Link href={`/staff/content/${c}/${r.k}`}>{r.title || s("edit")}</Link></li>)}
          </ul>
          <p><Link className="btn small" href={`/staff/content/${c}/new?parent=${id}`}>{s("add_new")}</Link></p>
        </section>
      ))}
      {!isNew && ent.canDelete && (
        <form action={deleteContent} className="card">
          <input type="hidden" name="entity" value={entity} /><input type="hidden" name="id" value={id} />
          <label className="check"><input type="checkbox" name="confirm" required /> {s("delete_confirm")}</label>
          <button className="btn danger" type="submit">{s("delete")}</button>
        </form>
      )}
    </>
  );
}
