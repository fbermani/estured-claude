import Link from "next/link";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { cmd } from "@/components/admin/ui/tokens";
import type { FamilyRow, ResidenceRow, StudentRow } from "@/lib/admin/preapertura/data";
import { countByDay, lastDays, profileComplete, stepRate, sumCounter, type CounterRow } from "@/lib/admin/preapertura/summary";
import { dayInBuenosAires } from "@/lib/ops/sanitize";
import { DailyBars, Empty, Section, Stat, Table, Td, fmtDateTime, fmtNumber } from "@/components/admin/preapertura/parts";

type Props = {
  today: string;
  range: { from: string; to: string; days: string[] };
  counters: CounterRow[];
  visitTotals: CounterRow[];
  students: StudentRow[];
  families: FamilyRow[];
  residences: ResidenceRow[];
};

function Funnel({ title, steps, note }: { title: string; steps: { label: string; value: number }[]; note?: string }) {
  return (
    <AdminCard className="space-y-3 p-4">
      <h3 className="text-sm font-bold" style={{ color: cmd.onSurface }}>{title}</h3>
      <ol className="space-y-2">
        {steps.map((s, i) => {
          const rate = i === 0 ? null : stepRate(steps[i - 1]!.value, s.value);
          const max = Math.max(1, steps[0]!.value);
          return (
            <li key={s.label} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span style={{ color: cmd.onSurface }}>{s.label}</span>
                <span className="shrink-0 tabular-nums">
                  <b style={{ color: cmd.onSurface }}>{fmtNumber(s.value)}</b>
                  {rate !== null && <span className="ml-2 text-xs" style={{ color: rate < 30 ? cmd.rose : cmd.outline }}>{rate} %</span>}
                </span>
              </div>
              <div className="h-2 rounded-full" style={{ backgroundColor: cmd.surfaceContainer }} aria-hidden="true">
                <div className="h-2 rounded-full" style={{ width: `${Math.max(2, Math.round((s.value / max) * 100))}%`, backgroundColor: cmd.primary }} />
              </div>
            </li>
          );
        })}
      </ol>
      {note && <p className="text-xs" style={{ color: cmd.outline }}>{note}</p>}
    </AdminCard>
  );
}

const fmtDay = (iso: string) => iso.split("-").reverse().join("/");

type DayTableProps = { days: string[]; visits: number[]; students: number[]; profiles: number[]; families: number[]; linked: number[]; residences: number[] };

/** Tabla día por día (el más nuevo primero) con totales. «Perfil» y «Vinculó» cuentan sobre los registros de ese día. */
function DayTable({ days, visits, students, profiles, families, linked, residences }: DayTableProps) {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const order = days.map((_, i) => i).reverse();
  const num = (v: number) => <span className="tabular-nums" style={v === 0 ? { color: cmd.outline } : undefined}>{fmtNumber(v)}</span>;
  return (
    <Table head={["Día", "Sesiones", "Estudiantes", "Con perfil", "Familiares", "Vinculados", "Residencias"]}>
      <tr style={{ backgroundColor: cmd.surfaceContainerLow }}>
        <Td nowrap><b>Total</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(visits))}</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(students))}</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(profiles))}</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(families))}</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(linked))}</b></Td>
        <Td><b className="tabular-nums">{fmtNumber(sum(residences))}</b></Td>
      </tr>
      {order.map((i) => (
        <tr key={days[i]}>
          <Td nowrap>{fmtDay(days[i]!)}</Td>
          <Td>{num(visits[i]!)}</Td>
          <Td>{num(students[i]!)}</Td>
          <Td>{num(profiles[i]!)}</Td>
          <Td>{num(families[i]!)}</Td>
          <Td>{num(linked[i]!)}</Td>
          <Td>{num(residences[i]!)}</Td>
        </tr>
      ))}
    </Table>
  );
}

const PRESETS = [
  { label: "7 días", n: 7 },
  { label: "14 días", n: 14 },
  { label: "30 días", n: 30 },
  { label: "90 días", n: 90 },
] as const;

