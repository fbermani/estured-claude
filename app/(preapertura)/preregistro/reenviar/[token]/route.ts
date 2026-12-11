import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isPlausibleInviteToken, resolveInvitation } from "@/lib/preapertura/invitations";
import { inviteWhatsAppUrl } from "@/lib/preapertura/inviteShare";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * Botón «Mandárselo a mi hijo/a» del aviso de WhatsApp al familiar (DR98): con un link vigente abre WhatsApp con el mensaje y el link
 * ya armados (el familiar elige a quién mandarlo; EstuRed no le escribe al hijo/a). Con un link vencido o usado, lleva a la pantalla
 * de la invitación, que explica qué pasó. Nunca se cachea ni se indexa.
 */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  if (!isPlausibleInviteToken(token)) return NextResponse.redirect(`${SITE_URL}/preregistro`, { status: 302, headers });
  const admin = getSupabaseAdmin();
  const resolved = admin ? await resolveInvitation(admin, token) : null;
  const target = resolved?.ok ? inviteWhatsAppUrl(token) : `${SITE_URL}/preregistro?invitacion=${encodeURIComponent(token)}`;
  return NextResponse.redirect(target, { status: 302, headers });
}
