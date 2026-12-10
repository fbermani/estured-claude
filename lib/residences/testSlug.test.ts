import { describe, expect, it } from "vitest";
import { isTestAuditSlug } from "@/lib/residences/testSlug";

describe("isTestAuditSlug", () => {
  it("detecta las residencias de prueba de auditoría", () => {
    expect(isTestAuditSlug("residencia-test-audit-1a2b")).toBe(true);
  });
  it("no toca slugs reales", () => {
    expect(isTestAuditSlug("residencia-palermo")).toBe(false);
    expect(isTestAuditSlug("casa-test-audit-x")).toBe(false);
    expect(isTestAuditSlug("mixta")).toBe(false);
  });
});
