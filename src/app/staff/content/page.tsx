import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { all } from "@/lib/db";
import { getLang, bi } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { ENTITIES, isEntity } from "@/lib/content-config";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";

export default async function Content({ searchParams }: { searchParams: SP }) {
  await requireStaff({ role: "admin" });
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const e = param(sp.e);
  const ok = param(sp.ok);
  const ent = isEntity(e) && !ENTITIES[e].parent ? ENTITIES[e] : null;
  const flag = ent?.fields.find((f) => ["is_active", "active", "published"].includes(f.name))?.name;
  const rows = ent
    ? await all<Record<string, string | number | null>>(`SELECT ${ent.key} AS k, ${ent.titleCol} AS title${flag ? `, ${flag} AS on_flag` : ""} FROM ${ent.table} ORDER BY ${ent.order} LIMIT 500`)
    : [];
  return (
    <>
      <h1>{s("content")}</h1>
      <nav className="chips" aria-label={s("content")}>
        {Object.entries(ENTITIES).filter(([, v]) => !v.parent).map(([k, v]) => <Link key={k} className={`chip${k === e ? " on" : ""}`} href={`/staff/content?e=${k}`}>{bi(v.label, lang)}</Link>)}
      </nav>
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok)}</div>}
      {ent && (
        <>
          {ent.canCreate && <p><Link className="btn" href={`/staff/content/${e}/new`}>{s("add_new")}</Link></p>}
          <table className="table">
            <tbody>
              {rows.map((r) => (
                <tr key={String(r.k)}>
                  <td>{String(r.title ?? r.k)}{flag && !r.on_flag ? <> <span className="badge">{s("inactive")}</span></> : null}</td>
                  <td style={{ width: 1 }}><Link className="btn small secondary" href={`/staff/content/${e}/${encodeURIComponent(String(r.k))}`}>{s("edit")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
