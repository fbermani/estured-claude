import { roundArs } from "@/lib/mock/exchange";

/**
 * Reglas del módulo «Tarifas» (DR94, migración 0126). Módulo puro (sin `server-only`): lo usan las server actions, el snapshot de la
 * solicitud, la ficha, el formulario de solicitud y el simulador del panel. Así no divergen.
 *
 * - Matrícula según el mes de ingreso: un % por mes (ene..dic) sobre la matrícula de lista. `null` = 100 % todo el año.
 * - Estadía mínima según el mes de ingreso: un mínimo por mes, solo igual o menor al general. `null` (o elemento `null`) = el general.
 * - Variantes de tarifa dentro de un tipo: 0 o entre 2 y 4. El precio del tipo («desde») es la variante más barata.
 * El mes sale siempre del texto `YYYY-MM-DD` (nunca de `Date`): no depende de la zona horaria.
 */

export const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

export const MONTH_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"] as const;

export const VARIANT_MIN = 2;
export const VARIANT_MAX = 4;
export const VARIANT_LABEL_MIN = 2;
export const VARIANT_LABEL_MAX = 40;
/** Tope de la estadía mínima por mes (igual al CHECK de la migración 0126). */
export const MINIMUM_STAY_MAX = 36;
/** Variación de precio que dispara la alerta de revisión (docs/09 §8.2). Se publica igual. */
export const PRICE_ALERT_PERCENT = 15;

/** Índice 0..11 del mes de una fecha `YYYY-MM-DD`; `null` si no es una fecha válida. */
export function monthIndexFromIso(iso: string | null | undefined): number | null {
  if (typeof iso !== "string") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const month = Number(m[2]);
  return month >= 1 && month <= 12 ? month - 1 : null;
}

/** Normaliza una grilla leída de la base: exactamente 12 valores, o `null`. */
function normalizeGrid(value: unknown): (number | null)[] | null {
  if (!Array.isArray(value) || value.length !== 12) return null;
  return value.map((v) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null));
}

/** Grilla de matrícula leída de la base (`residences.enrollment_percent_by_month`). Valores fuera de rango → `null` (100 %). */
export function parseEnrollmentGrid(value: unknown): number[] | null {
  const grid = normalizeGrid(value);
  if (!grid) return null;
  if (grid.some((v) => v === null || v < 0 || v > 100)) return null;
  return grid as number[];
}

/** Grilla de estadía mínima leída de la base (`residences.minimum_stay_by_month`). */
export function parseMinimumStayGrid(value: unknown): (number | null)[] | null {
  const grid = normalizeGrid(value);
  if (!grid) return null;
  return grid.map((v) => (v !== null && v >= 1 && v <= MINIMUM_STAY_MAX ? Math.round(v) : null));
}

/** % de la matrícula de lista que paga quien entra en la fecha dada (100 si no hay grilla o la fecha no es válida). */
export function enrollmentPercentForStart(grid: number[] | null | undefined, startIso: string | null | undefined): number {
  const idx = monthIndexFromIso(startIso);
  if (!grid || idx === null) return 100;
  const v = grid[idx];
  return Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 100;
}

/**
 * Estadía mínima que rige para quien entra en la fecha dada: la del mes si existe y es MENOR al general; si no, el general.
 * Sin mínimo general no hay mínimos por mes (un mes nunca puede superar al general, DR94 f).
 */
export function minimumStayForStart(
  general: number | null | undefined,
  grid: (number | null)[] | null | undefined,
  startIso: string | null | undefined,
): number | null {
  const base = general != null && general > 0 ? general : null;
  if (base === null) return null;
  const idx = monthIndexFromIso(startIso);
  if (!grid || idx === null) return base;
  const v = grid[idx];
  return v != null && v >= 1 && v < base ? v : base;
}

export type GridInputResult<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * Validación server-side de la grilla de matrícula (12 enteros de 0 a 100). Todo al 100 % se guarda como `null`.
 * Sin matrícula configurada no se puede guardar una grilla distinta de 100 %.
 */
