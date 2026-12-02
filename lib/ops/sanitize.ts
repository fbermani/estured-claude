/**
 * Limpieza de lo que entra al registro de operación (DR83). Puro: sin base ni red, se prueba con unitarios.
 * Regla: nunca guardar un email entero, una contraseña, una fecha de nacimiento ni una query string (`?invitacion=<token>`).
 */

/** `juana.perez@gmail.com` → `j***@gmail.com`. Un valor sin forma de email devuelve `null`. */
export function maskEmail(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().toLowerCase();
  const at = v.lastIndexOf("@");
  if (at < 1 || at === v.length - 1) return null;
  const domain = v.slice(at + 1).slice(0, 80);
  return `${v[0]}***@${domain}`;
}

const EMAIL_IN_TEXT = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const TOKEN_PARAM = /((?:[?&]|%3F|%26)(?:invitacion|invite|token|token_hash|code|access_token|refresh_token)(?:=|%3D))[^&\s#"'%]+/gi;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

/** Enmascara emails, tokens de URL, `Bearer …` y JWT dentro de un texto libre, y lo corta a `max`. */
export function scrubText(value: unknown, max = 2000): string | null {
  if (value === null || value === undefined) return null;
  const text = typeof value === "string" ? value : String(value);
  const clean = text
    .replace(EMAIL_IN_TEXT, (m) => maskEmail(m) ?? "[email]")
    .replace(TOKEN_PARAM, "$1[oculto]")
    .replace(BEARER, "Bearer [oculto]")
    .replace(JWT, "[jwt]");
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** Solo la ruta: sin query ni hash, sin dominio, máximo 200 caracteres. */
export function pathOnly(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  let path = value;
  try {
    if (/^https?:\/\//i.test(path)) path = new URL(path).pathname;
  } catch {
    return null;
  }
  path = path.split(/[?#]/)[0] ?? "";
  if (!path.startsWith("/")) return null;
  return path.slice(0, 200);
}

/** Páginas de la preapertura que cuentan visitas (DR83 b). `/` es la reescritura de `/preapertura`. */
export const VISIT_PATHS = [
  "/",
  "/preapertura",
  "/preregistro",
  "/preregistro/familiar",
  "/preregistro/perfil",
  "/preregistro/listo",
  "/fundadoras",
  "/fundadoras/datos",
  "/register/residence",
  "/consentimientos",
] as const;
const VISIT_SET = new Set<string>(VISIT_PATHS);

/** Ruta de visita aceptada o `null`. Normaliza la barra final. */
export function visitPath(value: unknown): string | null {
  const path = pathOnly(value);
  if (!path) return null;
  const normalized = path.length > 1 ? path.replace(/\/+$/, "") : path;
  return VISIT_SET.has(normalized) ? normalized : null;
}

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram|curl|wget|python|node-fetch|axios|monitor|uptime/i;

/** Agentes que no cuentan como visita. Sin user agent tampoco cuenta. */
export function isBotUserAgent(ua: string | null | undefined): boolean {
  return !ua || BOT_UA.test(ua);
}

/** Fecha `YYYY-MM-DD` en Buenos Aires (el «hoy» del panel). */
export function dayInBuenosAires(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Celda CSV segura: comillas dobles y sin fórmulas (una celda que empieza con = + - @ o tab se antepone con `'`). */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = Array.isArray(value) ? value.join(" | ") : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV con BOM (Excel lo abre con acentos) a partir de encabezados y filas. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(csvCell).join(","), ...rows.map((row) => row.map(csvCell).join(","))];
  return `﻿${lines.join("\r\n")}\r\n`;
}
