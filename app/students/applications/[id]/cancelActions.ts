"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth/session";
import { cancelApplicationByStudent } from "@/lib/applications/cancelApplicationByStudent";

export type CancelApplicationState = { status: "idle" | "error" | "saved"; message?: string };

/** Capa fina: sesión + delegación a `cancelApplicationByStudent` (toda la validación vive ahí, server-side). */
export async function cancelApplicationAction(applicationId: string): Promise<CancelApplicationState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };
  const result = await cancelApplicationByStudent(admin, { applicationId, actorUserId: sessionUser.id });
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath(`/students/applications/${applicationId}`);
  revalidatePath("/students/applications");
  return { status: "saved" };
}
