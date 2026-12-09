"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Icon } from "@/components/ui/Icon";
import { ExchangeRateNote } from "@/components/ui/ExchangeRateNote";
import { PaymentMethodChips } from "@/components/residences/ficha/PaymentMethodChips";
import { requestRenewalAction, type RenewalFormState } from "@/app/students/renewals/actions";
import { estimateRenewal, type RenewalQuote } from "@/lib/renewals/renewalQuote";
import { formatArs, formatUsd, roundArs, roundUsd } from "@/lib/mock/exchange";

const initialState: RenewalFormState = { status: "idle" };
const DURATION_OPTIONS = [1, 3, 6, 12];

function defaultDuration(minimumStayMonths: number | null): number {
  return minimumStayMonths ?? 6;
}

/**
 * Modal de "Iniciar renovación" (Ciclo 39; actualizado en DR93 (c), plan 2026-12-09 etapa 4). Cubre solo la solicitud INFORMAL
 * (`renewal_requests`, sin oferta todavía): la residencia fija el precio en su oferta (`renewal_offers`, P1). Muestra un ESTIMADO a la
 * tarifa de hoy, en la moneda de la residencia (DR89): renta × meses + matrícula si la renovación entra en un año nuevo de estadía
 * (DR93 (b)), y el fee EstuRed con la misma fórmula que la reserva inicial. Medios de pago: solo nombre y logo (DR65 (c)).
 * Nunca promete montos ni disponibilidad. Sin `quote` (falló la lectura) muestra lo básico en USD, como antes.
 */
