"use client";
import { useEffect, useRef, useState } from "react";

type Slide = { id: string; image_path: string; caption: string; link_url: string };

/** 5–6 photos. Swipe or use the buttons; it pauses when touched and for people who prefer less motion. */
export function Carousel({ slides, labels }: { slides: Slide[]; labels: Record<string, string> }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);
  useEffect(() => {
    if (!playing || slides.length < 2) return;
    const id = setInterval(() => go((i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  });
  function go(n: number) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
    setI(n);
  }
  if (!slides.length) return null;
  return (
    <section className="carousel" aria-roledescription="carousel" aria-label={labels.label}>
      <div
        className="slides"
        ref={track}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        onTouchStart={() => setPlaying(false)}
      >
        {slides.map((s, n) => (
          <figure key={s.id} aria-roledescription="slide" aria-label={`${n + 1} / ${slides.length}`}>
            <img src={s.image_path} alt={s.caption} loading={n === 0 ? "eager" : "lazy"} />
            {s.caption && <figcaption>{s.link_url.startsWith("/") ? <a href={s.link_url} style={{ color: "#fff" }}>{s.caption}</a> : s.caption}</figcaption>}
          </figure>
        ))}
      </div>
      <button className="ctrl prev" aria-label={labels.prev} onClick={() => go((i - 1 + slides.length) % slides.length)}>‹</button>
      <button className="ctrl next" aria-label={labels.next} onClick={() => go((i + 1) % slides.length)}>›</button>
      <button className="pause" onClick={() => setPlaying((p) => !p)}>{playing ? labels.pause : labels.play}</button>
      <div className="dots">
        {slides.map((s, n) => (
          <button key={s.id} aria-label={labels.goto.replace("{n}", String(n + 1))} aria-current={n === i} onClick={() => go(n)} />
        ))}
      </div>
    </section>
  );
}
