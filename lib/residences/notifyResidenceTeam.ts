import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications/createNotification";
import type { NotificationCategory } from "@/lib/notifications/categories";
import { sendEmail } from "@/lib/email/sendEmail";
import { rowCan, type ResidencePermission } from "@/lib/residences/permissions";
import { getAppUrl } from "@/lib/appUrl";
import { teamEventMailAllowed } from "@/lib/security/mailQuota";

/**
 * Avisos al equipo de la residencia (owner + staff activos) en el loop central (Ciclo 63, docs/07: "notificar a la
 * residencia: Nueva solicitud recibida"). In-app + email, best-effort: nunca lanza ni tumba la acción que lo generó.
 *
 * El texto es deliberadamente genérico (sin nombre del estudiante ni datos personales: el email viaja por un tercero)
 * y no promete disponibilidad. El detalle se ve al entrar con el enlace.
 */
export type ResidenceTeamEvent = "new_application" | "new_waitlist_entry" | "new_renewal_request"
  | "renewal_fee_expired"
  | "reservation_fee_confirmed"
  | "reservation_fee_expired"
  | "renewal_fee_confirmed"
  | "changes_requested"
  | "verification_approved"
  | "verification_rejected"
  | "verification_expiring"
  | "team_member_joined"
  | "custom_amenity_approved"
  | "custom_amenity_rejected"
  | "new_resident_link_request"
  | "new_room_change_request"
  | "room_change_place_matched"
  // DR81 (d), (e), (f): ciclo de la solicitud. Sin nombres ni motivos; no culpan a la residencia.
  | "application_promoted_from_queue"
  | "application_reactivated"
  | "application_reopened"
  | "application_expired_no_response"
  | "application_expired_no_payment"
  | "application_contact_expiring"
  // DR81 (e), (g), Ola 3: plazo de respuesta por vencer (S7) y propuesta de ajuste vencida (S18).
  | "application_response_expiring"
  | "application_offer_expired"
  // Etapa 2b: el estudiante canceló su solicitud. Sin nombre ni motivo.
  | "application_cancelled_by_student"
  // DR81 (i), (j), (k), Ola 4: fee en revisión (F-6), plazo del fee reabierto (F-9), fee pagado con la reserva sin confirmar (F-10),
  // reserva cancelada (F-14, sin decir por qué) y ofertas de renovación por vencer, aceptada o rechazada (R4, R5).
  | "reservation_fee_in_review"
  | "reservation_fee_reopened"
  | "reservation_fee_paid_unconfirmed"
  | "reservation_cancelled"
  | "renewal_offer_expiring"
  | "renewal_offer_accepted"
  | "renewal_offer_rejected"
  // DR93 (d): el estudiante avisó que pagó la renovación a la residencia. Sin montos ni datos de cobro.
  | "renewal_payment_reported"
  // DR81 (l), Ola 5b: disponibilidad a 30 días sin actualizar (Q5) y habitaciones ocultas de las búsquedas a los 45 días (Q6).
  | "availability_stale"
  | "availability_hidden";

/**
 * DR81 Ola 4 (b): mail solo cuando hay un plazo para actuar o un resultado final. Estos avisos son un estado intermedio: salen en la app y por push.
 */
export const IN_APP_ONLY_EVENTS: ReadonlySet<ResidenceTeamEvent> = new Set<ResidenceTeamEvent>([
  "reservation_fee_in_review",
  "reservation_fee_reopened",
  "reservation_fee_paid_unconfirmed",
]);

/**
 * DR10: estos avisos van SOLO al dueño. El staff no puede actuar sobre ellos (la verificación y el equipo son del dueño),
 * así que recibirlos solo le generaría ruido o expectativas que no puede cumplir. El resto va a todo el equipo activo.
 */
export const OWNER_ONLY_EVENTS: ReadonlySet<ResidenceTeamEvent> = new Set<ResidenceTeamEvent>([
  "changes_requested",
  "verification_approved",
  "verification_rejected",
  "verification_expiring",
  "team_member_joined",
]);

/**
 * DR11: los avisos del día a día van al dueño y al staff que tiene el permiso para actuar sobre ellos (el staff sin el permiso solo
 * generaría ruido). Los eventos de `OWNER_ONLY_EVENTS` no figuran acá: van solo al dueño.
 */
