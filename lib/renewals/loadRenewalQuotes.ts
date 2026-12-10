import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { arsToUsdExact, parseRateCurrency } from "@/lib/pricing/rateDisplay";
import { CONFIRMED_RENEWAL_STATUSES } from "@/lib/students/contractEnd";
import type { RenewalQuote } from "@/lib/renewals/renewalQuote";

/**
 * Datos del modal «Iniciar renovación» (DR93 (c)) por reserva. Usa service role. El que llama pasa SOLO ids de reservas ya leídas
 * con el cliente del usuario (RLS del estudiante): este loader no decide acceso. Sale serializable al cliente, sin datos de cobro
 * (DR93 (e): la renta y la matrícula se pagan a la residencia por fuera; no hay medios de pago que mostrar).
 *
 * - Tarifa: si la residencia anuncia en pesos (DR89), la nativa en ARS y el USD derivado con el dólar de hoy. En dólares, la tarifa
 *   vigente de la estadía que pasa el que llama (`currentRateUsd`) o, si falta, la de lista. La de lista es la de la variante que eligió en
 *   su solicitud (DR94) si sigue activa; si no, la del tipo («desde»).
 * - Matrícula: la de lista de hoy, al 100 % (P2): 1 mes de tarifa o el valor fijo. `null` si la residencia no cobra matrícula.
 * - Meses previos: duración inicial + renovaciones confirmadas (supuesto DR93: estadía continua).
 * Nunca lanza: ante un error, esa reserva queda sin cotización y el modal muestra lo básico.
 */

type ReservationRow = { id: string; residence_id: string; room_type_id: string | null; initial_duration_months: number | null; application_request_id?: string | null };
type VariantRow = RoomTypeRow & { room_type_id: string };
type ResidenceRow = { id: string; rate_currency?: string | null; enrollment_fee_mode: string | null; enrollment_fee_usd: number | string | null };
type RoomTypeRow = { id: string; monthly_price_usd: number | string | null; monthly_price_ars?: number | string | null };

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const SCHEMA_MISSING = new Set(["42703", "42P01", "PGRST204", "PGRST205"]);

/**
 * Variante de tarifa que eligió cada estudiante en su solicitud (DR94), si sigue activa y es del tipo de la reserva. Sin la migración
 * 0126, sin variante o ante un error: la reserva no aparece en el mapa y rige la tarifa del tipo.
 */
async function loadChosenVariants(admin: SupabaseClient, reservations: ReservationRow[]): Promise<Map<string, VariantRow>> {
  const result = new Map<string, VariantRow>();
  const requestIds = reservations.map((r) => r.application_request_id).filter((v): v is string => Boolean(v));
  if (requestIds.length === 0) return result;
  const requests = await admin.from("application_requests").select("id, rate_variant_id").in("id", requestIds);
  if (requests.error) {
    if (!SCHEMA_MISSING.has(requests.error.code ?? "")) console.error("[renewal-quote] variants read failed:", requests.error.code, requests.error.message);
    return result;
  }
  const variantByRequest = new Map(
    ((requests.data ?? []) as { id: string; rate_variant_id: string | null }[]).filter((a) => a.rate_variant_id).map((a) => [a.id, a.rate_variant_id as string]),
  );
  if (variantByRequest.size === 0) return result;
  const variants = await admin
    .from("room_type_rate_variants")
    .select("id, room_type_id, monthly_price_usd, monthly_price_ars")
    .in("id", [...new Set(variantByRequest.values())])
    .eq("is_active", true);
  if (variants.error) {
    if (!SCHEMA_MISSING.has(variants.error.code ?? "")) console.error("[renewal-quote] variants read failed:", variants.error.code, variants.error.message);
    return result;
  }
  const byId = new Map(((variants.data ?? []) as VariantRow[]).map((v) => [v.id, v]));
  for (const r of reservations) {
    const variant = byId.get(variantByRequest.get(r.application_request_id ?? "") ?? "");
    if (variant && variant.room_type_id === r.room_type_id) result.set(r.id, variant);
  }
  return result;
}

