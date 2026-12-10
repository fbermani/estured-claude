/**
 * Residencias de prueba de las auditorías (`residencia-test-audit-*`): son datos de test, no del catálogo real.
 * La capa pública (catálogo, home, buscador) las deja afuera aunque la fila exista y esté `verified_active`.
 * Patrón acotado a propósito: no alcanza a ninguna residencia con nombre real.
 */
const TEST_AUDIT_SLUG = /^residencia-test-audit-/;

export function isTestAuditSlug(slug: string): boolean {
  return TEST_AUDIT_SLUG.test(slug);
}
