import { formatDateOnly } from "@/lib/dates/formatDateOnly";
import { formatDateTime } from "@/lib/dates/format";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth/session";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { formatUsd, formatArs, roundArs } from "@/lib/mock/exchange";
import { ExchangeRateNote } from "@/components/ui/ExchangeRateNote";
import { RespondOfferForm } from "@/app/students/renewals/[id]/RespondOfferForm";
import { RenewalFeePaymentForm } from "@/app/students/renewals/[id]/RenewalFeePaymentForm";
import { RenewalFeeMethods } from "@/app/students/renewals/[id]/RenewalFeeMethods";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { loadRenewalPaymentView } from "@/lib/renewals/loadRenewalPaymentView";

export const metadata: Metadata = { title: "Detalle de renovación" };
export const dynamic = "force-dynamic";

const ADJUSTMENT_LABEL: Record<string, string> = {
  monthly: "Mensual",
  quarterly: "Trimestral",
  semiannual: "Semestral",
  annual: "Anual",
  none: "Sin ajuste",
};

const STATUS_COPY: Record<string, { label: string; tone: "amber" | "sage" | "neutral" | "danger" }> = {
  draft: { label: "En preparación por la residencia", tone: "neutral" },
  sent: { label: "Pendiente de tu respuesta", tone: "amber" },
  viewed: { label: "Pendiente de tu respuesta", tone: "amber" },
  accepted_by_student: { label: "Aceptaste esta oferta", tone: "sage" },
  rejected_by_student: { label: "Rechazaste esta oferta", tone: "neutral" },
  expired: { label: "Oferta vencida", tone: "danger" },
  expired_no_student_payment: { label: "Renovación vencida — fee sin pagar", tone: "danger" },
  // Solo ofertas aceptadas antes de DR93 (e): terminan con el flujo anterior (la residencia confirma el pago).
  residence_payment_pending: { label: "Esperando confirmación de la residencia", tone: "amber" },
  estured_fee_pending: { label: "Pagá el fee EstuRed", tone: "amber" },
  confirmed: { label: "Renovación confirmada", tone: "sage" },
  receipt_issued: { label: "Renovación confirmada", tone: "sage" },
};

