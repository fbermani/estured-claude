"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth/session";
import { assertResidencePermission } from "@/lib/residences/access";
import { createAuditLog } from "@/lib/audit";
import { logTariffChange } from "@/lib/residences/tariffLog";
import { isMissingSchemaError } from "@/lib/stayChange/schema";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { arsToUsdExact, parseRateCurrency } from "@/lib/pricing/rateDisplay";
import { roundArs, usdToArs } from "@/lib/mock/exchange";
import { syncTypesFromPrice } from "@/lib/tarifas/variantsDb";
import {
  assignVariantIds,
  parseEnrollmentGrid,
  parseEnrollmentGridInput,
  parseMinimumStayGrid,
  parseMinimumStayGridInput,
  parseRoomTypeRatesInput,
  type ParsedRoomTypeRates,
  type RoomTypeRatesDraft,
} from "@/lib/tarifas/rules";

export type TarifasActionState = { status: "success" | "error"; message: string };

const MAX_MONTHLY_PRICE_USD = 100_000;
const MAX_MONTHLY_PRICE_ARS = 100_000_000;
const SAVE_ERROR = "No pudimos guardar los cambios. Revisá tu conexión y probá de nuevo. Lo que cargaste sigue acá.";
const PARTIAL_SAVE_ERROR = "Guardamos solo una parte de los precios. Lo que cargaste sigue acá: volvé a guardar para completar el resto.";
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Acciones del módulo «Tarifas» (DR94, migración 0126). Se publican al guardar, sin aprobación del admin (P6), y se auditan en
 * `tariff_change_logs` (alerta automática si un precio varía más de 15 %) y en `audit_logs`. Requieren `profile.edit` (P8).
 * Las solicitudes ya enviadas no se tocan: congelaron sus condiciones en el snapshot.
 */
async function guard(residenceId: string) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { error: "Tu sesión expiró. Volvé a iniciar sesión." } as const;
  const admin = getSupabaseAdmin();
  if (!admin) return { error: "No disponible en este momento. Probá más tarde." } as const;
  if (!UUID.test(residenceId)) return { error: "No tenés acceso a esta residencia." } as const;
  const access = await assertResidencePermission(admin, sessionUser.id, residenceId, "profile.edit");
  if (!access.ok) return { error: access.error } as const;
  return { admin, userId: sessionUser.id, actorRole: access.actorRole } as const;
}

function revalidateTarifas(residenceId: string) {
  revalidatePath(`/residence/${residenceId}/tarifas`);
  revalidatePath(`/residence/${residenceId}/profile`);
  revalidateTag("public-ficha");
  revalidateTag("catalog");
}

type ExistingVariant = { id: string; room_type_id: string; label: string; monthly_price_usd: number; monthly_price_ars: number | null; sort_order: number };

