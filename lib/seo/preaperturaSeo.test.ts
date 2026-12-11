import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => null }));

import sitemap from "@/app/sitemap";
import { GET as llms } from "@/app/llms.txt/route";
import { HomeHero } from "@/components/marketing/HomeHero";
import { guideActions } from "@/lib/guides/actions";
import { SITE_URL } from "@/lib/siteUrl";
import { siteJsonLd } from "@/lib/seo/siteJsonLd";

/** Preapertura «cerrada»: la de producción (flag encendido, sin ayudas de desarrollo). */
function lock(on: boolean) {
  vi.stubEnv("PREAPERTURA", on ? "on" : "");
  vi.stubEnv("NEXT_PUBLIC_STAGING", "");
}

afterEach(() => vi.unstubAllEnvs());

describe("SEO en preapertura: no se listan páginas que redirigen o repiten la portada", () => {
  it("sitemap sin /search ni /for-students; vuelven al apagarla", async () => {
    lock(true);
    const closed = (await sitemap()).map((e) => e.url);
    expect(closed).not.toContain(`${SITE_URL}/search`);
    expect(closed).not.toContain(`${SITE_URL}/for-students`);
    expect(closed).toContain(`${SITE_URL}/for-residences`);

    lock(false);
    const open = (await sitemap()).map((e) => e.url);
    expect(open).toContain(`${SITE_URL}/search`);
    expect(open).toContain(`${SITE_URL}/for-students`);
  });

  it("sitemap suma legales y /fundadoras solo con la preapertura encendida", async () => {
    lock(true);
    const on = (await sitemap()).map((e) => e.url);
    for (const p of ["/privacy", "/terms", "/terms/residencias", "/fundadoras"]) expect(on).toContain(`${SITE_URL}${p}`);
    lock(false);
    const off = (await sitemap()).map((e) => e.url);
    expect(off).toContain(`${SITE_URL}/terms`);
    expect(off).not.toContain(`${SITE_URL}/fundadoras`);
  });

  it("llms.txt sigue la misma regla", async () => {
    lock(true);
    const closed = await llms().text();
    expect(closed).not.toContain(`(${SITE_URL}/search)`);
    expect(closed).not.toContain(`(${SITE_URL}/for-students)`);
    expect(closed).toContain(`(${SITE_URL}/for-residences)`);

    lock(false);
    const open = await llms().text();
    expect(open).toContain(`(${SITE_URL}/search)`);
    expect(open).toContain(`(${SITE_URL}/for-students)`);
  });
});

describe("Datos de la marca", () => {
  it("la organización declara su Instagram", () => {
    const organization = JSON.parse(siteJsonLd())["@graph"][0];
    expect(organization.sameAs).toEqual(["https://www.instagram.com/estured.residencias/"]);
  });
});

describe("Portada detrás del popup", () => {
  it("no suma un segundo h1; la portada real conserva el suyo", () => {
    const real = renderToStaticMarkup(createElement(HomeHero, { residences: [], intro: false }));
    const backdrop = renderToStaticMarkup(createElement(HomeHero, { residences: [], intro: false, backdrop: true }));
    expect(real.match(/<h1[ >]/g)).toHaveLength(1);
    expect(backdrop).not.toMatch(/<h1[ >]/);
    expect(backdrop).toContain("Encontrá y reservá tu residencia");
  });
});

describe("Botones al final de una guía", () => {
  const search = { label: "Buscar residencias", href: "/search" };
  const guide = { label: "Ver guía de mudanza", href: "/guias/guia-mudarte-buenos-aires-estudiar" };
  const operators = { label: "Conocer EstuRed para residencias", href: "/for-residences" };

  it("sin preapertura queda el botón propio de la guía", () => {
    expect(guideActions({ audience: ["estudiantes"], cta: search, preapertura: false, foundersClosed: false })).toEqual([{ ...search, variant: "secondary" }]);
  });

  it("en preapertura enlaza directo al registro y reemplaza el paso por /search", () => {
    expect(guideActions({ audience: ["estudiantes", "familias"], cta: search, preapertura: true, foundersClosed: false })).toEqual([
      { label: "Quiero enterarme primero", href: "/preregistro", variant: "secondary" },
    ]);
  });

  it("conserva como secundario un botón que lleva a otra parte", () => {
    expect(guideActions({ audience: ["estudiantes"], cta: guide, preapertura: true, foundersClosed: false }).map((a) => [a.href, a.variant])).toEqual([
      ["/preregistro", "secondary"],
      [guide.href, "outline"],
    ]);
  });

  it("una guía solo para residencias lleva a fundadoras", () => {
    expect(guideActions({ audience: ["residencias"], cta: operators, preapertura: true, foundersClosed: false })).toEqual([
      { label: "Quiero ser fundadora", href: "/fundadoras", variant: "secondary" },
      { ...operators, variant: "outline" },
    ]);
    expect(guideActions({ audience: ["residencias"], preapertura: true, foundersClosed: true })[0].label).toBe("Sumar mi residencia");
  });
});
