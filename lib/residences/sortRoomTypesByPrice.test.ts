import { describe, expect, it } from "vitest";
import { sortRoomTypesByPriceDesc } from "./sortRoomTypesByPrice";

describe("sortRoomTypesByPriceDesc", () => {
  it("ordena por precio descendente, empata por nombre y deja sin precio al final", () => {
    const input = [
      { id: "1", name: "Simple", monthly_price_usd: 300 },
      { id: "2", name: "Sin precio", monthly_price_usd: null },
      { id: "3", name: "Doble", monthly_price_usd: "450" },
      { id: "4", name: "Compartida", monthly_price_usd: 300 },
    ];
    expect(sortRoomTypesByPriceDesc(input).map((r) => r.id)).toEqual(["3", "4", "1", "2"]);
    expect(input[0].id).toBe("1");
  });
});
