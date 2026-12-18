import type { Metadata } from "next";
import Link from "next/link";
import { getT, pickLang, num } from "@/lib/i18n";
import { activeVillages, allZones, publicFamilies } from "@/lib/queries";
import { RELATIONS } from "@/lib/constants";
import { int, param } from "@/lib/validate";
import { directoryAllowed } from "@/lib/guard";
import { villageNamer, withParams, type SP } from "@/lib/view";

export const metadata: Metadata = { title: "સભ્યો", robots: { index: false, follow: false } };

export default async function Members({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  if (!(await directoryAllowed())) return <div className="error">{t("too_many")}</div>;
  const village = int(sp.v, 1, 99);
  const zone = int(sp.z, 1, 99999);
  const q = param(sp.q).slice(0, 60);
  const page = int(sp.page, 1, 8) ?? 1;
  const [villages, zones, res] = await Promise.all([activeVillages(), allZones(), publicFamilies({ village, zone, q, page })]);
  const vname = villageNamer(villages, lang);
  const vZones = zones.filter((z) => z.village_id === village);
  return (
    <>
      <h1>{t("members_title")}</h1>
      <p>{t("members_intro")}</p>
      <form className="filters card" method="get" role="search">
        <div>
          <label htmlFor="q">{t("search_placeholder")}</label>
          <input id="q" name="q" defaultValue={q} maxLength={60} autoComplete="off" />
        </div>
        <div>
          <label htmlFor="v">{t("pick_village")}</label>
          <select id="v" name="v" defaultValue={village ?? ""}>
            <option value="">{t("any_village")}</option>
            {villages.map((v) => <option key={v.id} value={v.id}>{vname(v.id)}</option>)}
          </select>
        </div>
        {vZones.length > 0 && (
          <div>
            <label htmlFor="z">{t("pick_zone")}</label>
            <select id="z" name="z" defaultValue={zone ?? ""}>
              <option value="">{t("all_zones")}</option>
              {vZones.map((z) => <option key={z.id} value={z.id}>{pickLang(z, "name", lang)}</option>)}
            </select>
          </div>
        )}
        <div className="row">
          <button className="btn" type="submit">{t("apply")}</button>
          <Link className="btn secondary" href="/members">{t("clear")}</Link>
        </div>
      </form>
      <p className="muted">{t("families_found", { n: res.total })}</p>
      <table className="table stack">
        <thead>
          <tr><th>{t("col_code")}</th><th>{t("col_head")}</th><th>{t("col_village")}</th><th>{t("col_members")}</th></tr>
        </thead>
        <tbody>
          {res.families.map((f) => (
            <tr key={f.family_code}>
              <td data-label={t("col_code")} className="code">{num(f.family_code, lang)}</td>
              <td data-label={t("col_head")}>
                <Link href={`/members/family/${f.family_code}`}><strong>{pickLang({ n_gu: f.head_gu, n_en: f.head_en }, "n", lang)}</strong></Link>
                {f.members.length > 0 && (
                  <div className="small muted">
                    {f.members.map((m) => `${pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)} (${RELATIONS[m.relation_to_head]?.[lang] ?? ""})`).join(", ")}
                  </div>
                )}
              </td>
              <td data-label={t("col_village")}>{vname(f.village_id)}</td>
              <td data-label={t("col_members")}>{num(f.member_count, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {res.families.length === 0 && <p className="notice">{t("no_results")}</p>}
      {res.more && (
        <p><Link className="btn secondary" href={withParams("/members", { q, v: village, z: zone, page: page + 1 })} scroll={false}>{t("load_more")}</Link></p>
      )}
      {res.capped && <p className="small muted">{t("narrow_search")}</p>}
      <p className="notice">{t("add_update_cta_text")} <Link href="/request">{t("nav_request")}</Link></p>
    </>
  );
}
