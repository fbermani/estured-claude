import { describe, expect, it } from "vitest";
import { PROOF_REQUEST_COOLDOWN_MS, proofRequestAvailableAt } from "@/lib/applications/proofRequestCooldown";

const NOW = new Date("2026-12-06T12:00:00Z");

describe("proofRequestAvailableAt (DR88 (f))", () => {
  it("sin pedido previo se puede pedir", () => {
    expect(proofRequestAvailableAt(null, NOW)).toBeNull();
    expect(proofRequestAvailableAt(undefined, NOW)).toBeNull();
    expect(proofRequestAvailableAt("no-es-fecha", NOW)).toBeNull();
  });
  it("dentro de las 12 h devuelve cuándo se habilita", () => {
    const at = proofRequestAvailableAt("2026-12-06T08:00:00Z", NOW);
    expect(at?.toISOString()).toBe("2026-12-06T20:00:00.000Z");
  });
  it("pasadas las 12 h se puede pedir de nuevo", () => {
    expect(proofRequestAvailableAt(new Date(NOW.getTime() - PROOF_REQUEST_COOLDOWN_MS).toISOString(), NOW)).toBeNull();
  });
});