/** Guarda precios por tipo y sus variantes (DR94 b). El precio del tipo queda igual a la variante más barata («desde»). */
export async function saveRoomTypeRates(residenceId: string, drafts: RoomTypeRatesDraft[]): Promise<TarifasActionState> {
  const g = await guard(residenceId);
  if ("error" in g) return { status: "error", message: g.error ?? SAVE_ERROR };
  const { admin, userId, actorRole } = g;
  if (!Array.isArray(drafts) || drafts.length === 0 || drafts.length > 20) return { status: "error", message: "No hay precios para guardar." };

  const { data: residence } = await admin.from("residences").select("rate_currency").eq("id", residenceId).maybeSingle();
  if (!residence) return { status: "error", message: "No encontramos la residencia." };
  const currency = parseRateCurrency(residence.rate_currency);
  const maxPrice = currency === "ARS" ? MAX_MONTHLY_PRICE_ARS : MAX_MONTHLY_PRICE_USD;

  const { data: types, error: typesError } = await admin
    .from("room_types")
    .select("id, name, monthly_price_usd, monthly_price_ars")
    .eq("residence_id", residenceId)
    .eq("is_active", true);
  if (typesError || !types) return { status: "error", message: SAVE_ERROR };
  const typeById = new Map(types.map((t) => [t.id as string, t]));

  // Validación completa ANTES de escribir nada (IDOR incluido: cada tipo tiene que ser de esta residencia).
  const parsed: ParsedRoomTypeRates[] = [];
  for (const draft of drafts) {
    const type = typeById.get(String(draft?.roomTypeId ?? ""));
    if (!type) return { status: "error", message: "Uno de los tipos de habitación no es válido." };
    if (parsed.some((p) => p.roomTypeId === type.id)) return { status: "error", message: `${type.name} está repetido. Recargá la página y probá de nuevo.` };
    const result = parseRoomTypeRatesInput(draft, currency, maxPrice);
    if (!result.ok) return { status: "error", message: `${type.name}: ${result.error}` };
    parsed.push(result.value);
  }

  const { data: existingRows, error: variantsError } = await admin
    .from("room_type_rate_variants")
    .select("id, room_type_id, label, monthly_price_usd, monthly_price_ars, sort_order")
    .eq("residence_id", residenceId)
    .eq("is_active", true);
  const variantsReady = !isMissingSchemaError(variantsError);
  if (variantsError && variantsReady) return { status: "error", message: SAVE_ERROR };
  if (!variantsReady && parsed.some((p) => p.variants.length > 0)) {
    return { status: "error", message: "Muy pronto vas a poder usar variantes de tarifa. Por ahora guardá una tarifa por tipo." };
  }
  const existing = ((existingRows ?? []) as ExistingVariant[]).map((v) => ({ ...v, monthly_price_usd: Number(v.monthly_price_usd) }));
  for (const p of parsed) {
    const own = existing.filter((v) => v.room_type_id === p.roomTypeId);
    const sentIds = p.variants.map((v) => v.id).filter((id): id is string => id !== null);
    if (sentIds.some((id) => !own.some((e) => e.id === id))) return { status: "error", message: "Una de las variantes no es válida." };
    if (new Set(sentIds).size !== sentIds.length) return { status: "error", message: "Una de las variantes está repetida." };
    p.variants = assignVariantIds(p.variants, own);
  }

  const rate = await getCurrentExchangeRate();
  const toStored = (native: number) =>
    currency === "ARS"
      ? { usd: arsToUsdExact(native, rate.arsPerUsd), ars: roundArs(native) }
      : { usd: native, ars: roundArs(usdToArs(native, rate.arsPerUsd)) };
  const nativeOf = (row: { monthly_price_usd: unknown; monthly_price_ars: unknown }) =>
    currency === "ARS" ? Number(row.monthly_price_ars) || null : Number(row.monthly_price_usd) || null;

  let changes = 0;
  try {
    for (const p of parsed) {
      const type = typeById.get(p.roomTypeId)!;
      const current = existing.filter((v) => v.room_type_id === p.roomTypeId);
      const keepIds = new Set(p.variants.map((v) => v.id).filter(Boolean));
      // 1. Quitar (desactivar) las que ya no están; primero, así un nombre liberado se puede reusar.
      for (const v of current.filter((c) => !keepIds.has(c.id))) {
        const { error } = await admin.from("room_type_rate_variants").update({ is_active: false }).eq("id", v.id).eq("residence_id", residenceId);
        if (error) throw error;
        changes++;
        await logTariffChange(admin, { residenceId, roomTypeId: p.roomTypeId, changedByUserId: userId, fieldName: "variant_removed", oldValue: v.label, newValue: null, currencyCode: currency });
      }
      // 2. Actualizar las que siguen y 3. crear las nuevas.
      for (const v of p.variants) {
        const stored = toStored(v.price);
        if (v.id) {
          const before = current.find((c) => c.id === v.id)!;
          const oldNative = nativeOf(before);
          if (before.label === v.label && oldNative === v.price && before.sort_order === v.sortOrder) continue;
          const priceChanged = oldNative !== v.price;
          const { error } = await admin
            .from("room_type_rate_variants")
            .update({
              label: v.label,
              sort_order: v.sortOrder,
              ...(priceChanged ? { monthly_price_usd: stored.usd, monthly_price_ars: currency === "ARS" ? stored.ars : null } : {}),
            })
            .eq("id", v.id)
            .eq("residence_id", residenceId);
          if (error) throw error;
          changes++;
          if (priceChanged) {
            await logTariffChange(admin, { residenceId, roomTypeId: p.roomTypeId, changedByUserId: userId, fieldName: "variant_price", oldValue: oldNative, newValue: v.price, currencyCode: currency });
          }
        } else {
          const { error } = await admin.from("room_type_rate_variants").insert({
            residence_id: residenceId,
            room_type_id: p.roomTypeId,
            label: v.label,
            monthly_price_usd: stored.usd,
            monthly_price_ars: currency === "ARS" ? stored.ars : null,
            sort_order: v.sortOrder,
            created_by: userId,
          });
          if (error) throw error;
          changes++;
          await logTariffChange(admin, { residenceId, roomTypeId: p.roomTypeId, changedByUserId: userId, fieldName: "variant_created", oldValue: null, newValue: `${v.label}: ${v.price}`, currencyCode: currency });
        }
      }
      // 4. Precio del tipo = tarifa única o «desde» (la variante más barata). Buscador, orden y filtros siguen leyendo `room_types`.
      const oldTypeNative = nativeOf(type);
      if (oldTypeNative !== p.fromPrice) {
        const stored = toStored(p.fromPrice);
        const { error } = await admin
          .from("room_types")
          .update({ monthly_price_usd: stored.usd, monthly_price_ars: stored.ars })
          .eq("id", p.roomTypeId)
          .eq("residence_id", residenceId);
        if (error) throw error;
        changes++;
        await logTariffChange(admin, { residenceId, roomTypeId: p.roomTypeId, changedByUserId: userId, fieldName: "monthly_price", oldValue: oldTypeNative, newValue: p.fromPrice, currencyCode: currency });
      }
    }
  } catch (error) {
    console.error("[tarifas] save rates failed:", error);
    // Se cortó a mitad: el «desde» de cada tipo queda igual a la variante más barata que quedó activa (buscador y ficha leen ese precio).
    await syncTypesFromPrice(admin, { residenceId, roomTypeIds: parsed.map((p) => p.roomTypeId), currency, arsPerUsd: rate.arsPerUsd, changedByUserId: userId });
    revalidateTarifas(residenceId);
    const duplicate = (error as { code?: string } | null)?.code === "23505";
    if (duplicate) return { status: "error", message: "Ya hay una variante con ese nombre en ese tipo." };
    return { status: "error", message: changes > 0 ? PARTIAL_SAVE_ERROR : SAVE_ERROR };
  }

  if (changes === 0) return { status: "success", message: "No había cambios para guardar." };
  await createAuditLog(admin, {
    actorUserId: userId,
    actorRole,
    action: "residence_rates_updated",
    entityType: "residences",
    entityId: residenceId,
    newValue: { currency, types: parsed.map((p) => ({ room_type_id: p.roomTypeId, from_price: p.fromPrice, variants: p.variants.map((v) => ({ label: v.label, price: v.price })) })) },
  });
  revalidateTarifas(residenceId);
  return { status: "success", message: "Precios guardados. Ya se ven en tu ficha." };
}

