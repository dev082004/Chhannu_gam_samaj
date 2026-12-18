import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff, inScope } from "@/lib/auth";
import { all, first, run, nowIso } from "@/lib/db";
import { getLang, bi, num, pickLang } from "@/lib/i18n";
import { staffT, isSKey } from "@/lib/staff-text";
import { formsT } from "@/lib/forms-text";
import { REQUEST_KINDS, REQUEST_STATUS } from "@/lib/constants";
import { formatDate, formatTime, displayPhone } from "@/lib/format";
import { allVillages } from "@/lib/queries";
import { villageNamer, type SP } from "@/lib/view";
import { fieldLabel, fieldValue } from "@/lib/field-labels";
import { isUuid, param } from "@/lib/validate";
import { approve, askForInfo, confirmCall, reject, reopen } from "../../review-actions";

type Req = {
  id: string; ref_no: string; kind: string; family_id: string | null; village_id: number | null; source: string;
  requester_name: string; requester_relation: string; requester_phone: string; verification_method: string;
  needs_call: number; call_confirmed_at: string | null; call_name: string | null; submitted_by_user_id: string | null;
  submitter_name: string | null; base_version: number; note: string; status: string; locked_by: string | null;
  locked_until: string | null; locker_name: string | null; reviewer_name: string | null; reviewed_at: string | null;
  review_note: string; consent_given: number; created_at: string;
};

