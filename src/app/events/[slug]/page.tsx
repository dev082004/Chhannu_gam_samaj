import Link from "next/link";
import { notFound } from "next/navigation";
import { getT, pickLang, bi } from "@/lib/i18n";
import { eventBySlug, isUpcoming } from "@/lib/queries";
import { EVENT_TYPES } from "@/lib/constants";
import { formatDate, formatTime } from "@/lib/format";
import { str } from "@/lib/validate";
import type { SP } from "@/lib/view";

export default async function EventPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: SP }) {
  const { slug } = await params;
  const sp = await searchParams;
  const { lang, t } = await getT(sp.lang);
  const safeSlug = str(slug, 80);
  if (!/^[a-z0-9-]+$/.test(safeSlug)) notFound();
  const data = await eventBySlug(safeSlug);
  if (!data) notFound();
  const { event: e, photos } = data;
  const title = pickLang(e, "title", lang);
  const shareText = `${title} · ${formatDate(e.starts_at, lang)} ${formatTime(e.starts_at, lang)}`;
  const mapUrl = typeof e.map_url === "string" && /^https:\/\//.test(e.map_url) ? e.map_url : "";
  return (
    <article>
      <p><Link href="/events">← {t("back")}</Link></p>
      <h1>{title}</h1>
      <p className="muted"><span className="badge">{bi(EVENT_TYPES[e.type], lang)}</span> {formatDate(e.starts_at, lang)} · {formatTime(e.starts_at, lang)}</p>
      {typeof e.cover_photo === "string" && e.cover_photo.startsWith("/") && <img src={e.cover_photo} alt="" style={{ borderRadius: 12 }} />}
      {pickLang(e, "venue", lang) && <p>📍 {pickLang(e, "venue", lang)} {mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer">{t("open_map")}</a>}</p>}
      <p style={{ whiteSpace: "pre-line" }}>{pickLang(e, "body", lang) || pickLang(e, "summary", lang)}</p>
      {!isUpcoming(e) && pickLang(e, "minutes", lang) && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>{t("minutes")}</h2>
          <p style={{ whiteSpace: "pre-line" }}>{pickLang(e, "minutes", lang)}</p>
        </section>
      )}
      {photos.length > 0 && (
        <div className="grid grid-3">
          {photos.filter((p) => p.path.startsWith("/")).map((p, i) => (
            <figure key={i} style={{ margin: 0 }}>
              <img src={p.path} alt={pickLang(p, "caption", lang)} loading="lazy" style={{ borderRadius: 10 }} />
              <figcaption className="small muted">{pickLang(p, "caption", lang)}</figcaption>
            </figure>
          ))}
        </div>
      )}
      <p className="row">
        <a className="btn secondary" href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">{t("share_whatsapp")}</a>
      </p>
    </article>
  );
}
