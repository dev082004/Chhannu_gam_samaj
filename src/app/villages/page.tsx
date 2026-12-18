import type { Metadata } from "next";
import { getT, pickLang, num } from "@/lib/i18n";
import { activeVillages, allReps, allZones, getSettings } from "@/lib/queries";
import { VillagePicker } from "@/components/VillagePicker";
import { int } from "@/lib/validate";
import type { SP } from "@/lib/view";

export const metadata: Metadata = { title: "ગામ અને પ્રતિનિધિ" };

export default async function Villages({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const [villages, zones, reps, settings] = await Promise.all([activeVillages(), allZones(), allReps(), getSettings()]);
  const byTaluka = new Map<string, typeof villages>();
  for (const v of villages) {
    const k = (lang === "en" ? v.taluka_en : v.taluka_gu) ?? "";
    byTaluka.set(k, [...(byTaluka.get(k) ?? []), v]);
  }
  return (
    <>
      <h1>{t("villages_title")}</h1>
      <div className="map">
        <img src={settings.map_image || "/images/map-placeholder.svg"} alt={t("villages_map_title")} width={800} height={600} />
        <p className="small muted">{t("villages_map_note", { n: villages.length })}</p>
      </div>
      <VillagePicker
        initial={int(sp.v, 1, 99)}
        villages={villages.map((v) => ({ id: v.id, name: pickLang(v as unknown as Record<string, unknown>, "name", lang), taluka: (lang === "en" ? v.taluka_en : v.taluka_gu) ?? "", has_zones: v.has_zones }))}
        zones={zones.map((z) => ({ id: z.id, village_id: z.village_id, name: pickLang(z, "name", lang), area: pickLang(z, "area_description", lang) }))}
        reps={reps.map((r) => ({ id: r.id, village_id: r.village_id, zone_id: r.zone_id, name: pickLang(r, "name", lang), role: pickLang(r, "role", lang), phone: r.phone, whatsapp: r.whatsapp }))}
        labels={{ search: t("search_village"), pick: t("pick_village"), zone: t("pick_zone"), allZones: t("all_zones"), none: t("no_rep"), call: t("call"), whatsapp: "WhatsApp", reps: t("representatives") }}
      />
      <h2>{t("all_villages")}</h2>
      {[...byTaluka.entries()].map(([taluka, vs]) => (
        <section key={taluka} className="card">
          <h3 style={{ marginTop: 0 }}>{t("taluka")}: {taluka}</h3>
          <p>{vs.map((v) => `${pickLang(v as unknown as Record<string, unknown>, "name", lang)} (${num(String(v.id).padStart(2, "0"), lang)})`).join(" · ")}</p>
        </section>
      ))}
    </>
  );
}
