import { describe, expect, it } from "vitest";
import { csvCell, dayInBuenosAires, isBotUserAgent, maskEmail, pathOnly, scrubText, toCsv, visitPath } from "./sanitize";

describe("maskEmail", () => {
  it("deja la inicial y el dominio", () => {
    expect(maskEmail("Juana.Perez@gmail.com")).toBe("j***@gmail.com");
  });
  it("sin forma de email devuelve null", () => {
    expect(maskEmail("juana")).toBeNull();
    expect(maskEmail("@gmail.com")).toBeNull();
    expect(maskEmail(null)).toBeNull();
  });
});

describe("scrubText", () => {
  it("enmascara emails, tokens de invitación, Bearer y JWT", () => {
    const out = scrubText(
      "fallo para ana@uba.ar en /preregistro?invitacion=abc123&x=1 con Bearer s3cr3t y eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0NTY.SflKxwRJSMeKKF2QT4",
    );
    expect(out).toContain("a***@uba.ar");
    expect(out).not.toContain("ana@uba.ar");
    expect(out).toContain("invitacion=[oculto]");
    expect(out).not.toContain("abc123");
    expect(out).toContain("Bearer [oculto]");
    expect(out).toContain("[jwt]");
  });
  it("enmascara invite=, token_hash= y la forma codificada", () => {
    const out = scrubText("a?invite=AAA b&token_hash=BBB c%3Finvitacion%3DCCC");
    expect(out).not.toMatch(/AAA|BBB|CCC/);
  });
  it("corta textos largos", () => {
    expect(scrubText("x".repeat(50), 10)).toHaveLength(10);
  });
});

describe("rutas", () => {
  it("pathOnly saca query, hash y dominio", () => {
    expect(pathOnly("https://estured.com/preregistro?invitacion=tok#a")).toBe("/preregistro");
    expect(pathOnly("/preregistro/listo?x=1")).toBe("/preregistro/listo");
    expect(pathOnly("javascript:alert(1)")).toBeNull();
  });
  it("visitPath acepta solo páginas de la preapertura", () => {
    expect(visitPath("/preregistro/")).toBe("/preregistro");
    expect(visitPath("/preregistro?invitacion=tok")).toBe("/preregistro");
    expect(visitPath("/")).toBe("/");
    expect(visitPath("/admin/dashboard")).toBeNull();
    expect(visitPath("/../../etc")).toBeNull();
  });
});

describe("isBotUserAgent", () => {
  it("filtra bots y agentes vacíos", () => {
    expect(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBotUserAgent("WhatsApp/2.23")).toBe(true);
    expect(isBotUserAgent("")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1")).toBe(false);
  });
});

describe("dayInBuenosAires", () => {
  it("usa la hora de Argentina, no UTC", () => {
    expect(dayInBuenosAires(new Date("2026-12-02T02:30:00Z"))).toBe("2026-12-01");
    expect(dayInBuenosAires(new Date("2026-12-02T03:30:00Z"))).toBe("2026-12-02");
  });
});

describe("CSV", () => {
  it("neutraliza fórmulas y escapa comillas", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+54 9 11")).toBe("'+54 9 11");
    expect(csvCell("@usuario")).toBe("'@usuario");
    expect(csvCell("UBA, Derecho")).toBe("\"UBA, Derecho\"");
    expect(csvCell(["a", "b"])).toBe("a | b");
    expect(csvCell(null)).toBe("");
  });
  it("toCsv arranca con BOM", () => {
    expect(toCsv(["a"], [[1]])).toBe("﻿a\r\n1\r\n");
  });
});
