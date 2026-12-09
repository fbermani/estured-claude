/**
 * Matrícula en una renovación (DR93 (b), plan 2026-12-09 P2, columna B). Lógica PURA, sin `server-only`: la usan el modal
 * «Iniciar renovación» (cliente, recalcula al cambiar la duración), el formulario de oferta de la residencia y los tests.
 *
 * Regla: una matrícula por año de estadía. Los meses 1–12 son el año 1, 13–24 el año 2, etc. Una renovación cobra matrícula por cada año
 * nuevo en el que entra. Siempre al 100 % y solo si la residencia cobra matrícula (el que llama decide eso).
 *
 * Casos del dueño: 12+6 sí · 6+6 no · 6+7 sí · 6+6+6 no en la 1.ª, sí en la 2.ª · 12+12 sí.
 * Supuesto (DR93): una renovación que entra en dos años nuevos (p. ej. 6+24) suma dos matrículas.
 */

/** Año de estadía (0, 1, 2…) del mes `month` (1 = primer mes). */
const yearOfMonth = (month: number): number => Math.floor((month - 1) / 12);

const isWholeMonths = (n: number): boolean => Number.isInteger(n) && n >= 0;

/**
 * Cuántos años nuevos de estadía abre la renovación. `previousMonths`: meses ya acumulados (reserva inicial + renovaciones confirmadas).
 * `renewalMonths`: duración de la renovación. Datos inválidos (no enteros, negativos, sin meses previos) → 0: nunca inventa un cobro.
 */
export function renewalEnrollmentCount(previousMonths: number, renewalMonths: number): number {
  if (!isWholeMonths(previousMonths) || !isWholeMonths(renewalMonths)) return 0;
  if (previousMonths < 1 || renewalMonths < 1) return 0;
  return yearOfMonth(previousMonths + renewalMonths) - yearOfMonth(previousMonths);
}

/** ¿La renovación entra en un año nuevo de estadía? */
export function renewalChargesEnrollment(previousMonths: number, renewalMonths: number): boolean {
  return renewalEnrollmentCount(previousMonths, renewalMonths) > 0;
}

/**
 * Matrícula en USD de la renovación: `enrollmentUsd` (matrícula de lista, al 100 %) por cada año nuevo. 0 si la residencia no cobra
 * matrícula (`enrollmentUsd` nulo o ≤ 0) o si la renovación no entra en un año nuevo.
 */
export function renewalEnrollmentUsd(input: { previousMonths: number; renewalMonths: number; enrollmentUsd: number | null }): number {
  const amount = input.enrollmentUsd ?? 0;
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const count = renewalEnrollmentCount(input.previousMonths, input.renewalMonths);
  return Math.round(amount * count * 100) / 100;
}
