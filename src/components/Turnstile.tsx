"use client";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; reset: (id?: string) => void };
  }
}

/**
 * Cloudflare Turnstile bot check. Adds a hidden "cf-turnstile-response" field to the surrounding form.
 * Renders nothing when no site key is configured (local development).
 */
export function Turnstile({ siteKey, lang, onToken }: { siteKey: string; lang: string; onToken?: (t: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey || !box.current) return;
    const el = box.current;
    const render = () => window.turnstile?.render(el, { sitekey: siteKey, language: lang, callback: onToken, appearance: "interaction-only" });
    if (window.turnstile) { render(); return; }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, [siteKey, lang, onToken]);
  return siteKey ? <div ref={box} /> : null;
}