export default async function RequestView({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const me = await requireStaff();
  const { id } = await params;
  if (!isUuid(id)) redirect("/staff");
  const sp = await searchParams;
  const lang = await getLang();
  const s = staffT(lang);
  const f = formsT(lang);

  const r = await first<Req>(
    `SELECT r.*, c.display_name AS call_name, sb.display_name AS submitter_name, lk.display_name AS locker_name, rv.display_name AS reviewer_name
     FROM change_requests r LEFT JOIN staff c ON c.id = r.call_confirmed_by LEFT JOIN staff sb ON sb.id = r.submitted_by_user_id
     LEFT JOIN staff lk ON lk.id = r.locked_by LEFT JOIN staff rv ON rv.id = r.reviewed_by WHERE r.id = ?`, id);
  if (!r) redirect("/staff");
  const canCall = r.status === "pending" && !!r.needs_call && !r.call_confirmed_at && inScope(me, r.village_id) && r.submitted_by_user_id !== me.id;
  if (me.role !== "admin" && r.submitted_by_user_id !== me.id && !canCall) redirect("/staff");

  // Soft lock for 15 minutes so two admins don't review the same request at once (ADM-7).
  const now = nowIso();
  if (me.role === "admin" && r.status === "pending") {
    await run(
      `UPDATE change_requests SET locked_by = ?, locked_until = ? WHERE id = ? AND status = 'pending'
       AND (locked_by IS NULL OR locked_by = ? OR locked_until < ?)`,
      me.id, new Date(Date.now() + 15 * 60000).toISOString(), id, me.id, now);
  }
  const lockedByOther = r.locked_by && r.locked_by !== me.id && r.locked_until && r.locked_until > now;

  const villages = await allVillages();
  const vName = villageNamer(villages, lang);
  const family = r.family_id
    ? await first<{ family_code: string; live_version: number }>("SELECT family_code, live_version FROM families WHERE id = ?", r.family_id)
    : null;
  const changed = family && family.live_version !== r.base_version && r.status === "pending";
  const items = await all<{ id: string; target: string; member_id: string | null; action: string; payload: string; previous: string }>(
    "SELECT id, target, member_id, action, payload, previous FROM change_request_items WHERE change_request_id = ? ORDER BY sort_order", id);
  const memberIds = items.map((i) => i.member_id).filter((x): x is string => !!x);
  const live = new Map<string, Record<string, unknown>>();
  for (const m of memberIds.length
    ? await all<Record<string, unknown>>(`SELECT * FROM members WHERE id IN (${memberIds.map(() => "?").join(",")}) AND family_id = ?`, ...memberIds, r.family_id ?? "")
    : []) live.set(String(m.id), m);
  const liveFamily = r.family_id ? await first<Record<string, unknown>>("SELECT * FROM families WHERE id = ?", r.family_id) : null;

  // Codes that link this request to another family (marriage or a move), so the admin can check the right person.
  const links = new Map<string, string>();
  for (const it of items) {
    const p = (() => { try { return JSON.parse(it.payload) as Record<string, unknown>; } catch { return {}; } })();
    const pc = typeof p.previous_member_code === "string" ? p.previous_member_code : "";
    const nf = typeof p.new_family_code === "string" ? p.new_family_code : "";
    if (pc && !links.has("m" + pc)) {
      const m = await first<{ full_name_gu: string; full_name_en: string | null; family_code: string; status: string }>(
        `SELECT m.full_name_gu, m.full_name_en, f.family_code, m.status FROM members m JOIN families f ON f.id = m.family_id WHERE m.member_code = ?`, pc);
      links.set("m" + pc, m ? `${pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en ?? "" }, "n", lang)}, ${s("link_family", { code: num(m.family_code, lang) })}${m.status !== "active" ? ` (${m.status})` : ""}` : s("link_not_found"));
    }
    if (nf && !links.has("f" + nf)) {
      const h = await first<{ full_name_gu: string; full_name_en: string | null }>(
        `SELECT m.full_name_gu, m.full_name_en FROM families f LEFT JOIN members m ON m.id = f.head_member_id WHERE f.family_code = ? AND f.status = 'active'`, nf);
      links.set("f" + nf, h ? (h.full_name_gu ? pickLang({ n_gu: h.full_name_gu, n_en: h.full_name_en ?? "" }, "n", lang) : num(nf, lang)) : s("link_not_found"));
    }
  }
  const linkNote = (k: string, v: unknown) =>
    k === "previous_member_code" ? links.get("m" + String(v)) : k === "new_family_code" ? links.get("f" + String(v)) : undefined;

  const e = param(sp.e);
  const ok = param(sp.ok);
  const val = (k: string, v: unknown) => fieldValue(k, v, lang, vName);
  const parse = (j: string) => { try { return JSON.parse(j) as Record<string, unknown>; } catch { return {}; } };

  return (
    <>
      <p><Link href="/staff">{s("back_queue")}</Link></p>
      <h1><span className="code">{r.ref_no}</span> · {bi(REQUEST_KINDS[r.kind], lang)}</h1>
      {e && isSKey(e) && <div className="error" role="alert">{s(e)}</div>}
      {ok && isSKey(ok) && <div className="success" role="status">{s(ok)}</div>}
      {lockedByOther && <div className="notice">{s("locked_by", { name: r.locker_name ?? "" })}</div>}
      {changed && <div className="error">{s("changed_since")}</div>}

      <section className="card">
        <p><span className="badge">{bi(REQUEST_STATUS[r.status], lang)}</span> · {s("received")}: {formatDate(r.created_at, lang)} {formatTime(r.created_at, lang)}</p>
        <p>{s("village")}: {r.village_id ? vName(r.village_id) : "—"} · {s("family")}: {family ? num(family.family_code, lang) : s("new_family")}</p>
        <p>{s("requester")}: <strong>{r.requester_name}</strong>{r.requester_relation && ` (${r.requester_relation})`} · {s("source")}: {s(`src_${r.source}` as "src_public")}{r.submitter_name && ` · ${r.submitter_name}`}</p>
        <p>{s("phone")}: {r.requester_phone ? <a href={`tel:${r.requester_phone}`}>{displayPhone(r.requester_phone)}</a> : "—"} · {s("verified_by")}: {r.verification_method}</p>
        {r.needs_call ? <p>{r.call_confirmed_at ? <span className="badge ok">{s("call_done", { name: r.call_name ?? "" })}</span> : <span className="badge">{s("needs_call")}</span>}</p> : null}
        {r.note && <p>{s("note")}: {r.note}</p>}
        {r.reviewer_name && <p className="small muted">{r.reviewer_name} · {formatDate(r.reviewed_at, lang)} {r.review_note && `· ${r.review_note}`}</p>}
      </section>

      {items.map((it) => {
        const p = parse(it.payload);
        const prev = parse(it.previous);
        const cur = it.target === "member" ? (it.member_id ? live.get(it.member_id) : undefined) : liveFamily ?? undefined;
        const title = it.target === "family" ? (it.action === "insert" ? s("new_family") : s("edit_family"))
          : it.action === "insert" ? s("new_member") : it.action === "remove" ? s("remove_member") : s("edit_member");
        const who = cur && "full_name_gu" in cur ? ` · ${String(cur.full_name_gu)} (${num(String(cur.member_code), lang)})` : "";
        const keys = Object.keys(p);
        return (
          <section key={it.id} className="card">
            <h2>{title}{who}</h2>
            <table className="table diff">
              <thead><tr><th /><th>{s("current")}</th><th>{s("proposed")}</th></tr></thead>
              <tbody>
                {keys.map((k) => {
                  const now = it.action === "insert" ? undefined : cur?.[k];
                  const drift = it.action === "update" && k in prev && String(prev[k] ?? "") !== String(now ?? "");
                  return (
                    <tr key={k}>
                      <th scope="row">{k === "reason" ? s("reason") : k === "previous_member_code" ? s("prev_code_label") : k === "new_family_code" ? s("new_family_label") : fieldLabel(f, k)}</th>
                      <td>{it.action === "insert" ? "—" : val(k, now)}{drift && <div className="small muted">({s("changed_since")})</div>}</td>
                      <td className={it.action !== "remove" ? "changed" : ""}>{val(k, p[k])}{linkNote(k, p[k]) && <div className="small">{linkNote(k, p[k])}</div>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        );
      })}

      {canCall && (
        <form action={confirmCall} className="card">
          <input type="hidden" name="id" value={r.id} />
          <button className="btn secondary" type="submit">{s("confirm_call")}</button>
        </form>
      )}
      {me.role === "admin" && r.status === "pending" && (
        <>
          <form action={approve} className="card">
            <input type="hidden" name="id" value={r.id} />
            <button className="btn" type="submit" disabled={!!changed || (!!r.needs_call && !r.call_confirmed_at)}>{s("approve")}</button>
            {r.needs_call && !r.call_confirmed_at ? <p className="small muted">{s("err_needs_call")}</p> : null}
          </form>
          <form action={askForInfo} className="card">
            <input type="hidden" name="id" value={r.id} />
            <label htmlFor="note">{s("info_note")}</label>
            <textarea id="note" name="note" maxLength={500} required rows={2} />
            <button className="btn secondary" type="submit">{s("needs_info")}</button>
          </form>
        </>
      )}
      {me.role === "admin" && r.status === "needs_info" && (
        <form action={reopen} className="card"><input type="hidden" name="id" value={r.id} />
          <button className="btn secondary" type="submit">{s("reopen")}</button></form>
      )}
      {me.role === "admin" && (r.status === "pending" || r.status === "needs_info") && (
        <form action={reject} className="card">
          <input type="hidden" name="id" value={r.id} />
          <label htmlFor="reason">{s("reject_reason")}</label>
          <textarea id="reason" name="reason" maxLength={500} required rows={2} />
          <button className="btn danger" type="submit">{s("reject")}</button>
        </form>
      )}
    </>
  );
}
