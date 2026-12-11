import { describe, expect, it } from "vitest";
import { nudgeTemplate } from "@/lib/preapertura/nudges";
import { buildFamilyPendingInviteEmail, buildStudentProfileEmail } from "@/lib/preapertura/nudgeEmails";

describe("avisos de preapertura (DR98)", () => {
  it("el mail al familiar lleva el botón de WhatsApp y el link para copiar", () => {
    const { subject, html } = buildFamilyPendingInviteEmail({ inviteUrl: "https://estured.com/preregistro?invitacion=abc", whatsappUrl: "https://wa.me/?text=hola" });
    expect(subject).toBe("Tu hijo/a todavía no completó su registro");
    expect(html).toContain("https://wa.me/?text=hola");
    expect(html).toContain("https://estured.com/preregistro?invitacion=abc");
  });

  it("el mail al estudiante lleva a completar el perfil y no promete disponibilidad", () => {
    const { html } = buildStudentProfileEmail({ profileUrl: "https://estured.com/preregistro/perfil" });
    expect(html).toContain("https://estured.com/preregistro/perfil");
    expect(html).not.toMatch(/garantiza|asegur|disponibilidad/i);
  });

  it("sin plantilla configurada no hay WhatsApp", () => {
    expect(nudgeTemplate("estudiante_perfil_incompleto", null, {})).toBeNull();
    expect(nudgeTemplate("familiar_invitacion_pendiente", "tok", {})).toBeNull();
  });

  it("la plantilla del familiar lleva el token en el botón de URL; sin token no sale", () => {
    const env = { WHATSAPP_TEMPLATE_FAMILY_PENDING: "aviso_familiar_pendiente" };
    expect(nudgeTemplate("familiar_invitacion_pendiente", null, env)).toBeNull();
    const msg = nudgeTemplate("familiar_invitacion_pendiente", "tok_123", env);
    expect(msg?.type === "template" && JSON.stringify(msg.template.components)).toContain("tok_123");
  });
});
