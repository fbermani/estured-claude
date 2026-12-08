"use server";

import { careerKey, careerList, isPendingCareer } from "@/lib/preapertura/careers";
import { loadCareerReviews } from "@/lib/preapertura/careersData";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { readAttribution } from "@/lib/attribution/server";
import { getSafeUser } from "@/lib/supabase/safe-get-user";
import { createAuditLog } from "@/lib/audit";
import { trackFailure, trackSubmit } from "@/lib/ops/record";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { sendEmail } from "@/lib/email/sendEmail";
import { validatePassword } from "@/lib/auth/password";
import { COMMUNITY_RAIL_TAG } from "@/lib/preapertura/communityRailData";
import { DEV_BIRTH_DATE, devAutoAccountsEnabled, devCredentials } from "@/lib/preapertura/devAccounts";
import { isPreaperturaOn } from "@/lib/preapertura/flag";
import { PREAPERTURA_CONSENT_VERSION, clientIpOf, createStudentAccount } from "@/lib/preapertura/accounts";
import { INVITE_MESSAGES, resolveInvitation, type ResolvedInvitation } from "@/lib/preapertura/invitations";
import { buildStudentWelcomeEmail } from "@/lib/preapertura/studentWelcomeEmail";
import { PREAPERTURA_TOO_MANY_ATTEMPTS, profileSaveAllowed, signupAllowed } from "@/lib/preapertura/throttle";
import { checkBirthDate, isPlausibleEmail, normalizeEmail, validateProfile } from "@/lib/preapertura/validation";
import { clientIpFromHeaders } from "@/lib/receipts/verifyRateLimit";
import { TURNSTILE_ERROR_MESSAGE, verifyTurnstile } from "@/lib/security/turnstile";
import { isMinorByBirthDate } from "@/lib/students/isMinorByBirthDate";
import { SITE_URL } from "@/lib/siteUrl";
import { afterContactSaved, saveContact } from "@/lib/whatsapp/contacts";
import { readPhoneChoice } from "@/lib/whatsapp/phone";
import type { ProfileState, Step1State } from "@/lib/preapertura/formState";

const UNAVAILABLE = "La preapertura todavía no está disponible. Probá de nuevo más tarde.";
const GENERIC = "No pudimos crear tu cuenta. Intentá de nuevo en unos minutos.";

function stepError(message: string, values: Step1State["values"], field?: string, code?: Step1State["code"]): Step1State {
  return { status: "error", message, values, ...(field ? { fieldErrors: { [field]: message } } : {}), ...(code ? { code } : {}) };
}

/**
 * Mail de bienvenida (DR67 (j)). Mejor esfuerzo: nunca frena ni deshace el alta. Sin número guardado (migración 0111 sin aplicar) la
 * consulta falla y el mail sale sin él. El link usa el sitio configurado, nunca el Host del pedido.
 */
async function sendStudentWelcome(admin: SupabaseClient, userId: string, email: string, isMinor: boolean): Promise<void> {
  try {
    const { data } = await admin.from("preapertura_estudiantes").select("registration_number").eq("user_id", userId).maybeSingle();
    const registrationNumber = (data as { registration_number: number | null } | null)?.registration_number ?? null;
    await sendEmail({
      to: email,
      replyTo: CONTACT_EMAIL,
      ...buildStudentWelcomeEmail({ isMinor, registrationNumber, profileUrl: `${SITE_URL}/preregistro/perfil` }),
    });
  } catch (error) {
    console.error("[preapertura] welcome mail failed:", error instanceof Error ? error.name : "sin detalle");
    trackFailure("estudiante", "mail_bienvenida", { detailed: true, email, userId, route: "/preregistro" });
  }
}

/**
 * Paso 1 de la preapertura (DR43.1): crea una cuenta REAL de estudiante (Auth + `users` + rol + perfil + consentimientos +
 * `preapertura_estudiantes`). Validación 100 % de servidor: la fecha de nacimiento fija la edad (18+ para cuenta propia, DR43.2);
 * un menor SIN invitación no crea cuenta y recibe el estado `minor`. Con invitación familiar el mail sale de la invitación (nunca
 * del formulario) y un menor de 14 a 17 entra salteando ese bloqueo, sin poder activar la comunidad.
 */