export function StartRenewalModal({
  reservationId,
  roomTypeName,
  currentEndDateLabel,
  monthlyPriceUsd,
  minimumStayMonths,
  quote = null,
  triggerLabel = "Iniciar renovación",
  triggerVariant = "primary",
  triggerSize = "sm",
  triggerClassName = "",
}: {
  reservationId: string;
  roomTypeName: string | null;
  currentEndDateLabel: string;
  monthlyPriceUsd: number | null;
  minimumStayMonths: number | null;
  /** DR93 (c): cotización del servidor (`loadRenewalQuotes`). */
  quote?: RenewalQuote | null;
  triggerLabel?: string;
  triggerVariant?: "primary" | "secondary" | "outline" | "ghost";
  triggerSize?: "sm" | "md" | "lg";
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [duration, setDuration] = useState(() => defaultDuration(minimumStayMonths));
  const [customDuration, setCustomDuration] = useState(() => !DURATION_OPTIONS.includes(defaultDuration(minimumStayMonths)));

  const action = requestRenewalAction.bind(null, reservationId);
  const [state, formAction, isPending] = useActionState(action, initialState);

  const effectiveQuote: RenewalQuote | null = quote ?? null;
  const estimate = effectiveQuote ? estimateRenewal(effectiveQuote, duration) : null;
  const estimatedTotal = !estimate && monthlyPriceUsd && duration > 0 ? monthlyPriceUsd * duration : null;
  const isArs = estimate?.currency === "ARS";
  const rateLabel = (() => {
    if (effectiveQuote?.currency === "ARS" && effectiveQuote.monthlyArs) {
      const usd = effectiveQuote.monthlyUsd ? ` (≈ ${formatUsd(roundUsd(effectiveQuote.monthlyUsd))})` : "";
      return `${formatArs(roundArs(effectiveQuote.monthlyArs))}/mes${usd}`;
    }
    const usd = effectiveQuote?.monthlyUsd ?? monthlyPriceUsd;
    return usd ? `${formatUsd(roundUsd(usd))}/mes` : "—";
  })();
  const money = (usd: number, ars: number) => (isArs ? formatArs(ars) : formatUsd(usd));
  const moneyAlt = (usd: number, ars: number) => (isArs ? `≈ ${formatUsd(usd)}` : `≈ ${formatArs(ars)}`);
  const meetsMinimum = !minimumStayMonths || duration >= minimumStayMonths;

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        size={triggerSize}
        className={triggerClassName}
        onClick={() => setOpen(true)}
      >
        {triggerLabel}
      </Button>

      {open && (
        <div role="dialog" aria-modal="true" aria-labelledby="start-renewal-title" className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <div className="animate-dialog-backdrop fixed inset-0 bg-forest-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />

          <div className="animate-dialog-center relative flex max-h-[100dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] sm:max-h-[90vh] sm:rounded-card bg-paper shadow-float">
            <div className="flex items-start justify-between border-b border-line px-6 py-4">
              <div>
                <h2 id="start-renewal-title" className="text-lg font-bold text-ink">
                  Iniciar renovación
                </h2>
                <p className="text-sm text-ink-soft">Renová con tiempo y evitá apuros cerca del fin de tu contrato.</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                className="rounded-full p-1.5 text-ink-faint hover:bg-cream-2"
              >
                <Icon name="close" className="text-xl" />
              </button>
            </div>

            {state.status === "saved" ? (
              <div className="p-6">
                <p className="rounded-field bg-mint px-4 py-3 text-sm font-medium text-forest-700">
                  Solicitud enviada — te avisamos cuando la residencia responda.
                </p>
                <Button type="button" size="sm" variant="outline" className="mt-4" onClick={() => setOpen(false)}>
                  Cerrar
                </Button>
              </div>
            ) : (
              <form action={formAction} className="flex flex-1 flex-col overflow-hidden">
                <div className="flex-1 space-y-5 overflow-y-auto p-6">
                  <div className="rounded-field border border-line-2 bg-cream-2 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-ink">Tu estadía actual</h3>
                      <span className="rounded-full bg-forest-tint px-2.5 py-0.5 text-xs font-bold text-forest-700">
                        Alojado
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-ink-faint">Habitación</p>
                        <p className="font-medium text-ink">{roomTypeName ?? "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-faint">Fin de contrato</p>
                        <p className="font-medium text-ink">{currentEndDateLabel}</p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-faint">Tarifa actual</p>
                        <p className="font-medium text-ink">{rateLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-ink">Elegí cuánto querés renovar</h3>
                      {minimumStayMonths != null && (
                        <span
                          className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${
                            meetsMinimum ? "bg-forest-tint text-forest-700" : "bg-warning-bg text-warning-fg"
                          }`}
                        >
                          {meetsMinimum ? "Mínimo cumplido" : `Mínimo ${minimumStayMonths} meses`}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DURATION_OPTIONS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setDuration(m);
                            setCustomDuration(false);
                          }}
                          className={`min-w-[64px] flex-1 rounded-field border-[1.5px] px-3 py-2 text-sm font-semibold transition-colors ${
                            !customDuration && duration === m
                              ? "border-forest bg-forest-tint text-forest-700"
                              : "border-line text-ink-soft hover:border-forest-600 hover:text-forest-700"
                          }`}
                        >
                          {m} {m === 1 ? "mes" : "meses"}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setCustomDuration(true)}
                        className={`min-w-[64px] flex-1 rounded-field border-[1.5px] px-3 py-2 text-sm font-semibold transition-colors ${
                          customDuration
                            ? "border-forest bg-forest-tint text-forest-700"
                            : "border-line text-ink-soft hover:border-forest-600 hover:text-forest-700"
                        }`}
                      >
                        Otro
                      </button>
                    </div>
                    {customDuration && (
                      <Input
                        label="Meses"
                        type="number"
                        inputMode="numeric"
                        enterKeyHint="done"
                        min={1}
                        max={24}
                        value={duration}
                        onChange={(e) => setDuration(Math.max(1, Number(e.target.value) || 1))}
                        className="w-32"
                      />
                    )}
                    <input type="hidden" name="desired_duration_months" value={duration} />
                  </div>

                  {estimate && (
                    <div className="rounded-field border border-line bg-paper p-4">
                      <h3 className="text-sm font-bold text-ink">Cálculo estimado</h3>
                      <dl className="mt-3 space-y-2 text-sm">
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-ink-soft">
                            Renta ({duration} {duration === 1 ? "mes" : "meses"})
                          </dt>
                          <dd className="text-right font-semibold tabular-nums text-ink">{money(estimate.rentUsd, estimate.rentArs)}</dd>
                        </div>
                        {estimate.enrollmentCount > 0 && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-ink-soft">
                              Matrícula{estimate.enrollmentCount > 1 ? ` (${estimate.enrollmentCount} años nuevos)` : ""}
                              <span className="block text-xs text-ink-faint">Tu estadía entra en un año nuevo: corresponde una matrícula por año.</span>
                            </dt>
                            <dd className="text-right font-semibold tabular-nums text-ink">
                              {money(estimate.enrollmentUsd, estimate.enrollmentArs)}
                            </dd>
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-3 border-t border-line pt-2">
                          <dt className="font-semibold text-ink">Total estimado a la residencia</dt>
                          <dd className="text-right">
                            <span className="block font-bold tabular-nums text-ink">{money(estimate.totalUsd, estimate.totalArs)}</span>
                            <span className="block text-xs tabular-nums text-ink-faint">{moneyAlt(estimate.totalUsd, estimate.totalArs)}</span>
                          </dd>
                        </div>
                        {estimate.feeArs != null && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-ink-soft">
                              Fee EstuRed (5 %)
                              <span className="block text-xs text-ink-faint">Se paga a EstuRed después de que la residencia confirme tu pago.</span>
                            </dt>
                            <dd className="text-right font-semibold tabular-nums text-ink">≈ {formatArs(estimate.feeArs)}</dd>
                          </div>
                        )}
                      </dl>
                      <p className="mt-3 flex items-start gap-1.5 text-xs text-ink-faint">
                        <Icon name="info" className="mt-0.5 shrink-0 text-sm" />
                        <span>
                          Cálculo sobre la tarifa actual. Las tarifas pueden cambiar: la oferta de la residencia confirma el monto. La renta
                          y la matrícula se pagan directamente a la residencia.
                          <ExchangeRateNote variant={isArs ? "usdDerived" : "before"} />
                        </span>
                      </p>
                    </div>
                  )}

                  {estimatedTotal != null && (
                    <div className="rounded-field border border-line bg-paper p-4">
                      <div className="flex items-center justify-between text-sm text-ink-soft">
                        <span>
                          Total estimado del período ({duration} {duration === 1 ? "mes" : "meses"})
                        </span>
                        <span className="font-bold text-ink">{formatUsd(estimatedTotal)}</span>
                      </div>
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-faint">
                        <Icon name="info" className="mt-0.5 shrink-0 text-sm" />
                        Cálculo sobre la tarifa actual. Las tarifas pueden cambiar: la oferta de la residencia confirma el monto. Se paga
                        directamente a la residencia.
                      </p>
                    </div>
                  )}

                  {effectiveQuote && effectiveQuote.methods.length > 0 ? (
                    <div>
                      <PaymentMethodChips methods={effectiveQuote.methods} title="Medios de pago de la residencia" />
                      <p className="mt-2 text-xs text-ink-faint">
                        Se usa el mismo medio que en tu reserva. Los datos para pagar aparecen cuando aceptes la oferta.
                      </p>
                    </div>
                  ) : effectiveQuote ? (
                    <p className="text-xs text-ink-faint">La residencia te indica cómo pagar cuando aceptes su oferta.</p>
                  ) : null}

                  <p className="text-xs text-ink-faint">Tu pedido está sujeto a la confirmación de la residencia.</p>

                  <Textarea
                    label="Mensaje para la residencia (opcional)"
                    name="message"
                    rows={2}
                    placeholder="Ej: quisiera renovar por 6 meses más si es posible."
                  />

                  {state.status === "error" && (
                    <p role="alert" className="rounded-field bg-danger-bg px-4 py-3 text-sm font-medium text-danger-fg">
                      {state.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-line bg-cream-2 px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={isPending}>
                    {isPending ? "Enviando…" : "Enviar solicitud de renovación"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
