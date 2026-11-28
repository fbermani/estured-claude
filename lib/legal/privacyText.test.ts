import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrivacyPage from "@/app/(public)/privacy/page";
import { PRIVACY_SECTIONS } from "@/lib/legal/privacyText";
import { LEGAL_DOCUMENTS } from "@/lib/legal/versions";

describe("Privacidad: cookies de Meta (decisión del dueño 2026-11-28)", () => {
  it("la sección de cookies dice que sirven para segmentar y mostrar anuncios", () => {
    const cookies = PRIVACY_SECTIONS.find((section) => section.title.startsWith("10."));
    expect(cookies?.items).toContain("Cookies de Meta: miden campañas y sirven para segmentar y mostrar anuncios. Se cargan solo si las aceptás en el aviso de cookies.");
  });

  it("la página permite cambiar la elección con dos opciones", () => {
    const html = renderToStaticMarkup(createElement(PrivacyPage));
    expect(html).toContain('id="cambiar-cookies"');
    expect(html).toContain("Cambiar cookies");
    expect(html).toContain(">Aceptar</button>");
    expect(html).toContain(">Solo las necesarias</button>");
  });

  it("la versión del texto es la del cambio", () => {
    expect(LEGAL_DOCUMENTS.privacy).toMatchObject({ version: "2026-11-28", updatedLabel: "28 de noviembre de 2026" });
  });
});
