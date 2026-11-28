import { describe, expect, it, vi } from "vitest";
import { applyConsentChoice, CONSENT_EVENT, COOKIE_NOTICE_TEXT, parseConsent, readConsent, serializeConsentCookie, shouldShowCookieNotice, writeConsent } from "@/lib/analytics/consent";
import { loadMetaPixelWithConsent } from "@/lib/analytics/metaPixel";

describe("consentimiento: cookie er-consent", () => {
  it("lee granted y denied entre otras cookies; lo demás es null", () => {
    expect(parseConsent("a=1; er-consent=granted; b=2")).toBe("granted");
    expect(parseConsent("er-consent=denied")).toBe("denied");
    expect(parseConsent("er-consent=maybe")).toBeNull();
    expect(parseConsent("er-attr=x")).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent(undefined)).toBeNull();
  });

  it("serializa 180 días, SameSite=Lax y Secure solo con https", () => {
    const https = serializeConsentCookie("granted", true);
    expect(https).toBe("er-consent=granted; Max-Age=15552000; Path=/; SameSite=Lax; Secure");
    expect(serializeConsentCookie("denied", false)).not.toContain("Secure");
  });

  it("escribe la cookie, la lee de nuevo y avisa con un evento", () => {
    const doc = { cookie: "" };
    const dispatchEvent = vi.fn(() => true);
    expect(writeConsent("denied", false, doc, { dispatchEvent })).toBe(true);
    expect(doc.cookie).toContain("er-consent=denied");
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
    expect((dispatchEvent.mock.calls[0] as unknown as [CustomEvent])[0].type).toBe(CONSENT_EVENT);
    expect(readConsent({ cookie: "er-consent=denied" })).toBe("denied");
  });

  it("con cookies bloqueadas no lanza y devuelve false / null", () => {
    const blocked = {
      get cookie(): string {
        throw new Error("blocked");
      },
      set cookie(_v: string) {
        throw new Error("blocked");
      },
    };
    expect(writeConsent("granted", true, blocked, null)).toBe(false);
    expect(readConsent(blocked)).toBeNull();
  });
});

describe("el aviso y el pixel respetan la elección", () => {
  it("el aviso no se muestra sin ID de pixel ni con elección previa", () => {
    expect(shouldShowCookieNotice(null, null)).toBe(false);
    expect(shouldShowCookieNotice("1234567890", "granted")).toBe(false);
    expect(shouldShowCookieNotice("1234567890", "denied")).toBe(false);
    expect(shouldShowCookieNotice("1234567890", null)).toBe(true);
  });

  it("el pixel no carga sin granted (ni toca el documento)", () => {
    for (const consent of [null, "denied"] as const) {
      const win: Record<string, unknown> = {};
      const createElement = vi.fn();
      expect(loadMetaPixelWithConsent("1234567890", consent, win as never, { createElement, getElementsByTagName: vi.fn() } as never)).toBe(false);
      expect(createElement).not.toHaveBeenCalled();
      expect(win.fbq).toBeUndefined();
    }
  });

  it("con granted carga el pixel", () => {
    const win: Record<string, unknown> = {};
    const doc = { createElement: vi.fn(() => ({ async: false, src: "" })), getElementsByTagName: vi.fn(() => [{ parentNode: { insertBefore: vi.fn() } }]) };
    expect(loadMetaPixelWithConsent("1234567890", "granted", win as never, doc as never)).toBe(true);
    expect(win.fbq).toBeDefined();
  });
});

describe("cambiar la elección desde Privacidad", () => {
  function recorder() {
    const log: string[] = [];
    const doc = {
      get cookie() {
        return "";
      },
      set cookie(value: string) {
        log.push(value);
      },
    };
    return { log, doc };
  }

  it("al rechazar guarda denied, borra las cookies de Meta (también las del dominio) y recarga si estaban aceptadas", () => {
    const { log, doc } = recorder();
    const reload = vi.fn();
    expect(applyConsentChoice("denied", { previous: "granted", hostname: "www.estured.com", secure: true, doc, target: null, reload })).toBe(true);
    expect(log[0]).toContain("er-consent=denied");
    for (const name of ["_fbp", "_fbc"]) {
      expect(log).toContain(`${name}=; Max-Age=0; Path=/`);
      expect(log).toContain(`${name}=; Max-Age=0; Path=/; Domain=www.estured.com`);
      expect(log).toContain(`${name}=; Max-Age=0; Path=/; Domain=estured.com`);
    }
    expect(log.some((cookie) => cookie.endsWith("Domain=com"))).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("rechazar sin haber aceptado no recarga la página", () => {
    const { log, doc } = recorder();
    const reload = vi.fn();
    applyConsentChoice("denied", { previous: null, hostname: "estured.com", secure: true, doc, target: null, reload });
    expect(log[0]).toContain("er-consent=denied");
    expect(reload).not.toHaveBeenCalled();
  });

  it("al aceptar guarda granted, no borra nada ni recarga", () => {
    const { log, doc } = recorder();
    const reload = vi.fn();
    applyConsentChoice("granted", { previous: "denied", hostname: "estured.com", secure: true, doc, target: null, reload });
    expect(log).toHaveLength(1);
    expect(log[0]).toContain("er-consent=granted");
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("frase del aviso", () => {
  it("nombra los anuncios y no supera el largo que entra sin tapar el popup (medido a 320 px y 640 px)", () => {
    expect(COOKIE_NOTICE_TEXT).toBe("Cookies de Meta: medición y anuncios.");
    expect(COOKIE_NOTICE_TEXT.length).toBeLessThanOrEqual(37);
  });
});