export function parseEnrollmentGridInput(raw: unknown, hasEnrollment: boolean): GridInputResult<number[] | null> {
  if (!Array.isArray(raw) || raw.length !== 12) return { ok: false, error: "Completá el porcentaje de los 12 meses." };
  const values: number[] = [];
  for (let i = 0; i < 12; i++) {
    const n = Number(raw[i]);
    if (raw[i] === null || raw[i] === "" || !Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > 100) {
      return { ok: false, error: `El porcentaje de ${MONTH_NAMES[i]} tiene que ser un número entero de 0 a 100.` };
    }
    values.push(n);
  }
  if (values.every((v) => v === 100)) return { ok: true, value: null };
  if (!hasEnrollment) return { ok: false, error: "Para cambiar la matrícula por mes primero tenés que cobrar matrícula (en Configuración)." };
  return { ok: true, value: values };
}

/**
 * Validación server-side de la grilla de estadía mínima. Cada mes: vacío (= general) o un entero de 1 a general − 1.
 * Un valor igual al general se guarda como vacío. Todo vacío → `null`.
 */
export function parseMinimumStayGridInput(raw: unknown, general: number | null): GridInputResult<(number | null)[] | null> {
  if (!Array.isArray(raw) || raw.length !== 12) return { ok: false, error: "Completá la estadía mínima de los 12 meses." };
  const values: (number | null)[] = [];
  for (let i = 0; i < 12; i++) {
    const v = raw[i];
    if (v === null || v === undefined || v === "") {
      values.push(null);
      continue;
    }
    const n = Number(v);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) {
      return { ok: false, error: `La estadía mínima de ${MONTH_NAMES[i]} tiene que ser un número entero de meses.` };
    }
    if (general == null || general <= 0) {
      return { ok: false, error: "Primero cargá una estadía mínima general en Configuración." };
    }
    if (n > general) {
      return { ok: false, error: `La estadía mínima de ${MONTH_NAMES[i]} no puede superar a la general (${general} meses).` };
    }
    values.push(n === general ? null : n);
  }
  return { ok: true, value: values.every((v) => v === null) ? null : values };
}

/** Si cambia el mínimo general, los meses que quedan mayores o iguales vuelven al general (DR94 f). */
export function clampMinimumStayGrid(grid: (number | null)[] | null, general: number | null): (number | null)[] | null {
  if (!grid) return null;
  if (general == null || general <= 0) return null;
  const next = grid.map((v) => (v != null && v < general ? v : null));
  return next.every((v) => v === null) ? null : next;
}

/** Rangos de meses consecutivos con el mismo valor (ej. «mayo a julio: 50 %»), para la ficha y el panel. */
export function groupMonthRanges<T>(grid: T[]): { from: number; to: number; value: T }[] {
  const ranges: { from: number; to: number; value: T }[] = [];
  grid.forEach((value, i) => {
    const last = ranges[ranges.length - 1];
    if (last && last.value === value && last.to === i - 1) last.to = i;
    else ranges.push({ from: i, to: i, value });
  });
  return ranges;
}

/** «mayo», «mayo a julio». */
export function monthRangeLabel(from: number, to: number): string {
  return from === to ? MONTH_NAMES[from] : `${MONTH_NAMES[from]} a ${MONTH_NAMES[to]}`;
}

// ── Variantes ──────────────────────────────────────────────────────────────

export type RateVariant = {
  id: string;
  roomTypeId: string;
  label: string;
  /** USD efectivo (con tarifa en pesos, derivado con el dólar del día). */
  monthlyPriceUsd: number;
  /** Tarifa en pesos, solo si la residencia publica en pesos. */
  monthlyPriceArs: number | null;
  sortOrder: number;
};

/** Variante más barata (el «desde» del tipo). Compara en la moneda nativa si todas la tienen. */
export function cheapestVariant<T extends { monthlyPriceUsd: number; monthlyPriceArs?: number | null }>(variants: T[]): T | null {
  if (variants.length === 0) return null;
  const allArs = variants.every((v) => v.monthlyPriceArs != null && v.monthlyPriceArs > 0);
  return variants.reduce((best, v) =>
    (allArs ? Number(v.monthlyPriceArs) < Number(best.monthlyPriceArs) : v.monthlyPriceUsd < best.monthlyPriceUsd) ? v : best,
  );
}

export type VariantChoiceResult<T> = { ok: true; variant: T | null } | { ok: false; error: string };

/**
 * Variante de una solicitud nueva (P5). Tipo sin variantes → `null`. Con variantes: la elegida debe ser de este tipo y estar activa.
 * Sin elección: si `requireChoice` (el estudiante en el formulario) es error; si no (propuesta del familiar, lista de espera) se toma
 * la más barata (supuesto DR94).
 */
