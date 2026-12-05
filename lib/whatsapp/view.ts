import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMinorByBirthDate } from "@/lib/students/isMinorByBirthDate";
import { loadChildAuthorization, loadContact } from "@/lib/whatsapp/contacts";
import { maskPhone } from "@/lib/whatsapp/phone";

export type WhatsAppView = {
  own: { maskedPhone: string; waitingGuardian: boolean } | null;
  child: { maskedPhone: string; authorized: boolean } | null;
};

/** Lo que ve la pantalla: solo números enmascarados. `null` si la cuenta no es de la preapertura o falta la migración 0120. */
export async function loadWhatsAppView(admin: SupabaseClient, userId: string): Promise<WhatsAppView | null> {
  const { error } = await admin.from("whatsapp_contacts").select("user_id").eq("user_id", userId).limit(1);
  if (error) return null;
  const { data } = await admin.from("preapertura_estudiantes").select("role, birth_date").eq("user_id", userId).maybeSingle();
  const person = data as { role: string; birth_date: string | null } | null;
  if (!person) return null;
  const contact = await loadContact(admin, userId);
  const child = person.role === "family" ? await loadChildAuthorization(admin, userId) : null;
  return {
    own:
      contact && !contact.opted_out_at
        ? {
            maskedPhone: maskPhone(contact.phone_e164),
            waitingGuardian: person.role === "student" && isMinorByBirthDate(person.birth_date) && !contact.guardian_authorized_at,
          }
        : null,
    child: child ? { maskedPhone: maskPhone(child.phone), authorized: child.authorized } : null,
  };
}
