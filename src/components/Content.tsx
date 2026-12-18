import Link from "next/link";
import { type Lang, type T, pickLang, bi } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/format";
import { EVENT_TYPES, PROGRAM_STATUS } from "@/lib/constants";
import type { EventRow, ProgramRow, ProgramContact } from "@/lib/queries";

export function EventCard({ e, lang, t }: { e: EventRow; lang: Lang; t: T }) {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(e.starts_at);
  return (
    <article className="card event">
      <div className="date" aria-hidden>
        {formatDate(e.starts_at, lang, true).split(" ").slice(0, 2).join(" ")}
        <small>{d?.[1] && (lang === "gu" ? formatDate(e.starts_at, lang).split(" ")[2] : d[1])}</small>
      </div>
      <div>
        <h3 style={{ margin: 0 }}><Link href={`/events/${e.slug}`}>{pickLang(e, "title", lang)}</Link></h3>
        <div className="small muted">
          <span className="badge">{bi(EVENT_TYPES[e.type], lang)}</span> {formatDate(e.starts_at, lang)} · {formatTime(e.starts_at, lang)}
        </div>
        {pickLang(e, "venue", lang) && <div className="small">📍 {pickLang(e, "venue", lang)}</div>}
        {pickLang(e, "summary", lang) && <p style={{ margin: "6px 0 0" }}>{pickLang(e, "summary", lang)}</p>}
      </div>
    </article>
  );
}

export function ProgramItem({ p, lang, t, open }: { p: ProgramRow & { contacts: ProgramContact[] }; lang: Lang; t: T; open?: boolean }) {
  const status = p.status as string;
  return (
    <details className="program" id={p.slug} open={open}>
      <summary>
        <span>{pickLang(p, "title", lang)}</span>
        <span className={`badge ${status === "closed" ? "closed" : "ok"}`}>{bi(PROGRAM_STATUS[status], lang)}</span>
      </summary>
      <div>
        <p>{pickLang(p, "summary", lang)}</p>
        {([["eligibility", "eligibility"], ["benefits", "benefits"], ["how_to_apply", "how_to_apply"], ["documents", "documents"]] as const).map(([col, key]) =>
          pickLang(p, col, lang) ? (
            <div key={col}>
              <h3>{t(key)}</h3>
              <p style={{ whiteSpace: "pre-line" }}>{pickLang(p, col, lang)}</p>
            </div>
          ) : null,
        )}
        {p.deadline && <p><strong>{t("deadline")}:</strong> {formatDate(p.deadline, lang)}</p>}
        {p.contacts.length > 0 && (
          <>
            <h3>{t("contact")}</h3>
            {p.contacts.map((c, i) => (
              <div key={i} className="row">
                <span>{pickLang(c, "name", lang)} {pickLang(c, "role", lang) && <span className="muted small">({pickLang(c, "role", lang)})</span>}</span>
                {c.phone && <a className="btn small" href={`tel:${c.phone}`}>📞 {t("call")}</a>}
              </div>
            ))}
          </>
        )}
      </div>
    </details>
  );
}
