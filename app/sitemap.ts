import type { MetadataRoute } from "next";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/siteUrl";
import { getAllGuides } from "@/lib/guides/load";
import { isListedPath } from "@/lib/seo/listedPaths";
import { isPreaperturaOn } from "@/lib/preapertura/flag";

export const dynamic = "force-dynamic";

/**
 * Fecha fija de la última revisión de las páginas estáticas (subirla al cambiar su contenido). Con `new Date()` Google veía
 * «todo cambió hoy» en cada pedido y terminaba ignorando `lastModified`.
 */
const STATIC_LAST_MODIFIED = new Date("2026-12-10T00:00:00Z");

/** `updated_at` / `reviewed_at` de la guía si existen y son fechas válidas; si no, la fecha fija. */
function guideLastModified(g: { updatedAt?: string; reviewedAt?: string }): Date {
  for (const v of [g.updatedAt, g.reviewedAt]) {
    if (!v) continue;
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return STATIC_LAST_MODIFIED;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = ["", "/for-students", "/for-residences", "/search", "/guias", "/nosotros", "/instalar", "/privacy", "/terms", "/terms/residencias", ...(isPreaperturaOn() ? ["/fundadoras"] : [])].filter(isListedPath).map((p) => ({ url: `${SITE_URL}${p}`, lastModified: STATIC_LAST_MODIFIED }));
  for (const g of getAllGuides()) entries.push({ url: `${SITE_URL}/guias/${g.slug}`, lastModified: guideLastModified(g) });
  try {
    const admin = getSupabaseAdmin();
    if (!admin) return entries;
    const { data } = await admin.from("residences").select("slug, updated_at").eq("status", "verified_active");
    for (const r of data ?? []) {
      if (!r.slug) continue;
      // Residencias de demostración (slug «-demo»): nunca se indexan.
      if ((r.slug as string).endsWith("-demo")) continue;
      entries.push({
        url: `${SITE_URL}/residencias/${encodeURIComponent(r.slug as string)}`,
        ...(r.updated_at ? { lastModified: new Date(r.updated_at as string) } : {}),
      });
    }
  } catch (e) {
    console.error("[sitemap] no se pudieron leer las fichas:", e);
  }
  return entries;
}