export function resolveVariantChoice<T extends { id: string; monthlyPriceUsd: number; monthlyPriceArs?: number | null }>(
  variants: T[],
  chosenId: string | null | undefined,
  options: { requireChoice: boolean },
): VariantChoiceResult<T> {
  if (variants.length === 0) return { ok: true, variant: null };
  const id = typeof chosenId === "string" ? chosenId.trim() : "";
  if (id) {
    const found = variants.find((v) => v.id === id);
    return found ? { ok: true, variant: found } : { ok: false, error: "Esa opción de cama ya no está. Elegí otra." };
  }
  if (options.requireChoice) return { ok: false, error: "Elegí tu cama antes de enviar la solicitud." };
  return { ok: true, variant: cheapestVariant(variants) };
}

export type VariantDraft = { id?: string | null; label: string; price: number };
export type RoomTypeRatesDraft = { roomTypeId: string; price: number; variants: VariantDraft[] };

export type ParsedRoomTypeRates = {
  roomTypeId: string;
  /** Precio único (sin variantes) o el «desde» (con variantes), en la moneda de la residencia. */
  fromPrice: number;
  variants: { id: string | null; label: string; price: number; sortOrder: number }[];
};

/** Normaliza un nombre: sin espacios dobles ni en los bordes. */
export function normalizeVariantLabel(label: unknown): string {
  return typeof label === "string" ? label.trim().replace(/\s+/g, " ") : "";
}

/**
 * Texto de un campo de precio → número. Acepta el formato argentino («367.500», «260,14») y el decimal con punto («260.14»: uno o dos
 * dígitos después de un único punto). Vacío o inválido → `NaN`.
 */
export function parsePriceText(text: string): number {
  const raw = text.trim().replace(/[\s$]/g, "");
  if (raw === "") return NaN;
  const plain = /^\d+\.\d{1,2}$/.test(raw) ? raw : raw.replace(/\./g, "").replace(",", ".");
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : NaN;
}

/** Número → texto del campo de precio («367.500», «260,14»). Inverso de `parsePriceText`. */
export function formatPriceText(value: number): string {
  if (!Number.isFinite(value)) return "";
  const [whole, cents] = String(Math.round(value * 100) / 100).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return cents ? `${grouped},${cents.padEnd(2, "0")}` : grouped;
}

/** Precio en la moneda de la residencia: ARS en múltiplos de 500, USD con centavos. */
export function normalizeRatePrice(value: unknown, currency: "USD" | "ARS"): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return NaN;
  return currency === "ARS" ? roundArs(n) : Math.round(n * 100) / 100;
}

/**
 * Validación server-side de los precios de un tipo (DR94 b). 0 o 1 variante = tarifa única (con 1, su precio). 2 a 4 = variantes, y el
 * «desde» es la más barata. Nombres de 2 a 40 caracteres y sin repetir; precios mayores a cero y por debajo del tope.
 */
export function parseRoomTypeRatesInput(
  raw: RoomTypeRatesDraft,
  currency: "USD" | "ARS",
  maxPrice: number,
): { ok: true; value: ParsedRoomTypeRates } | { ok: false; error: string } {
  const variantsRaw = Array.isArray(raw.variants) ? raw.variants : [];
  if (variantsRaw.length > VARIANT_MAX) return { ok: false, error: `Podés tener hasta ${VARIANT_MAX} variantes por tipo.` };
  const checkPrice = (p: number): string | null => {
    if (!(p > 0)) return "El precio tiene que ser mayor a cero.";
    if (p > maxPrice) return "El precio es demasiado alto. Revisalo.";
    return null;
  };
  if (variantsRaw.length <= 1) {
    const price = normalizeRatePrice(variantsRaw.length === 1 ? variantsRaw[0].price : raw.price, currency);
    const err = checkPrice(price);
    if (err) return { ok: false, error: err };
    return { ok: true, value: { roomTypeId: raw.roomTypeId, fromPrice: price, variants: [] } };
  }
  const seen = new Set<string>();
  const variants: ParsedRoomTypeRates["variants"] = [];
  for (let i = 0; i < variantsRaw.length; i++) {
    const v = variantsRaw[i];
    const label = normalizeVariantLabel(v.label);
    if (label.length < VARIANT_LABEL_MIN) return { ok: false, error: "Poné un nombre para la variante." };
    if (label.length > VARIANT_LABEL_MAX) return { ok: false, error: `El nombre de la variante puede tener hasta ${VARIANT_LABEL_MAX} caracteres.` };
    const key = label.toLocaleLowerCase("es-AR");
    if (seen.has(key)) return { ok: false, error: "Ya hay una variante con ese nombre." };
    seen.add(key);
    const price = normalizeRatePrice(v.price, currency);
    const err = checkPrice(price);
    if (err) return { ok: false, error: err };
    const id = typeof v.id === "string" && /^[0-9a-f-]{36}$/i.test(v.id) ? v.id : null;
    variants.push({ id, label, price, sortOrder: i });
  }
  const fromPrice = Math.min(...variants.map((v) => v.price));
  return { ok: true, value: { roomTypeId: raw.roomTypeId, fromPrice, variants } };
}

