import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/Icon";
import { ExchangeRateNote } from "@/components/ui/ExchangeRateNote";
import { faqChipLabel } from "@/lib/residences/fichaHero";
import { OpenFaqButton } from "@/components/residences/ficha/FaqModal";
import type { EssentialCell } from "@/lib/residences/fichaEssentials";

const CHIP =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-forest-700 bg-paper px-[18px] text-[15px] font-bold text-forest-700 transition-colors duration-200 ease-out-fresh hover:bg-forest-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest min-[768px]:justify-self-end";

/**
 * Franja «Lo esencial» bajo el hero (propuesta A): hasta cinco celdas (Desde, Habitaciones, Estadía mínima, Cerca de y Edades), cada una
 * con ícono, etiqueta, valor que no se parte y una bajada de una línea, y el acceso a las preguntas frecuentes: abre la lista completa en
 * un modal (`faqCount` = TODAS las de la residencia, no solo las destacadas); sin preguntas no se dibuja.
 * Móvil (< 768 px): un renglón por dato (etiqueta a la izquierda; valor y bajada a la derecha) y las preguntas como último renglón de la
 * misma caja. «Desde» no sale en móvil: el precio ya está en la placa del hero y en la barra fija inferior.
 * Escritorio (≥ 768 px): una fila de celdas; el botón queda a la derecha desde 1100 px y en su propia fila antes.
 * Las celdas vienen de `buildEssentialCells` (datos ya calculados por la página; una celda sin dato no se dibuja). Todo monto en USD
 * trae su referencia en ARS con `ExchangeRateNote compact`.
 */
export function EssentialsStrip({ cells, faqCount }: { cells: EssentialCell[]; faqCount: number }) {
  if (cells.length === 0) return null;
  const firstMobile = cells.findIndex((c) => c.key !== "desde");
  const emptyOnMobile = firstMobile === -1 && faqCount === 0;
  return (
    <section aria-label="Lo esencial" className={`border-b-[1.5px] border-line bg-paper ${emptyOnMobile ? "max-md:hidden" : ""}`}>
      <div className="mx-auto grid max-w-6xl gap-3 px-4 py-3 sm:px-6 md:py-4 min-[1100px]:grid-cols-[minmax(0,1fr)_auto] min-[1100px]:items-center min-[1100px]:gap-6 min-[1100px]:py-[18px]">
        <div className="max-md:overflow-hidden max-md:rounded-field max-md:border-[1.5px] max-md:border-line md:contents">
          <ul className="md:grid md:grid-cols-[repeat(var(--cells),minmax(0,1fr))]" style={{ "--cells": cells.length } as CSSProperties}>
            {cells.map((cell, i) => (
              <li
                key={cell.key}
                aria-label={cell.ariaLabel}
                className={`min-w-0 border-line max-md:flex max-md:min-h-10 max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-x-3 max-md:px-3 max-md:py-1.5 md:grid md:content-start md:gap-y-0.5 md:border-l-[1.5px] md:py-1 md:first:border-l-0 md:first:pl-0 ${cells.length > 4 ? "md:px-3 min-[1100px]:px-5" : "md:px-5"} ${
                  cell.key === "desde" ? "max-md:hidden" : i !== firstMobile ? "max-md:border-t-[1.5px]" : ""
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm leading-5 text-ink-faint md:text-[13px]">
                  <Icon name={cell.icon} className="text-lg text-forest-700" />
                  {cell.label}
                </span>
                <span className="max-md:ml-auto max-md:min-w-0 max-md:text-right md:contents">
                  <span className="whitespace-nowrap font-display text-base font-bold leading-tight tabular-nums text-ink md:text-lg">
                    {cell.value}
                    {cell.unit && <span className="ml-1 font-sans text-[13px] font-normal text-ink-faint md:ml-0.5">{cell.unit}</span>}
                  </span>
                  {cell.sub && (
                    <span className="min-w-0 text-[15px] leading-5 tabular-nums text-ink-soft md:flex md:items-center md:text-[13px]" title={cell.title}>
                      <span className="md:hidden">, </span>
                      <span className="min-w-0 md:truncate">{cell.sub}</span>
                      {cell.subIsArs && <ExchangeRateNote compact />}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {faqCount > 0 && (
            <OpenFaqButton className={`${CHIP} max-md:w-full max-md:justify-between max-md:rounded-none max-md:border-0 max-md:border-line max-md:px-3 max-md:focus-visible:outline-offset-[-3px] ${firstMobile === -1 ? "" : "max-md:border-t-[1.5px]"}`}>
              {faqChipLabel(faqCount)}
              <Icon name="arrow_forward" className="text-lg" />
            </OpenFaqButton>
          )}
        </div>
      </div>
    </section>
  );
}