export const PERMISSION_BY_EVENT: Partial<Record<ResidenceTeamEvent, ResidencePermission>> = {
  new_application: "applications.review_contact",
  new_waitlist_entry: "waitlist.manage",
  new_renewal_request: "renewals.manage",
  // Decisión 2026-11-15: el fee de una renovación venció sin pago; quien gestiona renovaciones tiene que volver a enviarla.
  renewal_fee_expired: "renewals.manage",
  // DR80 (d), (e): la residencia ve el resultado del fee (sin montos ni pagador); lo reciben el dueño y el staff con `payments.residence`.
  reservation_fee_confirmed: "payments.residence",
  reservation_fee_expired: "payments.residence",
  renewal_fee_confirmed: "payments.residence",
  // DR18: el staff que puede editar el perfil se entera de qué pasó con los ítems «Otro» que propuso.
  custom_amenity_approved: "profile.edit",
  custom_amenity_rejected: "profile.edit",
  // DR19: un estudiante alojado pide vincularse a la residencia; lo resuelve quien tiene `residents.manage`.
  new_resident_link_request: "residents.manage",
  // DR34: pedidos de cambio de habitación y plazas liberadas que coinciden con uno; los resuelve quien tiene `residents.manage`.
  new_room_change_request: "residents.manage",
  room_change_place_matched: "residents.manage",
  // DR81: quien revisa las solicitudes recibe el ciclo de cada una.
  application_promoted_from_queue: "applications.review_contact",
  application_reactivated: "applications.review_contact",
  application_reopened: "applications.review_contact",
  application_expired_no_response: "applications.review_contact",
  application_expired_no_payment: "applications.review_contact",
  application_contact_expiring: "applications.review_contact",
  application_response_expiring: "applications.review_contact",
  application_offer_expired: "applications.review_contact",
  application_cancelled_by_student: "applications.review_contact",
  // DR81 Ola 4: el fee y la cancelación de una reserva los ve quien tiene `payments.residence` (igual que el fee confirmado o vencido).
  reservation_fee_in_review: "payments.residence",
  reservation_fee_reopened: "payments.residence",
  reservation_fee_paid_unconfirmed: "payments.residence",
  reservation_cancelled: "payments.residence",
  renewal_offer_expiring: "renewals.manage",
  renewal_offer_accepted: "renewals.manage",
  renewal_offer_rejected: "renewals.manage",
  renewal_payment_reported: "renewals.manage",
  // DR81 (l): la disponibilidad la edita quien tiene «Habitaciones y disponibilidad» (el dueño siempre).
  availability_stale: "operations.rooms_availability",
  availability_hidden: "operations.rooms_availability",
};

/** DR61: categoría de push por evento. `none` = solo in-app. */
export const CATEGORY_BY_EVENT: Record<ResidenceTeamEvent, NotificationCategory> = {
  new_application: "requests_reservations",
  new_waitlist_entry: "none",
  new_renewal_request: "requests_reservations",
  renewal_fee_expired: "deadlines",
  reservation_fee_confirmed: "requests_reservations",
  reservation_fee_expired: "deadlines",
  renewal_fee_confirmed: "requests_reservations",
  changes_requested: "requests_reservations",
  verification_approved: "none",
  verification_rejected: "requests_reservations",
  verification_expiring: "deadlines",
  team_member_joined: "none",
  custom_amenity_approved: "none",
  custom_amenity_rejected: "none",
  new_resident_link_request: "requests_reservations",
  new_room_change_request: "requests_reservations",
  room_change_place_matched: "requests_reservations",
  application_promoted_from_queue: "requests_reservations",
  application_reactivated: "requests_reservations",
  application_reopened: "requests_reservations",
  application_expired_no_response: "deadlines",
  application_expired_no_payment: "deadlines",
  application_contact_expiring: "deadlines",
  application_response_expiring: "deadlines",
  application_offer_expired: "deadlines",
  application_cancelled_by_student: "requests_reservations",
  reservation_fee_in_review: "payments_fee",
  reservation_fee_reopened: "deadlines",
  reservation_fee_paid_unconfirmed: "payments_fee",
  reservation_cancelled: "requests_reservations",
  renewal_offer_expiring: "deadlines",
  renewal_offer_accepted: "requests_reservations",
  renewal_offer_rejected: "requests_reservations",
  renewal_payment_reported: "requests_reservations",
  availability_stale: "deadlines",
  availability_hidden: "deadlines",
};

