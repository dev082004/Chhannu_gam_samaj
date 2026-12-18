import Link from "next/link";
import { notFound } from "next/navigation";
import { getT, pickLang, num, bi } from "@/lib/i18n";
import { activeVillages, allVillages, allZones, publicFamilyDetail } from "@/lib/queries";
import { EDUCATION, GENDERS, MARITAL, OCCUPATIONS, RELATIONS } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { directoryAllowed } from "@/lib/guard";
import { isFamilyCode } from "@/lib/validate";
import { villageNamer, type SP } from "@/lib/view";

export const metadata = { robots: { index: false, follow: false } };

export default async function Family({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: SP }) {
  const { code } = await params;
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  if (!isFamilyCode(code)) notFound();
  if (!(await directoryAllowed())) return <div className="error">{t("too_many")}</div>;
  const [data, villages, every, zones] = await Promise.all([publicFamilyDetail(code), activeVillages(), allVillages(), allZones()]);
  if (!data) notFound();
  const vname = villageNamer(every, lang);
  const zone = zones.find((z) => z.id === data.family.zone_id);
  const head = data.members.find((m) => m.relation_to_head === "self") ?? data.members[0];
  void villages;
  return (
    <>
      <p><Link href="/members">← {t("back")}</Link></p>
      <h1>{t("family_title")}: {head ? pickLang({ n_gu: head.full_name_gu, n_en: head.full_name_en }, "n", lang) : ""}</h1>
      <p className="muted">
        {t("col_code")}: <span className="code">{num(data.family.family_code, lang)}</span> · {vname(data.family.village_id)}
        {zone && ` · ${pickLang(zone, "name", lang)}`} · {t("last_updated")}: {formatDate(data.family.updated_at, lang)}
      </p>
      {data.members.map((m) => (
        <section key={m.member_code} className="card">
          <h2 style={{ margin: 0 }}>{pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)}</h2>
          <p className="small muted" style={{ margin: "2px 0 8px" }}>
            <span className="code">{num(m.member_code, lang)}</span> · {bi(RELATIONS[m.relation_to_head], lang)}
            {m.gender && ` · ${bi(GENDERS[m.gender], lang)}`}
          </p>
          {m.is_minor ? (
            <p className="small muted">{t("child_note")}</p>
          ) : (
            <dl className="grid grid-2" style={{ margin: 0 }}>
              {m.age != null && <Item k={t("age")} v={t("years", { n: m.age })} />}
              {m.marital_status && <Item k={t("marital_status")} v={bi(MARITAL[m.marital_status], lang)} />}
              {(m.vatan_village_id || m.vatan_text) && <Item k={t("vatan")} v={vname(m.vatan_village_id, m.vatan_text)} />}
              {(m.mosal_village_id || m.mosal_text) && <Item k={t("mosal")} v={vname(m.mosal_village_id, m.mosal_text)} />}
              {m.education_level && <Item k={t("education")} v={[bi(EDUCATION[m.education_level], lang), m.education_detail].filter(Boolean).join(" · ")} />}
              {m.occupation_category && <Item k={t("occupation")} v={[bi(OCCUPATIONS[m.occupation_category], lang), m.occupation_detail].filter(Boolean).join(" · ")} />}
              {m.blood_group && m.blood_group !== "unknown" && <Item k={t("blood_group")} v={m.blood_group} />}
              {m.current_city_text && <Item k={t("current_city")} v={m.current_city_text} />}
            </dl>
          )}
        </section>
      ))}
      <p className="notice">{t("contact_via_rep")}</p>
      <p><Link className="btn saffron" href={`/request?family=${data.family.family_code}`}>{t("update_family")}</Link></p>
    </>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="small muted">{k}</dt>
      <dd style={{ margin: 0 }}>{v}</dd>
    </div>
  );
}
