import Link from "next/link";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { cmd } from "@/components/admin/ui/tokens";
import { SCROLL_ROW } from "@/components/admin/ui/AdminFilterLinks";
import { ActionForm } from "@/app/admin/solicitudes-alta/ActionForm";
import { resolveEventAction } from "@/app/admin/preapertura/actions";
import { CopyForClaude } from "@/components/admin/preapertura/CopyForClaude";
import { BarRow, Empty, Section, Stat, StatList, Table, Td, fmtDateTime, fmtNumber } from "@/components/admin/preapertura/parts";
import { EVENTS_PAGE, type Health, type OpsEventRow } from "@/lib/admin/preapertura/data";
import { claudeReport, failLabel, failureTally, flowLabel, sumCounter, type CounterRow, type Demand, type Tally } from "@/lib/admin/preapertura/summary";

/** Cupo diario del plan gratis de Resend (runbook §G). */
export const RESEND_DAILY_CAP = 100;

function Ranking({ title, items, total }: { title: string; items: Tally[]; total: number }) {
  const max = items[0]?.count ?? 0;
  return (
    <AdminCard className="space-y-3 p-4">
      <h3 className="text-sm font-bold" style={{ color: cmd.onSurface }}>{title}</h3>
      {items.length === 0 ? (
        <Empty>Sin datos todavía.</Empty>
      ) : (
        <ul className="space-y-2">
          {items.map((t) => (
            <BarRow key={t.label} label={t.label} value={t.count} max={max} suffix={total > 0 ? `${Math.round((t.count / total) * 100)} %` : undefined} />
          ))}
        </ul>
      )}
    </AdminCard>
  );
}

/** Mapa de demanda (DR83): qué buscan los estudiantes registrados. Argumento para las residencias fundadoras. */
export function DemandView({ demand }: { demand: Demand }) {
  const n = demand.withProfile;
  return (
    <div className="space-y-4">
      <StatList>
        <Stat label="Estudiantes" value={demand.total} hint="sin cuentas de prueba" />
        <Stat label="Con perfil completo" value={n} hint="base de los rankings" />
        <Stat label="Ya viven en una residencia" value={demand.inResidence} />
        <Stat label="Invitados por un familiar" value={demand.invitedByFamily} />
      </StatList>
      <div className="grid gap-3 md:grid-cols-2">
        <Ranking title="Universidades" items={demand.universities} total={n} />
        <Ranking title="Carreras" items={demand.careers} total={n} />
        <Ranking title="Mes de ingreso" items={demand.entries} total={n} />
        <Ranking title="Tipo de habitación" items={demand.rooms} total={n} />
        <Ranking title="Países" items={demand.countries} total={n} />
        <Ranking title="Provincias" items={demand.provinces} total={n} />
        <Ranking title="Hábitos" items={demand.habits} total={n} />
        <Ranking title="Intereses" items={demand.interests} total={n} />
      </div>
    </div>
  );
}

const KIND_LABEL: Record<string, string> = { failure: "Fallo del registro", server_error: "Error del servidor", client_error: "Error del navegador" };
const KIND_TONE: Record<string, "amber" | "rose" | "violet"> = { failure: "amber", server_error: "rose", client_error: "violet" };

