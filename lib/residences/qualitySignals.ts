import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Señales de calidad por residencia (DR80 (i), (i2), (j); DR81 (m)). Dato interno: solo lo ve el admin, nunca penaliza solo (docs/20 §29).
 *
 * Universo: solicitudes que llegaron a contacto (`contact_established_at`) en los últimos 90 días.
 * Caso (cada solicitud cuenta UNA vez, según su estado actual):
 *  - contacto sin «Pago recibido»: la solicitud venció `expired_no_student_payment`;
 *  - fee vencido o dado por no pagado: el fee de su reserva inicial está `expired` (dar por no pagado deja el fee en `expired`, DR80 (f));
 *  - revocación: su reserva quedó con `cancellation_reason_code = 'student_revocation_right'`.
 * Un fee reabierto y luego pagado ya no está `expired`, por eso no cuenta. Las renovaciones quedan fuera (fee sin reserva).
 * Sin migración de vista: se calcula en TypeScript con service role (el cliente que se pasa).
 */
export const QUALITY_SIGNALS_WINDOW_DAYS = 90;
export const QUALITY_ALERT_MIN_CASES = 3;
export const QUALITY_ALERT_MIN_SHARE = 0.5;

export type QualitySignals = {
  /** Solicitudes de los últimos 90 días que llegaron a contacto. */
  contacts: number;
  /** Solicitudes con al menos una señal (cada una cuenta una vez). */
  cases: number;
  /** Desglose informativo: una solicitud con dos señales suma en cada una, pero en `cases` una sola vez. */
  withoutPayment: number;
  feeOverdue: number;
  revocations: number;
};

/** Función pura de alerta: 3 casos o más y la mitad o más de los contactos. */
export function isQualityAlert(signals: Pick<QualitySignals, "contacts" | "cases">): boolean {
  if (signals.contacts <= 0) return false;
  return signals.cases >= QUALITY_ALERT_MIN_CASES && signals.cases / signals.contacts >= QUALITY_ALERT_MIN_SHARE;
}

const PAGE = 1000;
const CHUNK = 150;

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

type AppRow = { id: string; residence_id: string; status: string; contact_established_at: string | null };
type ReservationRow = { id: string; application_request_id: string; cancellation_reason_code: string | null };
type FeeRow = { reservation_id: string | null; status: string };

/** Señales por `residence_id`. Lanza si una lectura falla: quien la use decide cómo degradar. */
export async function computeQualitySignals(
  admin: SupabaseClient,
  opts: { now?: Date; windowDays?: number } = {},
): Promise<Map<string, QualitySignals>> {
  const now = opts.now ?? new Date();
  const sinceIso = new Date(now.getTime() - (opts.windowDays ?? QUALITY_SIGNALS_WINDOW_DAYS) * 86_400_000).toISOString();

  const apps: AppRow[] = [];
  let lastId: string | null = null;
  for (;;) {
    let q = admin
      .from("application_requests")
      .select("id, residence_id, status, contact_established_at")
      .gte("contact_established_at", sinceIso)
      .order("id", { ascending: true })
      .limit(PAGE);
    if (lastId) q = q.gt("id", lastId);
    const { data, error } = await q;
    if (error) throw new Error(`qualitySignals: lectura de solicitudes falló (${error.code ?? ""} ${error.message})`);
    const page = (data ?? []) as AppRow[];
    for (const row of page) if (row.contact_established_at) apps.push(row);
    if (page.length < PAGE) break;
    lastId = page[page.length - 1].id;
  }

  const reservations: ReservationRow[] = [];
  for (const ids of chunks(apps.map((a) => a.id), CHUNK)) {
    const { data, error } = await admin
      .from("reservations")
      .select("id, application_request_id, cancellation_reason_code")
      .in("application_request_id", ids);
    if (error) throw new Error(`qualitySignals: lectura de reservas falló (${error.code ?? ""} ${error.message})`);
    reservations.push(...((data ?? []) as ReservationRow[]));
  }

  const overdueReservationIds = new Set<string>();
  for (const ids of chunks(reservations.map((r) => r.id), CHUNK)) {
    const { data, error } = await admin.from("estured_fee_payments").select("reservation_id, status").in("reservation_id", ids);
    if (error) throw new Error(`qualitySignals: lectura de fees falló (${error.code ?? ""} ${error.message})`);
    for (const fee of (data ?? []) as FeeRow[]) if (fee.reservation_id && fee.status === "expired") overdueReservationIds.add(fee.reservation_id);
  }

  const revoked = new Set<string>();
  const overdue = new Set<string>();
  for (const r of reservations) {
    if (r.cancellation_reason_code === "student_revocation_right") revoked.add(r.application_request_id);
    if (overdueReservationIds.has(r.id)) overdue.add(r.application_request_id);
  }

  const result = new Map<string, QualitySignals>();
  for (const a of apps) {
    const s = result.get(a.residence_id) ?? { contacts: 0, cases: 0, withoutPayment: 0, feeOverdue: 0, revocations: 0 };
    const noPayment = a.status === "expired_no_student_payment";
    const feeOver = overdue.has(a.id);
    const revocation = revoked.has(a.id);
    s.contacts += 1;
    if (noPayment) s.withoutPayment += 1;
    if (feeOver) s.feeOverdue += 1;
    if (revocation) s.revocations += 1;
    if (noPayment || feeOver || revocation) s.cases += 1;
    result.set(a.residence_id, s);
  }
  return result;
}
