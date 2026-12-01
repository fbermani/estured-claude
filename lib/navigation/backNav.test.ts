import { describe, expect, it } from "vitest";
import { backBarVisible, canGoBackIn, fallbackFor, isAuthPath, nextStack } from "./backNav";

describe("backBarVisible", () => {
  it("oculta en las raíces y lo muestra en detalles", () => {
    expect(backBarVisible("/")).toBe(false);
    expect(backBarVisible("/search")).toBe(false);
    expect(backBarVisible("/residencias/wanna-sur")).toBe(true);
    expect(backBarVisible("/residencias/wanna-sur/comunidad")).toBe(true);
    expect(backBarVisible("/guias")).toBe(true);
    expect(backBarVisible("/students/dashboard")).toBe(false);
    expect(backBarVisible("/students/applications")).toBe(false);
    expect(backBarVisible("/students/applications/abc")).toBe(true);
    expect(backBarVisible("/admin/residences")).toBe(false);
    expect(backBarVisible("/admin/residences/abc")).toBe(true);
    expect(backBarVisible("/residence/dashboard")).toBe(false);
    expect(backBarVisible("/residence/r1/applications")).toBe(false);
    expect(backBarVisible("/residence/r1/applications/a1")).toBe(true);
  });
});

describe("fallbackFor", () => {
  it("lleva a la sección madre", () => {
    expect(fallbackFor("/residencias/wanna-sur")).toBe("/search");
    expect(fallbackFor("/residencias/wanna-sur/reglamento")).toBe("/residencias/wanna-sur");
    expect(fallbackFor("/students/applications/abc/negotiation")).toBe("/students/applications");
    expect(fallbackFor("/residence/r1/applications/a1")).toBe("/residence/r1/applications");
    expect(fallbackFor("/guias/como-elegir")).toBe("/guias");
    expect(fallbackFor("/nosotros")).toBe("/");
  });
});

describe("pila de navegación", () => {
  it("apila, ignora recargas y desapila con Atrás", () => {
    let s = nextStack([], "/search?zona=palermo", false);
    s = nextStack(s, "/residencias/a", false);
    expect(nextStack(s, "/residencias/a", false)).toEqual(s);
    expect(canGoBackIn(s, "/residencias/a")).toBe(true);
    s = nextStack(s, "/search?zona=palermo", true);
    expect(s).toEqual(["/search?zona=palermo"]);
    expect(canGoBackIn(s, "/search?zona=palermo")).toBe(false);
  });

  it("no vuelve a una pantalla de acceso", () => {
    expect(isAuthPath("/login?next=/x")).toBe(true);
    expect(canGoBackIn(["/login", "/students/applications/a"], "/students/applications/a")).toBe(false);
  });
});
