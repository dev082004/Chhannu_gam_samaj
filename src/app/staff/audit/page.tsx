import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { all } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { formatDate, formatTime } from "@/lib/format";
import { withParams, type SP } from "@/lib/view";
import { int, param, str } from "@/lib/validate";
import { actionLabel, entityLabel } from "@/lib/audit-labels";

const PAGE = 100;

/** The append-only history (ADM-10). Admins see everything; executives see their own actions. */
export default async function Audit({ searchParams }: { searchParams: SP }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const entity = str(param(sp.entity), 40).replace(/[^a-z_]/g, "");
  const action = str(param(sp.action), 40).replace(/[^a-z_]/g, "");
  const before = int(param(sp.before), 1, Number.MAX_SAFE_INTEGER);

  const where: string[] = [];
  const params: (string | number)[] = [];
  if (me.role !== "admin") { where.push("actor_id = ?"); params.push(me.id); }
  if (entity) { where.push("entity = ?"); params.push(entity); }
  if (action) { where.push("action = ?"); params.push(action); }
  if (before) { where.push("id < ?"); params.push(before); }
  const rows = await all<{ id: number; at: string; actor_type: string; actor_name: string; action: string; entity: string; entity_id: string | null; change_request_id: string | null }>(
    `SELECT id, at, actor_type, actor_name, action, entity, entity_id, change_request_id FROM audit_log
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY id DESC LIMIT ${PAGE}`, ...params);

  return (
    <>
      <h1>{s("audit")}</h1>
      <form className="filters card" method="get">
        <label>{s("entity")} <input name="entity" defaultValue={entity} maxLength={40} /></label>
        <label>{s("action")} <input name="action" defaultValue={action} maxLength={40} /></label>
        <button className="btn small" type="submit">{s("filter")}</button>
        {me.role === "admin" && <a className="btn small secondary" href={withParams("/staff/audit/export", { entity, action })}>{s("export_csv")}</a>}
      </form>
      <table className="table stack">
        <thead><tr><th>{s("when")}</th><th>{s("who")}</th><th>{s("action")}</th><th>{s("entity")}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td data-label={s("when")}>{formatDate(r.at, lang, true)} {formatTime(r.at, lang)}</td>
              <td data-label={s("who")}>{r.actor_name || r.actor_type}</td>
              <td data-label={s("action")}>{actionLabel(r.action, lang)}</td>
              <td data-label={s("entity")}>{r.change_request_id && me.role === "admin"
                ? <Link href={`/staff/requests/${r.change_request_id}`}>{entityLabel(r.entity, lang)}</Link> : entityLabel(r.entity, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === PAGE && <p><Link href={withParams("/staff/audit", { entity, action, before: rows[rows.length - 1].id })}>{s("older")}</Link></p>}
    </>
  );
}
