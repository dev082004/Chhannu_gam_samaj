"use client";
import { useRouter } from "next/navigation";

/** Switches between Gujarati and English and keeps the choice in a cookie (no login needed). */
export function LangToggle({ lang, label }: { lang: "gu" | "en"; label: string }) {
  const router = useRouter();
  const next = lang === "gu" ? "en" : "gu";
  return (
    <a
      className="lang-btn"
      href={`?lang=${next}`}
      lang={next}
      onClick={(e) => {
        e.preventDefault();
        document.cookie = `cgs_lang=${next}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
        const url = new URL(location.href);
        url.searchParams.delete("lang");
        history.replaceState(null, "", url);
        router.refresh();
      }}
    >
      {label}
    </a>
  );
}
