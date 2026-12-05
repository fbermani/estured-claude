import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isValidSignature, sendWhatsApp, whatsappSendConfig } from "./client";
import { canMessage, welcomeMessage } from "./contacts";
import { readPhoneChoice, toE164 } from "./phone";
import { isOptOutText, statusesBefore } from "./status";

afterEach(() => vi.unstubAllEnvs());

const form = (data: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(data)) f.set(k, v);
  return f;
};

describe("teléfono E.164", () => {
  it("Argentina agrega el 9 y acepta 0, 9 o + iniciales", () => {
    for (const raw of ["11 2345-6789", "011 2345 6789", "9 11 2345 6789", "+54 9 11 2345 6789", "+54 11 2345 6789"]) {
      expect(toE164("54", raw)).toEqual({ ok: true, e164: "+5491123456789" });
    }
  });
  it("rechaza el 15, letras y números cortos", () => {
    expect(toE164("54", "11 15 2345 6789").ok).toBe(false);
    expect(toE164("54", "once 2345").ok).toBe(false);
    expect(toE164("593", "123").ok).toBe(false);
  });
  it("otros países", () => {
    expect(toE164("593", "099 123 4567")).toEqual({ ok: true, e164: "+593991234567" });
  });
  it("sin casilla no se guarda; con casilla el número es obligatorio", () => {
    expect(readPhoneChoice(form({ phone: "1123456789" }))).toEqual({ ok: true, e164: null });
    expect(readPhoneChoice(form({ whatsapp_consent: "on" })).ok).toBe(false);
  });
});

describe("permiso y estados", () => {
  const contact = { user_id: "u", phone_e164: "+5491123456789", opted_out_at: null, guardian_authorized_at: null };
  it("un menor necesita autorización y la baja corta todo", () => {
    expect(canMessage(contact, false)).toBe(true);
    expect(canMessage(contact, true)).toBe(false);
    expect(canMessage({ ...contact, guardian_authorized_at: "x" }, true)).toBe(true);
    expect(canMessage({ ...contact, opted_out_at: "x" }, false)).toBe(false);
  });
  it("BAJA solo como mensaje entero", () => {
    expect(["BAJA", " baja. ", "Stop"].every(isOptOutText)).toBe(true);
    expect(isOptOutText("¿el precio baja?")).toBe(false);
  });
  it("un estado no retrocede", () => {
    expect(statusesBefore("delivered")).not.toContain("read");
    expect(statusesBefore("failed")).not.toContain("delivered");
  });
  it("plantillas por rol", () => {
    const env = { WHATSAPP_TEMPLATE_WELCOME: "registro" };
    expect(welcomeMessage("student", 12, env)).toMatchObject({ template: { name: "registro", language: { code: "es_AR" } } });
    expect(welcomeMessage("student", null, env)).toBeNull();
    expect(welcomeMessage("family", null, env)).toBeNull();
    expect(welcomeMessage("student", 12, { WHATSAPP_TEMPLATE_WELCOME: "hello_world" })).toEqual({ type: "template", template: { name: "hello_world", language: { code: "en_US" } } });
  });
});

describe("cliente de Meta", () => {
  const message = { type: "text" as const, text: { body: "hola" } };
  it("apagado sin variables o sin interruptor", async () => {
    expect(whatsappSendConfig({ WHATSAPP_ACCESS_TOKEN: "t", WHATSAPP_PHONE_NUMBER_ID: "1" })).toBeNull();
    const fetcher = vi.fn();
    expect(await sendWhatsApp("+5491123456789", message, fetcher)).toMatchObject({ ok: false, reason: "off" });
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("envía y devuelve el id del mensaje", async () => {
    vi.stubEnv("WHATSAPP_ENABLED", "on");
    vi.stubEnv("WHATSAPP_ACCESS_TOKEN", "t");
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123");
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ messages: [{ id: "wamid.1" }], contacts: [{ wa_id: "549" }] })));
    expect(await sendWhatsApp("+5491123456789", message, fetcher as unknown as typeof fetch)).toMatchObject({ ok: true, wamid: "wamid.1", waId: "549" });
  });
  it("131030 en un celular de Buenos Aires: reintenta una vez con 54 11 15", async () => {
    vi.stubEnv("WHATSAPP_ENABLED", "on");
    vi.stubEnv("WHATSAPP_ACCESS_TOKEN", "t");
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123");
    const sentTo: string[] = [];
    const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
      sentTo.push((JSON.parse(String(init.body)) as { to: string }).to);
      return sentTo.length === 1
        ? new Response(JSON.stringify({ error: { code: 131030 } }), { status: 400 })
        : new Response(JSON.stringify({ messages: [{ id: "wamid.2" }] }));
    });
    expect(await sendWhatsApp("+5491123456789", message, fetcher as unknown as typeof fetch)).toMatchObject({ ok: true, wamid: "wamid.2" });
    expect(sentTo).toEqual(["5491123456789", "54111523456789"]);
  });
  it("131030 en otro país no se reintenta", async () => {
    vi.stubEnv("WHATSAPP_ENABLED", "on");
    vi.stubEnv("WHATSAPP_ACCESS_TOKEN", "t");
    vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "123");
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: { code: 131030 } }), { status: 400 }));
    expect(await sendWhatsApp("+59891234567", message, fetcher as unknown as typeof fetch)).toMatchObject({ ok: false, code: 131030 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("verifica la firma del cuerpo crudo", () => {
    const signature = `sha256=${createHmac("sha256", "secreto").update("{}").digest("hex")}`;
    expect(isValidSignature("{}", signature, "secreto")).toBe(true);
    expect(isValidSignature("{ }", signature, "secreto")).toBe(false);
    expect(isValidSignature("{}", signature, undefined)).toBe(false);
  });
});
