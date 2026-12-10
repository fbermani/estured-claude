"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import { cmd } from "@/components/admin/ui/tokens";

/** Carrusel de gráficos: uno por lámina, se pasa con flechas, pestañas o deslizando. Las láminas llegan ya dibujadas desde el servidor. */
export function ChartCarousel({ titles, children }: { titles: string[]; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = Children.toArray(children);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(slides.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setIndex(next);
  };
  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
  };
  const arrow = "grid size-9 shrink-0 place-items-center rounded-full text-lg font-bold disabled:opacity-30";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Gráfico anterior" className={arrow} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>‹</button>
        <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto" role="tablist" aria-label="Gráficos">
          {titles.map((t, i) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={i === index}
              onClick={() => go(i)}
              className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold"
              style={i === index ? { backgroundColor: cmd.primaryContainer, color: cmd.onPrimaryContainer } : { border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}
            >
              {t}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(index + 1)} disabled={index === slides.length - 1} aria-label="Gráfico siguiente" className={arrow} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>›</button>
      </div>
      <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, i) => (
          <div key={titles[i]} className="w-full shrink-0 snap-center px-0.5" aria-hidden={i !== index}>
            {s}
          </div>
        ))}
      </div>
      <p className="text-center text-xs" style={{ color: cmd.outline }}>{index + 1} de {slides.length} · deslizá o usá las flechas</p>
    </div>
  );
}
