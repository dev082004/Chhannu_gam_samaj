import Link from "next/link";
import { getT } from "@/lib/i18n";
import { formsT } from "@/lib/forms-text";
import { param } from "@/lib/validate";
import type { SP } from "@/lib/view";

export const metadata = { robots: { index: false, follow: false } };

export default async function Done({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const f = formsT(lang);
  const ref = param(sp.ref);
  const okRef = /^R-\d{2}-\d{5}$/.test(ref) ? ref : "";
  return (
    <>
      <h1>{f("rq_done_title")}</h1>
      {okRef && <p className="card">{f("rq_done_ref")}: <strong className="code" style={{ fontSize: "1.4rem" }}>{okRef}</strong></p>}
      <p>{f("rq_done_keep")}</p>
      {sp.call === "1" && <p className="notice">{f("rq_done_call")}</p>}
      <p className="row"><Link className="btn" href="/">{t("go_home")}</Link> <Link className="btn secondary" href="/request/status">{f("rq_status_title")}</Link></p>
    </>
  );
}
