"use client";

import { ivaConditionLabel, paymentChannelLabel } from "@/lib/format/payerLabels";
import { formatDateOnly } from "@/lib/dates/formatDateOnly";
import { formatShortName } from "@/lib/format/shortName";
import { useActionState } from "react";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminButton } from "@/components/admin/ui/AdminButton";
import { DocumentAccessButton } from "@/components/admin/ui/DocumentAccessButton";
import { cmd } from "@/components/admin/ui/tokens";
import { QuickApproveButton } from "@/app/admin/payments/QuickApproveButton";
import { expectedAmountFor } from "@/lib/payments/evaluateManualFeePayment";
import { formatArs, formatUsd } from "@/lib/mock/exchange";
import { FEE_RECEIPT_REASON } from "@/lib/payments/feeAdminLimits";
import { markRenewalFeePaidManually, type MarkFeePaidState } from "@/app/admin/payments/actions";
import { Input, Select } from "@/components/ui/Input";

interface RenewalFeePayment {
  id: string;
  status: string;
  fee_amount_ars: number;
  fee_base_usd: number;
  fee_base_ars: number;
  fee_amount_usd: number | null;
  chosen_method: string | null;
  payment_currency: string | null;
  payment_channel: string | null;
  payer_billing_name: string | null;
  payer_billing_cuit: string | null;
  payer_iva_condition: string;
  renewal_offers: {
    residences: { name: string } | null;
    student_profiles: { first_name: string; last_initial: string } | null;
    period_start_date: string;
    period_end_date: string;
    duration_months: number;
  } | null;
}

const initialState: MarkFeePaidState = { status: "idle" };

export function RenewalPaymentDetail({
  feePayment,
  proofFileId,
}: {
  feePayment: RenewalFeePayment;
  proofFileId: string | null;
}) {
  const action = markRenewalFeePaidManually.bind(null, feePayment.id);
  const [state, formAction] = useActionState(action, initialState);
  const offer = feePayment.renewal_offers;

  // Misma regla de moneda que el servidor (quickApproveFees).
  const usd =
    feePayment.chosen_method && feePayment.payment_currency === "USD"
      ? expectedAmountFor("USD", {
          feeAmountArs: Number(feePayment.fee_amount_ars),
          feeAmountUsd: feePayment.fee_amount_usd === null ? null : Number(feePayment.fee_amount_usd),
          feeBaseUsd: Number(feePayment.fee_base_usd),
          feeBaseArs: Number(feePayment.fee_base_ars),
        })
      : null;
  const quickLabel = usd !== null ? formatUsd(usd) : formatArs(Number(feePayment.fee_amount_ars));

  return (
    <form action={formAction} className="max-w-2xl space-y-6">
      <AdminCard className="p-6">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold" style={{ color: cmd.onSurface }}>
            {formatShortName(offer?.student_profiles?.first_name, offer?.student_profiles?.last_initial)} — {offer?.residences?.name}
          </h2>
          <span
            className="rounded-field px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide"
            style={{ backgroundColor: cmd.violetBg, color: cmd.violet }}
          >
            Renovación
          </span>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Nuevo período</dt>
            <dd style={{ color: cmd.onSurface }}>
              {formatDateOnly(offer?.period_start_date)} → {formatDateOnly(offer?.period_end_date)} ({offer?.duration_months} meses)
            </dd>
          </div>
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Fee base (USD)</dt>
            <dd style={{ color: cmd.onSurface }}>USD {feePayment.fee_base_usd}</dd>
          </div>
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Fee a cobrar</dt>
            <dd className="font-bold" style={{ color: cmd.onSurface }}>
              ARS {Number(feePayment.fee_amount_ars).toLocaleString("es-AR")}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Medio informado</dt>
            <dd style={{ color: cmd.onSurface }}>{paymentChannelLabel(feePayment.payment_channel)}</dd>
          </div>
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Facturar a</dt>
            <dd style={{ color: cmd.onSurface }}>
              {feePayment.payer_billing_name ?? "—"}{" "}
              {feePayment.payer_billing_cuit ? `(${feePayment.payer_billing_cuit})` : ""}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt style={{ color: cmd.outline }}>Condición IVA</dt>
            <dd style={{ color: cmd.onSurface }}>{ivaConditionLabel(feePayment.payer_iva_condition)}</dd>
          </div>
        </dl>
        {proofFileId ? (
          <div className="mt-4">
            <DocumentAccessButton fileId={proofFileId} label="Ver comprobante ↗" quickReason={FEE_RECEIPT_REASON} />
          </div>
        ) : (
          <p className="mt-4 text-sm" style={{ color: cmd.outline }}>
            El estudiante todavía no subió comprobante.
          </p>
        )}
      </AdminCard>

      {proofFileId && feePayment.status === "pending_manual_payment" && (
        <AdminCard className="p-6">
          <QuickApproveButton
            feePaymentId={feePayment.id}
            receiptFileId={proofFileId}
            amountLabel={quickLabel}
          />
        </AdminCard>
      )}

      {feePayment.status === "paid" ? (
        <AdminCard className="p-6">
          <p role="status" className="text-sm font-medium" style={{ color: cmd.emerald }}>
            Pago aprobado.
          </p>
        </AdminCard>
      ) : (
      <AdminCard className="p-6">
        <Select label="Moneda del pago recibido" name="payment_currency" defaultValue={usd !== null ? "USD" : "ARS"}>
          <option value="ARS">ARS</option>
          <option value="USD">USD</option>
        </Select>

        <Input
          label="Referencia del pago (opcional)"
          name="payment_provider_reference"
          placeholder="Ej: últimos 4 dígitos, número de operación"
          className="mt-4"
        />

        <Select label="Motivo" name="reason" className="mt-4" defaultValue="Pago verificado en la cuenta de cobro">
          <option value="Pago verificado en la cuenta de cobro">Pago verificado en la cuenta de cobro</option>
          <option value="Diferencia por comisión o tipo de cambio">Diferencia por comisión o tipo de cambio</option>
          <option value="Excepción acordada con Soporte">Excepción acordada con Soporte</option>
        </Select>

        {state.status === "error" && (
          <p role="alert" className="mt-3 text-sm font-medium" style={{ color: cmd.rose }}>
            {state.message}
          </p>
        )}
        {state.status === "saved" && (
          <p className="mt-3 text-sm font-medium" style={{ color: cmd.emerald }}>
            Pago validado. Renovación confirmada y comprobante generado.
          </p>
        )}

        <AdminButton type="submit" variant="primary" className="mt-4">
          Marcar pagado y confirmar renovación
        </AdminButton>
      </AdminCard>
      )}
    </form>
  );
}
