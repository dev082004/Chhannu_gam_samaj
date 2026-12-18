import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/queries";
import { SiteHeader, BottomBar, SiteFooter } from "@/components/SiteHeader";
import { LangSync } from "@/components/LangSync";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "છન્નુ ગામ સમાજ · Channu Gam Samaj", template: "%s · છન્નુ ગામ સમાજ" },
  description: "છન્નુ ગામ સમાજ: કાર્યક્રમો, યોજનાઓ, ગામ પ્રતિનિધિ અને સભ્યોની માહિતી.",
  icons: { icon: "/favicon.svg" },
  referrer: "strict-origin-when-cross-origin",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#7a1f2b" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, t } = await getT();
  const settings = await getSettings().catch(() => ({}) as Record<string, string>);
  return (
    <html lang={lang}>
      <body>
        <a className="skip" href="#main">{lang === "gu" ? "મુખ્ય માહિતી પર જાઓ" : "Skip to content"}</a>
        <Suspense fallback={null}>
          <LangSync current={lang} />
        </Suspense>
        <SiteHeader lang={lang} t={t} />
        <main id="main" className="wrap">{children}</main>
        <SiteFooter t={t} phone={settings.contact_phone} email={settings.contact_email} />
        <BottomBar t={t} />
      </body>
    </html>
  );
}
