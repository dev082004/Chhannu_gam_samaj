import { getT, bi } from "@/lib/i18n";
import { formsT, type FKey } from "@/lib/forms-text";
import { first } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { verifyPayload } from "@/lib/crypto";
import { REQUEST_KINDS, REQUEST_STATUS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";
import { lookupStatus } from "../actions";

export const metadata = { robots: { index: false, follow: false } };

export default async function Status({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const f = formsT(lang);
  const e = param(sp.e);
  const tok = await verifyPayload<{ ref: string }>((await getEnv()).SESSION_SECRET, typeof sp.t === "string" ? sp.t : undefined);
  const row = tok
    ? await first<{ ref_no: string; kind: string; status: string; review_note: string; created_at: string; needs_call: number; call_confirmed_at: string | null }>(
        "SELECT ref_no, kind, status, review_note, created_at, needs_call, call_confirmed_at FROM change_requests WHERE ref_no = ?", tok.ref)
    : null;
  return (
    <>
      <h1>{f("rq_status_title")}</h1>
      {e && <div className="error">{e === "too_many" ? t("too_many") : f(e as FKey)}</div>}
      {row && (
        <section className="card">
          <p><strong className="code">{row.ref_no}</strong> · {bi(REQUEST_KINDS[row.kind], lang)} · {formatDate(row.created_at, lang)}</p>
          <p><span className="badge">{bi(REQUEST_STATUS[row.status], lang)}</span></p>
          {row.status === "pending" && row.needs_call && !row.call_confirmed_at ? <p className="small muted">{f("rq_done_call")}</p> : null}
          {row.review_note && (row.status === "rejected" || row.status === "needs_info") && <p><strong>{f("rq_status_note")}:</strong> {row.review_note}</p>}
        </section>
      )}
      <form action={lookupStatus} className="card">
        <label htmlFor="ref">{f("rq_status_ref")}</label>
        <input id="ref" name="ref" maxLength={12} required autoCapitalize="characters" />
        <label htmlFor="phone">{f("rq_status_phone")}</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} required />
        <button className="btn" type="submit">{f("rq_check")}</button>
      </form>
    </>
  );
}
