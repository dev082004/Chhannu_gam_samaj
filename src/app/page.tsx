import Link from "next/link";
import { getT, pickLang, num } from "@/lib/i18n";
import { activeVillages, allReps, allZones, carouselSlides, pastEvents, programs, publicFamilies, upcomingEvents, getSettings } from "@/lib/queries";
import { Carousel } from "@/components/Carousel";
import { VillagePicker } from "@/components/VillagePicker";
import { EventCard, ProgramItem } from "@/components/Content";
import { villageNamer, type SP } from "@/lib/view";
import { RELATIONS } from "@/lib/constants";

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const [slides, upcoming, past, progs, villages, zones, reps, preview, settings] = await Promise.all([
    carouselSlides(), upcomingEvents(3), pastEvents(3), programs({ homeOnly: true }), activeVillages(), allZones(), allReps(),
    publicFamilies({ page: 1 }), getSettings(),
  ]);
  const vname = villageNamer(villages, lang);
  return (
    <>
      <Carousel
        slides={slides.map((s) => ({ id: s.id, image_path: s.image_path, link_url: s.link_url, caption: pickLang(s, "caption", lang) }))}
        labels={{ label: t("carousel_label"), prev: t("carousel_prev"), next: t("carousel_next"), pause: t("carousel_pause"), play: t("carousel_play"), goto: t("carousel_goto") }}
      />
      <nav className="quick" aria-label={t("menu")}>
        <Link href="/blood"><span aria-hidden>🩸</span>{t("quick_blood")}</Link>
        <Link href="/members"><span aria-hidden>🔎</span>{t("quick_member")}</Link>
        <Link href="/villages"><span aria-hidden>📞</span>{t("quick_rep")}</Link>
        <Link href="/events"><span aria-hidden>📅</span>{t("quick_events")}</Link>
      </nav>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>{t("about_title")}</h2>
        <p>{pickLang(settings, "about", lang)}</p>
        <Link href="/about">{t("more")} →</Link>
      </section>

      <section>
        <h2>{t("upcoming_events")}</h2>
        {upcoming.length ? upcoming.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} />) : <p className="muted">{t("no_upcoming")}</p>}
        <h2>{t("past_events")}</h2>
        {past.length ? past.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} />) : <p className="muted">{t("no_past")}</p>}
        <p><Link className="btn secondary" href="/events">{t("all_events")}</Link></p>
      </section>

      <section>
        <h2>{t("programs_title")}</h2>
        {progs.map((p) => <ProgramItem key={p.id} p={p} lang={lang} t={t} />)}
        <p><Link className="btn secondary" href="/programs">{t("all_programs")}</Link></p>
      </section>

      <section>
        <h2>{t("villages_title")}</h2>
        <div className="map">
          <img src={settings.map_image || "/images/map-placeholder.svg"} alt={t("villages_map_title")} width={800} height={600} />
          <p className="small muted">{t("villages_map_note", { n: villages.length })}</p>
        </div>
        <VillagePicker
          villages={villages.map((v) => ({ id: v.id, name: pickLang(v as unknown as Record<string, unknown>, "name", lang), taluka: (lang === "en" ? v.taluka_en : v.taluka_gu) ?? "", has_zones: v.has_zones }))}
          zones={zones.map((z) => ({ id: z.id, village_id: z.village_id, name: pickLang(z, "name", lang), area: pickLang(z, "area_description", lang) }))}
          reps={reps.map((r) => ({ id: r.id, village_id: r.village_id, zone_id: r.zone_id, name: pickLang(r, "name", lang), role: pickLang(r, "role", lang), phone: r.phone, whatsapp: r.whatsapp }))}
          labels={{ search: t("search_village"), pick: t("pick_village"), zone: t("pick_zone"), allZones: t("all_zones"), none: t("no_rep"), call: t("call"), whatsapp: "WhatsApp", reps: t("representatives") }}
        />
      </section>

      <section>
        <h2>{t("members_title")}</h2>
        {preview.families.slice(0, 10).map((f) => (
          <div className="family" key={f.family_code}>
            <div className="head"><Link href={`/members/family/${f.family_code}`}>{pickLang({ name_gu: f.head_gu, name_en: f.head_en }, "name", lang)}</Link></div>
            <div className="small muted">{vname(f.village_id)} · <span className="code">{num(f.family_code, lang)}</span> · {t("col_members")}: {num(f.member_count, lang)}</div>
            {f.members.length > 0 && <div className="small">{f.members.map((m) => `${pickLang({ n_gu: m.full_name_gu, n_en: m.full_name_en }, "n", lang)} (${RELATIONS[m.relation_to_head]?.[lang] ?? ""})`).join(", ")}</div>}
          </div>
        ))}
        <p><Link className="btn secondary" href="/members">{t("full_list")}</Link></p>
      </section>

      <section className="card" style={{ background: "var(--saffron-soft)" }}>
        <h2 style={{ marginTop: 0 }}>{t("add_update_cta")}</h2>
        <p>{t("add_update_cta_text")}</p>
        <Link className="btn saffron" href="/request">{t("nav_request")}</Link>
      </section>
    </>
  );
}