const ENTITY_BY_EVENT: Record<ResidenceTeamEvent, string> = {
  new_application: "application_requests",
  new_waitlist_entry: "waitlist_entries",
  new_renewal_request: "renewal_requests",
  renewal_fee_expired: "renewal_offers",
  reservation_fee_confirmed: "application_requests",
  reservation_fee_expired: "application_requests",
  renewal_fee_confirmed: "renewal_offers",
  // Ciclo 66: el destino de la campana es el Panel (`notificationHref` área residencia, entidad `residences`).
  changes_requested: "residences",
  verification_approved: "residences",
  verification_rejected: "residences",
  verification_expiring: "residences",
  // Ciclo 73 (DR10): el destino de la campana es la pantalla Equipo (`notificationHref`, entidad `residence_team`, id = residencia).
  team_member_joined: "residence_team",
  custom_amenity_approved: "residences",
  custom_amenity_rejected: "residences",
  new_resident_link_request: "residences",
  new_room_change_request: "room_change_requests",
  room_change_place_matched: "room_change_place_alerts",
  application_promoted_from_queue: "application_requests",
  application_reactivated: "application_requests",
  application_reopened: "application_requests",
  application_expired_no_response: "application_requests",
  application_expired_no_payment: "application_requests",
  application_contact_expiring: "application_requests",
  application_response_expiring: "application_requests",
  application_offer_expired: "application_requests",
  application_cancelled_by_student: "application_requests",
  reservation_fee_in_review: "application_requests",
  reservation_fee_reopened: "application_requests",
  reservation_fee_paid_unconfirmed: "application_requests",
  reservation_cancelled: "application_requests",
  renewal_offer_expiring: "renewal_offers",
  renewal_offer_accepted: "renewal_offers",
  renewal_offer_rejected: "renewal_offers",
  renewal_payment_reported: "renewal_offers",
  // Ola 5b: el id es el de la residencia; la campana lleva a la pantalla de disponibilidad (`notificationHref`).
  availability_stale: "residence_availability",
  availability_hidden: "residence_availability",
};

