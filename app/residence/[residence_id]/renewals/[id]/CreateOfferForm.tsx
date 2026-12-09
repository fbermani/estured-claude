"use client";

import { useActionState, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { ADJUSTMENT_POLICY_OPTIONS } from "@/lib/residences/options";
import {
  createRenewalOfferAction,
  type RenewalOfferFormState,
} from "@/app/residence/[residence_id]/renewals/actions";
import { renewalEnrollmentCount, renewalEnrollmentUsd } from "@/lib/renewals/renewalEnrollment";

const initialState: RenewalOfferFormState = { status: "idle" };

export function CreateOfferForm({
  reservationId,
  residenceId,
  renewalRequestId,
  currentMonthlyPriceUsd,
  currentDurationMonths,
  enrollmentPerYearUsd = null,
  previousMonths = null,
}: {
  reservationId: string;
  residenceId: string;
  renewalRequestId: string | null;
  currentMonthlyPriceUsd: number;
  currentDurationMonths: number;
  /** DR93 (b): matrícula de lista al 100 % (null = la residencia no cobra matrícula). */
  enrollmentPerYearUsd?: number | null;
  /** Meses ya acumulados de la estadía (reserva inicial + renovaciones confirmadas). */
  previousMonths?: number | null;
}) {
  const action = createRenewalOfferAction.bind(null, reservationId, residenceId, renewalRequestId);
  const [state, formAction, isPending] = useActionState(action, initialState);
  // DR93 (b): una matrícula por año de estadía. Se sugiere sola al cambiar la duración, salvo que la residencia la haya editado.
  const suggest = (months: number) =>
    previousMonths != null ? renewalEnrollmentUsd({ previousMonths, renewalMonths: months, enrollmentUsd: enrollmentPerYearUsd }) : 0;
  const [duration, setDuration] = useState(currentDurationMonths);
  const [enrollment, setEnrollment] = useState(() => {
    const v = suggest(currentDurationMonths);
    return v > 0 ? String(v) : "";
  });
  const [enrollmentTouched, setEnrollmentTouched] = useState(false);
  const yearsCrossed = previousMonths != null ? renewalEnrollmentCount(previousMonths, duration) : 0;

  return (
    <Card className="mt-6 p-6">
      <h2 className="font-bold text-ink">Ofrecer renovación</h2>
      <p className="mt-1 text-xs text-ink-faint">
        Tarifa actual: USD {currentMonthlyPriceUsd} · Duración actual: {currentDurationMonths} meses.
      </p>
      <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2">
        <Input label="Fecha de inicio del nuevo período" name="period_start_date" type="date" required />
        <Input
          label="Duración (meses)"
          name="duration_months"
          type="number"
          inputMode="numeric"
          enterKeyHint="next"
          min={1}
          max={24}
          value={duration}
          onChange={(e) => {
            const months = Math.max(1, Math.trunc(Number(e.target.value) || 1));
            setDuration(months);
            if (!enrollmentTouched) {
              const v = suggest(months);
              setEnrollment(v > 0 ? String(v) : "");
            }
          }}
          required
        />
        <Input
          label="Nueva tarifa mensual (USD)"
          name="monthly_price_usd"
          type="number"
          inputMode="decimal"
          enterKeyHint="next"
          min={0}
          step="0.01"
          defaultValue={currentMonthlyPriceUsd}
          required
        />
        <Input
          label="Matrícula o cargo de renovación (USD, opcional)"
          name="enrollment_or_renewal_fee_usd"
          type="number"
          inputMode="decimal"
          enterKeyHint="next"
          min={0}
          step="0.01"
          value={enrollment}
          onChange={(e) => {
            setEnrollment(e.target.value);
            setEnrollmentTouched(true);
          }}
        />
        {previousMonths != null && enrollmentPerYearUsd != null && enrollmentPerYearUsd > 0 && (
          <p className="text-xs text-ink-faint sm:col-span-2">
            {yearsCrossed > 0
              ? `La estadía entra en un año nuevo (lleva ${previousMonths} meses): corresponde ${yearsCrossed === 1 ? "una matrícula" : `${yearsCrossed} matrículas`} al 100 %.`
              : `La estadía sigue en el mismo año (lleva ${previousMonths} meses): no corresponde matrícula.`}
          </p>
        )}
        <Input label="Depósito (USD, opcional)" name="deposit_usd" type="number" inputMode="decimal" enterKeyHint="next" min={0} step="0.01" />
        <Select label="Política de ajustes" name="adjustment_policy" defaultValue="quarterly" required>
          {ADJUSTMENT_POLICY_OPTIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </Select>
        <Input
          label="Días para que el estudiante responda"
          name="acceptance_deadline_days"
          type="number"
          inputMode="numeric"
          enterKeyHint="done"
          min={1}
          max={30}
          defaultValue={7}
          required
        />

        {state.status === "error" && (
          <p role="alert" className="sm:col-span-2 rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
            {state.message}
          </p>
        )}

        <div className="flex gap-3 sm:col-span-2">
          <Button type="submit" name="send_now" value="" variant="outline" disabled={isPending}>
            Guardar borrador
          </Button>
          <Button type="submit" name="send_now" value="on" disabled={isPending}>
            {isPending ? "Enviando…" : "Enviar oferta de renovación"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
