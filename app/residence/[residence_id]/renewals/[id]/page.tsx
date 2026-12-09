import { formatDateOnly } from "@/lib/dates/formatDateOnly";
import { formatDate, formatDateTime } from "@/lib/dates/format";
import { formatShortName } from "@/lib/format/shortName";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getResidenceMembership } from "@/lib/residences/access";
import { can } from "@/lib/residences/permissions";
import { PermissionGate } from "@/components/residences/PermissionGate";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatUsd, formatArs, roundArs } from "@/lib/mock/exchange";
import { ExchangeRateNote } from "@/components/ui/ExchangeRateNote";
import { CreateOfferForm } from "@/app/residence/[residence_id]/renewals/[id]/CreateOfferForm";
import { SendOfferButton } from "@/app/residence/[residence_id]/renewals/[id]/SendOfferButton";
import { MarkResidencePaymentReceivedForm } from "@/app/residence/[residence_id]/renewals/[id]/MarkResidencePaymentReceivedForm";
import { RESIDENCE_OFFER_STATUS_COPY } from "@/lib/renewals/statusCopy";
import { loadRenewalQuotes } from "@/lib/renewals/loadRenewalQuotes";

export const metadata: Metadata = { title: "Detalle de renovación" };
export const dynamic = "force-dynamic";

const ACTIVE_OFFER_STATUSES = new Set(["draft", "sent", "viewed"]);

