/**
 * Tope del «Pedir comprobante» (DR88 (f)): un pedido cada 12 h por pago. Lógica pura, la usan el servidor y la pantalla de la residencia
 * (la pantalla solo deshabilita el botón; el servidor decide con un UPDATE condicional).
 */
export const PROOF_REQUEST_COOLDOWN_MS = 12 * 60 * 60 * 1000;

/** `null` si ya se puede pedir; si no, el momento en que se habilita de nuevo. */
export function proofRequestAvailableAt(lastRequestedAt: string | null | undefined, now: Date = new Date()): Date | null {
  if (!lastRequestedAt) return null;
  const last = new Date(lastRequestedAt).getTime();
  if (Number.isNaN(last)) return null;
  const next = last + PROOF_REQUEST_COOLDOWN_MS;
  return next > now.getTime() ? new Date(next) : null;
}
