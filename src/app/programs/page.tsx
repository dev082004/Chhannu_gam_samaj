import type { Metadata } from "next";
import { getT, bi } from "@/lib/i18n";
import { programs } from "@/lib/queries";
import { PROGRAM_CATEGORIES } from "@/lib/constants";
import { ProgramItem } from "@/components/Content";
import { oneOf } from "@/lib/validate";
import type { SP } from "@/lib/view";

export const metadata: Metadata = { title: "યોજનાઓ" };

export default async function Programs({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const category = oneOf(sp.category, PROGRAM_CATEGORIES);
  const list = await programs({ category });
  return (
    <>
      <h1>{t("programs_title")}</h1>
      <p>{t("programs_page_intro")}</p>
      <form className="filters card" method="get">
        <div>
          <label htmlFor="category">{t("filter_category")}</label>
          <select id="category" name="category" defaultValue={category ?? ""}>
            <option value="">{t("all")}</option>
            {Object.entries(PROGRAM_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
          </select>
        </div>
        <button className="btn" type="submit">{t("apply")}</button>
      </form>
      {list.length ? list.map((p) => <ProgramItem key={p.id} p={p} lang={lang} t={t} />) : <p className="muted">{t("no_results")}</p>}
    </>
  );
}
