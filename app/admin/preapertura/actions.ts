"use server";

import { revalidatePath } from "next/cache";
import { createAuditLog } from "@/lib/audit";
import { getSuperadminSession } from "@/lib/auth/requireAdmin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { AdminActionState } from "@/app/admin/solicitudes-alta/actions";

const NO_ACCESS: AdminActionState = { status: "error", message: "No tenés permiso o el servicio no está disponible." };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marca o desmarca un registro como prueba (DR83 f). Solo superadmin con MFA; queda auditado. */
export async function toggleTestAction(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const id = String(formData.get("id") ?? "");
  const table = formData.get("tabla") === "residencias" ? "residence_signup_requests" : "preapertura_estudiantes";
  const value = formData.get("valor") === "1";
  if (!UUID_RE.test(id)) return { status: "error", message: "Registro inválido." };
  const { error } = await admin.from(table).update({ is_test: value }).eq("id", id);
  if (error) return { status: "error", message: "No pudimos guardar la marca. Probá de nuevo." };
  await createAuditLog(admin, {
    actorUserId: user.id,
    actorRole: "superadmin",
    action: value ? "preapertura_marked_test" : "preapertura_unmarked_test",
    entityType: table,
    entityId: id,
    source: "admin",
  });
  revalidatePath("/admin/preapertura");
  return { status: "ok" };
}

/** Marca un evento como resuelto (o lo reabre). */
export async function resolveEventAction(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) return { status: "error", message: "Evento inválido." };
  const reopen = formData.get("reabrir") === "1";
  const { error } = await admin
    .from("ops_events")
    .update(reopen ? { resolved_at: null, resolved_by: null } : { resolved_at: new Date().toISOString(), resolved_by: user.id })
    .eq("id", id);
  if (error) return { status: "error", message: "No pudimos actualizar el evento. Probá de nuevo." };
  revalidatePath("/admin/preapertura");
  return { status: "ok" };
}
