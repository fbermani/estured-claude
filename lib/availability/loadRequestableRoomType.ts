import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { arsToUsdExact } from "@/lib/pricing/rateDisplay";
import { requestBlockedMessage, typeAvailabilityState } from "@/lib/availability/typeAvailability";
import { loadActiveVariants } from "@/lib/tarifas/variantsDb";
import { resolveVariantChoice } from "@/lib/tarifas/rules";

/**
 * DR89: si la residencia anuncia en pesos, la tarifa de verdad es la de pesos; los USD se derivan con el dólar de HOY
 * (la solicitud congela esa cotización, DR72), no con el que había cuando la residencia guardó su tarifa.
 */
export async function effectiveMonthlyPrice(
  admin: SupabaseClient,
  residenceId: string,
  roomType: { monthly_price_usd: unknown; monthly_price_ars?: unknown },
): Promise<{ usd: number; nativeArs: number | null }> {
  const stored = Number(roomType.monthly_price_usd);
  const ars = Number(roomType.monthly_price_ars);
  if (!(ars > 0)) return { usd: stored, nativeArs: null };
  const { data: residence, error } = await admin.from("residences").select("rate_currency").eq("id", residenceId).maybeSingle();
  if (error) console.error("[loadRequestableRoomType] no se pudo leer rate_currency:", error.message);
  if (residence?.rate_currency !== "ARS") return { usd: stored, nativeArs: null };
  const rate = await getCurrentExchangeRate();
  const usd = arsToUsdExact(ars, rate.arsPerUsd);
  return usd > 0 ? { usd, nativeArs: ars } : { usd: stored, nativeArs: null };
}

export async function effectiveMonthlyPriceUsd(
  admin: SupabaseClient,
  residenceId: string,
  roomType: { monthly_price_usd: unknown; monthly_price_ars?: unknown },
): Promise<number> {
  return (await effectiveMonthlyPrice(admin, residenceId, roomType)).usd;
}

export type RequestableRoomType =
  | {
      ok: true;
      roomType: {
        id: string;
        monthlyPriceUsd: number;
        nativeMonthlyPriceArs: number | null;
        /** DR94: variante de tarifa elegida (o la más barata, sin elección obligatoria); `null` si el tipo no tiene variantes. */
        variant: { id: string; label: string } | null;
      };
    }
  | { ok: false; error: string };

/**
 * Puerta única del servidor para una solicitud nueva (solicitud del estudiante, propuesta del familiar y su
 * aceptación): el tipo existe en esta residencia, está activo y su disponibilidad la admite (docs/04 §10, DR69).
 */
export async function loadRequestableRoomType(
  admin: SupabaseClient,
  residenceId: string,
  roomTypeId: string,
  /**
   * DR94 (P5): variante de tarifa elegida. `requireVariantChoice` (formulario del estudiante): un tipo con variantes exige elegir una.
   * Sin elección obligatoria (propuesta del familiar, lista de espera) se toma la más barata (supuesto DR94).
   */
  options: { rateVariantId?: string | null; requireVariantChoice?: boolean } = {},
): Promise<RequestableRoomType> {
  const { data: roomType } = await admin
    .from("room_types")
    .select("id, monthly_price_usd, monthly_price_ars, is_active, profile_availability(status, hidden_from_search_at)")
    .eq("id", roomTypeId)
    .eq("residence_id", residenceId)
    .maybeSingle();
  if (!roomType || !roomType.is_active) {
    return { ok: false, error: "Ese tipo de habitación ya no está disponible." };
  }
  // profile_availability tiene unique(room_type_id): PostgREST devuelve un objeto singular en el embed.
  const availability = roomType.profile_availability as unknown as {
    status: string;
    hidden_from_search_at: string | null;
  } | null;
  const blocked = requestBlockedMessage(typeAvailabilityState(availability?.status), !!availability?.hidden_from_search_at);
  if (blocked) return { ok: false, error: blocked };
  const effective = await effectiveMonthlyPrice(admin, residenceId, roomType);
  // DR94: con variantes, el precio de la solicitud es el de la variante (validada contra ESTE tipo y residencia, activa).
  const rateIsArs = effective.nativeArs != null;
  const arsPerUsd = rateIsArs ? (await getCurrentExchangeRate()).arsPerUsd : null;
  const variants = await loadActiveVariants(admin, residenceId, { roomTypeIds: [roomTypeId], arsPerUsd });
  if (variants.error) return { ok: false, error: "No pudimos leer las tarifas de esta habitación. Probá de nuevo en unos minutos." };
  const choice = resolveVariantChoice(variants.byType[roomTypeId] ?? [], options.rateVariantId, {
    requireChoice: options.requireVariantChoice === true,
  });
  if (!choice.ok) return { ok: false, error: choice.error };
  if (choice.variant) {
    return {
      ok: true,
      roomType: {
        id: roomType.id as string,
        monthlyPriceUsd: choice.variant.monthlyPriceUsd,
        nativeMonthlyPriceArs: rateIsArs ? choice.variant.monthlyPriceArs : null,
        variant: { id: choice.variant.id, label: choice.variant.label },
      },
    };
  }
  return {
    ok: true,
    roomType: { id: roomType.id as string, monthlyPriceUsd: effective.usd, nativeMonthlyPriceArs: effective.nativeArs, variant: null },
  };
}
