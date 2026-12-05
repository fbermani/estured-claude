"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSafeUser } from "@/lib/supabase/safe-get-user";
import { isPreaperturaOn } from "@/lib/preapertura/flag";
import { clientIpOf } from "@/lib/preapertura/accounts";
import { profileSaveAllowed } from "@/lib/preapertura/throttle";
import { afterContactSaved, optOut, saveContact, setGuardianAuthorization } from "@/lib/whatsapp/contacts";
import { readPhoneChoice } from "@/lib/whatsapp/phone";

export type WhatsAppState = { status: "idle" | "error" | "success"; message?: string; fieldErrors?: Record<string, string> };

const FAILED = "No pudimos guardarlo. Probá de nuevo en un rato.";

/** Sesión + cuenta de la preapertura. El `user_id` sale siempre de la sesión. */
async function context() {
  if (!isPreaperturaOn()) return null;
  const supabase = await getSupabaseServer();
  const user = supabase ? await getSafeUser(supabase) : null;
  const admin = getSupabaseAdmin();
  if (!user || !admin || !(await profileSaveAllowed(user.id))) return null;
  const { data } = await admin.from("preapertura_estudiantes").select("role").eq("user_id", user.id).maybeSingle();
  if (!data) return null;
  const store = await headers();
  return { admin, userId: user.id, role: (data as { role: string }).role, meta: { ip: clientIpOf(store), userAgent: store.get("user-agent") } };
}

function done(): WhatsAppState {
  revalidatePath("/preregistro/listo");
  revalidatePath("/preregistro/perfil");
  return { status: "success" };
}

export async function whatsappAction(_prev: WhatsAppState, formData: FormData): Promise<WhatsAppState> {
  const session = await context();
  if (!session) return { status: "error", message: FAILED };
  const { admin, userId, role, meta } = session;
  const intent = String(formData.get("intent") ?? "");

  if (intent === "remove") return (await optOut(admin, [userId], "web")) ? done() : { status: "error", message: FAILED };

  if (intent === "authorize" || intent === "revoke") {
    if (role !== "family") return { status: "error", message: FAILED };
    return (await setGuardianAuthorization(admin, userId, intent === "authorize", meta)) ? done() : { status: "error", message: FAILED };
  }

  const phone = readPhoneChoice(formData);
  if (!phone.ok) return { status: "error", fieldErrors: { phone: phone.message } };
  if (!phone.e164) return { status: "error", message: "Marcá la casilla para recibir los avisos." };
  if (!(await saveContact(admin, userId, phone.e164, meta))) return { status: "error", message: FAILED };
  await afterContactSaved(admin, userId);
  return done();
}
