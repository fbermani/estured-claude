import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PreaperturaStage } from "@/components/preapertura/PreaperturaStage";
import { DashboardPreview } from "@/components/preapertura/DashboardPreview";
import { MiLugarContent } from "@/components/preapertura/MiLugarContent";
import { devAutoAccountsEnabled, isDevAutoEmail } from "@/lib/preapertura/devAccounts";
import { loadMiLugar, type MiLugarData } from "@/lib/preapertura/miLugar";
import { loadInviteWhatsAppUrl } from "@/lib/preapertura/inviteShare";
import { loadWhatsAppView } from "@/lib/whatsapp/view";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSafeUser } from "@/lib/supabase/safe-get-user";

export const metadata: Metadata = { title: "Registro listo", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const EMPTY: MiLugarData = { role: null, firstName: null, createdAt: null, profilePercent: null, profileComplete: false, registrationNumber: null, invitation: null };

/**
 * «Registro listo» (DR67): registro listo con el número guardado, el perfil como siguiente paso e Instagram. Variantes: perfil incompleto o
 * completo y familiar (invitación esperando, vencida o vinculados). Todo sale de la sesión (`getSafeUser`): sin sesión vuelve al
 * registro; nunca se lee nada por un id que mande el cliente.
 */
export default async function MiLugarPage() {
  const supabase = await getSupabaseServer();
  const user = supabase ? await getSafeUser(supabase) : null;
  if (!user) redirect("/preregistro");

  const admin = getSupabaseAdmin();
  const data = admin ? await loadMiLugar(admin, user.id) : EMPTY;

  const whatsapp = admin ? await loadWhatsAppView(admin, user.id) : null;

  const inviteWhatsAppUrl = admin && data.role === "family" && data.invitation?.status === "pending" ? await loadInviteWhatsAppUrl(admin, user.id) : null;

  return (
    <PreaperturaStage
      preview={<DashboardPreview firstName={data.firstName} />}
      previewLabel="Tu panel · se activa cuando abramos"
      labelledBy="pre-lugar-title"
      size="entry"
      fullOnMobile
    >
      <MiLugarContent data={data} whatsapp={whatsapp} inviteWhatsAppUrl={inviteWhatsAppUrl} devAccount={devAutoAccountsEnabled() && isDevAutoEmail(user.email)} />
    </PreaperturaStage>
  );
}
