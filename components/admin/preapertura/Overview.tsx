import Link from "next/link";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { cmd } from "@/components/admin/ui/tokens";
import type { FamilyRow, ResidenceRow, StudentRow } from "@/lib/admin/preapertura/data";
import { countByDay, profileComplete, stepRate, sumCounter, type CounterRow } from "@/lib/admin/preapertura/summary";
import { dayInBuenosAires } from "@/lib/ops/sanitize";
import { DailyBars, Empty, Section, Stat, fmtDateTime, fmtNumber } from "@/components/admin/preapertura/parts";

type Props = {
  today: string;
  days30: string[];
  counters: CounterRow[];
  visitTotals: CounterRow[];
  students: StudentRow[];
  families: FamilyRow[];
  residences: ResidenceRow[];
};

function Funnel({ title, steps }: { title: string; steps: { label: string; value: number }[] }) {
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
    </AdminCard>
  );
}

/** Resumen (DR83): contadores, registros por día, embudos y últimos registros. Sin pruebas. */
export function Overview({ today, days30, counters, visitTotals, students, families, residences }: Props) {
  const toDay = (iso: string) => dayInBuenosAires(new Date(iso));
  const set7 = new Set(days30.slice(-7));
  const set30 = new Set(days30);
  const todaySet = new Set([today]);

  const realStudents = students.filter((s) => !s.is_test);
  const realFamilies = families.filter((f) => !f.is_test);
  const realResidences = residences.filter((r) => !r.is_test && r.status !== "discarded");
  const isToday = (iso: string) => toDay(iso) === today;
  const linked = realFamilies.filter((f) => f.invite_redeemed_at).length;

  const visits = (days?: Set<string>) => sumCounter(days ? counters : visitTotals, "visit", days ? { days } : {});
  const uv = (key: string) => sumCounter(counters, "uv", { key, days: set30 });

  const studentsIn30 = realStudents.filter((s) => set30.has(toDay(s.created_at)));
  const familiesIn30 = realFamilies.filter((f) => set30.has(toDay(f.created_at)));
  const residencesIn30 = realResidences.filter((r) => set30.has(toDay(r.created_at)));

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

      <Section title="Últimos 30 días">
        <AdminCard className="grid gap-6 p-4 md:grid-cols-2">
          <DailyBars label="Visitas" days={days30} values={days30.map((d) => sumCounter(counters, "visit", { days: new Set([d]) }))} />
          <DailyBars label="Estudiantes" days={days30} values={countByDay(studentsIn30.map((s) => s.created_at), days30, toDay)} />
          <DailyBars label="Familiares" days={days30} values={countByDay(familiesIn30.map((f) => f.created_at), days30, toDay)} />
          <DailyBars label="Residencias" days={days30} values={countByDay(residencesIn30.map((r) => r.created_at), days30, toDay)} />
        </AdminCard>
      </Section>

      <Section title="Embudo de los últimos 30 días" aside={<span className="text-xs" style={{ color: cmd.outline }}>Visitantes únicos por pestaña. El % compara con el paso anterior.</span>}>
        <div className="grid gap-3 md:grid-cols-3">
          <Funnel
            title="Estudiantes"
            steps={[
              { label: "Entraron a la portada", value: uv("/") },
              { label: "Abrieron el registro", value: uv("/preregistro") },
              { label: "Crearon la cuenta", value: studentsIn30.length },
              { label: "Completaron el perfil", value: studentsIn30.filter(profileComplete).length },
            ]}
          />
          <Funnel
            title="Familiares"
            steps={[
              { label: "Abrieron el registro familiar", value: uv("/preregistro/familiar") },
              { label: "Crearon la cuenta e invitaron", value: familiesIn30.length },
              { label: "El hijo/a aceptó la invitación", value: familiesIn30.filter((f) => f.invite_redeemed_at).length },
            ]}
          />
          <Funnel
            title="Residencias"
            steps={[
              { label: "Vieron «Fundadoras»", value: uv("/fundadoras") },
              { label: "Abrieron el formulario", value: uv("/fundadoras/datos") },
              { label: "Enviaron la solicitud", value: residencesIn30.length },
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
