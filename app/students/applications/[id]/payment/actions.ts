"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth/session";
import { attachPaymentProofCore, reportResidencePaymentIssueCore, reportResidencePaymentPaidCore } from "@/lib/applications/studentPaymentReport";
import { openPaymentSupportCaseCore } from "@/lib/applications/paymentSupportCase";

export type ReportPaymentState = { status: "idle" | "error" | "saved"; message?: string };

/**
 * «Ya pagué» (DR63 (e), docs/07 §16.4). Capa fina: resuelve la sesión, toma el comprobante OPCIONAL del `FormData` y delega todo en
 * `reportResidencePaymentPaidCore` (que valida en el servidor quién es el actor y el estado). Nunca confirma la reserva: solo la
 * residencia lo hace con «Pago recibido».
 */
export async function reportResidencePaymentPaid(
  applicationId: string,
  _prev: ReportPaymentState,
  formData: FormData,
): Promise<ReportPaymentState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };

  const result = await reportResidencePaymentPaidCore(admin, {
    actorUserId: sessionUser.id,
    applicationId,
    proofInput: formData.get("proof_file"),
  });
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath(`/students/applications/${applicationId}`);
  return { status: "saved" };
}

/** «No pude realizar el pago» (DR63 (l), docs/07 §16.9). Motivo opcional; se valida en el servidor. */
export async function reportResidencePaymentIssue(
  applicationId: string,
  _prev: ReportPaymentState,
  formData: FormData,
): Promise<ReportPaymentState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };

  const result = await reportResidencePaymentIssueCore(admin, {
    actorUserId: sessionUser.id,
    applicationId,
    reason: formData.get("reason"),
  });
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath(`/students/applications/${applicationId}`);
  return { status: "saved" };
}

/** «Abrir un caso en Soporte» sobre el pago de la reserva (DR73). Frena el vencimiento mientras siga abierto. */
export async function openStudentPaymentCase(applicationId: string, _prev: ReportPaymentState, formData: FormData): Promise<ReportPaymentState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };

  const result = await openPaymentSupportCaseCore(admin, {
    actorUserId: sessionUser.id,
    applicationId,
    side: "student",
    description: formData.get("description"),
    termsAccepted: formData.get("terms_accepted") === "on",
  });
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath(`/students/applications/${applicationId}`);
  return { status: "saved" };
}

/** Adjunta el comprobante después de «Ya pagué» (DR88 (f), docs/07 §16.2b). El archivo es obligatorio; se valida en el servidor. */
export async function attachPaymentProof(applicationId: string, _prev: ReportPaymentState, formData: FormData): Promise<ReportPaymentState> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return { status: "error", message: "Tu sesión expiró. Volvé a ingresar." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };

  const result = await attachPaymentProofCore(admin, {
    actorUserId: sessionUser.id,
    applicationId,
    proofInput: formData.get("proof_file"),
  });
  if (!result.ok) return { status: "error", message: result.error };
  revalidatePath(`/students/applications/${applicationId}`);
  revalidatePath("/residence/[residence_id]/applications", "page");
  return { status: "saved" };
}
