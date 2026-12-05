/** Teléfono en formato internacional E.164 (DR86). Módulo puro: lo usan formularios y servidor. */

export const PHONE_COUNTRIES = [
  ["54", "Argentina"],
  ["591", "Bolivia"],
  ["55", "Brasil"],
  ["56", "Chile"],
  ["57", "Colombia"],
  ["506", "Costa Rica"],
  ["593", "Ecuador"],
  ["503", "El Salvador"],
  ["34", "España"],
  ["1", "EE. UU. y otros +1"],
  ["502", "Guatemala"],
  ["504", "Honduras"],
  ["52", "México"],
  ["505", "Nicaragua"],
  ["507", "Panamá"],
  ["595", "Paraguay"],
  ["51", "Perú"],
  ["598", "Uruguay"],
  ["58", "Venezuela"],
] as const;

export const DEFAULT_PHONE_COUNTRY = "54";

export type PhoneResult = { ok: true; e164: string } | { ok: false; message: string };

const AR_MESSAGE = "Escribí código de área y número, sin 0 ni 15. Ejemplo: 11 2345 6789.";
const GENERIC_MESSAGE = "Revisá el número. Escribilo con código de área.";

/** Argentina: móvil = +54 9 + 10 dígitos (área y número). Se acepta con o sin el 9 y con el 0 inicial. */
function argentina(national: string): PhoneResult {
  let digits = national.replace(/^0+/, "");
  if (digits.length === 11 && digits.startsWith("9")) digits = digits.slice(1);
  return /^[1-9]\d{9}$/.test(digits) ? { ok: true, e164: `+549${digits}` } : { ok: false, message: AR_MESSAGE };
}

export function toE164(country: string, raw: string): PhoneResult {
  const typed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(typed)) return { ok: false, message: GENERIC_MESSAGE };
  const digits = typed.replace(/\D/g, "");
  if (typed.startsWith("+")) {
    if (digits.startsWith("54")) return argentina(digits.slice(2));
    return /^[1-9]\d{7,14}$/.test(digits) ? { ok: true, e164: `+${digits}` } : { ok: false, message: GENERIC_MESSAGE };
  }
  if (!PHONE_COUNTRIES.some(([code]) => code === country)) return { ok: false, message: GENERIC_MESSAGE };
  if (country === "54") return argentina(digits);
  const national = digits.replace(/^0+/, "");
  const full = `${country}${national}`;
  return national.length >= 7 && full.length <= 15 ? { ok: true, e164: `+${full}` } : { ok: false, message: GENERIC_MESSAGE };
}

/** «+5491123456789» → «+54••••6789». */
export function maskPhone(e164: string): string {
  return `${e164.slice(0, 3)}••••${e164.slice(-4)}`;
}

export type PhoneChoice = { ok: true; e164: string | null } | { ok: false; field: "phone"; message: string };

/**
 * Lo que mandó el formulario. Sin casilla tildada no se guarda nada (el teléfono es opcional). Con casilla, el número es obligatorio
 * y válido.
 */
export function readPhoneChoice(formData: FormData): PhoneChoice {
  if (formData.get("whatsapp_consent") !== "on") return { ok: true, e164: null };
  const raw = String(formData.get("phone") ?? "").trim();
  if (!raw) return { ok: false, field: "phone", message: "Escribí tu número o destildá la casilla de WhatsApp." };
  const result = toE164(String(formData.get("phone_country") ?? DEFAULT_PHONE_COUNTRY), raw);
  return result.ok ? { ok: true, e164: result.e164 } : { ok: false, field: "phone", message: result.message };
}
