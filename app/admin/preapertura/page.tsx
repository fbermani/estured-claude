import type { Metadata } from "next";
import { requireSuperadmin } from "@/lib/auth/requireAdmin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AdminFilterLinks } from "@/components/admin/ui/AdminFilterLinks";
import { cmd } from "@/components/admin/ui/tokens";
import { Overview } from "@/components/admin/preapertura/Overview";
import { FamiliesList, ResidencesList, StudentsList } from "@/components/admin/preapertura/Lists";
import { DemandView, EventsView, HealthView } from "@/components/admin/preapertura/Insights";
import { loadCounters, loadEvents, loadFamilies, loadHealth, loadResidences, loadStudents, loadVisitTotals } from "@/lib/admin/preapertura/data";
import { WhatsAppView } from "@/components/admin/preapertura/WhatsAppView";
import { pendingFamilyNudges, pendingProfileNudges } from "@/lib/preapertura/nudges";
import { CareerReview } from "@/components/admin/preapertura/CareerReview";
import { careerList, pendingCareers } from "@/lib/preapertura/careers";
import { loadCareerReviews } from "@/lib/preapertura/careersData";
import { buildDemand, lastDays } from "@/lib/admin/preapertura/summary";
import { dayInBuenosAires } from "@/lib/ops/sanitize";

export const metadata: Metadata = { title: "Preapertura" };
export const dynamic = "force-dynamic";

const TABS = [
  { key: "resumen", label: "Resumen" },
  { key: "estudiantes", label: "Estudiantes" },
  { key: "familiares", label: "Familiares" },
  { key: "residencias", label: "Residencias" },
  { key: "demanda", label: "Demanda" },
  { key: "eventos", label: "Eventos" },
  { key: "salud", label: "Salud" },
  { key: "whatsapp", label: "WhatsApp" },
] as const;
type Tab = (typeof TABS)[number]["key"];

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/**
 * Panel de preapertura del superadmin (DR83): visitas, embudo, registros de estudiantes, familiares y residencias, demanda, eventos
 * fallidos y salud del sistema. Solo superadmin con MFA (`requireSuperadmin`). Lee todo con service role.
 */
