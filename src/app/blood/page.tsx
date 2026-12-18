import type { Metadata } from "next";
import Link from "next/link";
import { getT, pickLang, num } from "@/lib/i18n";
import { activeVillages, bloodSearch } from "@/lib/queries";
import { BLOOD_GROUPS } from "@/lib/constants";
import { int, oneOf } from "@/lib/validate";
import { directoryAllowed } from "@/lib/guard";
import { turnstileSiteKey } from "@/lib/turnstile";
import { RevealNumber } from "@/components/RevealNumber";
import { villageNamer, withParams, type SP } from "@/lib/view";

export const metadata: Metadata = { title: "રક્તદાતા", robots: { index: false, follow: false } };

export default async function Blood({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const group = oneOf(sp.g, BLOOD_GROUPS);
  const village = int(sp.v, 1, 99);
  const compatible = sp.c === "1";
  const villages = await activeVillages();
  const vname = villageNamer(villages, lang);
  const siteKey = await turnstileSiteKey();
  let result: Awaited<ReturnType<typeof bloodSearch>> | null = null;
  let limited = false;
  if (group) {
    if (await directoryAllowed()) result = await bloodSearch(group, village, compatible);
    else limited = true;
  }
  const labels = { show: t("show_number"), call: t("call"), whatsapp: "WhatsApp", limit: t("reveal_limit"), error: t("try_again"), none: t("contact_via_rep") };
  const bands = result
    ? ([["band_same", result.same], ["band_near", result.near], ["band_rest", result.rest]] as const).filter(([, l]) => l.length)
    : [];
  return (
    <>
      <h1>{t("blood_title")}</h1>
      <p>{t("blood_intro")}</p>
      <h2>{t("blood_pick_group")}</h2>
      <div className="chips" role="list">
        {BLOOD_GROUPS.map((g) => (
          <Link key={g} role="listitem" className="chip" aria-current={g === group} href={withParams("/blood", { g, v: village, c: compatible ? 1 : undefined })}>{g}</Link>
        ))}
      </div>
      <form className="filters card" method="get">
        <input type="hidden" name="g" value={group ?? ""} />
        <div>
          <label htmlFor="v">{t("pick_village")}</label>
          <select id="v" name="v" defaultValue={village ?? ""}>
            <option value="">{t("any_village")}</option>
            {villages.map((v) => <option key={v.id} value={v.id}>{vname(v.id)}</option>)}
          </select>
        </div>
        <label className="check"><input type="checkbox" name="c" value="1" defaultChecked={compatible} /> {t("blood_compatible")}</label>
        <button className="btn" type="submit">{t("apply")}</button>
      </form>
      <p className="notice">{t("blood_warning")}</p>
      {limited && <div className="error">{t("too_many")}</div>}
      {result && bands.length === 0 && <p className="notice">{t("no_results")}</p>}
      {bands.map(([key, list]) => (
        <section key={key}>
          <h2>{t(key)} ({num(list.length, lang)})</h2>
          {list.map((d) => (
            <div key={d.id} className="family">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="head">{pickLang({ n_gu: d.full_name_gu, n_en: d.full_name_en }, "n", lang)}</span>
                <span className="badge">{d.blood_group}</span>
              </div>
              <div className="small muted">{vname(d.village_id)}{d.current_city_text && ` · ${d.current_city_text}`}</div>
              <RevealNumber memberId={d.id} kind="blood" siteKey={siteKey} lang={lang} labels={labels} />
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