export default async function ResidenceRenewalDetailPage({
  params,
}: {
  params: Promise<{ residence_id: string; id: string }>;
}) {
  const { residence_id: residenceId, id: reservationId } = await params;
  const sessionUser = await getSessionUser();
  if (!sessionUser) notFound();
  const admin = getSupabaseAdmin();
  if (!admin) notFound();

  const membership = await getResidenceMembership(admin, sessionUser.id, residenceId);
  if (!membership) notFound();
  // DR11: sin el permiso las acciones se ven deshabilitadas (solo presentación; el servidor valida cada acción).
  const canManage = can(membership, "renewals.manage");

  const { data: reservation } = await admin
    .from("reservations")
    .select(
      "id, status, start_date, initial_duration_months, snapshot_id, residence_id, student_profiles (first_name, last_initial), room_types (name)",
    )
    .eq("id", reservationId)
    .eq("residence_id", residenceId)
    .maybeSingle();
  if (!reservation) notFound();

  const { data: snapshot } = await admin
    .from("application_snapshots")
    .select("monthly_price_usd")
    .eq("id", reservation.snapshot_id)
    .single();

  const { data: request, error: requestError } = await admin
    .from("renewal_requests")
    .select("id, message, desired_duration_months, status, created_at")
    .eq("reservation_id", reservationId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (requestError) console.error("[residence/renewals] renewal_requests query failed:", requestError);

  const { data: offers, error: offersError } = await admin
    .from("renewal_offers")
    .select(
      "id, status, period_start_date, period_end_date, duration_months, monthly_price_usd, monthly_price_ars, enrollment_or_renewal_fee_usd, estimated_estured_fee_ars, acceptance_deadline_at, created_at",
    )
    .eq("reservation_id", reservationId)
    .order("created_at", { ascending: false });
  if (offersError) console.error("[residence/renewals] renewal_offers query failed:", offersError);

  // DR93 (d): «Ya pagué» del estudiante en las renovaciones que esperan el pago (sin datos de cobro: el staff no los ve).
  const pendingOfferIds = (offers ?? []).filter((o) => o.status === "residence_payment_pending").map((o) => o.id);
  const reportedAtByOffer = new Map<string, string>();
  if (pendingOfferIds.length > 0) {
    const { data: payments, error: paymentsError } = await admin
      .from("external_residence_payments")
      .select("renewal_offer_id, status, student_reported_paid_at")
      .in("renewal_offer_id", pendingOfferIds);
    if (paymentsError) console.error("[residence/renewals] payments query failed:", paymentsError.code, paymentsError.message);
    for (const p of (payments ?? []) as { renewal_offer_id: string; status: string; student_reported_paid_at: string | null }[]) {
      if (p.status === "student_reported_paid" && p.student_reported_paid_at) reportedAtByOffer.set(p.renewal_offer_id, p.student_reported_paid_at);
    }
  }
  // DR93 (b): matrícula sugerida (una por año de estadía, al 100 %). Misma fuente que valida `createRenewalOffer`.
  const quote = (await loadRenewalQuotes(admin, { reservationIds: [reservationId] })).get(reservationId) ?? null;

  const student = reservation.student_profiles as unknown as { first_name: string; last_initial: string } | null;
  const roomType = reservation.room_types as unknown as { name: string } | null;
  const latestOffer = offers?.[0] ?? null;
  const canCreateOffer = !latestOffer || !ACTIVE_OFFER_STATUSES.has(latestOffer.status);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-2xl font-bold text-ink">
        Renovación — {formatShortName(student?.first_name, student?.last_initial)}
      </h1>
      <p className="mt-1 text-sm text-ink-soft">
        {roomType?.name} · Ingreso original {formatDateOnly(reservation.start_date)} · {reservation.initial_duration_months} meses
      </p>

      {request && (
        <Card className="mt-6 p-5">
          <p className="text-sm font-semibold text-ink">Solicitud del estudiante</p>
          {request.desired_duration_months && (
            <p className="mt-1 text-sm text-ink-soft">Duración deseada: {request.desired_duration_months} meses</p>
          )}
          {request.message && <p className="mt-1 text-sm text-ink-soft">&ldquo;{request.message}&rdquo;</p>}
          <p className="mt-1 text-xs text-ink-faint">{formatDate(request.created_at)}</p>
        </Card>
      )}

      {offers && offers.length > 0 && (
        <div className="mt-6 space-y-3">
          {offers.map((o) => {
            const badge = RESIDENCE_OFFER_STATUS_COPY[o.status] ?? { label: o.status, tone: "neutral" as const };
            return (
              <Card key={o.id} className="p-5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-ink">
                    {formatDateOnly(o.period_start_date)} → {formatDateOnly(o.period_end_date)} ({o.duration_months} meses)
                  </p>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-ink-faint">Tarifa mensual</dt>
                    <dd className="font-medium text-ink">{formatUsd(Number(o.monthly_price_usd))}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-faint">Fee EstuRed estimado</dt>
                    <dd className="font-medium text-ink">
                      ≈ {formatArs(roundArs(Number(o.estimated_estured_fee_ars)))}
                      <ExchangeRateNote variant="renewal" />
                    </dd>
                  </div>
                  {["draft", "sent", "viewed"].includes(o.status) && (
                    <div>
                      <dt className="text-ink-faint">Fecha límite para responder</dt>
                      <dd className="font-medium text-ink">{formatDateTime(o.acceptance_deadline_at)}</dd>
                    </div>
                  )}
                </dl>
                {o.status === "draft" && (
                  <PermissionGate allowed={canManage} className="mt-4">
                    <SendOfferButton offerId={o.id} residenceId={residenceId} reservationId={reservationId} />
                  </PermissionGate>
                )}
                {o.status === "residence_payment_pending" && reportedAtByOffer.has(o.id) && (
                  <p className="mt-4 rounded-field bg-warning-bg px-4 py-3 text-sm text-warning-fg">
                    El estudiante avisó que pagó el {formatDateTime(reportedAtByOffer.get(o.id) as string)}. Revisá si lo recibiste y confirmalo.
                  </p>
                )}
                {o.status === "residence_payment_pending" && (
                  <PermissionGate allowed={canManage} className="mt-4">
                    <MarkResidencePaymentReceivedForm
                      offerId={o.id}
                      residenceId={residenceId}
                      reservationId={reservationId}
                    />
                  </PermissionGate>
                )}
                {o.status === "estured_fee_pending" && (
                  <p className="mt-4 rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-faint">
                    Esperando que el estudiante pague el fee EstuRed. Se confirma automáticamente cuando
                    EstuRed lo valide.
                  </p>
                )}
                {(o.status === "confirmed" || o.status === "receipt_issued") && (
                  <p className="mt-4 rounded-field bg-mint px-4 py-3 text-sm text-forest-700">
                    Renovación confirmada — comprobante emitido para el estudiante.
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {canCreateOffer && snapshot && (
        <PermissionGate allowed={canManage} className="mt-6">
          <CreateOfferForm
            reservationId={reservationId}
            residenceId={residenceId}
            renewalRequestId={request?.status === "created_by_student" || request?.status === "notified_to_residence" ? request.id : null}
            currentMonthlyPriceUsd={Number(snapshot.monthly_price_usd)}
            currentDurationMonths={reservation.initial_duration_months}
            enrollmentPerYearUsd={quote?.enrollmentUsd ?? null}
            previousMonths={quote?.previousMonths ?? null}
          />
        </PermissionGate>
      )}
    </div>
  );
}