function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Selector de rango: atajos y fechas exactas. Es un formulario GET: el rango queda en la URL. */
function RangePicker({ today, from, to }: { today: string; from: string; to: string }) {
  const n = Math.round((new Date(`${to}T12:00:00Z`).getTime() - new Date(`${from}T12:00:00Z`).getTime()) / 86_400_000) + 1;
  const field = "rounded-field border px-2 py-1 text-xs";
  return (
    <AdminCard className="flex flex-wrap items-end gap-x-4 gap-y-3 p-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de rango">
        {PRESETS.map((p) => {
          const on = to === today && n === p.n;
          return (
            <Link
              key={p.n}
              href={`/admin/preapertura?desde=${addDays(today, -(p.n - 1))}&hasta=${today}`}
              aria-current={on ? "true" : undefined}
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={on ? { backgroundColor: cmd.primaryContainer, color: cmd.onPrimaryContainer } : { border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}
            >
              {p.label}
            </Link>
          );
        })}
      </div>
      <form method="get" action="/admin/preapertura" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-xs" style={{ color: cmd.outline }}>
          Desde
          <input type="date" name="desde" defaultValue={from} max={today} className={`${field} block`} style={{ borderColor: cmd.border, color: cmd.onSurface }} />
        </label>
        <label className="space-y-1 text-xs" style={{ color: cmd.outline }}>
          Hasta
          <input type="date" name="hasta" defaultValue={to} max={today} className={`${field} block`} style={{ borderColor: cmd.border, color: cmd.onSurface }} />
        </label>
        <button type="submit" className="rounded-full px-3 py-1 text-xs font-bold" style={{ border: `1.5px solid ${cmd.primary}`, color: cmd.primary }}>Aplicar</button>
      </form>
      <p className="text-xs" style={{ color: cmd.outline }}>Máximo 120 días.</p>
    </AdminCard>
  );
}

/** Resumen (DR83): contadores, registros por día, embudos y últimos registros. Sin pruebas. */
export function Overview({ today, range, counters, visitTotals, students, families, residences }: Props) {
  const toDay = (iso: string) => dayInBuenosAires(new Date(iso));
  const days = range.days;
  const set7 = new Set(lastDays(today, 7));
  const setRange = new Set(days);
  const todaySet = new Set([today]);

  const realStudents = students.filter((s) => !s.is_test);
  const realFamilies = families.filter((f) => !f.is_test);
  const realResidences = residences.filter((r) => !r.is_test && r.status !== "discarded");
  const isToday = (iso: string) => toDay(iso) === today;
  const linked = realFamilies.filter((f) => f.invite_redeemed_at).length;

  const visits = (days?: Set<string>) => sumCounter(days ? counters : visitTotals, "visit", days ? { days } : {});
  const uv = (key: string) => sumCounter(counters, "uv", { key, days: setRange });
  const sessions = sumCounter(counters, "visit", { days: setRange });

  const studentsInRange = realStudents.filter((s) => setRange.has(toDay(s.created_at)));
  const familiesInRange = realFamilies.filter((f) => setRange.has(toDay(f.created_at)));
  const residencesInRange = realResidences.filter((r) => setRange.has(toDay(r.created_at)));

  const visitsPerDay = days.map((d) => sumCounter(counters, "visit", { days: new Set([d]) }));
  const studentsPerDay = countByDay(studentsInRange.map((s) => s.created_at), days, toDay);
  const profilesPerDay = countByDay(studentsInRange.filter(profileComplete).map((s) => s.created_at), days, toDay);
  const familiesPerDay = countByDay(familiesInRange.map((f) => f.created_at), days, toDay);
  const linkedPerDay = countByDay(familiesInRange.filter((f) => f.invite_redeemed_at).map((f) => f.created_at), days, toDay);
  const residencesPerDay = countByDay(residencesInRange.map((r) => r.created_at), days, toDay);

  const recent = [
    ...realStudents.map((s) => ({ at: s.created_at, kind: "Estudiante", who: s.first_name ?? s.email ?? "—", extra: s.registration_number ? `N.º ${s.registration_number}` : "", href: "?tab=estudiantes" })),
    ...realFamilies.map((f) => ({ at: f.created_at, kind: "Familiar", who: f.email ?? "—", extra: f.invitee_email ? `invitó a ${f.invitee_email}` : "", href: "?tab=familiares" })),
    ...realResidences.map((r) => ({ at: r.created_at, kind: "Residencia", who: r.residence_name, extra: r.contact_name, href: "?tab=residencias" })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Visitas hoy" value={visits(todaySet)} hint={`${fmtNumber(visits(set7))} en 7 días · ${fmtNumber(visits())} en total`} />
        <Stat label="Estudiantes" value={realStudents.length} hint={`+${realStudents.filter((s) => isToday(s.created_at)).length} hoy · ${realStudents.filter(profileComplete).length} con perfil`} />
        <Stat label="Familiares" value={realFamilies.length} hint={`+${realFamilies.filter((f) => isToday(f.created_at)).length} hoy · ${linked} vinculados`} />
        <Stat label="Residencias" value={realResidences.length} hint={`+${realResidences.filter((r) => isToday(r.created_at)).length} hoy · sin descartadas`} />
      </div>

      <RangePicker today={today} from={range.from} to={range.to} />

      <Section title={`Del ${fmtDay(range.from)} al ${fmtDay(range.to)} (${days.length} ${days.length === 1 ? "día" : "días"})`}>
        <AdminCard className="grid gap-6 p-4 md:grid-cols-2">
          <DailyBars label="Visitas" days={days} values={visitsPerDay} />
          <DailyBars label="Estudiantes" days={days} values={studentsPerDay} />
          <DailyBars label="Familiares" days={days} values={familiesPerDay} />
          <DailyBars label="Residencias" days={days} values={residencesPerDay} />
        </AdminCard>
      </Section>

      <Section title="Día por día">
        <DayTable days={days} visits={visitsPerDay} students={studentsPerDay} profiles={profilesPerDay} families={familiesPerDay} linked={linkedPerDay} residences={residencesPerDay} />
      </Section>

      <Section title="Embudo del rango" aside={<span className="text-xs" style={{ color: cmd.outline }}>Sesiones por pestaña. El % compara con el paso anterior.</span>}>
        <div className="grid gap-3 md:grid-cols-3">
          <Funnel
            title="Estudiantes"
            note={`${fmtNumber(uv("/"))} entraron por la portada. Los anuncios llevan directo al registro, por eso hay más registros abiertos que portadas vistas.`}
            steps={[
              { label: "Entraron a la web (cualquier página)", value: sessions },
              { label: "Abrieron el registro", value: uv("/preregistro") },
              { label: "Crearon la cuenta", value: studentsInRange.length },
              { label: "Completaron el perfil", value: studentsInRange.filter(profileComplete).length },
            ]}
          />
          <Funnel
            title="Familiares"
            steps={[
              { label: "Abrieron el registro familiar", value: uv("/preregistro/familiar") },
              { label: "Crearon la cuenta e invitaron", value: familiesInRange.length },
              { label: "El hijo/a aceptó la invitación", value: familiesInRange.filter((f) => f.invite_redeemed_at).length },
            ]}
          />
          <Funnel
            title="Residencias"
            steps={[
              { label: "Vieron «Fundadoras»", value: uv("/fundadoras") },
              { label: "Abrieron el formulario", value: uv("/fundadoras/datos") },
              { label: "Enviaron la solicitud", value: residencesInRange.length },
            ]}
          />
        </div>
      </Section>

      <Section title="Últimos registros">
        {recent.length === 0 ? (
          <Empty>Todavía no hay registros reales. Las cuentas marcadas como prueba no aparecen acá.</Empty>
        ) : (
          <AdminCard className="divide-y p-0" >
            <ul>
              {recent.map((r) => (
                <li key={`${r.kind}-${r.at}-${r.who}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2 text-sm" style={{ borderTop: `1px solid ${cmd.border}` }}>
                  <span className="w-28 shrink-0 text-xs tabular-nums" style={{ color: cmd.outline }}>{fmtDateTime(r.at)}</span>
                  <Link href={r.href} className="font-bold underline-offset-2 hover:underline" style={{ color: cmd.primary }}>{r.kind}</Link>
                  <span className="min-w-0 break-all" style={{ color: cmd.onSurface }}>{r.who}</span>
                  {r.extra && <span className="min-w-0 break-all text-xs" style={{ color: cmd.outline }}>{r.extra}</span>}
                </li>
              ))}
            </ul>
          </AdminCard>
        )}
      </Section>
    </div>
  );
}
