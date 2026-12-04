import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { countWords, parseGuide, readingMinutes, slugifyHeading, splitFrontmatter } from "./parse";
import { readGuidesFromDir } from "./load";
import { isValidGuideCtaHref } from "./routes";

const SAMPLE = `---
title: Una guía
slug: una-guia
description: 'Con ''comillas'' y
  continuación.'
category: alojamiento
audience:
- estudiantes
- familias
status: borrador-editorial
order: 3
featured: true
related_guides:
- 02-otra
cta:
  label: Buscar
  href: /search
---

# Una guía

ESTUDIANTES Y FAMILIAS

Bajada de la guía.

## Primera sección

Texto con **negrita** y [enlace](https://x.test).

- uno
- dos

## Checklist final

¿Primera? ¿Segunda? Cierre.

## Fuentes para consultar antes de publicar

Migraciones (argentina.gob.ar/interior/migraciones); SUBE (argentina.gob.ar/sube). Confirmar enlaces y trámites vigentes antes de lanzar.

<!-- NOTA INTERNA -->
`;

describe("parseGuide", () => {
  const g = parseGuide("01-una-guia", SAMPLE);
  it("lee frontmatter (strings, listas, cta, comillas plegadas)", () => {
    expect(g.slug).toBe("una-guia");
    expect(g.description).toBe("Con 'comillas' y continuación.");
    expect(g.audience).toEqual(["estudiantes", "familias"]);
    expect(g.featured).toBe(true);
    expect(g.order).toBe(3);
    expect(g.relatedGuideIds).toEqual(["02-otra"]);
    expect(g.cta).toEqual({ label: "Buscar", href: "/search" });
  });
  it("separa eyebrow, bajada y secciones, y descarta comentarios", () => {
    expect(g.eyebrow).toBe("ESTUDIANTES Y FAMILIAS");
    expect(g.lede).toBe("Bajada de la guía.");
    expect(g.sections.map((s) => s.heading)).toEqual(["Primera sección", "Checklist final", "Fuentes oficiales para consultar"]);
    expect(JSON.stringify(g)).not.toContain("NOTA INTERNA");
  });
  it("detecta listas y checklist conservando el texto de las preguntas", () => {
    expect(g.sections[0].blocks[1]).toEqual({ type: "list", ordered: false, items: ["uno", "dos"] });
    expect(g.sections[1].variant).toBe("checklist");
    expect(g.sections[1].blocks).toEqual([
      { type: "checklist", items: ["¿Primera?", "¿Segunda?"] },
      { type: "paragraph", text: "Cierre." },
    ]);
  });
  it("convierte organismos en enlaces y reescribe la sección de fuentes", () => {
    const text = JSON.stringify(g.sections[2]);
    expect(text).toContain("[Migraciones](https://argentina.gob.ar/interior/migraciones)");
    expect(text).toContain("[SUBE](https://argentina.gob.ar/sube)");
    expect(text).toContain("confirmalos en cada sitio oficial");
  });
  it("calcula tiempo de lectura por palabras (mínimo 1 min)", () => {
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(401)).toBe(3);
    expect(countWords("**a** [b c](x)")).toBe(3);
    expect(g.readMinutes).toBeGreaterThanOrEqual(1);
  });
  it("falla con campos obligatorios inválidos", () => {
    expect(() => parseGuide("x", "---\ntitle: a\n---\n")).toThrow();
    expect(() => parseGuide("x", SAMPLE.replace("category: alojamiento", "category: nada"))).toThrow();
  });
});

describe("utilidades", () => {
  it("slugifyHeading quita tildes y signos", () => {
    expect(slugifyHeading("¿Qué mirar además de las fotos?")).toBe("que-mirar-ademas-de-las-fotos");
  });
  it("splitFrontmatter sin frontmatter devuelve todo como cuerpo", () => {
    expect(splitFrontmatter("hola").body).toBe("hola");
  });
  it("CTA solo a rutas existentes", () => {
    const slugs = new Set(["a-b"]);
    expect(isValidGuideCtaHref("/search", slugs)).toBe(true);
    expect(isValidGuideCtaHref("/guias/a-b", slugs)).toBe(true);
    expect(isValidGuideCtaHref("/guias/nope", slugs)).toBe(false);
    expect(isValidGuideCtaHref("/inventada", slugs)).toBe(false);
  });
});

describe("content/guias (loader)", () => {
  const dir = path.join(process.cwd(), "content", "guias");
  const guides = readGuidesFromDir(dir);
  it("carga las guías con slugs únicos y relacionadas resueltas", () => {
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
    expect(guides).toHaveLength(files.length);
    expect(new Set(guides.map((g) => g.slug)).size).toBe(guides.length);
    for (const g of guides) {
      expect(g.sections.length).toBeGreaterThan(2);
      for (const id of g.relatedGuideIds) expect(guides.some((x) => x.id === id)).toBe(true);
    }
  });
  it("todo enlace entre guías del cuerpo resuelve y cada guía tiene al menos dos", () => {
    const slugs = new Set(guides.map((g) => g.slug));
    for (const g of guides) {
      const links = [...JSON.stringify(g.sections).matchAll(/\/guias\/([a-z0-9-]+)/g)].map((m) => m[1]);
      for (const s of links) expect(slugs.has(s), `${g.id} → ${s}`).toBe(true);
      expect(new Set(links).size, g.id).toBeGreaterThanOrEqual(2);
      expect(JSON.stringify(g.sections), g.id).not.toContain('">> ');
    }
  });
  it("ninguna guía publica «mediación» ni «Residencia Sin Fronteras»", () => {
    const all = JSON.stringify(guides);
    expect(all).not.toMatch(/mediaci[oó]n/i);
    expect(all).not.toMatch(/Sin Fronteras/i);
  });
});

describe("bloques de formato", () => {
  it("separa resumen, destacado y «Leé también»", () => {
    const md = SAMPLE.replace("Bajada de la guía.", "Bajada de la guía.\n\nRespuesta corta.").replace("- dos", "- dos\n\n> Frase.\n\n>> /guias/otra | Otra | Para más.");
    const g = parseGuide("01-x", md);
    expect(g.summary).toBe("Respuesta corta.");
    expect(g.sections[0].blocks).toContainEqual({ type: "quote", text: "Frase." });
    expect(g.sections[0].blocks).toContainEqual({ type: "read-more", href: "/guias/otra", title: "Otra", note: "Para más." });
  });
});

describe("tablas Markdown", () => {
  it("parsea una tabla simple a un bloque table sin la fila separadora", () => {
    const md = `---\ntitle: T\nslug: t\ndescription: d\ncategory: alojamiento\naudience:\n- estudiantes\nstatus: published\n---\n\n# T\n\n## Sección\n\nTexto.\n\n| | A | B |\n|---|---|---|\n| Uno | x | y |\n| Dos | z | w |\n\nCierre.\n`;
    const g = parseGuide("99-t", md);
    const table = g.sections[0].blocks.find((b) => b.type === "table");
    expect(table).toEqual({ type: "table", header: ["", "A", "B"], rows: [["Uno", "x", "y"], ["Dos", "z", "w"]] });
    expect(g.sections[0].blocks.at(-1)).toEqual({ type: "paragraph", text: "Cierre." });
  });
});
