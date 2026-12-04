import { describe, expect, it } from "vitest";
import { careerKey, careerList, isPendingCareer, pendingCareers, resolveCareer } from "@/lib/preapertura/careers";
import { CAREER_OPTIONS } from "@/lib/preapertura/options";

const reviews = [
  { typed_key: "artes visuales", approved_name: "Artes Visuales" },
  { typed_key: "lic. en artes visuales", approved_name: "Artes Visuales" },
  { typed_key: "cualquier cosa", approved_name: null },
];

describe("carreras de la preapertura (DR84)", () => {
  it("normaliza tildes, mayúsculas y espacios", () => {
    expect(careerKey("  Psicología   SOCIAL ")).toBe("psicologia social");
  });
  it("suma cada aprobada una sola vez, después de las fijas", () => {
    expect(careerList(reviews)).toEqual([...CAREER_OPTIONS, "Artes Visuales"]);
  });
  it("lo no aprobado no se resuelve; las variantes sí", () => {
    expect(resolveCareer("LIC. en Artes Visuales", reviews)).toBe("Artes Visuales");
    expect(resolveCareer("medicina", reviews)).toBe("Medicina");
    expect(resolveCareer("cualquier cosa", reviews)).toBeNull();
    expect(resolveCareer("Veterinaria", reviews)).toBeNull();
  });
  it("pendiente: ni de la lista ni revisada; agrupa y cuenta", () => {
    expect(isPendingCareer("cualquier cosa", reviews)).toBe(false);
    expect(pendingCareers(["Veterinaria", "veterinaria ", "Derecho", null], reviews)).toEqual([{ key: "veterinaria", text: "Veterinaria", count: 2 }]);
  });
});
