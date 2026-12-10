import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logTariffChange } from "@/lib/residences/tariffLog";
import { isMissingSchemaError } from "@/lib/stayChange/schema";
import { arsToUsdExact, arsToUsdRounded } from "@/lib/pricing/rateDisplay";
import { usdToArsRounded } from "@/lib/mock/exchange";
import { cheapestVariant, type RateVariant } from "@/lib/tarifas/rules";

export type VariantsLoad = { schemaReady: boolean; byType: Record<string, RateVariant[]>; error: boolean };

/**
 * Variantes de tarifa ACTIVAS de una residencia (DR94, migración 0126), agrupadas por tipo y ordenadas. Tolera la migración ausente
 * (`schemaReady: false`, sin variantes): la ficha, el buscador y la solicitud siguen con la tarifa del tipo.
 * Con tarifa en pesos (`arsPerUsd` dado y monto en pesos), el USD efectivo sale del dólar de HOY (DR89, igual que `effectiveMonthlyPrice`).
 * La tabla no tiene policies: se lee siempre con el cliente admin.
 */
export async function loadActiveVariants(
  admin: SupabaseClient,
  residenceId: string,
  options: { roomTypeIds?: string[]; arsPerUsd?: number | null } = {},
): Promise<VariantsLoad> {
  let query = admin
    .from("room_type_rate_variants")
    .select("id, room_type_id, label, monthly_price_usd, monthly_price_ars, sort_order")
    .eq("residence_id", residenceId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (options.roomTypeIds) query = query.in("room_type_id", options.roomTypeIds);
  const { data, error } = await query;
  if (error) {
    if (isMissingSchemaError(error)) return { schemaReady: false, byType: {}, error: false };
    console.error("[tarifas] variants read failed:", error.code, error.message);
    return { schemaReady: true, byType: {}, error: true };
  }
  const byType: Record<string, RateVariant[]> = {};
  for (const row of data ?? []) {
    const ars = row.monthly_price_ars != null ? Number(row.monthly_price_ars) : null;
    const storedUsd = Number(row.monthly_price_usd);
    const usd = ars && options.arsPerUsd && options.arsPerUsd > 0 ? arsToUsdExact(ars, options.arsPerUsd) || storedUsd : storedUsd;
    const variant: RateVariant = {
      id: row.id as string,
      roomTypeId: row.room_type_id as string,
      label: row.label as string,
      monthlyPriceUsd: usd,
      monthlyPriceArs: ars,
      sortOrder: Number(row.sort_order ?? 0),
    };
    (byType[variant.roomTypeId] ??= []).push(variant);
  }
  // Un tipo con una sola variante activa no es un tipo «con variantes» (DR94 b: 0 o ≥ 2).
  for (const key of Object.keys(byType)) if (byType[key].length < 2) delete byType[key];
  return { schemaReady: true, byType, error: false };
}

type StoredRate = { monthly_price_usd: number; monthly_price_ars: number | null };

/**
 * Pasa las variantes activas a la moneda nueva de la residencia (DR89 + DR94): a pesos, en múltiplos de $ 500; a dólares, con el dólar
 * de hoy y sin monto en pesos. Deja cada tipo con el «desde» ya convertido. Sin esto, una variante seguiría con el monto de la moneda
 * anterior. No registra cambio de tarifa: el precio es el mismo, expresado en otra moneda.
 * Si algo falla a mitad, deshace lo ya escrito y devuelve `ok: false`. `restore` lo deshace después, si falla el paso siguiente del que llama.
 */
export async function convertVariantsCurrency(
  admin: SupabaseClient,
  residenceId: string,
  to: "USD" | "ARS",
  arsPerUsd: number,
): Promise<{ ok: true; restore: () => Promise<void> } | { ok: false }> {
  const load = await loadActiveVariants(admin, residenceId);
  if (load.error) return { ok: false };
  const typeIds = Object.keys(load.byType);
  if (typeIds.length === 0) return { ok: true, restore: async () => {} };
  const { data: types, error: typesError } = await admin
    .from("room_types")
    .select("id, monthly_price_usd, monthly_price_ars")
    .eq("residence_id", residenceId)
    .in("id", typeIds);
  if (typesError || !types) return { ok: false };

  const undo: { table: "room_type_rate_variants" | "room_types"; id: string; before: StoredRate }[] = [];
  const write = async (table: "room_type_rate_variants" | "room_types", id: string, before: StoredRate, next: StoredRate): Promise<boolean> => {
    const { error } = await admin.from(table).update(next).eq("id", id).eq("residence_id", residenceId);
    if (error) console.error("[tarifas] currency conversion write failed:", error.code, error.message);
    else undo.push({ table, id, before });
    return !error;
  };
  const restore = async () => {
    for (const u of undo.splice(0).reverse()) {
      const { error } = await admin.from(u.table).update(u.before).eq("id", u.id).eq("residence_id", residenceId);
      if (error) console.error("[tarifas] currency conversion undo failed:", u.table, u.id, error.message);
    }
  };

  for (const type of types) {
    const typeId = type.id as string;
    const converted = load.byType[typeId].map((v) => {
      const ars = to === "ARS" ? usdToArsRounded(v.monthlyPriceUsd, arsPerUsd) : null;
      const usd = ars != null ? arsToUsdExact(ars, arsPerUsd) : v.monthlyPriceArs ? arsToUsdRounded(v.monthlyPriceArs, arsPerUsd) : v.monthlyPriceUsd;
      return { variant: v, monthlyPriceUsd: usd, monthlyPriceArs: ars };
    });
    for (const c of converted) {
      const before = { monthly_price_usd: c.variant.monthlyPriceUsd, monthly_price_ars: c.variant.monthlyPriceArs };
      if (!(await write("room_type_rate_variants", c.variant.id, before, { monthly_price_usd: c.monthlyPriceUsd, monthly_price_ars: c.monthlyPriceArs }))) {
        await restore();
        return { ok: false };
      }
    }
    const from = cheapestVariant(converted)!;
    const before = { monthly_price_usd: Number(type.monthly_price_usd), monthly_price_ars: type.monthly_price_ars != null ? Number(type.monthly_price_ars) : null };
    const next = { monthly_price_usd: from.monthlyPriceUsd, monthly_price_ars: from.monthlyPriceArs ?? usdToArsRounded(from.monthlyPriceUsd, arsPerUsd) };
    if (!(await write("room_types", typeId, before, next))) {
      await restore();
      return { ok: false };
    }
  }
  return { ok: true, restore };
}

/**
 * Deja `room_types.monthly_price_*` igual a la variante más barata («desde», DR94 b) en los tipos dados. Se usa si un guardado de precios
 * se cortó a mitad. Los tipos sin variantes activas no se tocan. Nunca lanza.
 */
export async function syncTypesFromPrice(
  admin: SupabaseClient,
  params: { residenceId: string; roomTypeIds: string[]; currency: "USD" | "ARS"; arsPerUsd: number; changedByUserId: string },
): Promise<void> {
  const { residenceId, currency, arsPerUsd } = params;
  try {
    const load = await loadActiveVariants(admin, residenceId, { roomTypeIds: params.roomTypeIds });
    const { data: types } = await admin
      .from("room_types")
      .select("id, monthly_price_usd, monthly_price_ars")
      .eq("residence_id", residenceId)
      .in("id", Object.keys(load.byType));
    for (const type of types ?? []) {
      const from = cheapestVariant(load.byType[type.id as string])!;
      const next = { usd: from.monthlyPriceUsd, ars: from.monthlyPriceArs ?? usdToArsRounded(from.monthlyPriceUsd, arsPerUsd) };
      const oldNative = Number(currency === "ARS" ? type.monthly_price_ars : type.monthly_price_usd);
      const newNative = currency === "ARS" ? next.ars : next.usd;
      if (oldNative === newNative) continue;
      const { error } = await admin
        .from("room_types")
        .update({ monthly_price_usd: next.usd, monthly_price_ars: next.ars })
        .eq("id", type.id)
        .eq("residence_id", residenceId);
      if (error) {
        console.error("[tarifas] from-price sync failed:", error.code, error.message);
        continue;
      }
      await logTariffChange(admin, {
        residenceId,
        roomTypeId: type.id as string,
        changedByUserId: params.changedByUserId,
        fieldName: "monthly_price",
        oldValue: oldNative,
        newValue: newNative,
        currencyCode: currency,
      });
    }
  } catch (error) {
    console.error("[tarifas] from-price sync threw:", error);
  }
}
