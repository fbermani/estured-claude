import { NextResponse } from "next/server";
import { resolveMetaPixelId } from "@/lib/analytics/metaPixel";
import { pixelIdForViewer } from "@/lib/analytics/metaAudience";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSafeUser } from "@/lib/supabase/safe-get-user";

export const dynamic = "force-dynamic";

/**
 * ¿Esta persona puede ser medida por el pixel de Meta? Lo decide el servidor con la sesión (un menor con cuenta queda afuera) pero
 * por esta ruta chica: así el layout público no lee cookies y las páginas se pueden cachear. Responde solo `{ pixelId }` (el ID es
 * público en el HTML del pixel) o `null`. Ante cualquier error responde `null`: ante la duda, no se mide.
 */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const configured = resolveMetaPixelId(process.env);
    if (!configured) return NextResponse.json({ pixelId: null }, { headers });
    const supabase = await getSupabaseServer();
    const user = supabase ? await getSafeUser(supabase) : null;
    const pixelId = await pixelIdForViewer(configured, user?.id ?? null, getSupabaseAdmin());
    return NextResponse.json({ pixelId }, { headers });
  } catch {
    return NextResponse.json({ pixelId: null }, { headers });
  }
}
