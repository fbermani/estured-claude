/** Móvil: la franja va en renglones y sin «Desde» (ya está en la placa del hero y en la barra fija). «Qué incluye» lista todo. */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AmenityGrid } from "@/components/residences/AmenityGrid";
import { CostsBoard } from "@/components/residences/ficha/CostsBoard";
import { EssentialsStrip } from "@/components/residences/ficha/EssentialsStrip";
import type { EssentialCell } from "@/lib/residences/fichaEssentials";

const cell = (key: EssentialCell["key"], label: string, value: string, sub?: string): EssentialCell => ({ key, icon: "sell", label, value, sub });
const four = [cell("desde", "Desde", "USD 190"), cell("habitaciones", "Habitaciones", "3 tipos"), cell("estadia", "Estadía mínima", "6 meses"), cell("cerca", "Cerca de", "1,9 km")];

const strip = (cells: EssentialCell[]) => renderToStaticMarkup(createElement(EssentialsStrip, { cells, faqCount: 0 }));
const items = (cells: EssentialCell[]) => strip(cells).split("<li").slice(1);

describe("EssentialsStrip en móvil", () => {
  it("oculta solo la celda «Desde»", () => {
    const [desde, ...rest] = items(four);
    expect(desde).toContain("max-md:hidden");
    rest.forEach((x) => expect(x.split(">")[0]).not.toContain("max-md:hidden"));
  });

  it("el primer renglón visible no lleva filete superior y los siguientes sí", () => {
    const [, primero, segundo] = items(four);
    expect(primero.split(">")[0]).not.toContain("max-md:border-t-[1.5px]");
    expect(segundo.split(">")[0]).toContain("max-md:border-t-[1.5px]");
  });

  it("con «Desde» como único dato y sin preguntas, la franja no se ve en móvil", () => {
    expect(strip([four[0]]).split(">")[0]).toContain("max-md:hidden");
    expect(strip(four).split(">")[0]).not.toContain("max-md:hidden");
  });
});

describe("CostsBoard: servicios incluidos", () => {
  const included = Array.from({ length: 11 }, (_, i) => `Servicio ${i + 1}`);
  const html = renderToStaticMarkup(
    createElement(CostsBoard, { included, paid: { groups: [], hasArs: false, footnote: null } as never, residenceName: "Casa" }),
  );

  it("en móvil lista todos; en escritorio resume desde el noveno", () => {
    expect(html.match(/Servicio 11/g)).toHaveLength(1);
    expect(html.match(/Servicio 8</g)).toHaveLength(2);
    expect(html).toContain("3 servicios más");
  });
});

describe("Íconos solo móviles", () => {
  it("la visibilidad va en un envoltorio, no en el ícono (su clase fija `display`)", () => {
    const html = renderToStaticMarkup(createElement(AmenityGrid, { layout: "chips", tone: "tag", items: [{ name: "Patio", icon: "yard", description: "Patio." }] }));
    expect(html).not.toMatch(/material-symbols-outlined[^"]*hidden/);
    expect(html).toContain("md:hidden");
  });
});
