import type { ReactNode } from "react";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { cmd } from "@/components/admin/ui/tokens";

/** Piezas chicas del panel de preapertura (DR83): métricas, barras y tablas. Solo servidor. */

export const fmtDateTime = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    : "—";

export const fmtNumber = (n: number) => n.toLocaleString("es-AR");

/**
 * Métrica en una fila (etiqueta y detalle a la izquierda, número a la derecha), como el dashboard del superadmin (DR91).
 * Va siempre dentro de `StatList`: una sola tarjeta por grupo, en vez de una tarjeta por número.
 */
export function Stat({ label, value, hint, tone }: { label: string; value: number | string; hint?: string; tone?: "rose" | "amber" }) {
  const color = tone === "rose" ? cmd.rose : tone === "amber" ? cmd.amber : cmd.onSurface;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 py-2" style={{ borderColor: cmd.border }}>
      <dt className="min-w-0 text-sm" style={{ color: cmd.onSurface }}>
        {label}
        {hint && <span className="block text-xs tabular-nums" style={{ color: cmd.outline }}>{hint}</span>}
      </dt>
      <dd className="shrink-0 text-lg font-bold tabular-nums" style={{ color }}>{typeof value === "number" ? fmtNumber(value) : value}</dd>
    </div>
  );
}

/** Grupo de métricas en una tarjeta: una columna en celular, dos desde sm. Las filas se separan con una línea fina. */
export function StatList({ children }: { children: ReactNode }) {
  return (
    <AdminCard className="px-4 py-1">
      <dl className="grid sm:grid-cols-2 sm:gap-x-8 [&>*:not(:first-child)]:border-t sm:[&>*:nth-child(2)]:border-t-0">{children}</dl>
    </AdminCard>
  );
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold" style={{ color: cmd.onSurface }}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm" style={{ color: cmd.outline }}>{children}</p>;
}

/** Barra horizontal con etiqueta y número (rankings de demanda, embudo). */
export function BarRow({ label, value, max, suffix }: { label: string; value: number; max: number; suffix?: string }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <li className="space-y-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate" style={{ color: cmd.onSurface }}>{label}</span>
        <span className="shrink-0 font-bold tabular-nums" style={{ color: cmd.onSurface }}>
          {fmtNumber(value)}
          {suffix && <span className="ml-1 text-xs font-normal" style={{ color: cmd.outline }}>{suffix}</span>}
        </span>
      </div>
      <div className="h-2 rounded-full" style={{ backgroundColor: cmd.surfaceContainer }} aria-hidden="true">
        <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: cmd.primary }} />
      </div>
    </li>
  );
}

/** Columnas diarias con el número de cada día sobre la barra (hasta 31 días; con más, solo los picos). El detalle exacto va en la tabla. */
export function DailyBars({ days, values, label }: { days: string[]; values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  const total = values.reduce((a, b) => a + b, 0);
  const showAll = days.length <= 31;
  return (
    <figure className="space-y-2">
      <figcaption className="flex items-baseline justify-between text-xs" style={{ color: cmd.outline }}>
        <span className="font-bold" style={{ color: cmd.onSurface }}>{label}</span>
        <span className="tabular-nums">{fmtNumber(total)} en {days.length} {days.length === 1 ? "día" : "días"}</span>
      </figcaption>
      <div className="flex h-28 items-end gap-[2px]" role="img" aria-label={`${label}: ${values.map((v, i) => `${days[i]} ${v}`).join(", ")}`}>
        {values.map((v, i) => {
          const labelled = v > 0 && (showAll || v === max);
          return (
            <div key={days[i]} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${days[i]}: ${v}`}>
              {labelled && <span className="text-center text-[9px] leading-none tabular-nums" style={{ color: cmd.onSurfaceVariant }}>{v}</span>}
              <div className="mt-[2px] w-full rounded-t-sm" style={{ height: `${v === 0 ? 2 : Math.max(6, (v / max) * 80)}%`, backgroundColor: v === 0 ? cmd.border : cmd.primary }} />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[11px] tabular-nums" style={{ color: cmd.outline }}>
        <span>{days[0]?.slice(5)}</span>
        <span>{days[days.length - 1]?.slice(5)}</span>
      </div>
    </figure>
  );
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-card bg-paper" style={{ border: `1.5px solid ${cmd.border}` }}>
      <table className="w-full min-w-[720px] text-left text-xs">
        <thead style={{ backgroundColor: cmd.surfaceContainerLow, color: cmd.onSurfaceVariant }}>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody style={{ color: cmd.onSurface }}>{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, nowrap, muted }: { children: ReactNode; nowrap?: boolean; muted?: boolean }) {
  return (
    <td className={`px-3 py-2 align-top ${nowrap ? "whitespace-nowrap" : ""}`} style={{ borderTop: `1px solid ${cmd.border}`, ...(muted ? { color: cmd.outline } : {}) }}>
      {children ?? "—"}
    </td>
  );
}
