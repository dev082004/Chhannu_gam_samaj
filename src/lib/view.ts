// Small helpers shared by pages.
import { type Lang, pickLang } from "./i18n";
import type { Village } from "./queries";

export function villageNamer(villages: Village[], lang: Lang) {
  const map = new Map(villages.map((v) => [v.id, v]));
  return (id: number | null | undefined, fallback = "") => {
    const v = id != null ? map.get(id) : undefined;
    return v ? pickLang(v as unknown as Record<string, unknown>, "name", lang) : fallback;
  };
}

/** Keeps ?lang= on links when it was in the URL, so shared links stay in one language. */
export function withParams(base: string, params: Record<string, string | number | undefined | null>) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `${base}?${s}` : base;
}

export type SP = Promise<Record<string, string | string[] | undefined>>;
