"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * DR89: aviso de la tarifa de la residencia (no de la cotización: eso es `ExchangeRateNote`). Se muestra como píldora con ⓘ:
 * «Ajusta por IPC» (ámbar si «Ajuste vencido»). El detalle abre con hover/foco en escritorio y al tocar en celular; Esc o clic afuera lo cierra.
 * `bullets`: líneas ya redactadas por el servidor (`rateNoticeBullets`), una idea por línea y sin repetir lo que dice la cotización.
 */
export function RateInfoPill({
  label,
  bullets,
  tone = "info",
  align = "start",
}: {
  label: string;
  bullets: string[];
  tone?: "info" | "warning";
  align?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && ref.current?.contains(document.activeElement)) {
        e.stopPropagation();
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toneClass = tone === "warning" ? "bg-warning-bg text-warning-fg" : "bg-info-bg text-info-fg";
  const side = align === "end" ? "right-0" : "left-0";

  return (
    <span ref={ref} className="group/rp relative z-[2] inline-flex">
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${toneClass}`}
      >
        {label}
        <span aria-hidden="true" className="inline-flex size-4 items-center justify-center rounded-full border border-current text-[10px] font-bold leading-none">
          i
        </span>
      </button>
      <span
        id={panelId}
        role="note"
        className={`absolute top-full z-20 mt-1 w-[15.5rem] max-w-[80vw] rounded-field border-[1.5px] border-line bg-paper p-3 text-left text-xs font-normal leading-relaxed text-ink-soft shadow-float ${side} ${
          open ? "block" : "hidden [@media(hover:hover)]:group-focus-within/rp:block [@media(hover:hover)]:group-hover/rp:block"
        }`}
      >
        <ul className="m-0 grid list-disc gap-1 pl-4">
          {bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </span>
    </span>
  );
}
