import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackBar } from "@/components/layout/BackBar";
import { getSessionUser, hasAnyRole, roleHome } from "@/lib/auth/session";
import { ADMIN_MFA_PATH, isAdminMfaSatisfied } from "@/lib/auth/adminMfa";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { cmd } from "@/components/admin/ui/tokens";
import { SkipLink } from "@/components/ui/SkipLink";

/** Áreas privadas por rol: nunca se indexan. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Panel admin (docs/09, docs/11 §7.4). Solo admin/superadmin.
 *
 * Sistema visual "Operational Command" (ver components/admin/ui/tokens.ts)
 * — deliberadamente distinto del sitio público. Layout de dos columnas:
 * sidebar fija + workspace con scroll propio.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin/dashboard");
  if (!hasAnyRole(user, ["admin", "superadmin"])) redirect(roleHome(user));
  // DR65 (d): sin MFA (aal2) no se entra al panel.
  if (!(await isAdminMfaSatisfied())) redirect(ADMIN_MFA_PATH);

  const roleLabel = user.roles.includes("superadmin") ? "Superadmin" : "Admin";

  return (
    <div className="tone-admin flex h-screen flex-col md:flex-row" style={{ backgroundColor: cmd.surface }}>
      <SkipLink />
      <AdminSidebar userEmail={user.email} roleLabel={roleLabel} />
      <main id="contenido" tabIndex={-1} className="min-w-0 focus:outline-none flex-1 overflow-y-auto">
        <BackBar className="px-4 pt-3 sm:px-6" />
        {children}
      </main>
    </div>
  );
}
