import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchemaError } from "@/lib/stayChange/schema";

/** «Doble, Cama de abajo»: tipo de habitación más la variante congelada en la solicitud (DR94 c). */
export function roomTypeWithVariant(name: string, variantLabel: string | null | undefined): string {
  return variantLabel ? `${name}, ${variantLabel}` : name;
}

/**
 * Suma la variante elegida al nombre del tipo en una lista de solicitudes ya autorizadas. Usa el mismo cliente que leyó la lista (RLS o
 * admin). Consulta aparte y tolerante: sin la migración 0126, o ante un error, las filas quedan con el nombre del tipo solo.
 */
export async function withVariantNames<T extends { id: string; room_types: unknown }>(client: SupabaseClient, rows: T[]): Promise<T[]> {
  if (rows.length === 0) return rows;
  // `rate_variant_label` se lee solo donde no es null: son pocas filas, y así el filtro por id no arma una URL enorme.
  const ids = rows.map((r) => r.id);
  const labels = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await client
      .from("application_requests")
      .select("id, rate_variant_label")
      .in("id", ids.slice(i, i + 100))
      .not("rate_variant_label", "is", null);
    if (error) {
      if (!isMissingSchemaError(error)) console.error("[tarifas] request variants read failed:", error.code, error.message);
      return rows;
    }
    for (const r of data ?? []) labels.set(r.id as string, r.rate_variant_label as string);
  }
  return rows.map((row) => {
    const type = row.room_types as { name: string } | null;
    const label = labels.get(row.id);
    return label && type ? { ...row, room_types: { ...type, name: roomTypeWithVariant(type.name, label) } } : row;
  });
}