export async function registerStudentStep1(_prev: Step1State, formData: FormData): Promise<Step1State> {
  if (!isPreaperturaOn()) return stepError(UNAVAILABLE, undefined);
  const headerStore = await headers();
  const invitationToken = String(formData.get("invitacion") ?? "").trim();
  let typedEmail = normalizeEmail(formData.get("email"));
  let password = String(formData.get("password") ?? "");
  let birthRaw = String(formData.get("birth_date") ?? "").trim();
  let acceptTerms = formData.get("accept_terms") === "on";

  // SOLO DESARROLLO: el envío completamente vacío crea una cuenta de prueba (`test-preap-est-…@estured.test`, 18+, términos aceptados) y
  // sigue a «Registro listo». Con cualquier campo escrito, con invitación, o fuera de desarrollo (producción y tests), la validación normal queda intacta.
  const devAuto = devAutoAccountsEnabled() && !invitationToken && !typedEmail && !password && !birthRaw;
  if (devAuto) {
    const creds = devCredentials("est");
    typedEmail = creds.email;
    password = creds.password;
    birthRaw = DEV_BIRTH_DATE;
    acceptTerms = true;
  }
  const values = { email: typedEmail, birth_date: birthRaw };
  // DR83: intento y fallos del paso 1 para el panel. Los baratos solo cuentan; los que conviene revisar guardan el email enmascarado.
  if (!devAuto) trackSubmit("estudiante");

  const admin = getSupabaseAdmin();
  if (!admin) {
    trackFailure("estudiante", "sin_base", { detailed: true, route: "/preregistro" });
    return stepError(UNAVAILABLE, values);
  }

  let invitation: ResolvedInvitation | null = null;
  if (invitationToken) {
    const resolved = await resolveInvitation(admin, invitationToken);
    if (!resolved.ok) {
      trackFailure("estudiante", `invitacion_${resolved.reason}`);
      return stepError(INVITE_MESSAGES[resolved.reason], values);
    }
    invitation = resolved.invitation;
  }
  // Con invitación, el mail es el de la invitación (el link es la prueba, igual que DR19): lo que llegue del formulario no cuenta.
  const email = invitation ? normalizeEmail(invitation.email) : typedEmail;

  if (!isPlausibleEmail(email)) {
    trackFailure("estudiante", "email_invalido");
    return stepError("Escribí un email completo, por ejemplo nombre@gmail.com.", values, "email");
  }
  const passwordError = validatePassword(password);
  if (passwordError) {
    trackFailure("estudiante", "contrasena_invalida");
    return stepError(passwordError, values, "password");
  }

  const birth = checkBirthDate(birthRaw, { invited: Boolean(invitation) });
  if (birth.kind === "invalid") {
    trackFailure("estudiante", "fecha_invalida");
    return stepError(birth.message, values, "birth_date");
  }
  // Menor de 18 sin invitación: NO se crea cuenta ni se guarda nada (DR43.2). El panel solo suma al contador, sin email.
  if (birth.kind === "minor_blocked") {
    trackFailure("estudiante", "menor_bloqueado");
    return { status: "minor", values, fieldErrors: { birth_date: "Tenés menos de 18 años." } };
  }

  if (!acceptTerms) {
    trackFailure("estudiante", "sin_terminos");
    return stepError("Necesitamos que aceptes los Términos y la Privacidad para sumarte.", values, "accept_terms");
  }
  const phone = readPhoneChoice(formData);
  if (!phone.ok) {
    trackFailure("estudiante", "telefono_invalido");
    return stepError(phone.message, values, phone.field);
  }

  // CAPTCHA solo en el alta abierta: con invitación familiar el token ya gatea el alta.
  if (!invitation && !(await verifyTurnstile(formData, clientIpFromHeaders(headerStore)))) {
    trackFailure("estudiante", "captcha");
    return stepError(TURNSTILE_ERROR_MESSAGE, values);
  }

  if (!devAuto && !(await signupAllowed(headerStore, email))) {
    trackFailure("estudiante", "limite_intentos");
    return stepError(PREAPERTURA_TOO_MANY_ATTEMPTS, values);
  }

  const result = await createStudentAccount(admin, {
    email,
    password,
    birthDate: birth.birthDate,
    age: birth.age,
    isMinor: birth.isMinor,
    invitation,
    ip: clientIpOf(headerStore),
    userAgent: headerStore.get("user-agent"),
    attribution: await readAttribution(),
  });
  if (!result.ok) {
    trackFailure("estudiante", result.reason === "email_exists" ? "email_existente" : `cuenta_${result.reason}`, {
      detailed: true,
      email,
      // El borrado pudo completarse aunque no llegue su respuesta; usar la FK en ese caso impediría guardar el evento.
      userId: result.reason === "cleanup_uncertain" ? undefined : result.userId,
      route: "/preregistro",
      detail: { conInvitacion: Boolean(invitation), menorInvitado: birth.isMinor, ...(result.reason === "cleanup_uncertain" ? { auth_user_id: result.userId ?? null } : {}) },
    });
    if (result.reason === "email_exists") {
      return stepError("Ya hay una cuenta con ese email.", values, invitation ? undefined : "email", "email_exists");
    }
    if (result.reason === "invitation_uncertain" || result.reason === "cleanup_uncertain") {
      return stepError(`No pudimos confirmar tu registro. Escribinos a ${CONTACT_EMAIL} para revisarlo antes de volver a intentarlo.`, values);
    }
    return stepError(result.reason === "unavailable" ? UNAVAILABLE : GENERIC, values);
  }

  // WhatsApp (DR86): mejor esfuerzo, después de que el alta quedó firme. Un menor queda a la espera de su familiar.
  if (phone.e164 && (await saveContact(admin, result.userId, phone.e164, { ip: clientIpOf(headerStore), userAgent: headerStore.get("user-agent") }))) {
    await afterContactSaved(admin, result.userId);
  }

  // La cuenta de prueba autogenerada (`.test`) no manda mail.
  if (!devAuto) await sendStudentWelcome(admin, result.userId, email, birth.isMinor);

  // Sesión iniciada: el cliente sigue a «Registro listo» (DR67). Si el inicio de sesión fallara, la cuenta ya existe: se va a ingresar.
  let signedIn = false;
  try {
    const supabase = await getSupabaseServer();
    signedIn = Boolean(supabase && !(await supabase.auth.signInWithPassword({ email, password })).error);
  } catch {
    // La cuenta ya existe: si la sesión falla, se puede ingresar manualmente.
  }
  if (!signedIn) trackFailure("estudiante", "inicio_sesion", { detailed: true, email, userId: result.userId, route: "/preregistro" });
  return {
    status: "success",
    redirectTo: signedIn ? "/preregistro/listo" : "/login",
    ...(devAuto ? { devEmail: email } : {}),
  };
}