/**
 * Asigna a cada variante enviada la fila que le corresponde, por NOMBRE: la que ya tiene ese nombre conserva su fila (su id). Así se
 * pueden intercambiar nombres entre variantes sin chocar con el índice único de la base, un guardado repetido no duplica, y quien tiene
 * el formulario abierto con una cama elegida sigue apuntando a la cama de ese nombre. Un nombre que no existía toma la fila que mandó la
 * persona (renombrar) o, si esa ya la usa otra, una de las enviadas que quedó libre; si no hay, se crea.
 */
export function assignVariantIds<T extends { id: string | null; label: string }>(sent: T[], existing: { id: string; label: string }[]): T[] {
  const key = (label: string) => label.toLocaleLowerCase("es-AR");
  const byName = sent.map((v) => existing.find((e) => key(e.label) === key(v.label))?.id ?? null);
  const used = new Set(byName.filter(Boolean));
  const ids = sent.map((v, i) => {
    if (byName[i] || !v.id || used.has(v.id)) return byName[i];
    used.add(v.id);
    return v.id;
  });
  const free = sent.map((v) => v.id).filter((id): id is string => id !== null && !used.has(id));
  return sent.map((v, i) => ({ ...v, id: ids[i] ?? (v.id ? (free.shift() ?? null) : null) }));
}

/** Variación porcentual con un decimal; `null` sin base. */
export function variationPercent(oldValue: number | null | undefined, newValue: number | null | undefined): number | null {
  if (oldValue == null || newValue == null || !(oldValue > 0)) return null;
  return Math.round(((newValue - oldValue) / oldValue) * 1000) / 10;
}

// ── Negociación (legacy DR87) ──────────────────────────────────────────────

/**
 * P11 / DR94 (i): si la propuesta aceptada cambió la fecha de ingreso a OTRO mes y no fijó la matrícula, la matrícula se recalcula
 * con el mes nuevo. Si fijó matrícula, manda la propuesta.
 */
export function shouldRecalculateForNewStart(params: {
  originalStart: string | null | undefined;
  finalStart: string | null | undefined;
  proposedEnrollmentUsd: number | string | null | undefined;
}): boolean {
  if (params.proposedEnrollmentUsd != null && params.proposedEnrollmentUsd !== "") return false;
  const a = monthIndexFromIso(params.originalStart);
  const b = monthIndexFromIso(params.finalStart);
  return a !== null && b !== null && a !== b;
}

// ── Textos para la ficha ───────────────────────────────────────────────────

/** «mayo a julio: 50 %, noviembre: sin matrícula» (solo los meses que no pagan el 100 %). `null` si todo es 100 %. */
export function enrollmentSeasonSummary(grid: number[] | null | undefined): string | null {
  if (!grid) return null;
  const parts = groupMonthRanges(grid)
    .filter((r) => r.value < 100)
    .map((r) => `${monthRangeLabel(r.from, r.to)}: ${r.value === 0 ? "sin matrícula" : `${r.value} %`}`);
  return parts.length > 0 ? parts.join(", ") : null;
}

/** «septiembre: 3 meses, octubre: 2 meses» (solo los meses con un mínimo menor al general). `null` si no hay. */
export function minimumStaySeasonSummary(general: number | null | undefined, grid: (number | null)[] | null | undefined): string | null {
  if (!grid || general == null || general <= 0) return null;
  const effective = grid.map((v) => (v != null && v < general ? v : general));
  const parts = groupMonthRanges(effective)
    .filter((r) => r.value < general)
    .map((r) => `${monthRangeLabel(r.from, r.to)}: ${r.value} ${r.value === 1 ? "mes" : "meses"}`);
  return parts.length > 0 ? parts.join(", ") : null;
}
