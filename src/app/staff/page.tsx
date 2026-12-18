import Link from "next/link";
import { requireStaff, villageScope } from "@/lib/auth";
import { all } from "@/lib/db";
import { getLang, bi, num } from "@/lib/i18n";
import { staffT } from "@/lib/staff-text";
import { REQUEST_KINDS, REQUEST_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { allVillages } from "@/lib/queries";
import { villageNamer, type SP } from "@/lib/view";
import { int, oneOf, param } from "@/lib/validate";

const LIMIT = 100;

export default async function Queue({ searchParams }: { searchParams: SP }) {
  const me = await requireStaff();
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const villages = await allVillages();
  const vName = villageNamer(villages, lang);

  const status = oneOf(param(sp.status), REQUEST_STATUS) ?? "pending";
  const kind = oneOf(param(sp.kind), REQUEST_KINDS);
  const source = oneOf(param(sp.source), ["public", "executive", "admin"] as const);
  const village = int(param(sp.village), 1, 9999);

  const where = ["r.status = ?"];
  const params: (string | number)[] = [status];
  if (kind) { where.push("r.kind = ?"); params.push(kind); }
  if (source) { where.push("r.source = ?"); params.push(source); }
  if (village) { where.push("r.village_id = ?"); params.push(village); }
  if (me.role !== "admin") {
    // Executives see what they sent, plus waiting requests in their villages that need a call check.
    const scope = villageScope(me);
    const scopeSql = scope.length ? `r.village_id IN (${scope.map(() => "?").join(",")})` : "1";
    where.push(`(r.submitted_by_user_id = ? OR (r.needs_call = 1 AND r.call_confirmed_at IS NULL AND ${scopeSql}))`);
    params.push(me.id, ...scope);
  }
  const rows = await all<{
    id: string; ref_no: string; kind: string; source: string; village_id: number | null; family_code: string | null;
    requester_name: string; created_at: string; needs_call: number; call_confirmed_at: string | null;
    locked_name: string | null; locked_until: string | null;
  }>(
    `SELECT r.id, r.ref_no, r.kind, r.source, r.village_id, f.family_code, r.requester_name, r.created_at, r.needs_call,
            r.call_confirmed_at, s.display_name AS locked_name, r.locked_until
     FROM change_requests r LEFT JOIN families f ON f.id = r.family_id LEFT JOIN staff s ON s.id = r.locked_by
     WHERE ${where.join(" AND ")} ORDER BY r.created_at ASC LIMIT ${LIMIT + 1}`,
    ...params,
  );
  const now = new Date().toISOString();

  return (
    <>
      <h1>{me.role === "admin" ? s("queue") : s("your_requests")}</h1>
      <p className="muted">{s("hello", { name: me.display_name })}</p>
      <form className="filters card" method="get">
        <label>{s("status")} <select name="status" defaultValue={status}>
          {Object.entries(REQUEST_STATUS).filter(([k]) => k !== "draft").map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
        </select></label>
        <label>{s("kind")} <select name="kind" defaultValue={kind ?? ""}><option value="">{s("all")}</option>
          {Object.entries(REQUEST_KINDS).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
        </select></label>
        <label>{s("source")} <select name="source" defaultValue={source ?? ""}><option value="">{s("all")}</option>
          <option value="public">{s("src_public")}</option><option value="executive">{s("src_executive")}</option><option value="admin">{s("src_admin")}</option>
        </select></label>
        <label>{s("village")} <select name="village" defaultValue={village ?? ""}><option value="">{s("all")}</option>
          {villages.filter((v) => v.is_active).map((v) => <option key={v.id} value={v.id}>{vName(v.id)}</option>)}
        </select></label>
        <button className="btn small" type="submit">{s("filter")}</button>
      </form>
      {rows.length === 0 ? <p>{s("none")}</p> : (
        <table className="table stack">
          <thead><tr><th>{s("ref")}</th><th>{s("kind")}</th><th>{s("village")}</th><th>{s("family")}</th><th>{s("requester")}</th><th>{s("received")}</th><th /></tr></thead>
          <tbody>
            {rows.slice(0, LIMIT).map((r) => (
              <tr key={r.id}>
                <td data-label={s("ref")}><span className="code">{r.ref_no}</span></td>
                <td data-label={s("kind")}>{bi(REQUEST_KINDS[r.kind], lang)}
                  {r.needs_call && !r.call_confirmed_at ? <> <span className="badge">{s("needs_call")}</span></> : null}
                  {r.locked_name && r.locked_until && r.locked_until > now ? <div className="small muted">{s("locked_by", { name: r.locked_name })}</div> : null}
                </td>
                <td data-label={s("village")}>{r.village_id ? vName(r.village_id) : "—"}</td>
                <td data-label={s("family")}>{r.family_code ? num(r.family_code, lang) : s("new_family")}</td>
                <td data-label={s("requester")}>{r.requester_name} <span className="small muted">({s(`src_${r.source}` as "src_public")})</span></td>
                <td data-label={s("received")}>{formatDate(r.created_at, lang, true)}</td>
                <td><Link className="btn small" href={`/staff/requests/${r.id}`}>{s("open")}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > LIMIT && <p className="small muted">{s("showing_max", { n: LIMIT })}</p>}
    </>
  );
}
