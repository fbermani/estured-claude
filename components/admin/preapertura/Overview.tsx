import Link from "next/link";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { cmd } from "@/components/admin/ui/tokens";
import { SCROLL_ROW } from "@/components/admin/ui/AdminFilterLinks";
import type { FamilyRow, ResidenceRow, StudentRow } from "@/lib/admin/preapertura/data";
import { countByDay, lastDays, originLabel, profileComplete, stepRate, sumCounter, tally, type CounterRow } from "@/lib/admin/preapertura/summary";
import { dayInBuenosAires } from "@/lib/ops/sanitize";
import { Empty, Section, Stat, StatList, fmtDateTime, fmtNumber } from "@/components/admin/preapertura/parts";
import { ChartCarousel } from "@/components/admin/preapertura/ChartCarousel";
import { ChartSlide, longDay } from "@/components/admin/preapertura/charts";

type Props = {
  today: string;
  /** Día elegido (≤ hoy) y largo de la ventana de gráficos. */
  day: string;
  windowDays: number;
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

const WINDOWS = [7, 14, 30, 90] as const;

function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Navegación por día: flecha atrás/adelante (la de adelante se apaga en hoy), «Hoy» y largo de la ventana de gráficos. Todo va en la URL. */
function DayNav({ today, day, windowDays }: { today: string; day: string; windowDays: number }) {
  const href = (d: string, n = windowDays) => `/admin/preapertura?dia=${d}&dias=${n}`;
  const arrow = "grid size-10 place-items-center rounded-full text-xl font-bold";
  const next = addDays(day, 1);
  return (
    <AdminCard className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-3">
      <div className="flex items-center gap-3">
        <Link href={href(addDays(day, -1))} aria-label="Día anterior" className={arrow} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>‹</Link>
        <div className="min-w-32 text-center">
          <p className="text-base font-bold" style={{ color: cmd.onSurface }}>{day === today ? "Hoy" : longDay(day)}</p>
          <p className="text-xs" style={{ color: cmd.outline }}>{day === today ? longDay(day) : day.split("-").reverse().join("/")}</p>
        </div>
        {day < today ? (
          <Link href={href(next)} aria-label="Día siguiente" className={arrow} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>›</Link>
        ) : (
          <span aria-hidden="true" className={arrow} style={{ border: `1.5px solid ${cmd.border}`, color: cmd.outline, opacity: 0.35 }}>›</span>
        )}
        {day !== today && (
          <Link href={href(today)} className="rounded-full px-3 py-1 text-xs font-bold" style={{ border: `1.5px solid ${cmd.primary}`, color: cmd.primary }}>Ir a hoy</Link>
        )}
      </div>
      <div className={`${SCROLL_ROW} items-center max-md:w-full`} role="group" aria-label="Días que muestran los gráficos">
        <span className="flex-none text-xs" style={{ color: cmd.outline }}>Gráficos:</span>
        {WINDOWS.map((n) => (
          <Link
            key={n}
            href={href(day, n)}
            aria-current={n === windowDays ? "true" : undefined}
            className="flex-none whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold"
            style={n === windowDays ? { backgroundColor: cmd.primaryContainer, color: cmd.onPrimaryContainer } : { border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}
          >
            {n} días
          </Link>
        ))}
      </div>
    </AdminCard>
  );
}

/** Barras horizontales con número: de dónde llegó la gente (primer contacto, por la cookie de atribución). */
function OriginSlide({ title, groups }: { title: string; groups: { name: string; items: { label: string; count: number }[] }[] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold" style={{ color: cmd.onSurface }}>{title}</h3>
      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((g) => {
          const total = g.items.reduce((a, b) => a + b.count, 0);
          const max = Math.max(1, ...g.items.map((i) => i.count));
          return (
            <div key={g.name} className="space-y-2">
              <p className="text-xs font-bold" style={{ color: cmd.outline }}>{g.name} · {fmtNumber(total)}</p>
              {g.items.length === 0 ? (
                <p className="text-sm" style={{ color: cmd.outline }}>Sin registros en el período.</p>
              ) : (
                g.items.map((i) => (
                  <div key={i.label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span style={{ color: cmd.onSurface }}>{i.label}</span>
                      <span className="tabular-nums"><b style={{ color: cmd.onSurface }}>{fmtNumber(i.count)}</b> <span className="text-xs" style={{ color: cmd.outline }}>{Math.round((i.count / total) * 100)} %</span></span>
                    </div>
                    <div className="h-2.5 rounded-full" style={{ backgroundColor: cmd.surfaceContainer }} aria-hidden="true">
                      <div className="h-2.5 rounded-full" style={{ width: `${Math.max(2, Math.round((i.count / max) * 100))}%`, backgroundColor: cmd.primary }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
      <p className="text-xs" style={{ color: cmd.outline }}>«Anuncio de Meta» se detecta por fbclid o utm de pago; «Instagram» solo si el link de la bio/DM lleva ?utm_source=instagram. Sin parámetros cuenta como directo u orgánico.</p>
    </div>
  );
}

/** Resumen (DR83/DR96): tarjetas del día elegido, gráficos de a uno, canal de estudiantes, embudos y últimos registros. Sin pruebas. */
export function Overview({ today, day, windowDays, counters, visitTotals, students, families, residences }: Props) {
  const toDay = (iso: string) => dayInBuenosAires(new Date(iso));
  const days = lastDays(day, windowDays);
  const setRange = new Set(days);
  const daySet = new Set([day]);
  const nowMs = Date.now();

  const realStudents = students.filter((s) => !s.is_test);
  const realFamilies = families.filter((f) => !f.is_test);
  const realResidences = residences.filter((r) => !r.is_test && r.status !== "discarded");
  const onDay = (iso: string) => toDay(iso) === day;

  const uv = (key: string) => sumCounter(counters, "uv", { key, days: setRange });
  const sessions = sumCounter(counters, "visit", { days: setRange });
  const visitsOnDay = sumCounter(counters, "visit", { days: daySet });
  const visitsTotal = sumCounter(visitTotals, "visit");

  const studentsInRange = realStudents.filter((s) => setRange.has(toDay(s.created_at)));
  const familiesInRange = realFamilies.filter((f) => setRange.has(toDay(f.created_at)));
  const residencesInRange = realResidences.filter((r) => setRange.has(toDay(r.created_at)));

  const direct = (s: StudentRow) => !s.invited_by_user_id;
  const visitsPerDay = days.map((d) => sumCounter(counters, "visit", { days: new Set([d]) }));
  const directPerDay = countByDay(studentsInRange.filter(direct).map((s) => s.created_at), days, toDay);
  const invitedPerDay = countByDay(studentsInRange.filter((s) => !direct(s)).map((s) => s.created_at), days, toDay);
  const familyAccepted = (f: FamilyRow) => Boolean(f.invite_redeemed_at);
  const famAcceptedPerDay = countByDay(familiesInRange.filter(familyAccepted).map((f) => f.created_at), days, toDay);
  const famPendingPerDay = countByDay(familiesInRange.filter((f) => !familyAccepted(f)).map((f) => f.created_at), days, toDay);
  const residencesPerDay = countByDay(residencesInRange.map((r) => r.created_at), days, toDay);

  const studentsDirect = realStudents.filter(direct).length;
  const studentsInvited = realStudents.length - studentsDirect;
  const pendingInvites = realFamilies.filter((f) => !familyAccepted(f) && f.invite_expires_at && new Date(f.invite_expires_at).getTime() > nowMs).length;
  const expiredInvites = realFamilies.filter((f) => !familyAccepted(f) && (!f.invite_expires_at || new Date(f.invite_expires_at).getTime() <= nowMs) && f.invitee_email).length;
  const linkedAll = realFamilies.filter(familyAccepted).length;

  const origins = (rows: { attribution: Parameters<typeof originLabel>[0] }[]) => tally(rows.map((r) => originLabel(r.attribution)));

  const recent = [
    ...realStudents.map((s) => ({ at: s.created_at, kind: "Estudiante", who: s.first_name ?? s.email ?? "—", extra: s.registration_number ? `N.º ${s.registration_number}` : "", href: "?tab=estudiantes" })),
    ...realFamilies.map((f) => ({ at: f.created_at, kind: "Familiar", who: f.email ?? "—", extra: f.invitee_email ? `invitó a ${f.invitee_email}` : "", href: "?tab=familiares" })),
    ...realResidences.map((r) => ({ at: r.created_at, kind: "Residencia", who: r.residence_name, extra: r.contact_name, href: "?tab=residencias" })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  const dayLabel = day === today ? "hoy" : longDay(day);
  const slideProps = { days, selected: day };

  return (
    <div className="space-y-6">
      <DayNav today={today} day={day} windowDays={windowDays} />

      <StatList>
        <Stat label={`Visitas · ${dayLabel}`} value={visitsOnDay} hint={`${fmtNumber(visitsTotal)} en total`} />
        <Stat label={`Estudiantes · ${dayLabel}`} value={realStudents.filter((s) => onDay(s.created_at)).length} hint={`${fmtNumber(realStudents.length)} en total · ${realStudents.filter(profileComplete).length} con perfil`} />
        <Stat label={`Familiares · ${dayLabel}`} value={realFamilies.filter((f) => onDay(f.created_at)).length} hint={`${fmtNumber(realFamilies.length)} en total · ${linkedAll} aceptaron`} />
        <Stat label={`Residencias · ${dayLabel}`} value={realResidences.filter((r) => onDay(r.created_at)).length} hint={`${fmtNumber(realResidences.length)} en total`} />
      </StatList>

      <Section title={`Últimos ${windowDays} días hasta ${day === today ? "hoy" : longDay(day)}`}>
        <AdminCard className="p-4">
          <ChartCarousel titles={["Visitas", "Estudiantes", "Familiares", "Residencias", "Origen"]}>
            <ChartSlide title="Visitas por día (sesiones)" kind="area" series={[{ name: "Sesiones", color: cmd.primary, values: visitsPerDay }]} {...slideProps} />
            <ChartSlide
              title="Estudiantes registrados por día"
              kind="bars"
              series={[
                { name: "Directo", color: cmd.primary, values: directPerDay },
                { name: "Por invitación de un familiar", color: cmd.violet, values: invitedPerDay },
              ]}
              {...slideProps}
            />
            <ChartSlide
              title="Familiares registrados por día"
              kind="bars"
              series={[
                { name: "Invitación aceptada", color: cmd.primary, values: famAcceptedPerDay },
                { name: "Invitación pendiente", color: cmd.amber, values: famPendingPerDay },
              ]}
              {...slideProps}
            />
            <ChartSlide title="Residencias por día" kind="bars" series={[{ name: "Residencias", color: cmd.primary, values: residencesPerDay }]} {...slideProps} />
            <OriginSlide
              title="Origen de los registros del período"
              groups={[
                { name: "Estudiantes", items: origins(studentsInRange) },
                { name: "Familiares", items: origins(familiesInRange) },
              ]}
            />
          </ChartCarousel>
        </AdminCard>
      </Section>

      <Section title="Estudiantes: cómo llegaron" aside={<span className="text-xs" style={{ color: cmd.outline }}>Acumulado, sin pruebas.</span>}>
        <StatList>
          <Stat label="Se registraron directo" value={studentsDirect} hint={realStudents.length ? `${Math.round((studentsDirect / realStudents.length) * 100)} % del total` : undefined} />
          <Stat label="Por invitación de un familiar" value={studentsInvited} hint={realStudents.length ? `${Math.round((studentsInvited / realStudents.length) * 100)} % del total` : undefined} />
          <Stat label="Invitaciones pendientes" value={pendingInvites} tone={pendingInvites > 0 ? "amber" : undefined} hint="Vigentes, sin aceptar" />
          <Stat label="Invitaciones vencidas" value={expiredInvites} tone={expiredInvites > 0 ? "rose" : undefined} hint="Sin aceptar; se pueden recordar en Familiares" />
        </StatList>
      </Section>

      <Section title={`Embudo de los últimos ${windowDays} días`} aside={<span className="text-xs" style={{ color: cmd.outline }}>Sesiones por pestaña. El % compara con el paso anterior.</span>}>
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
              { label: "El hijo/a aceptó la invitación", value: familiesInRange.filter(familyAccepted).length },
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
