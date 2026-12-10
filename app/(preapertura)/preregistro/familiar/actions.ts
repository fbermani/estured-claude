"use server";

import { headers } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { readAttribution } from "@/lib/attribution/server";
import { getSupabaseServer } from "@/lib/supabase/server";
import { validatePassword } from "@/lib/auth/password";
import { isEmailProviderConfigured, sendEmail, sendEmailResult } from "@/lib/email/sendEmail";
import { SITE_URL } from "@/lib/siteUrl";
import { devAutoAccountsEnabled, devCredentials } from "@/lib/preapertura/devAccounts";
import { isPreaperturaOn } from "@/lib/preapertura/flag";
import { clientIpOf, createFamilyAccount } from "@/lib/preapertura/accounts";
import { buildFamilyInviteEmail } from "@/lib/preapertura/familyInviteEmail";
import { buildFamilyWelcomeEmail } from "@/lib/preapertura/familyWelcomeEmail";
import { INVITE_TTL_DAYS } from "@/lib/preapertura/invitations";
import { rememberInviteForSharing } from "@/lib/preapertura/inviteShare";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";
import { trackFailure, trackSubmit } from "@/lib/ops/record";
import { PREAPERTURA_TOO_MANY_ATTEMPTS, familyInviteMailAllowed, signupAllowed } from "@/lib/preapertura/throttle";
import { clientIpFromHeaders } from "@/lib/receipts/verifyRateLimit";
import { TURNSTILE_ERROR_MESSAGE, verifyTurnstile } from "@/lib/security/turnstile";
import { isPlausibleEmail, normalizeEmail } from "@/lib/preapertura/validation";
import type { FamilyState } from "@/lib/preapertura/formState";
import { afterContactSaved, saveContact } from "@/lib/whatsapp/contacts";
import { DEFAULT_PHONE_COUNTRY, readPhoneChoice, toE164 } from "@/lib/whatsapp/phone";

const UNAVAILABLE = "La preapertura todavía no está disponible. Probá de nuevo más tarde.";
const MAIL_UNAVAILABLE = "No pudimos enviar la invitación, probá más tarde. Lo que escribiste sigue acá.";
const INVITE_UNCONFIRMED = `No pudimos confirmar la invitación. Escribinos a ${CONTACT_EMAIL} para que revisemos tu registro antes de volver a intentarlo.`;
const ACCOUNT_UNCONFIRMED = `No pudimos confirmar tu registro. Escribinos a ${CONTACT_EMAIL} para revisarlo antes de volver a intentarlo.`;
const GENERIC = "No pudimos crear tu cuenta. Probá de nuevo en un rato. Lo que escribiste sigue acá.";

function fail(message: string, values: FamilyState["values"], field?: string, code?: FamilyState["code"]): FamilyState {
  return { status: "error", message, values, ...(field ? { fieldErrors: { [field]: message } } : {}), ...(code ? { code } : {}) };
}

/** Mejor esfuerzo: un error del proveedor no frena ni deshace el alta. El link usa el sitio configurado, nunca el Host del pedido. */
async function sendFamilyWelcome(email: string, studentEmail: string): Promise<void> {
  try {
    await sendEmail({
      to: email,
      replyTo: CONTACT_EMAIL,
      ...buildFamilyWelcomeEmail({ studentEmail, inviteDays: INVITE_TTL_DAYS, homeUrl: SITE_URL }),
    });
  } catch (error) {
    console.error("[preapertura] family welcome mail failed:", error instanceof Error ? error.name : "sin detalle");
    trackFailure("familiar", "mail_bienvenida", { detailed: true, email, route: "/preregistro/familiar" });
  }
}

/**
 * Registro familiar de la preapertura (DR43.2): el familiar mayor crea su cuenta e invita a su hijo/a en un solo paso. Una sola
 * invitación, sin recordatorios. El familiar NO da consentimientos por el estudiante ni aprueba nada por él: el vínculo
 * (`family_links`, pendiente de aprobación) se crea cuando el estudiante canjea la invitación.
 *
 * SEGURIDAD: el token de la invitación NUNCA vuelve al familiar (ni en pantalla ni en la respuesta): sale solo por mail al email del
 * invitado, y el invitado no puede cambiar ese mail al canjear. Sin proveedor de mail no se crea el alta; ante un rechazo confirmado
 * se intenta deshacer. Si el envío o la eliminación son inciertos se conserva el registro y se deriva a Soporte. En desarrollo se devuelve el link para
 * probar sin mail. El familiar declara que es mayor de 18 años (casillero obligatorio, validado acá).
 */
