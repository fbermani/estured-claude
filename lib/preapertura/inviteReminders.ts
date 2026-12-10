import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/sendEmail";
import { SITE_URL } from "@/lib/siteUrl";
import { buildFamilyInviteEmail } from "@/lib/preapertura/familyInviteEmail";
import { INVITE_TTL_DAYS, newInviteToken } from "@/lib/preapertura/invitations";

/** Tope por tanda, máximo de recordatorios por invitación y espera mínima entre uno y otro. */
export const REMINDER_BATCH = 40;
export const MAX_REMINDERS = 2;
const FIRST_AFTER_MS = 24 * 3_600_000;
const GAP_MS = 48 * 3_600_000;

type Row = { id: string; inviter_user_id: string; invitee_email: string; token_hash: string; expires_at: string; created_at: string; reminded_at: string | null; reminder_count: number };

/** Invitaciones sin canjear, vigentes, de familiares reales, con espera cumplida y menos de `MAX_REMINDERS` recordatorios. */
export function isDue(row: Pick<Row, "created_at" | "reminded_at" | "reminder_count" | "expires_at">, now: number = Date.now()): boolean {
  if (row.reminder_count >= MAX_REMINDERS || Date.parse(row.expires_at) <= now) return false;
  const last = Date.parse(row.reminded_at ?? row.created_at);
  return now - last >= (row.reminded_at ? GAP_MS : FIRST_AFTER_MS);
}

export async function dueReminders(admin: SupabaseClient): Promise<Row[] | null> {
  const { data, error } = await admin
    .from("preapertura_invitaciones")
    .select("id, inviter_user_id, invitee_email, token_hash, expires_at, created_at, reminded_at, reminder_count")
    .is("redeemed_at", null)
    .gt("expires_at", new Date().toISOString())
    .lt("reminder_count", MAX_REMINDERS)
    .order("created_at")
    .limit(500);
  if (error) return null;
  const rows = (data as Row[]).filter((r) => isDue(r));
  if (rows.length === 0) return [];
  const { data: tests } = await admin.from("preapertura_estudiantes").select("user_id").eq("is_test", true).in("user_id", rows.map((r) => r.inviter_user_id));
  const skip = new Set((tests ?? []).map((t) => (t as { user_id: string }).user_id));
  return rows.filter((r) => !skip.has(r.inviter_user_id));
}

/**
 * Recordatorio por mail: cada invitación tiene un solo token en claro (nunca se guarda), así que se emite uno nuevo y el link anterior
 * deja de valer. Se reserva la fila primero (update condicional) para que dos clics no manden dos mails; si el envío falla, se restaura.
 */
export async function sendInviteReminders(admin: SupabaseClient): Promise<{ sent: number; failed: number } | null> {
  const due = await dueReminders(admin);
  if (!due) return null;
  let sent = 0;
  let failed = 0;
  for (const row of due.slice(0, REMINDER_BATCH)) {
    const { token, hash } = newInviteToken();
    const claim = admin
      .from("preapertura_invitaciones")
      .update({
        token_hash: hash,
        expires_at: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString(),
        reminded_at: new Date().toISOString(),
        reminder_count: row.reminder_count + 1,
      })
      .eq("id", row.id)
      .eq("token_hash", row.token_hash)
      .is("redeemed_at", null);
    const { data: claimed, error } = await claim.select("id");
    if (error || (claimed ?? []).length !== 1) continue;
    const ok = await sendEmail({ to: row.invitee_email, ...buildFamilyInviteEmail({ inviteUrl: `${SITE_URL}/preregistro?invitacion=${encodeURIComponent(token)}`, reminder: true }) });
    if (ok) {
      sent++;
    } else {
      failed++;
      await admin
        .from("preapertura_invitaciones")
        .update({ token_hash: row.token_hash, expires_at: row.expires_at, reminded_at: row.reminded_at, reminder_count: row.reminder_count })
        .eq("id", row.id);
    }
  }
  return { sent, failed };
}