async function readGrids(admin: SupabaseClient, residenceId: string) {
  const { data, error } = await admin
    .from("residences")
    .select("enrollment_fee_mode, minimum_stay_months, enrollment_percent_by_month, minimum_stay_by_month")
    .eq("id", residenceId)
    .maybeSingle();
  if (error) return { missing: isMissingSchemaError(error), row: null } as const;
  return { missing: false, row: data } as const;
}

const gridText = (grid: (number | null)[] | null) => (grid ? grid.map((v) => (v == null ? "-" : String(v))).join(",") : null);

/** Matrícula según el mes de ingreso (DR94 d): 12 porcentajes de 0 a 100. Todo 100 % se guarda como null. */
export async function saveEnrollmentByMonth(residenceId: string, grid: unknown): Promise<TarifasActionState> {
  const g = await guard(residenceId);
  if ("error" in g) return { status: "error", message: g.error ?? SAVE_ERROR };
  const { admin, userId, actorRole } = g;
  const read = await readGrids(admin, residenceId);
  if (read.missing) return { status: "error", message: "Muy pronto vas a poder usar la matrícula por mes." };
  if (!read.row) return { status: "error", message: SAVE_ERROR };
  const parsed = parseEnrollmentGridInput(grid, read.row.enrollment_fee_mode != null);
  if (!parsed.ok) return { status: "error", message: parsed.error };
  const before = parseEnrollmentGrid(read.row.enrollment_percent_by_month);
  if (gridText(before) === gridText(parsed.value)) return { status: "success", message: "No había cambios para guardar." };
  const { error } = await admin.from("residences").update({ enrollment_percent_by_month: parsed.value }).eq("id", residenceId);
  if (error) {
    console.error("[tarifas] save enrollment grid failed:", error);
    return { status: "error", message: SAVE_ERROR };
  }
  await logTariffChange(admin, { residenceId, changedByUserId: userId, fieldName: "enrollment_by_month", oldValue: gridText(before), newValue: gridText(parsed.value) });
  await createAuditLog(admin, {
    actorUserId: userId,
    actorRole,
    action: "residence_enrollment_by_month_updated",
    entityType: "residences",
    entityId: residenceId,
    oldValue: { enrollment_percent_by_month: before },
    newValue: { enrollment_percent_by_month: parsed.value },
  });
  revalidateTarifas(residenceId);
  return { status: "success", message: "Matrícula guardada. Ya se ve en tu ficha." };
}

