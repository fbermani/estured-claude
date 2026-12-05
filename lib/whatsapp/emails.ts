import { emailButton, emailParagraph, renderEmail } from "@/lib/email/layout";

/** Mails de WhatsApp (DR86). Módulo puro. Sin promesas de disponibilidad ni de reserva. */

export function buildGuardianRequestEmail({ url }: { url: string }): { subject: string; html: string } {
  return {
    subject: "Autorizá los avisos por WhatsApp",
    html: renderEmail({
      preheader: "Tu hijo/a quiere recibir avisos de su cuenta.",
      title: "Falta tu autorización",
      hero: "invitacion",
      bodyHtml: [
        emailParagraph("Tu hijo/a pidió recibir avisos de EstuRed por WhatsApp."),
        emailParagraph("Como es menor de 18, no le escribimos sin tu autorización."),
        emailButton(url, "Revisar y autorizar"),
      ].join("\n"),
      footerNote: "Si no querés autorizarlo, no hagas nada.",
    }),
  };
}

export function buildAddPhoneEmail({ url }: { url: string }): { subject: string; html: string } {
  return {
    subject: "Sumá tu WhatsApp a tu registro",
    html: renderEmail({
      preheader: "Es opcional: recibí por WhatsApp los avisos de tu cuenta.",
      title: "Ahora podés sumar tu WhatsApp",
      hero: "cuenta",
      bodyHtml: [
        emailParagraph("Hola:"),
        emailParagraph("Si querés, podés recibir por WhatsApp los avisos de tu registro y tu cuenta."),
        emailParagraph("Es opcional. Tu registro sigue igual si no lo sumás."),
        emailParagraph("Para esto actualizamos los Términos y la Privacidad."),
        emailButton(url, "Sumar mi WhatsApp"),
      ].join("\n"),
      footerNote: "Te escribimos una sola vez por este tema.",
    }),
  };
}
