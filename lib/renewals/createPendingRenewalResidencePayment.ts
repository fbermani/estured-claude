import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadCollectionChoice } from "@/lib/applications/collectionChoiceDb";
import { buildInstructionsSnapshot } from "@/lib/applications/reservationCollectionChoice";

/**
 * Crea la fila `external_residence_payments` en estado `pending` al
 * aceptar una oferta de renovación — mismo patrón que
 * `lib/applications/residencePayment.ts` (`createPendingResidencePayment`)
 * para la reserva inicial, pero vinculada por `renewal_offer_id` en vez
 * de `application_request_id` (migración 0017).
 *
 * DR93 (d): se usa el MISMO medio de pago de la reserva inicial. Si la reserva se cobró con «medios habilitados» y ese medio sigue
 * aceptado y con datos APROBADOS, se congelan `chosen_method` e `instructions_snapshot` (0102) con los datos de hoy. Si no (contacto
 * directo, medio dado de baja, migración ausente), la fila nace sin medio y la residencia coordina el pago. Sin monto esperado (supuesto
 * DR93: la pantalla muestra la oferta). Los datos de cobro nunca van a logs ni a la auditoría.
 */

const SCHEMA_MISSING_CODES = new Set(["42703", "42P01", "PGRST204", "PGRST205"]);

/** Medio y datos a congelar, o `null` si la renovación se coordina directamente con la residencia. Nunca lanza. */
export async function resolveRenewalCollection(
  admin: SupabaseClient,
  params: { reservationId: string; residenceId: string },
): Promise<{ chosen_method: string; instructions_snapshot: string } | null> {
  try {
    const { data: reservation } = await admin.from("reservations").select("application_request_id").eq("id", params.reservationId).maybeSingle();
    const applicationId = (reservation?.application_request_id as string | null | undefined) ?? null;
    if (!applicationId) return null;
    const { data: initial, error } = await admin
      .from("external_residence_payments")
      .select("chosen_method")
      .eq("application_request_id", applicationId)
      .maybeSingle();
    if (error) {
      if (!SCHEMA_MISSING_CODES.has(error.code ?? "")) console.error("[renewals] initial payment read failed:", error.code, error.message);
      return null;
    }
    const method = (initial?.chosen_method as string | null | undefined) ?? null;
    if (!method) return null;
    const choice = await loadCollectionChoice(admin, params.residenceId);
    if (choice.kind !== "ok") return null;
    // Mismo criterio que la reserva inicial: el medio tiene que seguir aceptado y con datos aprobados.
    if (!choice.ctx.methods.some((m) => m.key === method)) return null;
    const account = choice.accounts.get(method);
    if (!account) return null;
    const built = buildInstructionsSnapshot(method, account);
    return built.ok ? { chosen_method: method, instructions_snapshot: built.value } : null;
  } catch (error) {
    console.error("[renewals] resolveRenewalCollection threw:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

export async function createPendingRenewalResidencePayment(
  admin: SupabaseClient,
  params: { renewalOfferId: string; residenceId: string; studentProfileId: string; reservationId: string },
): Promise<void> {
  const base = {
    renewal_offer_id: params.renewalOfferId,
    reservation_id: params.reservationId,
    residence_id: params.residenceId,
    student_profile_id: params.studentProfileId,
    status: "pending",
  };
  const collection = await resolveRenewalCollection(admin, { reservationId: params.reservationId, residenceId: params.residenceId });
  let { error } = await admin.from("external_residence_payments").insert({ ...base, ...(collection ?? {}) });
  // 0102 sin aplicar: la fila nace como antes, sin medio.
  if (error && collection && SCHEMA_MISSING_CODES.has(error.code ?? "")) ({ error } = await admin.from("external_residence_payments").insert(base));
  if (error) {
    console.error("[renewals] no se pudo crear la fila pending de pago a residencia:", error.code, error.message);
  }
}
