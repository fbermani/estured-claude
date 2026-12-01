import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { EMAIL_COLORS as C, emailButton, emailParagraph, escapeHtml, renderEmail } from "@/lib/email/layout";
import { welcomeHeading, welcomeReasons } from "@/lib/preapertura/studentWelcomeEmail";

/**
 * Mail de bienvenida al familiar de la preapertura (DR82). Módulo PURO. Confirma la cuenta y la invitación al hijo/a.
 * Sin número de registro (DR67 d: solo estudiantes). Sin el link de la invitación: el token va solo al invitado (DR43.2).
 * No dice que el familiar aprueba ni consiente por el estudiante: el vínculo nace cuando el estudiante acepta.
 */
function invitationBox(studentEmail: string, inviteDays: number): string {
  return `<div style="margin:4px 0 18px;padding:14px 16px;background:${C.butter};border-left:4px solid ${C.gold};border-radius:12px;font-size:15px"><b>Invitamos a <span style="word-break:break-all">${escapeHtml(studentEmail)}</span>.</b><br>Le mandamos un mail con el link para sumarse. Avisale que lo revise, también en Spam. La invitación vence en ${inviteDays} días. Cuando acepte, sus cuentas quedan vinculadas.</div>`;
}

export function buildFamilyWelcomeEmail(input: { studentEmail: string; inviteDays: number; miLugarUrl: string }): { subject: string; html: string } {
  const bodyHtml = [
    emailParagraph("Hola:"),
    emailParagraph("Creaste tu cuenta de familiar en EstuRed. Todavía no abrimos: te avisamos por mail."),
    invitationBox(input.studentEmail, input.inviteDays),
    welcomeHeading("¿Por qué EstuRed?"),
    emailParagraph(`Cuando abramos, <b style="color:${C.forest700}">reservar por EstuRed le da a tu hijo/a más que reservar por fuera</b>:`),
    welcomeReasons(),
    emailParagraph("En «Mi lugar» ves si tu hijo/a ya aceptó la invitación."),
    emailButton(input.miLugarUrl, "Ver mi lugar"),
  ].join("\n");
  return {
    subject: "¡Listo! Ya estás en EstuRed",
    html: renderEmail({
      preheader: "Invitamos a tu hijo/a. Te avisamos apenas abramos.",
      title: "¡Ya estás adentro!",
      hero: "bienvenida",
      bodyHtml,
      footerNote: `Recibiste este mail porque se creó una cuenta de familiar en EstuRed con esta dirección. Si no fuiste vos, escribinos a ${CONTACT_EMAIL} y borramos los datos.`,
    }),
  };
}
