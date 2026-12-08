/**
 * Destino de cada notificación in-app (auditoría 2026-10-20, H20).
 *
 * La tabla `notifications` (migración 0021) ya guarda `related_entity_type` y
 * `related_entity_id`, así que NO hace falta una columna de enlace: el destino
 * se deriva acá, según el tipo de entidad y el área del usuario que la recibe.
 * Es presentación pura: no consulta nada ni abre acceso a nada (las pantallas
 * destino validan permisos por su cuenta). Si no hay una pantalla razonable, devuelve
 * `null` y la notificación se muestra sin enlace — nunca un enlace inventado.
 */

export type NotificationArea = "student" | "residence" | "admin";

/** Datos que hay que leer de la base para resolver algunos destinos (ver `resolveNotificationContext`). */
export type NotificationLinkContext = {
  /** reservation_id → application_request_id (la pantalla del estudiante cuelga de la solicitud). */
  applicationIdByReservationId?: Record<string, string>;
  /** `${tipo}:${id}` → residence_id, para las pantallas `/residence/[residence_id]/...`. */
  residenceIdByEntity?: Record<string, string>;
  /** faq_question_id → slug de la residencia, para llevar al visitante a la ficha donde le respondieron. */
  residenceSlugByFaqQuestionId?: Record<string, string>;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tipos de entidad que, para el área residencia, necesitan saber de qué residencia son. */
export const RESIDENCE_SCOPED_ENTITY_TYPES = ["support_cases", "application_requests", "residence_faq_questions", "stay_change_intents", "waitlist_entries", "renewal_requests", "renewal_offers", "room_change_requests", "room_change_place_alerts"] as const;

/** Columna que dice de qué residencia es cada tipo de entidad (por defecto `residence_id`). */
export const RESIDENCE_COLUMN_BY_ENTITY: Record<string, string> = { stay_change_intents: "current_residence_id" };

const ADMIN_LIST: Record<string, string> = {
  application_requests: "/admin/applications",
  reservations: "/admin/reservations",
  residences: "/admin/residences",
  support_cases: "/admin/support-cases",
  whatsapp_conversations: "/admin/whatsapp",
  renewal_offers: "/admin/renewals",
  renewal_requests: "/admin/renewals",
  booking_receipts: "/admin/receipts",
  renewal_receipts: "/admin/receipts",
  estured_fee_payments: "/admin/payments",
  fee_revocations: "/admin/activity?tab=revocations",
  payment_settings: "/admin/payment-settings",
  waitlist_entries: "/admin/waitlists",
  resident_stays: "/admin/community",
  stay_followups: "/admin/followups",
  users: "/admin/users",
  residence_signup_requests: "/admin/solicitudes-alta",
  // DR83: avisos de registros de la preapertura al panel del superadmin.
  preapertura_estudiantes: "/admin/preapertura?tab=estudiantes",
  preapertura_familiares: "/admin/preapertura?tab=familiares",
  residence_profile_edits: "/admin/profile-edits",
};

export function notificationHref(
  input: { entityType: string | null; entityId: string | null; area: NotificationArea; isFamily?: boolean },
  context: NotificationLinkContext = {},
): string | null {
  const { entityType, entityId, area, isFamily } = input;
  if (!entityType) return null;
  // Defensa: nunca armar una ruta con un id que no sea un UUID.
  const id = entityId && UUID_RE.test(entityId) ? entityId : null;

  if (area === "admin") {
    // DR81 (m), Q8: el aviso no nombra la residencia; el detalle la identifica y muestra sus señales.
    if (entityType === "residences" && id) return `/admin/residences/${id}`;
    return ADMIN_LIST[entityType] ?? null;
  }

  if (area === "student") {
    switch (entityType) {
      case "application_requests":
        return id ? `/students/applications/${id}` : "/students/applications";
      case "reservations": {
        const applicationId = id ? context.applicationIdByReservationId?.[id] : undefined;
        return applicationId ? `/students/applications/${applicationId}` : "/students/applications";
      }
      case "fee_revocations":
        // DR6: resolución de la revocación del fee (el id es el de la reserva); la pantalla muestra el estado.
        return "/students/revocation";
      case "resident_stays":
        return "/students/residency";
      case "waitlist_entries":
        // DR41: el aviso «hay lugar» lleva a la tarjeta de esa entrada (con «Enviar solicitud» / «Seguir esperando» / «Salir»).
        return id ? `/students/waitlist#entrada-${id}` : "/students/waitlist";
      case "student_favorites":
        // Ciclo 58: aviso de listas de espera anuladas al confirmar una reserva; el id es opcional.
        return "/students/favorites";
      case "support_cases":
        return "/students/support";
      case "renewal_offers":
        return id ? `/students/renewals/${id}` : "/students/renewals";
      case "renewal_requests":
        return "/students/renewals";
      case "stay_early_exits":
        return "/students/residency";
      case "guardian_stay_confirmations":
        // DR32: el tutor confirma desde su inicio.
        return "/students/dashboard";
      case "stay_followups":
        // DR14: encuesta de seguimiento post-ingreso (la ve el estudiante, o el familiar vinculado si es menor).
        return id ? `/students/followup/${id}` : null;
      case "arrival_reminders":
        // DR29 2B: aviso de llegada; la tarjeta «Tu llegada» vive en el inicio (estudiante y familiar).
        return "/students/dashboard";
      case "stay_change_intents":
        // DR3 "Quiero cambiar": el bloque vive en Mi residencia (el familiar lo ve en solo lectura en la misma ruta).
        return "/students/residency#quiero-cambiar";
      case "room_change_requests":
        // DR34: el pedido de cambio de habitación vive en Mi residencia.
        return "/students/residency#cambio-habitacion";
      case "family_application_proposals":
        // DR4: el estudiante responde en su pantalla de propuestas; el familiar ve el estado en su inicio.
        return isFamily ? "/students/dashboard" : "/students/family-proposals";
      case "residence_faq_questions": {
        const slug = id ? context.residenceSlugByFaqQuestionId?.[id] : undefined;
        return slug ? `/residencias/${encodeURIComponent(slug)}#preguntas` : null;
      }
      default:
        return null;
    }
  }

  // area === "residence"
  switch (entityType) {
    case "residences":
      return id ? `/residence/${id}` : "/residence/dashboard";
    case "residence_collection_accounts":
      // DR63 2b: el id es el de la residencia; la pantalla valida que sea el dueño (el staff no la ve).
      return id ? `/residence/${id}/collection` : "/residence/dashboard";
    case "residence_availability":
      // DR81 (l): el id es el de la residencia; avisos de disponibilidad sin actualizar u oculta.
      return id ? `/residence/${id}/availability` : "/residence/dashboard";
    case "residence_terms":
      // DR80 (n), Q10: cambio de las Condiciones para residencias; el id es el de la residencia, pero el texto es uno solo.
      return "/terms/residencias";
    case "residence_team":
      // DR10: el id es el de la residencia; la pantalla Equipo valida que sea el dueño.
      return id ? `/residence/${id}/team` : "/residence/dashboard";
    case "support_cases": {
      const residenceId = id ? context.residenceIdByEntity?.[`support_cases:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/support` : null;
    }
    case "application_requests": {
      const residenceId = id ? context.residenceIdByEntity?.[`application_requests:${id}`] : undefined;
      return residenceId && id ? `/residence/${residenceId}/applications/${id}` : null;
    }
    case "residence_faq_questions": {
      const residenceId = id ? context.residenceIdByEntity?.[`residence_faq_questions:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/faq` : null;
    }
    case "waitlist_entries": {
      const residenceId = id ? context.residenceIdByEntity?.[`waitlist_entries:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/waitlist` : null;
    }
    case "renewal_requests": {
      const residenceId = id ? context.residenceIdByEntity?.[`renewal_requests:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/renewals` : null;
    }
    case "renewal_offers": {
      const residenceId = id ? context.residenceIdByEntity?.[`renewal_offers:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/renewals` : null;
    }
    case "stay_change_intents": {
      const residenceId = id ? context.residenceIdByEntity?.[`stay_change_intents:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/residents?filtro=buscan-cambiar` : null;
    }
    case "room_change_requests":
    case "room_change_place_alerts": {
      // DR34: pedidos de cambio de habitación y plazas liberadas por decidir viven en Residentes.
      const residenceId = id ? context.residenceIdByEntity?.[`${entityType}:${id}`] : undefined;
      return residenceId ? `/residence/${residenceId}/residents?filtro=cambio-habitacion` : null;
    }
    default:
      return null;
  }
}

/** Área de la app a la que pertenece el usuario según sus roles (admin > residencia > estudiante/familiar). */
export function notificationAreaForRoles(roles: string[]): NotificationArea {
  if (roles.includes("admin") || roles.includes("superadmin")) return "admin";
  if (roles.includes("residence_owner") || roles.includes("residence_staff")) return "residence";
  return "student";
}
