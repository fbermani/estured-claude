import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser, hasAnyRole, roleHome } from "@/lib/auth/session";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getIsHoused } from "@/lib/students/isHoused";
import { StudentSidebar } from "@/components/layout/StudentSidebar";
import { SkipLink } from "@/components/ui/SkipLink";
import { BackBar } from "@/components/layout/BackBar";
import { InstallBanner } from "@/components/install/InstallBanner";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { type MinorHold, loadMinorHold, loadPendingGuardianConsents, minorHoldMessage } from "@/lib/students/minorHold";
import { GuardianConsentCard } from "@/app/students/GuardianConsentCard";

/** Áreas privadas por rol: nunca se indexan. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Área estudiante/familiar (docs/11 §7.2). El middleware ya exige
 * sesión; acá se valida el ROL server-side (docs/13 §6: manejar el
 * caso de permiso denegado — se redirige al home del rol real).
 *
 * Layout de sidebar fijo + contenido (Ciclo 34sexdecies) — a semejanza
 * estructural de design-references (`estured_dashboard_inicio_user_hub_1/_2`),
 * mismo patrón que ya usa `/admin`. Reemplaza el header horizontal
 * simple + footer de marketing (no tiene sentido un footer de landing
 * dentro de un dashboard autenticado).
 */
export default async function StudentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/students/dashboard");
  if (!hasAnyRole(user, ["student", "family_member"])) redirect(roleHome(user));

  // isHoused reordena/renombra el menú lateral según el estado real del
  // estudiante (mismo criterio de app/students/dashboard/page.tsx: reserva
  // confirmada = alojado, docs/04 §7). Solo aplica a estudiantes — el
  // familiar acompaña la búsqueda de otra persona, no tiene estadía propia.
  let isHoused = false;
  let searchingChange = false;
  if (hasAnyRole(user, ["student"])) {
    const supabase = await getSupabaseServer();
    if (supabase) {
      isHoused = await getIsHoused(supabase);
      // "Quiero cambiar" (DR3): con el aviso abierto el alojado vuelve a ver "Buscar residencias" (RLS "es mío").
      if (isHoused) {
        const { data, error } = await supabase.from("stay_change_intents").select("id").eq("status", "open").limit(1);
        // Migración 0044 sin aplicar (tabla ausente): el menú queda como siempre.
        if (!error) searchingChange = (data ?? []).length > 0;
      }
    }
  }

  // DR65 (e): aviso de la cuenta en espera (estudiante menor) y pedido de consentimiento (familiar). El bloqueo real vive en cada acción.
  const adminClient = getSupabaseAdmin();
  let hold: MinorHold | null = null;
  let pendingConsents: { studentProfileId: string; studentName: string }[] = [];
  if (adminClient && hasAnyRole(user, ["student"])) hold = await loadMinorHold(adminClient, user.id);
  if (adminClient && hasAnyRole(user, ["family_member"])) pendingConsents = await loadPendingGuardianConsents(adminClient, user.id);

  return (
    <div id="area-shell" className={`${hasAnyRole(user, ["student"]) ? "tone-student" : "tone-family"} flex min-h-screen flex-col bg-cream md:flex-row`}>
      <SkipLink />
      <StudentSidebar userEmail={user.email} isHoused={isHoused} searchingChange={searchingChange} />
      <main id="contenido" tabIndex={-1} className="min-w-0 focus:outline-none flex-1 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <InstallBanner />
        <BackBar className="px-4 pt-3 sm:px-6" />
        {hold?.onHold && (
          <div role="status" className="mx-4 mt-4 rounded-card border-[1.5px] border-amber-soft-300 bg-paper px-4 py-3 text-sm text-ink sm:mx-6">
            {minorHoldMessage(hold)}
            {!hold.hasActiveGuardian && (
              <>
                {" "}
                <a href="/students/profile" className="font-semibold text-forest-700 underline">
                  Ir a «Mi perfil»
                </a>
              </>
            )}
          </div>
        )}
        {pendingConsents.length > 0 && (
          <div className="mx-4 mt-4 space-y-3 sm:mx-6">
            {pendingConsents.map((c) => (
              <GuardianConsentCard key={c.studentProfileId} studentProfileId={c.studentProfileId} studentName={c.studentName} />
            ))}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
