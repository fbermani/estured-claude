import { formatDate } from "@/lib/dates/format";
import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { ScrollTable } from "@/components/ui/ScrollTable";
import { cmd } from "@/components/admin/ui/tokens";
import { PauseResidenceControl } from "@/app/admin/residences/PauseResidenceControl";
import { OperationalAccessControl } from "@/app/admin/residences/OperationalAccessControl";
import { RESIDENCE_STATUS_BADGE } from "@/app/admin/residences/statusBadge";
import { getStaleAvailabilityByResidence } from "@/lib/residences/staleAvailability";
import { QualitySignalsCompact } from "@/components/admin/QualitySignals";
import { computeQualitySignals, isQualityAlert, type QualitySignals } from "@/lib/residences/qualitySignals";
import { requireAdmin } from "@/lib/auth/requireAdmin";

export const metadata: Metadata = { title: "Residencias" };
export const dynamic = "force-dynamic";

type ResidenceRow = {
  id: string;
  name: string;
  public_area: string | null;
  status: string;
  created_at: string;
  has_operational_management_access: boolean;
  pioneer_free_access_until: string | null;
};

export default async function AdminResidencesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string }>;
}) {
  await requireAdmin();
  const { q, filter } = await searchParams;
  const admin = getSupabaseAdmin();

  let query = admin
    ? admin
        .from("residences")
        .select("id, name, public_area, status, created_at, has_operational_management_access, pioneer_free_access_until")
        .order("created_at", { ascending: false })
        .limit(200)
    : null;
  if (query && q?.trim()) query = query.ilike("name", `%${q.trim()}%`);

  const { data, error } = query ? await query : { data: [], error: null };
  if (error) console.error("[admin/residences] query failed:", error);
  const allResidences = (data as unknown as ResidenceRow[]) ?? [];
  // H23: residencias con disponibilidad vencida (tipos ocultos o sin actualizar).
  const staleByResidence = admin ? await getStaleAvailabilityByResidence(admin) : new Map();
  const onlyStale = filter === "stale-availability";
  // DR80 (i): señales internas de los últimos 90 días. Si fallan, la lista abre igual.
  let signals: Map<string, QualitySignals> | null = null;
  if (admin) {
    try {
      signals = await computeQualitySignals(admin);
    } catch (signalsError) {
      console.error("[admin/residences] quality signals failed:", signalsError);
    }
  }
  // Sale del mapa de señales, no de la lista: no la recortan la búsqueda ni el límite de 200.
  const reviewIds = [...(signals ?? [])].filter(([, s]) => isQualityAlert(s)).map(([id]) => id);
  const reviewNames = new Map<string, string>();
  if (admin && reviewIds.length > 0) {
    const { data: named, error: namesError } = await admin.from("residences").select("id, name").in("id", reviewIds);
    if (namesError) console.error("[admin/residences] review names query failed:", namesError);
    for (const r of named ?? []) reviewNames.set(r.id as string, r.name as string);
  }
  const toReview = reviewIds
    .map((id) => ({ id, name: reviewNames.get(id) ?? "Residencia sin nombre disponible" }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));

  const residences = onlyStale ? allResidences.filter((r) => staleByResidence.has(r.id)) : allResidences;
  const activeCount = allResidences.filter((r) => r.status === "verified_active").length;
  const pausedCount = allResidences.filter((r) => r.status === "paused_by_admin").length;

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-[28px] font-bold tracking-tight" style={{ color: cmd.onSurface }}>
        Residencias
      </h1>
      <p className="text-sm" style={{ color: cmd.onSurfaceVariant }}>
        {activeCount} activa(s) de {allResidences.length} en total{pausedCount > 0 && ` · ${pausedCount} pausada(s) por admin`}.
        Desde acá se puede pausar o reactivar una residencia — las validaciones pendientes están en{" "}
        <Link href="/admin/verifications" className="font-bold underline" style={{ color: cmd.primary }}>
          Verificaciones
        </Link>
        .
      </p>

      {onlyStale && (
        <p className="mt-3 text-sm" style={{ color: cmd.onSurfaceVariant }}>
          Mostrando solo residencias con disponibilidad vencida.{" "}
          <Link href="/admin/residences" className="font-bold underline" style={{ color: cmd.primary }}>
            Ver todas
          </Link>
        </p>
      )}

      {admin && signals === null ? (
        <p role="alert" className="mt-3 rounded-field px-4 py-3 text-sm font-medium" style={{ backgroundColor: cmd.amberBg, color: cmd.amber }}>
          No pudimos calcular las señales de calidad. Recargá la página.
        </p>
      ) : (
        toReview.length > 0 && (
          <div className="mt-3 rounded-field px-4 py-2 text-sm" style={{ backgroundColor: cmd.amberBg, color: cmd.amber }}>
            <p className="py-1 font-bold tabular-nums">Para revisar: {toReview.length}</p>
            <ul className="flex flex-wrap gap-x-4">
              {toReview.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/residences/${r.id}`} className="inline-flex min-h-11 items-center font-medium underline">
                    {r.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      <form method="get" className="mt-4">
        <input
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Buscar por nombre…"
          className="w-full rounded-full px-4 py-2 text-sm sm:w-72"
          style={{ border: `1.5px solid ${cmd.border}`, backgroundColor: cmd.surface, color: cmd.onSurface }}
        />
      </form>

      <AdminCard className="mt-6 overflow-hidden">
        <ul className="divide-y md:hidden" style={{ borderColor: cmd.border }} aria-label="Residencias">
          {residences.map((r) => {
            const badge = RESIDENCE_STATUS_BADGE[r.status] ?? { label: r.status, tone: "neutral" as const };
            const canToggle = r.status === "verified_active" || r.status === "paused_by_admin";
            return (
              <li key={r.id} className="p-4 [&_button]:min-h-11 [&_button]:px-4">
                <Link
                  href={`/admin/residences/${r.id}`}
                  className="inline-flex min-h-11 items-center font-bold hover:underline"
                  style={{ color: cmd.primary }}
                >
                  {r.name}
                </Link>
                <p className="text-xs" style={{ color: cmd.outline }}>
                  {r.public_area ?? "—"} · Alta {formatDate(r.created_at)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>
                  {staleByResidence.has(r.id) && <AdminBadge tone="amber">Disponibilidad vencida</AdminBadge>}
                  <AdminBadge tone={r.has_operational_management_access ? "emerald" : "neutral"}>
                    {r.has_operational_management_access ? "Gestión con acceso" : "Gestión sin acceso"}
                  </AdminBadge>
                </div>
                {signals && (
                  <div className="mt-2">
                    <p className="text-xs font-bold" style={{ color: cmd.outline }}>
                      Señales · 90 días
                    </p>
                    <QualitySignalsCompact signals={signals.get(r.id)} />
                  </div>
                )}
                <div className="mt-3 flex flex-col items-stretch gap-2">
                  {canToggle && <PauseResidenceControl residenceId={r.id} isPaused={r.status === "paused_by_admin"} />}
                  <OperationalAccessControl
                    residenceId={r.id}
                    hasAccess={r.has_operational_management_access}
                    expiresUntil={r.pioneer_free_access_until}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="hidden md:block">
          <ScrollTable label="Residencias">
        <table className="w-full text-left text-sm">
          <thead style={{ backgroundColor: cmd.surfaceContainerLow, borderBottom: `1px solid ${cmd.border}` }}>
            <tr>
              {["Nombre", "Zona", "Alta", "Estado", "Señales · 90 días", "Gestión Operativa", ""].map((h) => (
                <th key={h} className="px-4 py-2.5 text-xs font-bold uppercase tracking-wide" style={{ color: cmd.outline }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {residences.map((r) => {
              const badge = RESIDENCE_STATUS_BADGE[r.status] ?? { label: r.status, tone: "neutral" as const };
              const canToggle = r.status === "verified_active" || r.status === "paused_by_admin";
              return (
                <tr key={r.id} style={{ borderBottom: `1px solid ${cmd.border}` }}>
                  <td className="px-4 py-2.5 font-medium" style={{ color: cmd.onSurface }}>
                    <Link href={`/admin/residences/${r.id}`} className="hover:underline" style={{ color: cmd.primary }}>
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5" style={{ color: cmd.onSurfaceVariant }}>
                    {r.public_area ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-xs" style={{ color: cmd.outline }}>
                    {formatDate(r.created_at)}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AdminBadge tone={badge.tone}>{badge.label}</AdminBadge>
                      {staleByResidence.has(r.id) && <AdminBadge tone="amber">Disponibilidad vencida</AdminBadge>}
                    </div>
                  </td>
                  <td className="px-4 py-2.5">
                    {signals ? <QualitySignalsCompact signals={signals.get(r.id)} /> : <span style={{ color: cmd.outline }}>—</span>}
                  </td>
                  <td className="px-4 py-2.5">
                    <AdminBadge tone={r.has_operational_management_access ? "emerald" : "neutral"}>
                      {r.has_operational_management_access ? "Con acceso" : "Sin acceso"}
                    </AdminBadge>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-col items-end gap-1.5">
                      {canToggle && <PauseResidenceControl residenceId={r.id} isPaused={r.status === "paused_by_admin"} />}
                      <OperationalAccessControl
                        residenceId={r.id}
                        hasAccess={r.has_operational_management_access}
                        expiresUntil={r.pioneer_free_access_until}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
          </ScrollTable>
        </div>
        {residences.length === 0 && (
          <p className="p-6 text-sm" style={{ color: cmd.outline }}>
            {q ? "Ninguna residencia coincide con esa búsqueda." : "Todavía no hay residencias registradas."}
          </p>
        )}
      </AdminCard>
    </div>
  );
}
