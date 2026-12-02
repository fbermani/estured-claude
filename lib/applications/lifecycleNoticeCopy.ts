import { deadlineParts } from "@/lib/applications/paymentDeadlineAlerts";

/**
 * Textos de los avisos del ciclo de la solicitud (DR81 (d) a (g)): S6 promovida, S9 pausada, S10 reactivada, S12 vence sin respuesta,
 * S13 contacto por vencer, S14 vence sin pago y S19 reabierta; Ola 3: S11 rechazada, S17 ajuste por vencer, S18 ajuste vencido y F-16
 * cerrada por otra reserva confirmada. Módulo PURO. Voseo, tono positivo, sin culpar a la residencia y sin
 * prometer disponibilidad. Sin montos ni motivos del admin. `studentName` es el nombre corto para el familiar; en los mails se pasa
 * «tu familiar» para que no viajen nombres. La residencia tiene sus textos en `notifyResidenceTeam`.
 */
export type LifecycleEvent =
  | "promoted"
  | "paused"
  | "reactivated"
  | "reopened"
  | "expired_no_response"
  | "expired_no_payment"
  | "contact_expiring"
  | "rejected"
  | "offer_expiring"
  | "offer_expired"
  | "closed_other_confirmed";
export type LifecycleAudience = "student" | "family";
export type LifecycleCopy = { title: string; body: string };

const SUBJECT_TO_CONFIRMATION = "La solicitud sigue sujeta a confirmación.";

export function lifecycleCopy(input: {
  event: LifecycleEvent;
  audience: LifecycleAudience;
  residenceName: string;
  studentName: string;
  deadlineIso?: string | null;
}): LifecycleCopy {
  const { event, audience, residenceName: res, studentName: name } = input;
  const mine = audience === "student";
  // Sujeto de la solicitud: «tu solicitud» (estudiante) o «la solicitud de X» (familiar).
  const request = mine ? "tu solicitud" : `la solicitud de ${name}`;
  const Request = mine ? "Tu solicitud" : `La solicitud de ${name}`;
  switch (event) {
    case "promoted":
      return {
        title: `${Request} a ${res} ya está en revisión`,
        body: `Se liberó un lugar y la residencia ya puede ver ${request}. Tiene 48 horas para responder. ${SUBJECT_TO_CONFIRMATION}`,
      };
    case "paused":
      return {
        title: `${Request} a ${res} quedó en pausa`,
        body: `${mine ? "Otra solicitud tuya avanzó" : `Otra solicitud de ${name} avanzó`} con una residencia, así que esta espera. Si la otra no sigue adelante, se reactiva sola.`,
      };
    case "reactivated":
      return {
        title: `Reactivamos ${request} a ${res}`,
        body: `La otra solicitud ya no sigue en curso, así que esta vuelve a estar activa. La residencia tiene 48 horas para responder. ${SUBJECT_TO_CONFIRMATION}`,
      };
    case "reopened":
      return {
        title: `Reabrieron ${request} a ${res}`,
        body: `El equipo de EstuRed la volvió a abrir. La residencia tiene 48 horas para responder. ${SUBJECT_TO_CONFIRMATION}`,
      };
    case "expired_no_response":
      return {
        title: `${Request} a ${res} se cerró por plazo`,
        body: `Se cumplieron las 48 horas de respuesta y no hubo novedades. ${mine ? "Podés" : `${name} puede`} enviar la solicitud de nuevo o elegir otra residencia desde la búsqueda.`,
      };
    case "expired_no_payment":
      return {
        title: `${Request} a ${res} venció`,
        body: `Se cumplió el plazo sin que avanzara el pago de la reserva. ${mine ? "Podés" : `${name} puede`} volver a enviar la solicitud de reserva; la disponibilidad se confirma con la residencia.`,
      };
    case "contact_expiring": {
      const when = input.deadlineIso ? deadlineParts(input.deadlineIso) : null;
      const until = when ? ` antes del ${when.fecha} a las ${when.hora}` : " en las próximas horas";
      return {
        title: `${Request} a ${res} vence pronto`,
        body: `Todavía falta habilitar el pago con la residencia. Si no avanza${until}, la solicitud vence. ¿Tenés dudas? Escribí a Soporte.`,
      };
    }
    case "rejected":
      return {
        title: `${Request} a ${res} no siguió adelante`,
        body: `Esta vez la residencia no pudo continuar. ${mine ? "Podés" : `${name} puede`} enviar una solicitud a otra residencia desde la búsqueda.`,
      };
    case "offer_expiring": {
      const when = input.deadlineIso ? deadlineParts(input.deadlineIso) : null;
      const until = when ? ` antes del ${when.fecha} a las ${when.hora}` : " en las próximas horas";
      return {
        title: `La propuesta de ajuste de ${res} vence pronto`,
        body: mine
          ? `Falta tu respuesta. Si no la respondés${until}, la solicitud se cierra. Podés aceptarla o rechazarla desde la solicitud.`
          : `Falta la respuesta de ${name}. Si no responde${until}, la solicitud se cierra.`,
      };
    }
    case "offer_expired":
      return {
        title: `La propuesta de ajuste de ${res} venció`,
        body: `Se cumplieron las 48 horas de respuesta y la solicitud se cerró. ${mine ? "Podés" : `${name} puede`} volver a enviar la solicitud de reserva; la disponibilidad se confirma con la residencia.`,
      };
    case "closed_other_confirmed":
      return {
        title: `${Request} a ${res} se cerró`,
        body: `Se confirmó otra reserva, así que esta solicitud en pausa se cerró. No hace falta que hagas nada más con ella.`,
      };
  }
}

/** Mail solo cuando hay un plazo para actuar o un resultado final (DR81 (b)). */
export const LIFECYCLE_MAIL_EVENTS: ReadonlySet<LifecycleEvent> = new Set<LifecycleEvent>([
  "expired_no_response",
  "expired_no_payment",
  "contact_expiring",
  "rejected",
  "offer_expiring",
  "offer_expired",
]);

/** Categoría de push: vencimientos y plazos = `deadlines`; el resto, `requests_reservations`. */
export function lifecycleCategory(event: LifecycleEvent): "deadlines" | "requests_reservations" {
  return event === "expired_no_response" ||
    event === "expired_no_payment" ||
    event === "contact_expiring" ||
    event === "offer_expiring" ||
    event === "offer_expired"
    ? "deadlines"
    : "requests_reservations";
}