export async function loadRenewalQuotes(
  admin: SupabaseClient,
  input: { reservationIds: string[]; currentRateUsd?: Map<string, number | null> },
): Promise<Map<string, RenewalQuote>> {
  const result = new Map<string, RenewalQuote>();
  const ids = [...new Set(input.reservationIds)];
  if (ids.length === 0) return result;
  try {
    const { data: reservationData, error: reservationError } = await admin
      .from("reservations")
      .select("id, residence_id, room_type_id, initial_duration_months, application_request_id")
      .in("id", ids);
    if (reservationError || !reservationData) {
      if (reservationError) console.error("[renewal-quote] reservations read failed:", reservationError.code, reservationError.message);
      return result;
    }
    const reservations = reservationData as ReservationRow[];
    const residenceIds = [...new Set(reservations.map((r) => r.residence_id))];
    const roomTypeIds = [...new Set(reservations.map((r) => r.room_type_id).filter((v): v is string => Boolean(v)))];

    const readResidences = (columns: string) => admin.from("residences").select(columns).in("id", residenceIds);
    let residences = await readResidences("id, rate_currency, enrollment_fee_mode, enrollment_fee_usd");
    // 0122 sin aplicar: todas en USD.
    if (residences.error && SCHEMA_MISSING.has(residences.error.code ?? "")) residences = await readResidences("id, enrollment_fee_mode, enrollment_fee_usd");
    const readRoomTypes = (columns: string) => admin.from("room_types").select(columns).in("id", roomTypeIds.length > 0 ? roomTypeIds : ["00000000-0000-0000-0000-000000000000"]);
    let roomTypes = await readRoomTypes("id, monthly_price_usd, monthly_price_ars");
    if (roomTypes.error && SCHEMA_MISSING.has(roomTypes.error.code ?? "")) roomTypes = await readRoomTypes("id, monthly_price_usd");
    const offers = await admin
      .from("renewal_offers")
      .select("reservation_id, duration_months")
      .in("reservation_id", ids)
      .in("status", [...CONFIRMED_RENEWAL_STATUSES]);
    if (residences.error || roomTypes.error || offers.error) {
      console.error("[renewal-quote] read failed:", residences.error?.message ?? roomTypes.error?.message ?? offers.error?.message);
      return result;
    }

    const residenceById = new Map(((residences.data ?? []) as unknown as ResidenceRow[]).map((r) => [r.id, r]));
    const roomTypeById = new Map(((roomTypes.data ?? []) as unknown as RoomTypeRow[]).map((r) => [r.id, r]));
    const renewedMonths = new Map<string, number>();
    for (const o of (offers.data ?? []) as { reservation_id: string; duration_months: number | null }[]) {
      renewedMonths.set(o.reservation_id, (renewedMonths.get(o.reservation_id) ?? 0) + (o.duration_months ?? 0));
    }
    const rate = await getCurrentExchangeRate();
    const variantByReservation = await loadChosenVariants(admin, reservations);

    for (const r of reservations) {
      const residence = residenceById.get(r.residence_id);
      if (!residence) continue;
      // Tarifa de lista de la habitación: la variante elegida o la del tipo. Las dos tienen las mismas columnas de precio.
      const roomType = variantByReservation.get(r.id) ?? (r.room_type_id ? roomTypeById.get(r.room_type_id) : undefined);
      const currency = parseRateCurrency(residence.rate_currency);
      const nativeArs = currency === "ARS" ? num(roomType?.monthly_price_ars) : null;
      const isArs = nativeArs !== null && nativeArs > 0;
      const stayRateUsd = input.currentRateUsd?.get(r.id) ?? null;
      const monthlyUsd = isArs ? arsToUsdExact(nativeArs, rate.arsPerUsd) : (stayRateUsd ?? num(roomType?.monthly_price_usd));

      const mode = residence.enrollment_fee_mode;
      let enrollmentUsd: number | null = null;
      let enrollmentArs: number | null = null;
      if (mode === "one_month") {
        enrollmentUsd = monthlyUsd;
        enrollmentArs = isArs ? nativeArs : null;
      } else if (mode === "manual") {
        const fixed = num(residence.enrollment_fee_usd);
        enrollmentUsd = fixed !== null && fixed > 0 ? fixed : null;
      }

      result.set(r.id, {
        currency: isArs ? "ARS" : "USD",
        monthlyUsd: monthlyUsd !== null && monthlyUsd > 0 ? monthlyUsd : null,
        monthlyArs: isArs ? nativeArs : null,
        enrollmentUsd,
        enrollmentArs,
        previousMonths: (r.initial_duration_months ?? 0) + (renewedMonths.get(r.id) ?? 0),
        arsPerUsd: rate.arsPerUsd,
      });
    }
  } catch (error) {
    console.error("[renewal-quote] threw:", error);
  }
  return result;
}
