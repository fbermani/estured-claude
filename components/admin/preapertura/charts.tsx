import { cmd } from "@/components/admin/ui/tokens";
import { fmtNumber } from "@/components/admin/preapertura/parts";

/** Gráficos del resumen de preapertura (SVG en el servidor, sin librerías). Un gráfico = una lámina del carrusel. */

export type Series = { name: string; color: string; values: number[] };

const W = 720;
const H = 300;
const PAD = { l: 38, r: 14, t: 22, b: 34 };

/** Máximo «redondo» y paso para 4 divisiones del eje vertical. */
export function niceScale(max: number): { top: number; step: number } {
  if (max <= 4) return { top: 4, step: 1 };
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  return { top: Math.ceil(max / step) * step, step };
}

const shortDay = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const WEEKDAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
export const longDay = (iso: string) => `${WEEKDAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()]} ${shortDay(iso)}`;

type Props = {
  days: string[];
  series: Series[];
  /** `bars` apila las series; `area` dibuja una línea con relleno (una sola serie). */
  kind: "bars" | "area";
  selected: string;
  label: string;
};

export function TrendChart({ days, series, kind, selected, label }: Props) {
  const n = days.length;
  const totals = days.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const { top, step } = niceScale(Math.max(1, ...totals));
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const slot = innerW / n;
  const x = (i: number) => PAD.l + slot * i + slot / 2;
  const y = (v: number) => PAD.t + innerH - (v / top) * innerH;
  const avg = totals.reduce((a, b) => a + b, 0) / n;
  const labelled = n <= 31 && slot >= 17;
  const every = Math.max(1, Math.ceil(46 / slot));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const selIndex = days.indexOf(selected);

  const line = totals.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1).toFixed(1)} ${y(0)} L${x(0).toFixed(1)} ${y(0)} Z`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${label}: ${days.map((d, i) => `${shortDay(d)} ${totals[i]}`).join(", ")}`}>
      {selIndex >= 0 && <rect x={PAD.l + slot * selIndex} y={PAD.t - 6} width={slot} height={innerH + 6} rx={6} fill={cmd.emeraldBg} />}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke={cmd.border} strokeWidth={t === 0 ? 1.5 : 1} />
          <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill={cmd.outline}>{fmtNumber(t)}</text>
        </g>
      ))}

      {kind === "area" ? (
        <>
          <path d={area} fill={series[0]!.color} fillOpacity={0.14} />
          <path d={line} fill="none" stroke={series[0]!.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {totals.map((v, i) => (
            <g key={days[i]}>
              {(n <= 31 || i === selIndex) && <circle cx={x(i)} cy={y(v)} r={i === selIndex ? 5 : 3} fill={i === selIndex ? "#ffffff" : series[0]!.color} stroke={series[0]!.color} strokeWidth={2} />}
              {labelled && v > 0 && <text x={x(i)} y={y(v) - 9} textAnchor="middle" fontSize={11} fontWeight={i === selIndex ? 700 : 500} fill={cmd.onSurface}>{fmtNumber(v)}</text>}
              <title>{`${longDay(days[i]!)}: ${v}`}</title>
            </g>
          ))}
        </>
      ) : (
        days.map((d, i) => {
          const bw = Math.min(34, slot * 0.68);
          let acc = 0;
          return (
            <g key={d}>
              {series.map((s, si) => {
                const v = s.values[i] ?? 0;
                if (v <= 0) return null;
                const y1 = y(acc + v);
                const h = y(acc) - y1;
                acc += v;
                const isTop = si === series.length - 1 || series.slice(si + 1).every((o) => (o.values[i] ?? 0) <= 0);
                return <rect key={s.name} x={x(i) - bw / 2} y={y1} width={bw} height={Math.max(2, h)} rx={isTop ? 4 : 0} fill={s.color} />;
              })}
              {labelled && totals[i]! > 0 && (
                <text x={x(i)} y={y(totals[i]!) - 6} textAnchor="middle" fontSize={11} fontWeight={i === selIndex ? 700 : 500} fill={cmd.onSurface}>{fmtNumber(totals[i]!)}</text>
              )}
              <rect x={PAD.l + slot * i} y={PAD.t} width={slot} height={innerH} fill="transparent">
                <title>{`${longDay(d)}: ${series.map((s) => `${s.name} ${s.values[i] ?? 0}`).join(" · ")}`}</title>
              </rect>
            </g>
          );
        })
      )}

      {avg > 0 && (
        <g>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(avg)} y2={y(avg)} stroke={cmd.amber} strokeWidth={1.5} strokeDasharray="5 5" />
          <text x={W - PAD.r} y={y(avg) - 5} textAnchor="end" fontSize={11} fontWeight={700} fill={cmd.amber}>{`promedio ${avg.toLocaleString("es-AR", { maximumFractionDigits: 1 })}`}</text>
        </g>
      )}

      {days.map((d, i) =>
        i % every === 0 || i === selIndex ? (
          <text key={d} x={x(i)} y={H - 12} textAnchor="middle" fontSize={11} fontWeight={i === selIndex ? 700 : 400} fill={i === selIndex ? cmd.onSurface : cmd.outline}>{shortDay(d)}</text>
        ) : null,
      )}
    </svg>
  );
}

/** Lámina del carrusel: título, el valor del día elegido, resumen del período, leyenda y gráfico. */
export function ChartSlide({ title, days, series, kind, selected, note }: Omit<Props, "label"> & { title: string; note?: string }) {
  const n = days.length;
  const totals = days.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const sum = totals.reduce((a, b) => a + b, 0);
  const peak = Math.max(...totals);
  const peakDay = days[totals.indexOf(peak)]!;
  const selIndex = days.indexOf(selected);
  const stat = (label: string, value: string) => (
    <div>
      <p className="text-[11px] font-bold" style={{ color: cmd.outline }}>{label}</p>
      <p className="text-lg font-bold tabular-nums" style={{ color: cmd.onSurface }}>{value}</p>
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h3 className="text-sm font-bold" style={{ color: cmd.onSurface }}>{title}</h3>
          {series.length > 1 && (
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: cmd.onSurfaceVariant }}>
              {series.map((s) => (
                <li key={s.name} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                  {s.name}: <b className="tabular-nums">{fmtNumber(s.values.reduce((a, b) => a + b, 0))}</b>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex gap-6">
          {selIndex >= 0 && stat(longDay(selected), fmtNumber(totals[selIndex]!))}
          {stat(`Total ${n} ${n === 1 ? "día" : "días"}`, fmtNumber(sum))}
          {stat("Promedio por día", (sum / n).toLocaleString("es-AR", { maximumFractionDigits: 1 }))}
          {stat("Mejor día", peak > 0 ? `${fmtNumber(peak)} · ${shortDay(peakDay)}` : "—")}
        </div>
      </div>
      <TrendChart days={days} series={series} kind={kind} selected={selected} label={title} />
      {note && <p className="text-xs" style={{ color: cmd.outline }}>{note}</p>}
    </div>
  );
}
