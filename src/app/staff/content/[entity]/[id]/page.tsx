import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { first } from "@/lib/db";
import { getLang, bi } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { ENTITIES, isEntity, type Field } from "@/lib/content-config";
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
        {villages.map((x) => <option key={x.id} value={x.id}>{vName(x.id)}</option>)}</select>;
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
      <p><Link href={`/staff/content?e=${entity}`}>← {bi(ent.label, lang)}</Link></p>
      <h1>{isNew ? s("add_new") : String(row[ent.titleCol] ?? id)}</h1>
      {bad.size > 0 && <div className="error" role="alert">{bad.has("image_path") || bad.has("cover_photo") ? s("bad_image") + " " : ""}{s("fix_fields", { f: [...bad].join(", ") })}</div>}
      <form action={saveContent} className="card">
        <input type="hidden" name="entity" value={entity} />
        {!isNew && <input type="hidden" name="id" value={id} />}
        {ent.fields.map((f) => (
          <div key={f.name} style={{ marginBottom: 12 }}>
            {f.type === "bool"
              ? <label className="check">{input(f)} {bi(f.label, lang)}</label>
              : <><label htmlFor={f.type === "image" ? `${f.name}__file` : f.name}>{bi(f.label, lang)}{f.required ? " *" : ""}</label>{input(f)}</>}
          </div>
        ))}
        <button className="btn" type="submit">{s("save")}</button>
      </form>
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
