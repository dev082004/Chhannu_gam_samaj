import type { Metadata } from "next";
import { getT, bi, num } from "@/lib/i18n";
import { eventsFiltered, isUpcoming } from "@/lib/queries";
import { EVENT_TYPES } from "@/lib/constants";
import { EventCard } from "@/components/Content";
import { oneOf, param } from "@/lib/validate";
import type { SP } from "@/lib/view";

export const metadata: Metadata = { title: "કાર્યક્રમો" };

export default async function Events({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const type = oneOf(sp.type, EVENT_TYPES);
  const year = /^\d{4}$/.test(param(sp.year)) ? param(sp.year) : undefined;
  const events = await eventsFiltered(type, year);
  const upcoming = events.filter(isUpcoming).reverse();
  const past = events.filter((e) => !isUpcoming(e));
  const thisYear = new Date().getFullYear();
  return (
    <>
      <h1>{t("events_title")}</h1>
      <form className="filters card" method="get">
        <div>
          <label htmlFor="type">{t("filter_type")}</label>
          <select id="type" name="type" defaultValue={type ?? ""}>
            <option value="">{t("all")}</option>
            {Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{bi(v, lang)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="year">{t("filter_year")}</label>
          <select id="year" name="year" defaultValue={year ?? ""}>
            <option value="">{t("all")}</option>
            {[thisYear + 1, thisYear, thisYear - 1, thisYear - 2].map((y) => <option key={y} value={y}>{num(y, lang)}</option>)}
          </select>
        </div>
        <button className="btn" type="submit">{t("apply")}</button>
      </form>
      <h2>{t("upcoming_events")}</h2>
      {upcoming.length ? upcoming.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} />) : <p className="muted">{t("no_upcoming")}</p>}
      <h2>{t("past_events")}</h2>
      {past.length ? past.map((e) => <EventCard key={e.id} e={e} lang={lang} t={t} />) : <p className="muted">{t("no_past")}</p>}
    </>
  );
}
