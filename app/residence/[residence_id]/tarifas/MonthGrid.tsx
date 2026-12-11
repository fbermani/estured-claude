"use client";

import { useState } from "react";
import { MONTH_NAMES, MONTH_SHORT } from "@/lib/tarifas/rules";
import { SCROLL_ROW } from "@/components/ui/scrollRow";

export type MonthCell = {
  /** Valor grande («50 %», «3 meses»). */
  value: string;
  /** Detalle chico («$ 260.000», «propio», «general»). */
  detail: string;
  /** Tono de la celda: normal, rebajada o en cero. */
  tone: "base" | "reduced" | "zero";
  /** 0..1 para la barra inferior (proporción del valor). */
  bar: number;
};

/**
 * Grilla genérica de 12 meses (DR94, SPEC §5): cada mes es un botón con `aria-pressed` para elegirlo; con meses elegidos aparece la
 * barra «N meses elegidos» con las opciones que pasa quien la usa. Sirve a la matrícula y a la estadía mínima. El valor va en texto,
 * no solo en color. 6 columnas en escritorio, 3 en celular.
 */
export function MonthGrid({
  cells,
  ariaUnit,
  options,
  readOnly,
  onApply,
  customLabel,
  customMax,
}: {
  cells: MonthCell[];
  /** Para el `aria-label` de cada mes: «mayo: 50 %, $ 260.000». */
  ariaUnit?: string;
  options: { label: string; value: number | null }[];
  readOnly: boolean;
  onApply: (months: number[], value: number | null) => void;
  /** Campo «Otro» (número libre); sin él no se muestra. */
  customLabel?: string;
  customMax?: number;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [custom, setCustom] = useState("");
  const toggle = (i: number) => setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i].sort((a, b) => a - b)));
  const apply = (value: number | null) => {
    onApply(selected, value);
    setSelected([]);
    setCustom("");
  };
  const customNumber = Number(custom);
  const customValid = custom !== "" && Number.isInteger(customNumber) && customNumber >= 0 && (customMax == null || customNumber <= customMax);

  return (
    <div>
      {!readOnly && <p className="mb-2 text-sm text-ink-soft">Tocá uno o más meses y elegí el valor.</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {cells.map((c, i) => {
          const pressed = selected.includes(i);
          const toneClass =
            c.tone === "zero" ? "bg-forest-tint border-transparent" : c.tone === "reduced" ? "bg-amber-soft-100 border-line-2" : "bg-paper border-line-2";
          return (
            <button
              key={MONTH_SHORT[i]}
              type="button"
              disabled={readOnly}
              aria-pressed={readOnly ? undefined : pressed}
              aria-label={`${MONTH_NAMES[i]}: ${c.value}${c.detail ? `, ${c.detail}` : ""}${ariaUnit ? ` ${ariaUnit}` : ""}`}
              onClick={() => toggle(i)}
              className={`relative flex min-h-[88px] flex-col items-start overflow-hidden rounded-field border-[1.5px] px-3 pb-3 pt-2 text-left transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-default ${toneClass} ${pressed ? "border-forest! shadow-card" : ""}`}
            >
              <span className="text-sm font-semibold text-ink-soft">
                {MONTH_SHORT[i]}
                {pressed && <span aria-hidden> ✓</span>}
              </span>
              <span className="font-display text-xl font-bold tabular-nums text-ink">{c.value}</span>
              <span className="text-xs tabular-nums text-ink-soft">{c.detail}</span>
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-forest/70" style={{ width: `${Math.round(c.bar * 100)}%` }} />
            </button>
          );
        })}
      </div>
      {!readOnly && selected.length > 0 && (
        <div className="mt-3 rounded-card border-[1.5px] border-forest bg-paper p-4" role="group" aria-label="Aplicar a los meses elegidos">
          <p className="text-sm text-ink">
            <b>
              {selected.length} {selected.length === 1 ? "mes elegido" : "meses elegidos"}:
            </b>{" "}
            {selected.map((i) => MONTH_NAMES[i]).join(", ")}.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className={`${SCROLL_ROW} min-w-0 max-md:w-full`}>
              {options.map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => apply(o.value)}
                  className="min-h-[44px] flex-none whitespace-nowrap rounded-full border-[1.5px] border-line-2 bg-paper px-4 text-sm font-semibold text-ink hover:border-forest hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  {o.label}
                </button>
              ))}
            </div>
            {customLabel && (
              <span className="flex items-end gap-2">
                <label className="flex flex-col text-xs font-semibold text-ink-soft">
                  {customLabel}
                  <input
                    inputMode="numeric"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))}
                    className="mt-1 h-11 w-24 rounded-field border-[1.5px] border-line-2 bg-paper px-3 text-base tabular-nums text-ink focus-visible:outline-2 focus-visible:outline-forest"
                  />
                </label>
                <button
                  type="button"
                  disabled={!customValid}
                  onClick={() => apply(customNumber)}
                  className="min-h-[44px] rounded-full bg-forest px-4 text-sm font-bold text-paper disabled:opacity-50"
                >
                  Aplicar
                </button>
              </span>
            )}
            <button type="button" onClick={() => setSelected([])} className="min-h-[44px] px-3 text-sm font-semibold text-ink-soft underline underline-offset-2">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
