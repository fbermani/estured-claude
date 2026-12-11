import { describe, expect, it } from "vitest";
import { getAllGuides } from "@/lib/guides/load";

/** El template del layout agrega « | EstuRed» (10 caracteres): el título final no pasa de 60. */
describe("SEO de guías", () => {
  it("cada título final ≤ 60 y cada description ≤ 160", () => {
    for (const g of getAllGuides()) {
      expect(`${g.seo.title} | EstuRed`.length, g.slug).toBeLessThanOrEqual(60);
      expect(g.seo.description.length, g.slug).toBeLessThanOrEqual(160);
    }
  });
});
