import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/sendEmail";
import { getAppUrl } from "@/lib/appUrl";

/**
 * DR91: email a TODOS los superadmin activos cuando un pagador informa el pago del fee (reserva o renovación). Es el aviso que no
 * depende de la campana ni de tener push activo. Sin montos, nombres ni datos de cobro: solo el enlace. Nunca lanza.
 */
export async function emailSuperadminsFeeToValidate(admin: SupabaseClient, feePaymentId: string): Promise<void> {
  try {
    const { data: roleRows, error: rolesError } = await admin.from("user_roles").select("user_id").eq("role", "superadmin").eq("is_active", true);
    if (rolesError) console.error("[fee-to-validate] roles query failed:", rolesError);
    const userIds = [...new Set((roleRows ?? []).map((r) => r.user_id as string))];
    if (userIds.length === 0) return;
    const { data: users, error: usersError } = await admin.from("users").select("email, is_active, is_blocked").in("id", userIds);
    if (usersError) console.error("[fee-to-validate] users query failed:", usersError);
    const url = `${getAppUrl()}/admin/payments?id=${feePaymentId}`;
    await Promise.all(
      (users ?? [])
        .filter((u) => u.is_active && !u.is_blocked && u.email)
        .map((u) =>
          sendEmail({
            to: u.email as string,
            subject: "EstuRed: hay un pago del fee para validar",
            html: `<p>Un pagador informó el pago del fee.</p><p><a href="${url}">Validar el pago</a></p>`,
          }),
        ),
    );
  } catch (error) {
    console.error("[fee-to-validate] email failed:", error);
  }
}
