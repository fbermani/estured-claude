import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyStudentCircle, type CircleAudience, type CircleCopy } from "@/lib/notifications/notifyStudentCircle";
import { notifyResidenceTeam, type ResidenceTeamEvent } from "@/lib/residences/notifyResidenceTeam";
import type { NotificationCategory } from "@/lib/notifications/categories";

/**
 * DR81 (i), Ola 4: avisos de los momentos del fee que no son un resultado final.
 *  - `in_review` (F-6, «No recibí el pago»): el estudiante se entera aunque pague otro; la residencia ve solo «el pago del fee está en revisión»
 *    (sin montos, sin pagador, sin el motivo del admin). El pagador ya recibe «Todavía no encontramos tu pago» por `notifyFeePayer`.
 *  - `window_reopened` (F-9, plazo reabierto): el estudiante (con mail, hay un plazo) y la residencia. El pagador y el familiar ya reciben el suyo.
 *  - `paid_unconfirmed` (F-10, fee cobrado con la reserva sin confirmar): estudiante, familiar, pagador y residencia. El admin ya recibe su alerta.
 * Nunca prometen disponibilidad ni culpan a nadie. Se invocan SOLO tras la transición real (UPDATE condicional). Nunca lanzan.
 */
export type FeeStateEvent = "in_review" | "window_reopened" | "paid_unconfirmed";

const RESIDENCE_EVENT: Record<FeeStateEvent, ResidenceTeamEvent> = {
  in_review: "reservation_fee_in_review",
  window_reopened: "reservation_fee_reopened",
  paid_unconfirmed: "reservation_fee_paid_unconfirmed",
};
const CATEGORY: Record<FeeStateEvent, NotificationCategory> = { in_review: "payments_fee", window_reopened: "deadlines", paid_unconfirmed: "payments_fee" };

/** Copy puro y testeable. `family` nombra al estudiante (tercera persona). */
export function buildFeeStateCopy(event: FeeStateEvent, audience: CircleAudience, residenceName: string, studentName: string): CircleCopy {
  const who = audience === "family" ? studentName : null;
  switch (event) {
    case "in_review":
      return {
        title: "El pago del fee está en revisión",
        body: `EstuRed está revisando el pago del fee de la reserva en ${residenceName}. Si hace falta algo, te avisamos por acá. La reserva sigue sujeta a confirmación.`,
      };
    case "window_reopened":
      return {
        title: "Se reabrió el plazo para pagar el fee",
        body: `El equipo de EstuRed reabrió el pago del fee de la reserva en ${residenceName}: quien paga tiene 48 horas más. La reserva sigue sujeta a confirmación.`,
      };
    case "paid_unconfirmed":
      return audience === "family"
        ? {
            title: `Recibimos el pago del fee de ${who}`,
            body: `Registramos el pago del fee EstuRed de la reserva de ${who} en ${residenceName}. Estamos terminando de confirmarla y te avisamos por acá. La reserva sigue sujeta a confirmación.`,
          }
        : {
            title: "Recibimos el pago del fee",
            body: `Registramos el pago del fee EstuRed de la reserva en ${residenceName}. Estamos terminando de confirmarla y te avisamos por acá. La reserva sigue sujeta a confirmación.`,
          };
  }
}

export async function notifyFeeState(
  admin: SupabaseClient,
  params: { event: FeeStateEvent; reservationId: string; payerUserId: string | null },
): Promise<void> {
  try {
    const { data: reservation } = await admin
      .from("reservations")
      .select("student_profile_id, residence_id, application_request_id")
      .eq("id", params.reservationId)
      .maybeSingle();
    if (!reservation?.student_profile_id) return;
    const { data: residence } = await admin.from("residences").select("name").eq("id", reservation.residence_id as string).maybeSingle();
    const residenceName = (residence?.name as string | undefined) ?? "la residencia";
    const { event } = params;
    const everyone = event === "paid_unconfirmed";

    await notifyStudentCircle(admin, {
      studentProfileId: reservation.student_profile_id as string,
      student: true,
      family: everyone,
      payerUserId: params.payerUserId,
      includePayer: everyone,
      // F-6 y F-9: el pagador ya recibe su aviso propio por otra vía.
      excludeUserIds: everyone || !params.payerUserId ? [] : [params.payerUserId],
      copy: (audience, studentName) => buildFeeStateCopy(event, audience, residenceName, studentName),
      entity: { type: "reservations", id: params.reservationId },
      category: CATEGORY[event],
      mail:
        event === "window_reopened"
          ? { href: () => `/students/dashboard`, cta: "Ir a EstuRed", footerNote: "Te llega este mail porque estás vinculado a una reserva en EstuRed." }
          : undefined,
    });

    if (reservation.residence_id && reservation.application_request_id) {
      await notifyResidenceTeam(admin, {
        residenceId: reservation.residence_id as string,
        event: RESIDENCE_EVENT[event],
        entityId: reservation.application_request_id as string,
      });
    }
  } catch (error) {
    console.error("[fee-state] notifyFeeState failed:", error);
  }
}