export default async function AdminPreaperturaPage({ searchParams }: { searchParams: SearchParams }) {
  await requireSuperadmin();
  const params = await searchParams;
  const tabParam = one(params.tab);
  const tab: Tab = TABS.some((t) => t.key === tabParam) ? (tabParam as Tab) : "resumen";
  const page = Math.max(1, Number.parseInt(one(params.pagina) ?? "1", 10) || 1);
  const showTests = one(params.pruebas) === "1";

  const admin = getSupabaseAdmin();
  if (!admin) return <p className="p-6 text-sm">No disponible en este momento.</p>;

  const today = dayInBuenosAires();
  const days7 = new Set(lastDays(today, 7));
  const dayParam = one(params.dia);
  const day = dayParam && /^\d{4}-\d{2}-\d{2}$/.test(dayParam) && !Number.isNaN(new Date(`${dayParam}T12:00:00Z`).getTime()) && dayParam <= today ? dayParam : today;
  const windowParam = Number.parseInt(one(params.dias) ?? "", 10);
  const windowDays = [7, 14, 30, 90].includes(windowParam) ? windowParam : 30;
  // Salud y eventos miran siempre los últimos 7 días; el resumen mira el rango elegido.
  const week = lastDays(today, 7)[0]!;
  const rangeFrom = lastDays(day, windowDays)[0]!;
  const counterFrom = tab === "resumen" && rangeFrom < week ? rangeFrom : week;

  const needsStudents = ["resumen", "estudiantes", "demanda", "salud"].includes(tab);
  const needsFamilies = ["resumen", "familiares", "salud"].includes(tab);
  const needsResidences = ["resumen", "residencias", "salud"].includes(tab);
  const needsCounters = ["resumen", "eventos", "salud"].includes(tab);

  const [students, families, residences, counters, visitTotals] = await Promise.all([
    needsStudents ? loadStudents(admin) : null,
    needsFamilies ? loadFamilies(admin) : null,
    needsResidences ? loadResidences(admin) : null,
    needsCounters ? loadCounters(admin, counterFrom) : null,
    tab === "resumen" ? loadVisitTotals(admin) : null,
  ]);
  const loadError = Boolean(students?.error || families?.error || residences?.error || counters?.error);

  const header = (
    <div className="space-y-1">
      <h1 className="text-lg font-bold" style={{ color: cmd.onSurface }}>Preapertura</h1>
      <p className="text-xs" style={{ color: cmd.outline }}>
        Visitas, registros y fallos de estured.com. Hora de Argentina. Las cuentas marcadas como prueba no suman.
      </p>
    </div>
  );

  let body: React.ReactNode = null;
  if (tab === "resumen") {
    body = (
      <Overview
        today={today}
        day={day}
        windowDays={windowDays}
        counters={counters?.rows ?? []}
        visitTotals={visitTotals?.rows ?? []}
        students={students?.rows ?? []}
        families={families?.rows ?? []}
        residences={residences?.rows ?? []}
      />
    );
  } else if (tab === "estudiantes") {
    const [reviews, profileNudges] = await Promise.all([loadCareerReviews(admin), pendingProfileNudges(admin)]);
    const rows = students?.rows ?? [];
    body = (
      <div className="space-y-4">
        <CareerReview pending={pendingCareers(rows.map((r) => r.career), reviews)} careers={careerList(reviews)} />
        <StudentsList rows={rows} page={page} showTests={showTests} nudgeCount={profileNudges?.length ?? null} />
      </div>
    );
  } else if (tab === "familiares") {
    const familyNudges = await pendingFamilyNudges(admin);
    body = <FamiliesList rows={families?.rows ?? []} page={page} showTests={showTests} nudgeCount={familyNudges?.length ?? null} />;
  } else if (tab === "residencias") {
    body = <ResidencesList rows={residences?.rows ?? []} page={page} showTests={showTests} />;
  } else if (tab === "demanda") {
    body = <DemandView demand={buildDemand(students?.rows ?? [])} />;
  } else if (tab === "eventos") {
    const kind = one(params.tipo);
    const open = one(params.todos) !== "1";
    const safeKind = kind && ["failure", "server_error", "client_error"].includes(kind) ? kind : null;
    const events = await loadEvents(admin, { kind: safeKind, open, page });
    body = <EventsView events={events.rows} total={events.total} page={page} kind={safeKind} open={open} counters={counters?.rows ?? []} days7={days7} />;
  } else if (tab === "whatsapp") {
    body = <WhatsAppView admin={admin} />;
  } else {
    const health = await loadHealth(admin);
    const testCounts = {
      registros: (students?.rows ?? []).filter((r) => r.is_test).length + (families?.rows ?? []).filter((r) => r.is_test).length,
      residencias: (residences?.rows ?? []).filter((r) => r.is_test).length,
    };
    body = <HealthView health={health} counters={counters?.rows ?? []} today={today} days7={days7} testCounts={testCounts} />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
      {header}
      <AdminFilterLinks
        label="Secciones del panel"
        items={TABS.map((t) => ({ key: t.key, label: t.label, href: t.key === "resumen" ? "/admin/preapertura" : `/admin/preapertura?tab=${t.key}`, on: t.key === tab }))}
      />
      {loadError && (
        <p role="alert" className="rounded-field p-3 text-sm" style={{ backgroundColor: cmd.roseBg, color: cmd.rose }}>
          No pudimos leer una parte de los datos. Si recién se publicó el panel, falta aplicar la migración 0113 en esta base.
        </p>
      )}
      {students?.truncated && (
        <p className="text-xs" style={{ color: cmd.amber }}>Se muestran los últimos 5.000 estudiantes. El CSV también tiene ese tope.</p>
      )}
      {body}
    </div>
  );
}
