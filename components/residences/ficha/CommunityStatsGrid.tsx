import type { CommunityStats } from "@/lib/residents/communityStats";

const MD_COLS: Record<number, string> = { 2: "md:grid-cols-2", 3: "md:grid-cols-3", 4: "md:grid-cols-4" };

/**
 * Fila de cifras de la comunidad (residentes hoy · países · rango de edad · carreras), compartida por la ficha y el
 * modal de /search. Cada cifra solo aparece si cumple sus mínimos de privacidad (`computeCommunityStats`); con una sola
 * cifra no se dibuja la fila. En móvil (< 768 px) las cifras van en una sola línea, con etiqueta corta.
 */
export function CommunityStatsGrid({ total, stats }: { total: number; stats: CommunityStats | null }) {
  const tiles = [
    { value: String(total), label: total === 1 ? "residente hoy" : "residentes hoy", short: total === 1 ? "residente" : "residentes" },
    stats?.countries != null && {
      value: String(stats.countries),
      label: stats.countries === 1 ? "país de origen" : "países de origen",
      short: stats.countries === 1 ? "país" : "países",
    },
    stats?.ageRange && {
      value: stats.ageRange.min === stats.ageRange.max ? String(stats.ageRange.min) : `${stats.ageRange.min}–${stats.ageRange.max}`,
      label: "años",
      short: "años",
    },
    stats?.careers != null && {
      value: String(stats.careers),
      label: stats.careers === 1 ? "carrera" : "carreras",
      short: stats.careers === 1 ? "carrera" : "carreras",
    },
  ].filter((t): t is { value: string; label: string; short: string } => Boolean(t));

  if (!stats || tiles.length <= 1) return null;
  return (
    <dl
      className={`grid overflow-hidden border-line max-md:grid-flow-col max-md:auto-cols-[minmax(0,1fr)] max-md:divide-x-[1.5px] max-md:divide-line max-md:rounded-field max-md:border-[1.5px] max-md:bg-paper max-md:py-1.5 md:gap-px md:rounded-card md:border md:bg-line md:shadow-card ${MD_COLS[tiles.length] ?? "md:grid-cols-4"}`}
      aria-label="Cifras de la comunidad"
    >
      {tiles.map((t) => (
        <div key={t.label} className="grid min-w-0 max-md:justify-items-center max-md:px-0.5 max-md:text-center md:bg-paper md:px-[18px] md:py-4">
          <dt className="order-2 text-xs leading-tight text-ink-faint md:text-[12.5px] md:leading-normal">
            <span className="md:hidden">{t.short}</span>
            <span className="max-md:hidden">{t.label}</span>
          </dt>
          <dd className="order-1 whitespace-nowrap font-display text-lg font-bold tabular-nums text-forest-700 md:text-[28px]">{t.value}</dd>
        </div>
      ))}
    </dl>
  );
}