export async function registerFamilyInvite(_prev: FamilyState, formData: FormData): Promise<FamilyState> {
  if (!isPreaperturaOn()) return fail(UNAVAILABLE, undefined);
  const headerStore = await headers();
  let email = normalizeEmail(formData.get("email"));
  let studentEmail = normalizeEmail(formData.get("student_email"));
  let password = String(formData.get("password") ?? "");
  let acceptTerms = formData.get("accept_terms") === "on";
  let declaredAdult = formData.get("accept_adult") === "on";
  const isDev = process.env.NODE_ENV === "development";

  // SOLO DESARROLLO: el envío completamente vacío crea un familiar de prueba + una invitación de prueba (mails `test-preap-…@estured.test`,
  // sin mandar mail) y devuelve el link copiable. Con cualquier campo escrito o fuera de desarrollo (producción y tests): validación normal.
  const devAuto = devAutoAccountsEnabled() && !email && !studentEmail && !password;
  if (devAuto) {
    const fam = devCredentials("fam");
    email = fam.email;
    password = fam.password;
    studentEmail = devCredentials("hijo").email;
    acceptTerms = true;
    declaredAdult = true;
  }
  const values = { email, student_email: studentEmail };
  // DR83: intento y fallos del alta familiar para el panel. Los baratos solo cuentan; los que conviene revisar guardan el email enmascarado.
  if (!devAuto) trackSubmit("familiar");
  const cheap = (code: string, state: FamilyState): FamilyState => {
    trackFailure("familiar", code);
    return state;
  };

  if (!isPlausibleEmail(email)) return cheap("email_invalido", fail("Escribí tu email completo, por ejemplo nombre@gmail.com.", values, "email"));
  const passwordError = validatePassword(password);
  if (passwordError) return cheap("contrasena_invalida", fail(passwordError, values, "password"));
  if (!isPlausibleEmail(studentEmail)) return cheap("email_hijo_invalido", fail("Escribí un email completo, por ejemplo nombre@gmail.com.", values, "student_email"));
  if (studentEmail === email) return cheap("mismo_email", fail("Ese es tu email. Escribí el de tu hijo/a.", values, "student_email"));
  if (!declaredAdult) return cheap("sin_mayoria", fail("Tenés que declarar que sos mayor de 18 años.", values, "accept_adult"));
  if (!acceptTerms) return cheap("sin_terminos", fail("Necesitamos que aceptes los Términos y la Privacidad para sumarte.", values, "accept_terms"));
  // WhatsApp del hijo/a (opcional): no se guarda en la base; solo arma el botón «Avisale por WhatsApp» del propio familiar.
  const studentPhoneRaw = String(formData.get("student_phone") ?? "").trim();
  const studentPhone = studentPhoneRaw ? toE164(DEFAULT_PHONE_COUNTRY, studentPhoneRaw) : null;
  if (studentPhone && !studentPhone.ok) return cheap("telefono_hijo_invalido", fail(studentPhone.message, values, "student_phone"));
  const phone = readPhoneChoice(formData);
  if (!phone.ok) return cheap("telefono_invalido", fail(phone.message, values, phone.field));
  if (!(await verifyTurnstile(formData, clientIpFromHeaders(headerStore)))) return cheap("captcha", fail(TURNSTILE_ERROR_MESSAGE, values));
  if (!devAuto && !(await signupAllowed(headerStore, email))) return cheap("limite_intentos", fail(PREAPERTURA_TOO_MANY_ATTEMPTS, values));
  // Tope de invitaciones a un mismo destinatario (3 por día): el formulario no puede usarse para llenar el buzón de un tercero. Va antes
  // de crear la cuenta para no dejar un alta sin invitación.
  if (!devAuto && !(await familyInviteMailAllowed(studentEmail))) {
    return cheap("tope_invitaciones", fail("No podemos mandar más invitaciones a ese email por hoy. Probá de nuevo mañana.", values, "student_email"));
  }

  // Sin proveedor de mail no hay forma de entregar la invitación: no se crea nada (solo en desarrollo se sigue, para probar con el link).
  if (!isDev && !isEmailProviderConfigured()) {
    trackFailure("familiar", "sin_proveedor_mail", { detailed: true, email, route: "/preregistro/familiar" });
    return fail(MAIL_UNAVAILABLE, values);
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    trackFailure("familiar", "sin_base", { detailed: true, route: "/preregistro/familiar" });
    return fail(UNAVAILABLE, values);
  }

  const result = await createFamilyAccount(admin, {
    email,
    password,
    inviteeEmail: studentEmail,
    declaredAdult,
    ip: clientIpOf(headerStore),
    userAgent: headerStore.get("user-agent"),
    attribution: await readAttribution(),
  });
  if (!result.ok) {
    trackFailure("familiar", result.reason === "email_exists" ? "email_existente" : `cuenta_${result.reason}`, {
      detailed: true, email, userId: result.reason === "cleanup_uncertain" ? undefined : result.userId, route: "/preregistro/familiar",
      ...(result.reason === "cleanup_uncertain" ? { detail: { auth_user_id: result.userId ?? null } } : {}),
    });
    if (result.reason === "email_exists") return fail("Ya hay una cuenta con ese email.", values, "email", "email_exists");
    if (result.reason === "cleanup_uncertain") return fail(ACCOUNT_UNCONFIRMED, values, undefined, "invite_unconfirmed");
    return fail(result.reason === "unavailable" ? UNAVAILABLE : GENERIC, values);
  }

  const invitePath = `/preregistro?invitacion=${encodeURIComponent(result.inviteToken)}`;
  // La invitación sale por mail con el sitio configurado (nunca con el Host del pedido: evita que alguien arme mails con otro dominio).
  // La cuenta de prueba autogenerada no manda mail (el destinatario es un `.test` inexistente): se usa el link de desarrollo.
  let mailResult: "accepted" | "rejected" | "uncertain" = "rejected";
  try {
    mailResult = devAuto ? "rejected" : await sendEmailResult({
      to: studentEmail,
      ...buildFamilyInviteEmail({ inviteUrl: `${SITE_URL}${invitePath}` }),
    });
  } catch {
    mailResult = "uncertain";
  }
  if (mailResult === "uncertain" && !isDev) {
    // Un corte de red puede ocurrir después de que el proveedor acepte el mail: no borramos una invitación que podría haber llegado.
    trackFailure("familiar", "invitacion_envio_incierto", { detailed: true, email, userId: result.userId, route: "/preregistro/familiar" });
    return fail(INVITE_UNCONFIRMED, values, undefined, "invite_unconfirmed");
  }
  const emailSent = mailResult === "accepted";
  if (!emailSent && !isDev) {
    // El mail no salió: sin entrega no hay invitación. Se deshace el alta (cascada) para que el familiar pueda reintentar con el mismo email.
    let removed = false;
    try {
      const { error } = await admin.auth.admin.deleteUser(result.userId);
      removed = !error;
    } catch {
      // Si no se puede confirmar la eliminación, el equipo debe revisar la cuenta antes de reintentar.
    }
    trackFailure("familiar", removed ? "invitacion_no_enviada_alta_deshecha" : "invitacion_no_enviada_rollback_fallido", {
      detailed: true,
      email,
      route: "/preregistro/familiar",
      detail: { emailHijo: studentEmail.replace(/^(.).*@/, "$1***@"), ...(removed ? {} : { auth_user_id: result.userId }) },
    });
    return removed ? fail(MAIL_UNAVAILABLE, values) : fail(INVITE_UNCONFIRMED, values, undefined, "invite_unconfirmed");
  }

  // DR83 (e): aviso al admin solo con la invitación enviada (si el mail falló, la cuenta ya se deshizo arriba). Texto sin datos personales.
  if (emailSent) {
    await notifyAdminsSafe(admin, {
      title: "Se registró un familiar nuevo",
      body: "Un familiar creó su cuenta e invitó a su hijo/a (preapertura).",
      entityType: "preapertura_familiares",
      entityId: result.userId,
      category: "admin_signups",
    });
  }

  // Botón «Avisale por WhatsApp» en «Registro listo»: guarda el link en una cookie del propio familiar (nunca en la URL).
  await rememberInviteForSharing(result.inviteToken, studentPhone?.ok ? studentPhone.e164 : null);

  // Bienvenida al familiar (DR82). Va después del control de la invitación: si falla, el alta sigue (nunca dispara el `deleteUser`).
  if (emailSent) await sendFamilyWelcome(email, studentEmail);

  // WhatsApp (DR86): mejor esfuerzo, después de que el alta quedó firme.
  if (phone.e164 && (await saveContact(admin, result.userId, phone.e164, { ip: clientIpOf(headerStore), userAgent: headerStore.get("user-agent") }))) {
    await afterContactSaved(admin, result.userId);
  }

  let signedIn = false;
  try {
    const supabase = await getSupabaseServer();
    signedIn = Boolean(supabase && !(await supabase.auth.signInWithPassword({ email, password })).error);
  } catch {
    // El alta y el envío ya ocurrieron; el familiar puede iniciar sesión manualmente.
  }
  if (!signedIn) trackFailure("familiar", "inicio_sesion", { detailed: true, email, userId: result.userId, route: "/preregistro/familiar" });

  return {
    status: "success",
    inviteeEmail: studentEmail,
    emailSent,
    redirectTo: signedIn ? "/preregistro/listo" : "/login",
    // Solo desarrollo: el link para probar sin mail. En producción el token no sale del servidor ni del mail al invitado.
    ...(isDev ? { invitePath } : {}),
    ...(devAuto ? { devEmail: email } : {}),
  };
}
