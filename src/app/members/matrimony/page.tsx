import type { Metadata } from "next";
import Link from "next/link";
import { getT, pickLang, num, bi } from "@/lib/i18n";
import { allVillages, activeVillages, matrimonySearch } from "@/lib/queries";
import { EDUCATION, MARITAL, OCCUPATIONS } from "@/lib/constants";
import { int, oneOf, param } from "@/lib/validate";
import { directoryAllowed } from "@/lib/guard";
import { turnstileSiteKey } from "@/lib/turnstile";
import { RevealNumber } from "@/components/RevealNumber";
import { villageNamer, withParams, type SP } from "@/lib/view";

export const metadata: Metadata = { title: "સગપણ શોધ", robots: { index: false, follow: false } };

export default async function Matrimony({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  if (!(await directoryAllowed())) return <div className="error">{t("too_many")}</div>;
  const f = {
    gender: oneOf(sp.g, ["male", "female"] as const),
    ageFrom: int(sp.af, 18, 80),
    ageTo: int(sp.at, 18, 80),
    marital: oneOf(sp.ms, ["unmarried", "widowed", "divorced", "separated"] as const),
    edu: oneOf(sp.edu, EDUCATION),
    village: int(sp.v, 1, 99),
    vatan: int(sp.vt, 1, 99),
    mosal: int(sp.ml, 1, 99),
    occupation: oneOf(sp.occ, OCCUPATIONS),
    city: param(sp.city).slice(0, 40),
    page: int(sp.page, 1, 8) ?? 1,
  };
  const [res, villages, every, siteKey] = await Promise.all([matrimonySearch(f), activeVillages(), allVillages(), turnstileSiteKey()]);
  const vname = villageNamer(every, lang);
  const labels = { show: t("show_number"), call: t("call"), whatsapp: "WhatsApp", limit: t("reveal_limit"), error: t("try_again"), none: t("contact_via_rep") };
  const vSelect = (name: string, id: string, value?: number, list = villages) => (
    <select id={id} name={name} defaultValue={value ?? ""}>
      <option value="">{t("any")}</option>
      {list.map((v) => <option key={v.id} value={v.id}>{vname(v.id)}</option>)}
    </select>
  );
  return (
    <>
      <h1>{t("matrimony_title")}</h1>
      <p>{t("matrimony_intro")}</p>
      <form className="filters card" method="get">
        <div>
          <label htmlFor="g">{t("looking_for")}</label>
          <select id="g" name="g" defaultValue={f.gender ?? ""}>
            <option value="">{t("any")}</option>
            <option value="male">{t("boy")}</option>
            <option value="female">{t("girl")}</option>
          </select>
        </div>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <div style={{ flex: 1 }}><label htmlFor="af">{t("age_from")}</label><input id="af" name="af" inputMode="numeric" defaultValue={f.ageFrom ?? ""} maxLength={2} /></div>
          <div style={{ flex: 1 }}><label htmlFor="at">{t("age_to")}</label><input id="at" name="at" inputMode="numeric" defaultValue={f.ageTo ?? ""} maxLength={2} /></div>
        </div>
        <div>
          <label htmlFor="ms">{t("marital_status")}</label>
          <select id="ms" name="ms" defaultValue={f.marital ?? ""}>
            <option value="">{t("any")}</option>
            {(["unmarried", "widowed", "divorced", "separated"] as const).map((k) => <option key={k} value={k}>{bi(MARITAL[k], lang)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="edu">{t("education_at_least")}</label>
          <select id="edu" name="edu" defaultValue={f.edu ?? ""}>
            <option value="">{t("any")}</option>
            {Object.entries(EDUCATION).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
          </select>
        </div>
        <div><label htmlFor="v">{t("pick_village")}</label>{vSelect("v", "v", f.village)}</div>
        <div><label htmlFor="vt">{t("vatan")}</label>{vSelect("vt", "vt", f.vatan, villages)}</div>
        <div><label htmlFor="ml">{t("mosal")}</label>{vSelect("ml", "ml", f.mosal, villages)}</div>
        <div>
          <label htmlFor="occ">{t("occupation")}</label>
          <select id="occ" name="occ" defaultValue={f.occupation ?? ""}>
            <option value="">{t("any")}</option>
            {Object.entries(OCCUPATIONS).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
          </select>
        </div>
        <div><label htmlFor="city">{t("current_city")}</label><input id="city" name="city" defaultValue={f.city} maxLength={40} /></div>
        <div className="row">
          <button className="btn" type="submit">{t("apply")}</button>
          <Link className="btn secondary" href="/members/matrimony">{t("clear")}</Link>
        </div>
      </form>
      <p className="muted">{t("results", { n: res.total })}</p>
      {res.results.map((m) => (
        <article key={m.id} className="card">
          <h2 style={{ margin: 0 }}>{pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)}</h2>
          <p className="small muted" style={{ margin: "2px 0 8px" }}>
            {t("years", { n: m.age })} · {bi(MARITAL[m.marital_status], lang)} · {vname(m.village_id)} · <span className="code">{num(m.member_code, lang)}</span>
          </p>
          <p style={{ margin: "4px 0" }}>
            {m.education_level && <>{bi(EDUCATION[m.education_level], lang)}{m.education_detail && ` (${m.education_detail})`} · </>}
            {m.occupation_category && <>{bi(OCCUPATIONS[m.occupation_category], lang)}{m.occupation_detail && ` (${m.occupation_detail})`}</>}
          </p>
          <p className="small" style={{ margin: "4px 0 8px" }}>
            {t("vatan")}: {vname(m.vatan_village_id, m.vatan_text) || "—"} · {t("mosal")}: {vname(m.mosal_village_id, m.mosal_text) || "—"}
            {m.current_city_text && ` · ${t("current_city")}: ${m.current_city_text}`}
          </p>
          <div className="small muted">{t("contact_via_head")}</div>
          <RevealNumber memberId={m.id} kind="matrimony" siteKey={siteKey} lang={lang} labels={labels} />
        </article>
      ))}
      {res.results.length === 0 && <p className="notice">{t("no_results")}</p>}
      {res.more && (
        <p><Link className="btn secondary" scroll={false} href={withParams("/members/matrimony", { g: f.gender, af: f.ageFrom, at: f.ageTo, ms: f.marital, edu: f.edu, v: f.village, vt: f.vatan, ml: f.mosal, occ: f.occupation, city: f.city, page: f.page + 1 })}>{t("load_more")}</Link></p>
      )}
    </>
  );
}
