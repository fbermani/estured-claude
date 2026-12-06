import { roundArs, roundUsd, usdToArs } from "@/lib/mock/exchange";

/**
 * DR89 (docs/00, docs/03 §8.1): la residencia anuncia su tarifa en USD o en ARS (`residences.rate_currency`).
 * La moneda elegida es la fuente de verdad; la otra se deriva con el dólar blue del día y se marca con «≈».
 * Redondeo: ARS a múltiplos de 500, USD a múltiplos de 5 (docs/03 §7.5).
 */
export type RateCurrency = "USD" | "ARS";

export const RATE_CURRENCIES: readonly RateCurrency[] = ["USD", "ARS"];

export function parseRateCurrency(value: unknown): RateCurrency {
  return value === "ARS" ? "ARS" : "USD";
}

/** ARS → USD para mostrar y comparar: redondeado a múltiplos de 5. */
export function arsToUsdRounded(ars: number, arsPerUsd: number): number {
  if (!(arsPerUsd > 0)) return 0;
  return roundUsd(ars / arsPerUsd);
}

/** ARS → USD sin redondear (2 decimales), para cálculos guardados (fee, snapshots). */
export function arsToUsdExact(ars: number, arsPerUsd: number): number {
  if (!(arsPerUsd > 0)) return 0;
  return Math.round((ars / arsPerUsd) * 100) / 100;
}

export type DisplayedRate = {
  /** Monto comparable en USD (redondeado a 5). */
  usd: number;
  /** Monto en pesos (redondeado a 500). */
  ars: number;
  /** Moneda en la que la residencia anuncia la tarifa. */
  currency: RateCurrency;
  /** `true` si USD es derivado (tarifa anunciada en pesos). */
  usdDerived: boolean;
  /** `true` si ARS es derivado (tarifa anunciada en dólares). */
  arsDerived: boolean;
};

/** Ambos importes listos para mostrar a partir de la tarifa nativa de la residencia. */
export function displayRate(input: { currency: RateCurrency; amount: number; arsPerUsd: number }): DisplayedRate {
  const { currency, amount, arsPerUsd } = input;
  if (currency === "ARS") {
    const ars = roundArs(amount);
    return { usd: arsToUsdRounded(ars, arsPerUsd), ars, currency, usdDerived: true, arsDerived: false };
  }
  const usd = roundUsd(amount);
  return { usd, ars: roundArs(usdToArs(usd, arsPerUsd)), currency, usdDerived: false, arsDerived: true };
}

export type AdjustmentState = "none" | "ok" | "soon" | "overdue";

/** Días de anticipación para avisar «Ajusta pronto». */
export const ADJUSTMENT_SOON_DAYS = 45;

/**
 * Estado del ajuste por IPC. Solo aplica a tarifas en pesos con política de ajuste distinta de «none».
 * `overdue`: la fecha de próximo ajuste ya pasó (la tarifa publicada puede estar desactualizada).
 */
export function adjustmentState(input: {
  currency: RateCurrency;
  policy: string | null | undefined;
  nextOn: string | null | undefined;
  today: string;
}): AdjustmentState {
  if (input.currency !== "ARS") return "none";
  if (!input.policy || input.policy === "none") return "none";
  if (!input.nextOn) return "ok";
  if (input.nextOn < input.today) return "overdue";
  const ms = new Date(`${input.nextOn}T00:00:00Z`).getTime() - new Date(`${input.today}T00:00:00Z`).getTime();
  return ms / 86_400_000 <= ADJUSTMENT_SOON_DAYS ? "soon" : "ok";
}

const POLICY_MONTHS: Record<string, number> = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12 };

/** «cada 3 meses», «cada mes», «cada año»; `null` si no hay ajuste. */
export function adjustmentEveryLabel(policy: string | null | undefined): string | null {
  const months = policy ? POLICY_MONTHS[policy] : undefined;
  if (!months) return null;
  if (months === 1) return "cada mes";
  if (months === 12) return "cada año";
  return `cada ${months} meses`;
}

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** «mar 2027» a partir de una fecha ISO (`YYYY-MM-DD`); `null` si no hay fecha. */
export function formatAdjustmentMonth(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const [y, m] = iso.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return null;
  return `${MONTHS_ES[m - 1]} ${y}`;
}

/**
 * Aviso de la tarifa de la residencia (DR89 punto de aclaración 2): solo lo que dice la residencia, sin repetir la cotización.
 * `null` si la residencia anuncia en dólares o no ajusta.
 */
export function rateNoticeBullets(input: {
  currency: RateCurrency;
  policy: string | null | undefined;
  nextOn: string | null | undefined;
  today: string;
}): { label: string; tone: "info" | "warning"; bullets: string[] } | null {
  const state = adjustmentState(input);
  if (state === "none") return null;
  const every = adjustmentEveryLabel(input.policy);
  const next = formatAdjustmentMonth(input.nextOn);
  const bullets = ["La residencia anuncia su tarifa en pesos y se paga en pesos."];
  if (every) bullets.push(`Ajusta por IPC ${every}.`);
  if (state === "overdue") {
    bullets.push(`El ajuste previsto${next ? ` para ${next}` : ""} ya pasó: confirmá con la residencia el valor vigente.`);
    return { label: "Ajuste vencido", tone: "warning", bullets };
  }
  if (next) bullets.push(`Próximo ajuste: ${next}.`);
  return { label: "Ajusta por IPC", tone: "info", bullets };
}