/** Eventos (DR83 c, g): fallos agrupados de 7 días y lista con detalle, «Copiar para Claude» y «Resuelto». */
export function EventsView({
  events,
  total,
  page,
  kind,
  open,
  counters,
  days7,
}: {
  events: OpsEventRow[];
  total: number;
  page: number;
  kind: string | null;
  open: boolean;
  counters: CounterRow[];
  days7: Set<string>;
}) {
  const failures = failureTally(counters, days7);
  const ignoredMeta = sumCounter(counters, "ignored", { key: "meta_iab_postmessage", days: days7 });
  const submits = (flow: string) => sumCounter(counters, "submit", { key: flow, days: days7 });
  const pages = Math.max(1, Math.ceil(total / EVENTS_PAGE));
  const qs = (over: Record<string, string | null>) => {
    const p = new URLSearchParams({ tab: "eventos" });
    const next = { tipo: kind, todos: open ? null : "1", ...over };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    return `?${p.toString()}`;
  };
  const chip = (label: string, href: string, on: boolean) => (
    <Link key={label} href={href} aria-current={on ? "page" : undefined} className="inline-flex min-h-9 flex-none items-center whitespace-nowrap rounded-full px-3 text-xs font-bold" style={on ? { backgroundColor: cmd.onSurface, color: cmd.surface } : { border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>
      {label}
    </Link>
  );

  return (
    <div className="space-y-6">
      <Section title="Fallos de los últimos 7 días" aside={<span className="text-xs" style={{ color: cmd.outline }}>Incluye los que no dejan detalle (CAPTCHA, límites, validaciones).</span>}>
        {failures.length === 0 ? (
          <Empty>Sin fallos en 7 días.</Empty>
        ) : (
          <Table head={["Flujo", "Qué pasó", "Veces", "Envíos del flujo"]}>
            {failures.map((f) => (
              <tr key={`${f.flow}:${f.code}`}>
                <Td nowrap>{flowLabel(f.flow)}</Td>
                <Td>{failLabel(f.code)}</Td>
                <Td nowrap>
                  <b className="tabular-nums">{fmtNumber(f.count)}</b>
                </Td>
                <Td nowrap muted>{submits(f.flow) > 0 ? fmtNumber(submits(f.flow)) : "—"}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title="Eventos con detalle">
        {ignoredMeta > 0 && (
          <p className="text-xs" style={{ color: cmd.outline }}>
            Errores conocidos del navegador interno de Instagram/Facebook, contados aparte en 7 días: {fmtNumber(ignoredMeta)} (hasta 300 por día).
          </p>
        )}
        <nav aria-label="Filtrar eventos" className={SCROLL_ROW}>
          {chip("Sin resolver", qs({ todos: null, pagina: null }), open)}
          {chip("Todos", qs({ todos: "1", pagina: null }), !open)}
          <span className="mx-1" aria-hidden="true" />
          {chip("Cualquier tipo", qs({ tipo: null, pagina: null }), !kind)}
          {Object.entries(KIND_LABEL).map(([k, label]) => chip(label, qs({ tipo: k, pagina: null }), kind === k))}
        </nav>
        {events.length === 0 ? (
          <Empty>No hay eventos en este filtro.</Empty>
        ) : (
          <ul className="space-y-2">
            {events.map((e) => (
              <li key={e.id}>
                <AdminCard className="p-0">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
                      <span className="w-28 shrink-0 text-xs tabular-nums" style={{ color: cmd.outline }}>{fmtDateTime(e.created_at)}</span>
                      <AdminBadge tone={KIND_TONE[e.kind] ?? "neutral"}>{KIND_LABEL[e.kind] ?? e.kind}</AdminBadge>
                      <span className="font-bold" style={{ color: cmd.onSurface }}>
                        {flowLabel(e.flow)} · {e.kind === "failure" ? failLabel(e.code) : e.code}
                      </span>
                      {e.route && <span className="text-xs" style={{ color: cmd.outline }}>{e.route}</span>}
                      {e.resolved_at && <AdminBadge tone="emerald">Resuelto</AdminBadge>}
                    </summary>
                    <div className="space-y-3 px-4 pb-4 text-xs" style={{ color: cmd.onSurface }}>
                      {e.message && <pre className="whitespace-pre-wrap break-all rounded-field p-3" style={{ backgroundColor: cmd.surfaceContainerLow }}>{e.message}</pre>}
                      <dl className="grid gap-1 sm:grid-cols-[8rem_1fr]">
                        {e.email_masked && (
                          <>
                            <dt style={{ color: cmd.outline }}>Email</dt>
                            <dd className="break-all">{e.email_masked}</dd>
                          </>
                        )}
                        {e.user_id && (
                          <>
                            <dt style={{ color: cmd.outline }}>Cuenta</dt>
                            <dd className="break-all">{e.user_id}</dd>
                          </>
                        )}
                        <dt style={{ color: cmd.outline }}>Commit</dt>
                        <dd className="break-all">{e.commit_sha ?? "—"}</dd>
                      </dl>
                      {e.detail && Object.keys(e.detail).length > 0 && (
                        <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-field p-3" style={{ backgroundColor: cmd.surfaceContainerLow }}>
                          {JSON.stringify(e.detail, null, 2)}
                        </pre>
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        <CopyForClaude text={claudeReport(e)} />
                        <ActionForm action={resolveEventAction}>
                          <input type="hidden" name="id" value={e.id} />
                          {e.resolved_at && <input type="hidden" name="reabrir" value="1" />}
                          <button type="submit" className="inline-flex min-h-9 cursor-pointer items-center rounded-full px-3 text-xs font-bold" style={{ border: `1.5px solid ${cmd.border}`, color: cmd.onSurface }}>
                            {e.resolved_at ? "Reabrir" : "Marcar resuelto"}
                          </button>
                        </ActionForm>
                      </div>
                    </div>
                  </details>
                </AdminCard>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav aria-label="Páginas" className="flex items-center gap-3 text-sm">
            {page > 1 ? <Link href={qs({ pagina: String(page - 1) })} className="font-bold" style={{ color: cmd.primary }}>Anterior</Link> : <span style={{ color: cmd.outline }}>Anterior</span>}
            <span className="tabular-nums" style={{ color: cmd.onSurfaceVariant }}>Página {page} de {pages}</span>
            {page < pages ? <Link href={qs({ pagina: String(page + 1) })} className="font-bold" style={{ color: cmd.primary }}>Siguiente</Link> : <span style={{ color: cmd.outline }}>Siguiente</span>}
          </nav>
        )}
      </Section>
    </div>
  );
}

/** Salud del sistema (DR83): mails contra el cupo de Resend, cron, errores y cuentas de prueba. */
export function HealthView({
  health,
  counters,
  today,
  days7,
  testCounts,
}: {
  health: Health;
  counters: CounterRow[];
  today: string;
  days7: Set<string>;
  testCounts: { registros: number; residencias: number };
}) {
  const todaySet = new Set([today]);
  const sentToday = sumCounter(counters, "email", { key: "sent", days: todaySet });
  const failedToday = sumCounter(counters, "email", { key: "failed", days: todaySet });
  const usedPct = Math.round(((sentToday + failedToday) / RESEND_DAILY_CAP) * 100);
  const cronAgeH = health.lastCronOk ? (Date.now() - new Date(health.lastCronOk).getTime()) / 3_600_000 : null;
  const cronLate = cronAgeH === null || cronAgeH > 2;
  const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";

  return (
    <div className="space-y-6">
      <StatList>
        <Stat label="Mails hoy" value={`${sentToday + failedToday} / ${RESEND_DAILY_CAP}`} hint={`${failedToday} fallidos · ${usedPct} % del cupo`} tone={usedPct >= 80 || failedToday > 0 ? "rose" : undefined} />
        <Stat
          label="Último cron OK"
          value={health.lastCronOk ? fmtDateTime(health.lastCronOk) : "Nunca"}
          hint={cronLate ? "Debería correr cada hora" : "Corre cada hora"}
          tone={cronLate ? "rose" : undefined}
        />
        <Stat label="Errores en 24 h" value={health.errors24h.server + health.errors24h.client} hint={`${health.errors24h.server} servidor · ${health.errors24h.client} navegador`} tone={health.errors24h.server > 0 ? "rose" : undefined} />
        <Stat label="Eventos sin resolver" value={health.openEvents} hint={`${health.errors24h.failures} fallos con detalle en 24 h`} tone={health.openEvents > 0 ? "amber" : undefined} />
      </StatList>

      <Section title="Mails de los últimos 7 días">
        <AdminCard className="space-y-2 p-4 text-sm" >
          <p style={{ color: cmd.onSurface }}>
            Enviados: <b className="tabular-nums">{fmtNumber(sumCounter(counters, "email", { key: "sent", days: days7 }))}</b> · Fallidos:{" "}
            <b className="tabular-nums">{fmtNumber(sumCounter(counters, "email", { key: "failed", days: days7 }))}</b>
          </p>
          <p className="text-xs" style={{ color: cmd.outline }}>
            Resend gratis permite {RESEND_DAILY_CAP} mails por día y 3.000 por mes. Si se llena, el alta familiar falla y se deshace. Cuenta por día de
            Argentina; Resend puede cortar el día en otro horario.
          </p>
        </AdminCard>
      </Section>

      <Section title="Cuentas de prueba">
        <AdminCard className="space-y-2 p-4 text-sm">
          <p style={{ color: cmd.onSurface }}>
            Marcadas: <b className="tabular-nums">{testCounts.registros}</b> registros de estudiantes o familiares y <b className="tabular-nums">{testCounts.residencias}</b> solicitudes de
            residencias.
          </p>
          <p className="text-xs" style={{ color: cmd.outline }}>
            Quedan fuera de los contadores. Marcalas desde cada lista con «Es prueba». Antes de pautar, borralas y reiniciá la numeración (runbook, Etapa 1).
          </p>
        </AdminCard>
      </Section>

      <Section title="Versión">
        <p className="text-sm" style={{ color: cmd.onSurfaceVariant }}>
          Commit desplegado: <code className="tabular-nums">{commit}</code>
          {health.lastCron?.code && health.lastCron.code !== "ok" && <span className="ml-2" style={{ color: cmd.rose }}>La última corrida del cron falló.</span>}
        </p>
      </Section>
    </div>
  );
}
