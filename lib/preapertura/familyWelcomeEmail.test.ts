import { describe, expect, it } from "vitest";
import { buildFamilyWelcomeEmail } from "@/lib/preapertura/familyWelcomeEmail";

const homeUrl = "https://estured.com";
const { subject, html } = buildFamilyWelcomeEmail({ studentEmail: "hijo@gmail.com", inviteDays: 30, homeUrl });

describe("mail de bienvenida al familiar", () => {
  it("lleva asunto, botón a la home e imagen de bienvenida", () => {
    expect(subject).toBe("¡Listo! Ya estás en EstuRed");
    expect(html).toContain(`href="${homeUrl}"`);
    expect(html).toContain("Ir a EstuRed");
    expect(html).toContain("/email/bienvenida.png");
    expect(html).toContain("Todavía no abrimos: te avisamos por mail.");
    expect(html).toContain("Si no fuiste vos");
  });

  it("confirma la invitación con el mail del hijo/a y el vencimiento, sin el link de la invitación", () => {
    expect(html).toContain("hijo@gmail.com");
    expect(html).toContain("vence en 30 días");
    expect(html).not.toContain("invitacion=");
  });

  it("cuenta «¿Por qué EstuRed?» y no da número de registro ni promete disponibilidad", () => {
    expect(html).toContain("¿Por qué EstuRed?");
    expect(html).toContain("Residencias verificadas en persona.");
    expect(html).not.toContain("número de registro");
    expect(html).not.toMatch(/garantiz|disponib|solicit[áa]r|decide qué mostrar|ven tu búsqueda/i);
  });

  it("escapa el mail escrito por el familiar", () => {
    const evil = buildFamilyWelcomeEmail({ studentEmail: '<img src=x onerror="a">@x.com', inviteDays: 30, homeUrl }).html;
    expect(evil).not.toContain("<img src=x");
    expect(evil).toContain("&lt;img src=x");
  });
});