/** Estadía mínima según el mes de ingreso (DR94 f): cada mes vacío (= general) o menor al general. Sin aprobación (P6). */
export async function saveMinimumStayByMonth(residenceId: string, grid: unknown): Promise<TarifasActionState> {
  const g = await guard(residenceId);
  if ("error" in g) return { status: "error", message: g.error ?? SAVE_ERROR };
  const { admin, userId, actorRole } = g;
  const read = await readGrids(admin, residenceId);
  if (read.missing) return { status: "error", message: "Muy pronto vas a poder usar la estadía mínima por mes." };
  if (!read.row) return { status: "error", message: SAVE_ERROR };
  const general = read.row.minimum_stay_months != null ? Number(read.row.minimum_stay_months) : null;
  const parsed = parseMinimumStayGridInput(grid, general);
  if (!parsed.ok) return { status: "error", message: parsed.error };
  const before = parseMinimumStayGrid(read.row.minimum_stay_by_month);
  if (gridText(before) === gridText(parsed.value)) return { status: "success", message: "No había cambios para guardar." };
  const { error } = await admin.from("residences").update({ minimum_stay_by_month: parsed.value }).eq("id", residenceId);
  if (error) {
    console.error("[tarifas] save minimum stay grid failed:", error);
    return { status: "error", message: SAVE_ERROR };
  }
  await logTariffChange(admin, { residenceId, changedByUserId: userId, fieldName: "minimum_stay_by_month", oldValue: gridText(before), newValue: gridText(parsed.value) });
  await createAuditLog(admin, {
    actorUserId: userId,
    actorRole,
    action: "residence_minimum_stay_by_month_updated",
    entityType: "residences",
    entityId: residenceId,
    oldValue: { minimum_stay_by_month: before },
    newValue: { minimum_stay_by_month: parsed.value },
  });
  revalidateTarifas(residenceId);
  return { status: "success", message: "Estadía mínima guardada. Ya se ve en tu ficha." };
}