function pathFor(event: ResidenceTeamEvent, residenceId: string, entityId: string): string {
  switch (event) {
    case "new_application":
    case "application_promoted_from_queue":
    case "application_reactivated":
    case "application_reopened":
    case "application_expired_no_response":
    case "application_expired_no_payment":
    case "application_contact_expiring":
    case "application_response_expiring":
    case "application_offer_expired":
    case "application_cancelled_by_student":
    case "reservation_fee_confirmed":
    case "reservation_fee_expired":
    case "reservation_fee_in_review":
    case "reservation_fee_reopened":
    case "reservation_fee_paid_unconfirmed":
    case "reservation_cancelled":
      return `/residence/${residenceId}/applications/${entityId}`;
    case "availability_stale":
    case "availability_hidden":
      return `/residence/${residenceId}/availability`;
    case "new_waitlist_entry":
      return `/residence/${residenceId}/waitlist`;
    case "new_renewal_request":
    case "renewal_fee_expired":
    case "renewal_fee_confirmed":
    case "renewal_offer_expiring":
    case "renewal_offer_accepted":
    case "renewal_offer_rejected":
    case "renewal_payment_reported":
      return `/residence/${residenceId}/renewals`;
    case "changes_requested":
    case "verification_approved":
    case "verification_rejected":
    case "verification_expiring":
      return `/residence/${residenceId}`;
    case "team_member_joined":
      return `/residence/${residenceId}/team`;
    case "custom_amenity_approved":
    case "custom_amenity_rejected":
      return `/residence/${residenceId}/profile`;
    case "new_resident_link_request":
      return `/residence/${residenceId}/residents`;
    case "new_room_change_request":
    case "room_change_place_matched":
      return `/residence/${residenceId}/residents?filtro=cambio-habitacion`;
  }
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Copy del aviso (puro, testeable). `path` es relativo a la app; el email le antepone la URL base. */
export function buildResidenceTeamMessage(
  event: ResidenceTeamEvent,
  residenceName: string,
): { title: string; body: string; subject: string; intro: string; cta: string } {
  switch (event) {
    case "new_application":
      return {
        title: `Tenés una solicitud nueva en ${residenceName}`,
        body: "Revisala y respondé dentro del plazo. La solicitud está sujeta a confirmación de tu parte.",
        subject: "EstuRed: tenés una solicitud nueva",
        intro: `Tenés una solicitud nueva en ${residenceName}.`,
        cta: "Ver la solicitud",
      };
    case "new_waitlist_entry":
      return {
        title: `Alguien se anotó en la lista de espera de ${residenceName}`,
        body: "Anotarse en la lista no implica disponibilidad: lo ves en la sección Lista de espera.",
        subject: "EstuRed: nueva persona en tu lista de espera",
        intro: `Alguien se anotó en la lista de espera de ${residenceName}.`,
        cta: "Ver la lista de espera",
      };
    case "new_renewal_request":
      return {
        title: `Un residente pidió renovar en ${residenceName}`,
        body: "Podés responder con una oferta desde la sección Renovaciones.",
        subject: "EstuRed: nuevo pedido de renovación",
        intro: `Un residente pidió renovar su estadía en ${residenceName}.`,
        cta: "Ver renovaciones",
      };
    case "renewal_fee_expired":
      return {
        title: `Venció el pago de una renovación en ${residenceName}`,
        body: "El fee EstuRed no se pagó a tiempo y la renovación quedó vencida. Para renovar, tenés que enviar una oferta nueva desde Renovaciones.",
        subject: "EstuRed: venció una renovación por falta de pago",
        intro: `El fee EstuRed de una renovación en ${residenceName} no se pagó a tiempo y la renovación quedó vencida. Para renovar, enviá una oferta nueva desde Renovaciones.`,
        cta: "Ver renovaciones",
      };
    // DR80 (d): solo el resultado. Sin montos, pagador, motivo del admin ni la palabra «revocación».
    case "reservation_fee_confirmed":
      return {
        title: `Se confirmó una reserva en ${residenceName}`,
        body: "El fee EstuRed quedó pagado y la reserva está confirmada. Podés ver el detalle en la solicitud.",
        subject: "EstuRed: se confirmó una reserva",
        intro: `Se confirmó una reserva en ${residenceName}: el fee EstuRed quedó pagado. Podés ver el detalle en la solicitud.`,
        cta: "Ver la solicitud",
      };
    case "reservation_fee_expired":
      return {
        title: `Una reserva en ${residenceName} no se confirmó`,
        body: "No pudimos completar el pago del fee EstuRed y la reserva se cerró. No hace falta que hagas nada: podés ver el detalle en la solicitud.",
        subject: "EstuRed: una reserva no se confirmó",
        intro: `Una reserva en ${residenceName} no se confirmó porque no pudimos completar el pago del fee EstuRed. No hace falta que hagas nada.`,
        cta: "Ver la solicitud",
      };
    case "renewal_fee_confirmed":
      return {
        title: `Se confirmó una renovación en ${residenceName}`,
        body: "El fee EstuRed quedó pagado y la renovación está confirmada. Podés verla en Renovaciones.",
        subject: "EstuRed: se confirmó una renovación",
        intro: `Se confirmó una renovación en ${residenceName}: el fee EstuRed quedó pagado.`,
        cta: "Ver renovaciones",
      };
    // DR81 (d), (e), (f): ciclo de la solicitud. Sin nombre del estudiante, motivo del admin ni montos; no culpan a la residencia ni prometen disponibilidad.
    case "application_promoted_from_queue":
      return {
        title: `Una solicitud pasó a tu bandeja en ${residenceName}`,
        body: "Se liberó un cupo y ya podés verla. Tenés 48 horas para responder. La solicitud está sujeta a confirmación de tu parte.",
        subject: "EstuRed: una solicitud pasó a tu bandeja",
        intro: `Se liberó un cupo en ${residenceName} y una solicitud ya está en tu bandeja. Tenés 48 horas para responder.`,
        cta: "Ver la solicitud",
      };
    case "application_reactivated":
      return {
        title: `Una solicitud volvió a tu bandeja en ${residenceName}`,
        body: "Estaba en pausa y se reactivó. Tenés 48 horas para responder. La solicitud está sujeta a confirmación de tu parte.",
        subject: "EstuRed: una solicitud volvió a tu bandeja",
        intro: `Una solicitud en pausa de ${residenceName} se reactivó. Tenés 48 horas para responder.`,
        cta: "Ver la solicitud",
      };
    case "application_reopened":
      return {
        title: `Reabrimos una solicitud en ${residenceName}`,
        body: "El equipo de EstuRed la volvió a abrir. Tenés 48 horas para responder. La solicitud está sujeta a confirmación de tu parte.",
        subject: "EstuRed: reabrimos una solicitud",
        intro: `El equipo de EstuRed reabrió una solicitud en ${residenceName}. Tenés 48 horas para responder.`,
        cta: "Ver la solicitud",
      };
    case "application_expired_no_response":
      return {
        title: `Una solicitud en ${residenceName} se cerró por plazo`,
        body: "Se cumplieron las 48 horas de respuesta y la solicitud se cerró. Las próximas llegan a tu bandeja. Si tenés dudas, escribí a Soporte.",
        subject: "EstuRed: una solicitud se cerró por plazo",
        intro: `Una solicitud en ${residenceName} se cerró porque se cumplió el plazo de respuesta de 48 horas. Las próximas llegan a tu bandeja.`,
        cta: "Ver la solicitud",
      };
    case "application_expired_no_payment":
      return {
        title: `Una solicitud en ${residenceName} venció sin pago`,
        body: "Se cumplió el plazo sin que avanzara el pago de la reserva y la solicitud se cerró. No hace falta que hagas nada.",
        subject: "EstuRed: una solicitud venció sin pago",
        intro: `Una solicitud en ${residenceName} venció porque se cumplió el plazo sin que avanzara el pago de la reserva. No hace falta que hagas nada.`,
        cta: "Ver la solicitud",
      };
    case "application_contact_expiring":
      return {
        title: `Una solicitud en ${residenceName} vence en 24 horas`,
        body: "Todavía no se habilitó el pago de la reserva. Si querés avanzar, habilitalo desde la solicitud antes de que venza.",
        subject: "EstuRed: una solicitud vence en 24 horas",
        intro: `Una solicitud en ${residenceName} vence en 24 horas: todavía no se habilitó el pago de la reserva. Si querés avanzar, habilitalo desde la solicitud.`,
        cta: "Ver la solicitud",
      };
    case "application_response_expiring":
      return {
        title: `Una solicitud en ${residenceName} vence en 24 horas`,
        body: "Todavía podés responderla desde la solicitud antes de que se cierre por plazo. La solicitud está sujeta a confirmación de tu parte.",
        subject: "EstuRed: una solicitud vence en 24 horas",
        intro: `Una solicitud en ${residenceName} vence en 24 horas. Podés responderla desde la solicitud antes de que se cierre por plazo.`,
        cta: "Ver la solicitud",
      };
    case "application_cancelled_by_student":
      return {
        title: `Una solicitud en ${residenceName} fue cancelada`,
        body: "La persona canceló su solicitud. No hace falta que hagas nada.",
        subject: "EstuRed: una solicitud fue cancelada",
        intro: `Una solicitud en ${residenceName} fue cancelada por la persona que la envió. No hace falta que hagas nada.`,
        cta: "Ver la solicitud",
      };
    case "application_offer_expired":
      return {
        title: `Una propuesta de ajuste en ${residenceName} venció`,
        body: "Se cumplió el plazo de la propuesta de ajuste y la solicitud se cerró. Si la persona sigue interesada, puede volver a enviarla. No hace falta que hagas nada.",
        subject: "EstuRed: una propuesta de ajuste venció",
        intro: `Una propuesta de ajuste en ${residenceName} venció y la solicitud se cerró. Si la persona sigue interesada, puede volver a enviarla. No hace falta que hagas nada.`,
        cta: "Ver la solicitud",
      };
    // DR81 (i), (j), (k), Ola 4: sin montos, pagador, nombres, motivos ni la palabra «revocación»; no prometen disponibilidad.
    case "reservation_fee_in_review":
      return {
        title: `El pago del fee de una reserva en ${residenceName} está en revisión`,
        body: "EstuRed está revisando el pago del fee. Te avisamos cuando haya un resultado: no hace falta que hagas nada por ahora.",
        subject: "EstuRed: el pago del fee de una reserva está en revisión",
        intro: `EstuRed está revisando el pago del fee de una reserva en ${residenceName}. Te avisamos cuando haya un resultado.`,
        cta: "Ver la solicitud",
      };
    case "reservation_fee_reopened":
      return {
        title: `Se reabrió el plazo del fee de una reserva en ${residenceName}`,
        body: "El pago del fee EstuRed tiene un plazo nuevo de 48 horas. No hace falta que hagas nada: te avisamos cuando haya un resultado.",
        subject: "EstuRed: se reabrió el plazo del fee de una reserva",
        intro: `El pago del fee EstuRed de una reserva en ${residenceName} tiene un plazo nuevo de 48 horas. Te avisamos cuando haya un resultado.`,
        cta: "Ver la solicitud",
      };
    case "reservation_fee_paid_unconfirmed":
      return {
        title: `Una reserva en ${residenceName} está terminando de confirmarse`,
        body: "El fee EstuRed ya está pagado y EstuRed está terminando de confirmar la reserva. Te avisamos cuando esté lista: no hace falta que hagas nada.",
        subject: "EstuRed: una reserva está terminando de confirmarse",
        intro: `El fee EstuRed de una reserva en ${residenceName} ya está pagado y EstuRed está terminando de confirmarla. Te avisamos cuando esté lista.`,
        cta: "Ver la solicitud",
      };
    case "reservation_cancelled":
      return {
        title: `Se canceló una reserva en ${residenceName}`,
        body: "La reserva quedó cancelada y ya no cuenta como confirmada. Podés ver el detalle en la solicitud.",
        subject: "EstuRed: se canceló una reserva",
        intro: `Se canceló una reserva en ${residenceName}: ya no cuenta como confirmada. Podés ver el detalle en la solicitud.`,
        cta: "Ver la solicitud",
      };
    case "renewal_offer_expiring":
      return {
        title: `Una oferta de renovación en ${residenceName} vence en 24 horas`,
        body: "El residente todavía puede responderla. Si el plazo se cumple, la oferta vence y podés enviar una nueva desde Renovaciones.",
        subject: "EstuRed: una oferta de renovación vence en 24 horas",
        intro: `Una oferta de renovación en ${residenceName} vence en 24 horas. El residente todavía puede responderla.`,
        cta: "Ver renovaciones",
      };
    case "renewal_offer_accepted":
      return {
        title: `Aceptaron tu oferta de renovación en ${residenceName}`,
        body: "Ahora sigue el pago a la residencia. Cuando lo recibas, registralo desde Renovaciones. La renovación está sujeta a confirmación.",
        subject: "EstuRed: aceptaron tu oferta de renovación",
        intro: `Aceptaron tu oferta de renovación en ${residenceName}. Ahora sigue el pago a la residencia: cuando lo recibas, registralo desde Renovaciones.`,
        cta: "Ver renovaciones",
      };
    case "renewal_payment_reported":
      return {
        title: `Un residente avisó que pagó su renovación en ${residenceName}`,
        body: "Revisá si recibiste el pago y confirmalo desde Renovaciones. Después sigue el fee EstuRed.",
        subject: "EstuRed: avisaron el pago de una renovación",
        intro: `Un residente avisó que pagó su renovación en ${residenceName}. Revisá si recibiste el pago y confirmalo desde Renovaciones.`,
        cta: "Ver renovaciones",
      };
    case "renewal_offer_rejected":
      return {
        title: `No aceptaron tu oferta de renovación en ${residenceName}`,
        body: "La oferta se cerró. No hace falta que hagas nada: podés ver el detalle en Renovaciones.",
        subject: "EstuRed: no aceptaron tu oferta de renovación",
        intro: `No aceptaron tu oferta de renovación en ${residenceName} y la oferta se cerró. No hace falta que hagas nada.`,
        cta: "Ver renovaciones",
      };
    // DR81 (l), Ola 5b: texto positivo, sin culpar ni prometer disponibilidad ni cantidad de solicitudes.
    case "availability_stale":
      return {
        title: `Actualizá la disponibilidad de ${residenceName}`,
        body: "Pasaron 30 días desde la última actualización. Tenerla al día te ayuda a gestionar mejor las solicitudes, es sin costo y mantiene tus habitaciones visibles en las búsquedas.",
        subject: "EstuRed: actualizá la disponibilidad de tu residencia",
        intro: `Pasaron 30 días desde la última actualización de disponibilidad de ${residenceName}. Tenerla al día te ayuda a gestionar mejor las solicitudes, es sin costo y mantiene tus habitaciones visibles en las búsquedas.`,
        cta: "Actualizar disponibilidad",
      };
    case "availability_hidden":
      return {
        title: `Tus habitaciones de ${residenceName} dejaron de verse en las búsquedas`,
        body: "Pasaron 45 días desde la última actualización y, por ahora, no se ven ni reciben solicitudes. Actualizá la disponibilidad y vuelven a mostrarse: te ayuda a gestionar tus solicitudes y es sin costo. Si tenés dudas, escribí a Soporte.",
        subject: "EstuRed: tus habitaciones dejaron de verse en las búsquedas",
        intro: `Pasaron 45 días desde la última actualización de disponibilidad de ${residenceName} y, por ahora, las habitaciones no se ven en las búsquedas. Actualizala y vuelven a mostrarse: te ayuda a gestionar tus solicitudes y es sin costo.`,
        cta: "Actualizar disponibilidad",
      };
    case "new_resident_link_request":
      return {
        title: `Un estudiante pidió vincularse a ${residenceName}`,
        body: "Revisá la solicitud en Residentes: nada se vincula hasta que la apruebes.",
        subject: "EstuRed: solicitud de vínculo de un residente",
        intro: `Alguien dice vivir en ${residenceName} y pidió vincular su cuenta. Nada se vincula hasta que lo apruebes.`,
        cta: "Ver solicitudes de vínculo",
      };
    // DR34: sin nombre ni preferencia del residente (el email viaja por un tercero); el detalle se ve en Residentes. No promete disponibilidad.
    case "new_room_change_request":
      return {
        title: `Un residente pidió cambiar de habitación en ${residenceName}`,
        body: "Revisá el pedido en Residentes. Queda sujeto a la disponibilidad de la residencia.",
        subject: "EstuRed: un residente pidió cambiar de habitación",
        intro: `Un residente de ${residenceName} pidió cambiar de habitación. Quedó anotado en Residentes, sujeto a la disponibilidad de la residencia.`,
        cta: "Ver el pedido",
      };
    case "room_change_place_matched":
      return {
        title: `Se liberó una plaza que busca un residente de ${residenceName}`,
        body: "Todavía no la publicamos como disponible. Elegí si se la ofrecés a ese residente, la ignorás o la publicás.",
        subject: "EstuRed: se liberó una plaza que busca un residente",
        intro: `Se liberó una plaza de ${residenceName} que coincide con el pedido de un residente. Todavía no la publicamos como disponible: elegí qué hacer desde Residentes.`,
        cta: "Decidir qué hacer",
      };
    case "changes_requested":
      // Ciclo 66 (DR5): sin el mensaje del admin (el email viaja por un tercero); el detalle se ve en el panel.
      return {
        title: `Pedimos cambios en tu perfil de ${residenceName}`,
        body: "Entrá a tu panel para ver qué corregir y reenviarlo.",
        subject: "EstuRed: pedimos cambios en tu perfil",
        intro: `Pedimos cambios en tu perfil de ${residenceName}. Entrá a tu panel para ver qué corregir y reenviarlo.`,
        cta: "Ir a mi panel",
      };
    // Ciclo 70 (DR7): sin motivos ni datos sensibles (el email viaja por un tercero) y sin plazos inventados.
    case "verification_approved":
      return {
        title: `Aprobamos la verificación de ${residenceName}`,
        body: "Tu residencia ya está publicada en el catálogo de EstuRed. Entrá a tu panel para ver cómo sigue.",
        subject: "EstuRed: aprobamos la verificación de tu residencia",
        intro: `Aprobamos la verificación de ${residenceName}. Tu residencia ya está publicada en el catálogo de EstuRed.`,
        cta: "Ir a mi panel",
      };
    case "verification_rejected":
      return {
        title: `La verificación de ${residenceName} no fue aprobada`,
        body: "Tu residencia no está publicada. Para conocer el motivo y los pasos a seguir, escribinos por Soporte.",
        subject: "EstuRed: la verificación de tu residencia no fue aprobada",
        intro: `La verificación de ${residenceName} no fue aprobada y la residencia no está publicada. Para conocer el motivo y los pasos a seguir, escribinos por Soporte.`,
        cta: "Ir a mi panel",
      };
    case "verification_expiring":
      return {
        title: `La verificación de ${residenceName} vence pronto`,
        body: "Vence en menos de 30 días. Cuando venza vas a poder reenviarla para revisión desde tu panel y el equipo de EstuRed coordina la nueva visita.",
        subject: "EstuRed: la verificación de tu residencia vence pronto",
        intro: `La verificación de ${residenceName} vence en menos de 30 días. Cuando venza vas a poder reenviarla para revisión desde tu panel y el equipo de EstuRed coordina la nueva visita.`,
        cta: "Ir a mi panel",
      };
    // Ciclo 73 (DR10): sin el email ni datos de la persona (el email viaja por un tercero); el detalle se ve en la pantalla Equipo.
    case "team_member_joined":
      return {
        title: `Alguien aceptó tu invitación al equipo de ${residenceName}`,
        body: "Ya puede trabajar en la residencia con acceso de staff. Mirá quién forma parte del equipo en la sección Equipo.",
        subject: "EstuRed: aceptaron tu invitación al equipo",
        intro: `Alguien aceptó tu invitación al equipo de ${residenceName} y ya tiene acceso de staff.`,
        cta: "Ver el equipo",
      };
    // DR18: sin el texto del ítem ni el motivo (el email viaja por un tercero); el detalle se ve en la ficha de la residencia.
    case "custom_amenity_approved":
      return {
        title: `Aprobamos un ítem propio de ${residenceName}`,
        body: "Ya se muestra en tu ficha pública junto a los servicios o áreas comunes de la lista.",
        subject: "EstuRed: aprobamos un ítem de tu ficha",
        intro: `Aprobamos un ítem propio que sumaste a la ficha de ${residenceName}. Ya se muestra en tu ficha pública.`,
        cta: "Ver la ficha",
      };
    case "custom_amenity_rejected":
      return {
        title: `No pudimos aprobar un ítem propio de ${residenceName}`,
        body: "Entrá a la configuración de tu residencia para ver el motivo y, si querés, corregirlo.",
        subject: "EstuRed: no pudimos aprobar un ítem de tu ficha",
        intro: `No pudimos aprobar un ítem propio que sumaste a la ficha de ${residenceName}. Entrá a la configuración para ver el motivo.`,
        cta: "Ver el motivo",
      };
  }
}

/**
 * Quiénes reciben el evento según su rol y sus permisos en la residencia (DR10/DR11): los avisos del dueño no van al staff; los del día
 * a día van al dueño y al staff con el permiso correspondiente (sin `permissions` guardado, falla cerrado: no recibe).
 */
export function filterTeamByEvent<T extends { user_id: string; role?: string | null; permissions?: unknown }>(event: ResidenceTeamEvent, rows: T[]): T[] {
  if (OWNER_ONLY_EVENTS.has(event)) return rows.filter((r) => r.role === "owner");
  const permission = PERMISSION_BY_EVENT[event];
  if (!permission) return rows.filter((r) => r.role === "owner");
  return rows.filter((r) => rowCan(r, permission));
}

/** Destinatarios: usuarios activos y no bloqueados, sin repetir. El email es opcional (solo se manda si existe). */
export function pickTeamRecipients(
  users: { id: string; email: string | null; is_active: boolean | null; is_blocked: boolean | null }[],
): { id: string; email: string | null }[] {
  const seen = new Set<string>();
  const out: { id: string; email: string | null }[] = [];
  for (const u of users) {
    if (!u.is_active || u.is_blocked || seen.has(u.id)) continue;
    seen.add(u.id);
    out.push({ id: u.id, email: u.email || null });
  }
  return out;
}

export async function notifyResidenceTeam(
  admin: SupabaseClient,
  params: { residenceId: string; event: ResidenceTeamEvent; entityId: string },
): Promise<void> {
  try {
    const [{ data: residence }, { data: teamRows }] = await Promise.all([
      admin.from("residences").select("name").eq("id", params.residenceId).maybeSingle(),
      admin.from("residence_users").select("user_id, role, permissions").eq("residence_id", params.residenceId).eq("is_active", true),
    ]);
    const targetRows = filterTeamByEvent(params.event, (teamRows ?? []) as { user_id: string; role: string | null; permissions: unknown }[]);
    const userIds = [...new Set(targetRows.map((r) => r.user_id))];
    if (userIds.length === 0) return;

    const { data: users } = await admin.from("users").select("id, email, is_active, is_blocked").in("id", userIds);
    const recipients = pickTeamRecipients(users ?? []);
    if (recipients.length === 0) return;

    const copy = buildResidenceTeamMessage(params.event, residence?.name ?? "tu residencia");
    const appUrl = getAppUrl();
    const link = `${appUrl}${pathFor(params.event, params.residenceId, params.entityId)}`;

    // C5: con la cuota diaria de mails de la residencia agotada, el aviso sigue dentro de la app y solo se omite el mail.
    const mailsAllowed = await teamEventMailAllowed(admin, params.residenceId);
    await Promise.all(
      recipients.flatMap((r) => [
        createNotification(admin, {
          userId: r.id,
          title: copy.title,
          body: copy.body,
          relatedEntityType: ENTITY_BY_EVENT[params.event],
          relatedEntityId: params.entityId,
          category: CATEGORY_BY_EVENT[params.event],
        }),
        r.email && mailsAllowed && !IN_APP_ONLY_EVENTS.has(params.event)
          ? sendEmail({
              to: r.email,
              subject: copy.subject,
              html: `<p>Hola,</p><p>${escapeHtml(copy.intro)}</p><p><a href="${link}">${copy.cta}</a></p>`,
            })
          : Promise.resolve(),
      ]),
    );
  } catch (error) {
    console.error("[residences] notifyResidenceTeam failed:", error);
  }
}