/** Aparecer o retirarse de la comunidad pública es un consentimiento: queda registrado cada vez que cambia (DR44.2). */
async function recordCommunityConsent(admin: SupabaseClient, userId: string, granted: boolean): Promise<void> {
  const headerStore = await headers();
  await admin.from("consents").insert({
    user_id: userId,
    consent_type: "preapertura_community",
    version: PREAPERTURA_CONSENT_VERSION,
    user_agent: headerStore.get("user-agent"),
    metadata: { granted, source: "preapertura_paso2" },
  });
  await createAuditLog(admin, {
    actorUserId: userId,
    actorRole: "student",
    action: granted ? "preapertura_community_enabled" : "preapertura_community_disabled",
    entityType: "users",
    entityId: userId,
  });
}

/**
 * El carrusel público muestra lo que se guardó recién: si alguien destilda la comunidad (o cambia sus datos), tiene que verse al
 * instante. La etiqueta invalida la caché de datos del carrusel; las rutas, las páginas ya generadas que lo incluyen (`/` y
 * `/for-students` son reescrituras de `/preapertura`).
 */
function refreshCommunityRail(): void {
  revalidateTag(COMMUNITY_RAIL_TAG);
  for (const path of ["/preapertura", "/", "/for-students"]) revalidatePath(path);
}

const PROFILE_SAVE_ERROR = "No pudimos guardar tu perfil. Probá de nuevo. Lo que completaste sigue acá.";

/**
 * Perfil (obligatorio desde DR67): guarda el del estudiante logueado. El `user_id` sale SIEMPRE de la sesión (`getSafeUser`), nunca del
 * formulario; solo escribe la fila propia con service role. La edad (y por lo tanto si puede activar la comunidad) sale de la fecha
 * de nacimiento guardada. Listas cerradas y longitudes se validan en `validateProfile`.
 */
