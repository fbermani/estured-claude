/**
 * Orden de los tipos de habitación en la ficha: tarifa de lista mensual (USD) de mayor a menor.
 * Desempate estable por nombre y luego por id. Sin precio válido: al final.
 */
type SortableRoomType = { id: string; name: string; monthly_price_usd: unknown };

function priceOf(rt: SortableRoomType): number | null {
  if (rt.monthly_price_usd === null || rt.monthly_price_usd === undefined || rt.monthly_price_usd === "") return null;
  const n = Number(rt.monthly_price_usd);
  return Number.isFinite(n) ? n : null;
}

export function sortRoomTypesByPriceDesc<T extends SortableRoomType>(roomTypes: readonly T[]): T[] {
  return [...roomTypes].sort((a, b) => {
    const pa = priceOf(a);
    const pb = priceOf(b);
    if (pa === null && pb !== null) return 1;
    if (pb === null && pa !== null) return -1;
    if (pa !== null && pb !== null && pa !== pb) return pb - pa;
    return a.name.localeCompare(b.name, "es") || a.id.localeCompare(b.id);
  });
}