export default async function StudentRenewalOfferDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sessionUser = await getSessionUser();
  const supabase = await getSupabaseServer();
  if (!sessionUser || !supabase) notFound();

  const { data: offer, error } = await supabase
    .from("renewal_offers")
    .select(
      // Hints de FK explícitos: ambas son la misma trampa bidireccional
      // documentada en MEMORY.md §10/§17/§18/§22/§23 (novena y décima
      // aparición) — renewal_offers.estured_fee_payment_id ↔
      // estured_fee_payments.renewal_offer_id, y
      // renewal_offers.renewal_receipt_id ↔
      // renewal_receipts.renewal_offer_id. Sin el hint, PostgREST no
      // sabe qué FK usar y falla en silencio (PGRST201).
      "id, status, period_start_date, period_end_date, duration_months, monthly_price_usd, monthly_price_ars, enrollment_or_renewal_fee_usd, deposit_usd, adjustment_policy, estimated_estured_fee_ars, acceptance_deadline_at, residences (name, public_area), estured_fee_payments!renewal_offers_estured_fee_payment_id_fkey (status), renewal_receipts!renewal_offers_renewal_receipt_fk (verification_code)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("[students/renewals] offer query failed:", error);
  if (!offer) notFound();

  const residence = offer.residences as unknown as { name: string; public_area: string } | null;
  const feePayment = offer.estured_fee_payments as unknown as { status: string } | null;
  const receipt = offer.renewal_receipts as unknown as { verification_code: string } | null;
  const badge = STATUS_COPY[offer.status] ?? { label: offer.status, tone: "neutral" as const };
  const canRespond = offer.status === "sent" || offer.status === "viewed";
  const withinDeadline = new Date(offer.acceptance_deadline_at) > new Date();
  // DR93 (e): datos para pagar el fee EstuRed, solo con service role y tras comprobar en la base que es el estudiante de la oferta.
  const admin = offer.status === "estured_fee_pending" ? getSupabaseAdmin() : null;
  const paymentView = admin ? await loadRenewalPaymentView(admin, { userId: sessionUser.id, renewalOfferId: offer.id }) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Oferta de renovación</h1>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {residence?.name} · {residence?.public_area}
      </p>

      <Card className="mt-6 p-6">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-ink-faint">Nuevo período</dt>
            <dd className="font-medium text-ink">
              {formatDateOnly(offer.period_start_date)} → {formatDateOnly(offer.period_end_date)}
            </dd>
          </div>
          <div>
            <dt className="text-ink-faint">Duración</dt>
            <dd className="font-medium text-ink">{offer.duration_months} meses</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Tarifa mensual</dt>
            <dd className="font-medium text-ink">
              {formatUsd(Number(offer.monthly_price_usd))} (≈ {formatArs(roundArs(Number(offer.monthly_price_ars)))})
              <ExchangeRateNote variant="renewal" />
            </dd>
          </div>
          {offer.enrollment_or_renewal_fee_usd && (
            <div>
              <dt className="text-ink-faint">Matrícula / cargo de renovación</dt>
              <dd className="font-medium text-ink">{formatUsd(Number(offer.enrollment_or_renewal_fee_usd))}</dd>
            </div>
          )}
          {offer.deposit_usd && (
            <div>
              <dt className="text-ink-faint">Depósito</dt>
              <dd className="font-medium text-ink">{formatUsd(Number(offer.deposit_usd))}</dd>
            </div>
          )}
          <p className="col-span-2 text-xs text-ink-faint">
            La renta y la matrícula se pagan directo a la residencia, como venís haciendo. Por EstuRed solo se paga el fee.
          </p>
          <div>
            <dt className="text-ink-faint">Política de ajustes</dt>
            <dd className="font-medium text-ink">{ADJUSTMENT_LABEL[offer.adjustment_policy] ?? offer.adjustment_policy}</dd>
          </div>
          <div>
            <dt className="text-ink-faint">Fee EstuRed (misma lógica que tu reserva inicial)</dt>
            <dd className="font-medium text-ink">
              ≈ {formatArs(roundArs(Number(offer.estimated_estured_fee_ars)))}
              <ExchangeRateNote variant="renewal" />
            </dd>
          </div>
          {canRespond && (
            <div className="col-span-2">
              <dt className="text-ink-faint">Fecha límite para responder</dt>
              <dd className="font-medium text-ink">{formatDateTime(offer.acceptance_deadline_at)}</dd>
            </div>
          )}
        </dl>

        {canRespond && withinDeadline && <RespondOfferForm offerId={offer.id} />}
        {canRespond && !withinDeadline && (
          <p className="mt-4 rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-faint">
            El plazo para responder esta oferta venció.
          </p>
        )}

        {offer.status === "residence_payment_pending" && (
          <p className="mt-4 rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-faint">
            La residencia tiene que confirmar tu pago. Después sigue el fee de EstuRed.
          </p>
        )}

        {offer.status === "estured_fee_pending" && paymentView?.feeMethods && (
          <RenewalFeeMethods methods={paymentView.feeMethods} amountArs={offer.estimated_estured_fee_ars != null ? Number(offer.estimated_estured_fee_ars) : null} />
        )}

        {offer.status === "estured_fee_pending" && feePayment?.status === "pending_payment_method" && (
          <RenewalFeePaymentForm renewalOfferId={offer.id} />
        )}
        {offer.status === "estured_fee_pending" && feePayment?.status === "pending_manual_payment" && (
          <p className="mt-4 rounded-field bg-sand-100 px-4 py-3 text-sm text-ink-faint">
            Ya registraste un comprobante para este pago — está esperando validación de EstuRed. Te
            avisamos cuando se confirme.
          </p>
        )}

        {(offer.status === "confirmed" || offer.status === "receipt_issued") && (
          <div className="mt-4 rounded-field bg-mint px-4 py-3 text-sm text-forest-700">
            <p className="font-medium">Tu renovación quedó confirmada.</p>
            {receipt ? (
              <a
                href={`/verify/${receipt.verification_code}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block underline"
              >
                Ver Comprobante de Renovación Confirmada →
              </a>
            ) : (
              <p className="mt-1 text-xs text-ink-faint">
                Estamos generando tu comprobante — volvé a entrar en unos minutos si todavía no aparece acá.
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
