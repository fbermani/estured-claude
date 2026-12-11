import { EMAIL_COLORS as C, emailButton, emailParagraph, escapeHtml, renderEmail } from "@/lib/email/layout";

/**
 * Avisos de preapertura que dispara el superadmin (DR98). Módulo PURO. Sin promesas de disponibilidad ni de reserva:
 * solo funciones que la app ya hace.
 */

/** Al familiar cuyo hijo/a no canjeó la invitación. `whatsappUrl` abre WhatsApp con el mensaje y el link ya armados. */
export function buildFamilyPendingInviteEmail(input: { inviteUrl: string; whatsappUrl: string }): { subject: string; html: string } {
  const url = escapeHtml(input.inviteUrl);
  return {
    subject: "Tu hijo/a todavía no completó su registro",
    html: renderEmail({
      preheader: "Mandale el link por WhatsApp: el mensaje ya va armado.",
      title: "Falta el registro de tu hijo/a",
      hero: "invitacion",
      bodyHtml: [
        emailParagraph("Hola:"),
        emailParagraph("Invitaste a tu hijo/a a EstuRed. Todavía no completó su registro."),
        emailParagraph("Mandale el link por WhatsApp. El mensaje ya va armado: solo elegí a tu hijo/a y envialo."),
        emailButton(input.whatsappUrl, "Mandárselo por WhatsApp"),
        `<p style="margin:0 0 14px;font-size:13px;color:${C.inkFaint};word-break:break-all">También podés copiar el link y mandárselo como quieras: <a href="${url}" style="color:${C.forest700}">${url}</a></p>`,
      ].join("\n"),
      footerNote: "Te escribimos una sola vez por este tema.",
    }),
  };
}

/** Al estudiante registrado que no completó el perfil. */
export function buildStudentProfileEmail(input: { profileUrl: string }): { subject: string; html: string } {
  return {
    subject: "Completá tu perfil en EstuRed",
    html: renderEmail({
      preheader: "Tarda 2 minutos y tu solicitud de reserva llega lista.",
      title: "Te falta completar tu perfil",
      hero: "cuenta",
      bodyHtml: [
        emailParagraph("Hola:"),
        emailParagraph("Ya tenés tu lugar en EstuRed. Te falta completar tu perfil: tarda 2 minutos."),
        emailParagraph("Con tu perfil completo, tu solicitud de reserva llega lista. La residencia ve quién sos, qué estudiás y de dónde venís."),
        emailButton(input.profileUrl, "Completar mi perfil"),
      ].join("\n"),
      footerNote: "Te escribimos una sola vez por este tema.",
    }),
  };
}
