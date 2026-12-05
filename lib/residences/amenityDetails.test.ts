import { describe, expect, it } from "vitest";
import { amenityDetailsFromForm, amenityDisplayName, normalizeAmenityLists, parseAmenityDetails, allowedAmenities, legacyAmenities } from "@/lib/residences/amenityDetails";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("amenityDetails", () => {
  it("parsea el jsonb guardado y descarta lo inválido", () => {
    expect(parseAmenityDetails({ kitchens: 2, cleaning_general: { mode: "weekly", per_week: 3 } })).toEqual({ kitchens: 2, cleaningGeneral: { mode: "weekly", perWeek: 3 } });
    expect(parseAmenityDetails({ kitchens: 9, cleaning_general: { mode: "weekly", per_week: 7 } })).toEqual({});
    expect(parseAmenityDetails(null)).toEqual({});
  });

  it("valida el formulario: solo para ítems tildados y dentro de rango", () => {
    const sel = { services: ["Limpieza General"], commonAreas: ["Cocina compartida"] };
    expect(amenityDetailsFromForm(form({ amenity_kitchens: "3", amenity_cleaning_mode: "weekly", amenity_cleaning_per_week: "4" }), sel).value).toEqual({ kitchens: 3, cleaning_general: { mode: "weekly", per_week: 4 } });
    expect(amenityDetailsFromForm(form({ amenity_kitchens: "1", amenity_cleaning_mode: "daily" }), sel).value).toEqual({ kitchens: 1, cleaning_general: { mode: "daily" } });
    expect(amenityDetailsFromForm(form({ amenity_kitchens: "6", amenity_cleaning_mode: "daily" }), sel).error).toBeTruthy();
    expect(amenityDetailsFromForm(form({ amenity_kitchens: "2", amenity_cleaning_mode: "weekly", amenity_cleaning_per_week: "0" }), sel).error).toBeTruthy();
    expect(amenityDetailsFromForm(form({ amenity_kitchens: "5" }), { services: [], commonAreas: [] }).value).toEqual({});
  });

  it("guarda las aclaraciones de servicios y rechaza contactos", () => {
    const run = (notes: string) => {
      const fd = new FormData();
      fd.set("amenity_notes", notes);
      return amenityDetailsFromForm(fd, { services: [], commonAreas: [] });
    };
    expect(run("  Calefacción central. Wifi en habitaciones. ").value).toEqual({ notes: "Calefacción central. Wifi en habitaciones." });
    expect(run("   ").value).toEqual({});
    for (const ok of ["Desayuno 7.30-10.00", "Calefacción 8.00 - 22.00", "Agua caliente 06:00 a 23:30"]) expect(run(ok).error).toBeNull();
    expect(parseAmenityDetails({ notes: "Baño cada 4 personas" })).toEqual({ notes: "Baño cada 4 personas" });
    for (const bad of ["Escribí a hola@casa.com", "Mirá www.casa.com", "Llamá al 11 5555-4444", "a".repeat(601)]) expect(run(bad).error).toBeTruthy();
  });

  it("conserva las etiquetas viejas ya publicadas y descarta las inventadas", () => {
    const options = ["Wifi", "Lavandería"];
    const stored = ["WiFi de alta velocidad", "Lavadero"];
    expect(allowedAmenities(["WiFi de alta velocidad", "Lavadero", "Wifi", "Inventado", "Wifi"], options, stored)).toEqual(["WiFi de alta velocidad", "Lavadero", "Wifi"]);
    expect(legacyAmenities(["Wifi", "Lavadero"], options)).toEqual(["Lavadero"]);
  });

  it("arma el texto visible", () => {
    expect(amenityDisplayName("Limpieza General", { cleaningGeneral: { mode: "weekly", perWeek: 3 } })).toBe("Limpieza General · 3 veces por semana");
    expect(amenityDisplayName("Limpieza General", { cleaningGeneral: { mode: "daily" } })).toBe("Limpieza General · Todos los días");
    expect(amenityDisplayName("Cocina compartida", { kitchens: 2 })).toBe("Cocina compartida · 2 cocinas");
    expect(amenityDisplayName("Gimnasio")).toBe("Gimnasio / Área para ejercitar");
  });

  it("normaliza filas anteriores a la migración", () => {
    expect(normalizeAmenityLists({ services: ["Wifi", "Gimnasio", "Cocina"], commonAreas: ["Patio", "Gimnasio"] })).toEqual({
      services: ["Wifi"],
      commonAreas: ["Patio", "Gimnasio", "Cocina compartida"],
    });
  });
});
