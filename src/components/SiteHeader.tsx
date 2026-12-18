import Link from "next/link";
import type { Lang, T } from "@/lib/i18n";
import { LangToggle } from "./LangToggle";

const MENU = [
  ["/", "nav_home"], ["/events", "nav_events"], ["/programs", "nav_programs"], ["/villages", "nav_villages"],
  ["/members", "nav_members"], ["/blood", "nav_blood"], ["/members/matrimony", "nav_matrimony"],
  ["/request", "nav_request"], ["/about", "nav_about"], ["/privacy", "nav_privacy"],
] as const;

export function SiteHeader({ lang, t }: { lang: Lang; t: T }) {
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="brand">
          <img src="/favicon.svg" alt="" width={40} height={40} />
          <span>
            <strong>{t("site_name")}</strong>
            <small>{t("site_tagline")}</small>
          </span>
        </Link>
        <LangToggle lang={lang} label={t("lang_switch")} />
        <details className="menu">
          <summary aria-label={t("menu")}>☰</summary>
          <nav aria-label={t("menu")}>
            {MENU.map(([href, key]) => (
              <Link key={href} href={href}>{t(key)}</Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function BottomBar({ t }: { t: T }) {
  return (
    <nav className="bottom-bar" aria-label={t("menu")}>
      <Link href="/"><span aria-hidden>🏠</span>{t("nav_home")}</Link>
      <Link href="/members"><span aria-hidden>👪</span>{t("nav_members")}</Link>
      <Link href="/blood"><span aria-hidden>🩸</span>{t("nav_blood")}</Link>
      <Link href="/villages"><span aria-hidden>📞</span>{t("bar_rep")}</Link>
    </nav>
  );
}

export function SiteFooter({ t, phone, email }: { t: T; phone?: string; email?: string }) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p className="sample-notice">{t("sample_notice")}</p>
        <p>
          <Link href="/about">{t("footer_about")}</Link> · <Link href="/privacy">{t("nav_privacy")}</Link> ·{" "}
          <Link href="/staff/login">{t("nav_staff")}</Link>
        </p>
        {(phone || email) && (
          <p>
            {t("footer_contact")}: {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a>}
            {phone && email && " · "}
            {email && <a href={`mailto:${email}`}>{email}</a>}
          </p>
        )}
      </div>
    </footer>
  );
}