export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  if (!isPreaperturaOn()) return { status: "error", message: UNAVAILABLE };
  const supabase = await getSupabaseServer();
  const user = supabase ? await getSafeUser(supabase) : null;
  trackSubmit("perfil");
  if (!user) {
    trackFailure("perfil", "sin_sesion");
    return { status: "error", code: "no_session", message: "Tu sesión venció. Ingresá de nuevo para guardar tu perfil." };
  }
  if (!(await profileSaveAllowed(user.id))) {
    trackFailure("perfil", "limite_intentos");
    return { status: "error", message: PREAPERTURA_TOO_MANY_ATTEMPTS };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: UNAVAILABLE };

  const { data: row, error: readError } = await admin
    .from("preapertura_estudiantes")
    .select("role, birth_date, consent_comunidad, career")
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError || !row) {
    trackFailure("perfil", "registro_no_encontrado", { detailed: true, userId: user.id, route: "/preregistro/perfil", message: readError?.message ?? "sin fila en preapertura_estudiantes" });
    return { status: "error", message: "No pudimos encontrar tu registro. Probá de nuevo en unos minutos." };
  }
  // El paso 2 es del estudiante: un familiar no tiene perfil de búsqueda.
  if ((row as { role: string }).role !== "student") return { status: "error", message: "Este paso es solo para estudiantes." };

  // El retiro de la comunidad nunca se bloquea (DR44, Ley 25.326): se guarda antes de validar el resto del perfil.
  const before = Boolean((row as { consent_comunidad: boolean }).consent_comunidad);
  const withdrawing = before && formData.get("community") !== "on";
  if (withdrawing) {
    const { error } = await admin.from("preapertura_estudiantes").update({ consent_comunidad: false }).eq("user_id", user.id);
    if (error) {
      console.error("[preapertura] community withdrawal failed:", error.code);
      trackFailure("perfil", "retiro_comunidad", { detailed: true, userId: user.id, route: "/preregistro/perfil", message: error.message });
      return { status: "error", message: PROFILE_SAVE_ERROR };
    }
    await recordCommunityConsent(admin, user.id, false);
    refreshCommunityRail();
  }

  const isMinor = isMinorByBirthDate((row as { birth_date: string | null }).birth_date);
  const careerReviews = await loadCareerReviews(admin);
  const result = validateProfile(
    {
      first_name: formData.get("first_name"),
      country: formData.get("country"),
      province: formData.get("province"),
      university: formData.get("university"),
      university_other: formData.get("university_other"),
      career: formData.get("career"),
      career_other: formData.get("career_other"),
      entry: formData.get("entry"),
      room_type: formData.get("room_type"),
      habits: formData.getAll("habits"),
      interests: formData.getAll("interests"),
      in_residence: formData.get("in_residence"),
      current_residence: formData.get("current_residence"),
      community: formData.get("community"),
    },
    { isMinor, careers: careerList(careerReviews) },
  );
  if (!result.ok) {
    trackFailure("perfil", "validacion", { detail: { campos: Object.keys(result.fieldErrors ?? {}).join(",") } });
    return { status: "error", message: result.message, fieldErrors: result.fieldErrors, ...(withdrawing ? { communityRemoved: true } : {}) };
  }
  const v = result.value;

  const { error: updateError } = await admin
    .from("preapertura_estudiantes")
    .update({
      first_name: v.firstName,
      country: v.country,
      province: v.province,
      university: v.university,
      career: v.career,
      entry_month: v.entryMonth,
      entry_year: v.entryYear,
      entry_unsure: v.entryUnsure,
      room_type: v.roomType,
      habits: v.habits,
      interests: v.interests,
      current_residence: v.currentResidence,
      consent_comunidad: v.consentComunidad,
    })
    .eq("user_id", user.id);
  if (updateError) {
    console.error("[preapertura] profile update failed:", updateError.code);
    trackFailure("perfil", "guardado", { detailed: true, userId: user.id, route: "/preregistro/perfil", message: `${updateError.code ?? ""} ${updateError.message}` });
    return { status: "error", message: PROFILE_SAVE_ERROR };
  }

  // El nombre de pila también va al perfil de estudiante (la columna es obligatoria y hoy está vacía). Mejor esfuerzo.
  if (v.firstName) {
    await admin.from("student_profiles").update({ first_name: v.firstName }).eq("user_id", user.id);
  }

  // El retiro ya quedó registrado arriba: acá solo falta el cambio en el otro sentido.
  if (!withdrawing && before !== v.consentComunidad) await recordCommunityConsent(admin, user.id, v.consentComunidad);
  refreshCommunityRail();

  // Carrera nueva escrita a mano (DR84): aviso al admin para revisarla, solo cuando cambia. Nunca lanza.
  const previousCareer = (row as { career: string | null }).career ?? "";
  if (v.career && careerKey(v.career) !== careerKey(previousCareer) && isPendingCareer(v.career, careerReviews)) {
    await notifyAdminsSafe(admin, {
      title: "Hay una carrera nueva para revisar",
      body: "Alguien escribió una carrera que no está en la lista (preapertura).",
      entityType: "preapertura_estudiantes",
      entityId: user.id,
      category: "admin_requests",
    });
  }

  return { status: "success", redirectTo: "/preregistro/listo" };
}
