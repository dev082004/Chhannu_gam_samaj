import type { Metadata } from "next";
import { getT, pickLang } from "@/lib/i18n";
import { activeVillageCount, getSettings } from "@/lib/queries";
import type { SP } from "@/lib/view";

export const metadata: Metadata = { title: "સમાજ વિશે" };

export default async function About({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const [s, active] = await Promise.all([getSettings(), activeVillageCount()]);
  return (
    <>
      <h1>{t("about_title")}</h1>
      <p style={{ whiteSpace: "pre-line" }}>{pickLang(s, "about", lang)}</p>
      <p>{t("villages_map_note", { n: active })}</p>
      <section className="card">
        <h2 style={{ marginTop: 0 }}>{t("office")}</h2>
        <p style={{ whiteSpace: "pre-line" }}>{pickLang(s, "office_address", lang)}</p>
        {s.contact_phone && <p><a className="btn" href={`tel:${s.contact_phone.replace(/[^\d+]/g, "")}`}>📞 {s.contact_phone}</a></p>}
        {s.contact_email && <p><a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></p>}
      </section>
    </>
  );
}
