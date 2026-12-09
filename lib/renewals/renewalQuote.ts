import { calculateFeeEstimate } from "@/lib/applications/fee";
import { roundArs, roundUsd, usdToArs } from "@/lib/mock/exchange";
import type { OfferedPaymentMethod } from "@/lib/residences/offeredPaymentMethods";
import { renewalEnrollmentCount } from "@/lib/renewals/renewalEnrollment";

/**
 * Cotización estimada de una renovación para el modal «Iniciar renovación» (DR93 (c)). Lógica PURA (cliente y tests).
 * Es un cálculo sobre la tarifa de hoy: la oferta de la residencia confirma el monto. Nunca lleva datos de cobro.
 */
export type RenewalQuote = {
  /** Moneda en la que la residencia anuncia su tarifa (DR89). */
  currency: "USD" | "ARS";
  /** Tarifa mensual en USD (derivada con el dólar de hoy si la residencia anuncia en pesos). */
  monthlyUsd: number | null;
  /** Tarifa mensual nativa en pesos; solo con `currency = "ARS"`. */
  monthlyArs: number | null;
  /** Matrícula de lista al 100 % en USD; `null` = la residencia no cobra matrícula. */
  enrollmentUsd: number | null;
  /** Matrícula nativa en pesos (modo «1 mes» con tarifa en pesos). */
  enrollmentArs: number | null;
  /** Meses ya acumulados: reserva inicial + renovaciones confirmadas. */
  previousMonths: number;
  arsPerUsd: number;
  /** Medios con los que cobra la residencia (solo clave y nombre, DR65 (c)). Vacío = coordina el pago directamente. */
  methods: OfferedPaymentMethod[];
};

export type RenewalEstimate = {
  currency: "USD" | "ARS";
  /** Renta del período (tarifa × meses). */
  rentUsd: number;
  rentArs: number;
  /** Cuántas matrículas corresponden (0 si no entra en un año nuevo o la residencia no cobra). */
  enrollmentCount: number;
  enrollmentUsd: number;
  enrollmentArs: number;
  /** Renta + matrícula (sin depósito ni fee). */
  totalUsd: number;
  totalArs: number;
  /** Fee EstuRed estimado en pesos (misma fórmula que la reserva inicial). `null` si no se puede calcular. */
  feeArs: number | null;
};

/**
 * Estimado para `months` meses. Montos para mostrar: ARS a múltiplos de 500 y USD a múltiplos de 5 (DR89 (c)). El fee usa
 * `calculateFeeEstimate` tal cual (docs/04 §12.4: misma lógica que la reserva inicial). `null` si falta la tarifa o los meses no sirven.
 */
export function estimateRenewal(quote: RenewalQuote, months: number): RenewalEstimate | null {
  if (!Number.isInteger(months) || months < 1) return null;
  const monthlyUsd = quote.monthlyUsd;
  if (monthlyUsd === null || !(monthlyUsd > 0) || !(quote.arsPerUsd > 0)) return null;
  const isArs = quote.currency === "ARS" && quote.monthlyArs !== null && quote.monthlyArs > 0;

  const rentUsdExact = monthlyUsd * months;
  const rentArsExact = isArs ? (quote.monthlyArs as number) * months : usdToArs(rentUsdExact, quote.arsPerUsd);

  const enrollmentCount = quote.enrollmentUsd !== null && quote.enrollmentUsd > 0 ? renewalEnrollmentCount(quote.previousMonths, months) : 0;
  const enrollmentUsdExact = enrollmentCount > 0 ? (quote.enrollmentUsd as number) * enrollmentCount : 0;
  const enrollmentArsExact =
    enrollmentCount === 0
      ? 0
      : isArs && quote.enrollmentArs !== null && quote.enrollmentArs > 0
        ? quote.enrollmentArs * enrollmentCount
        : usdToArs(enrollmentUsdExact, quote.arsPerUsd);

  let feeArs: number | null = null;
  try {
    feeArs = calculateFeeEstimate({
      monthlyPriceUsd: monthlyUsd,
      durationMonths: months,
      enrollmentFeeUsd: enrollmentUsdExact > 0 ? enrollmentUsdExact : null,
      arsPerUsd: quote.arsPerUsd,
    }).estimatedFeeArs;
  } catch {
    feeArs = null;
  }

  return {
    currency: isArs ? "ARS" : "USD",
    rentUsd: roundUsd(rentUsdExact),
    rentArs: roundArs(rentArsExact),
    enrollmentCount,
    enrollmentUsd: roundUsd(enrollmentUsdExact),
    enrollmentArs: roundArs(enrollmentArsExact),
    totalUsd: roundUsd(rentUsdExact + enrollmentUsdExact),
    totalArs: roundArs(rentArsExact + enrollmentArsExact),
    feeArs,
  };
}
