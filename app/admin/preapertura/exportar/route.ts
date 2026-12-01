import { NextResponse } from "next/server";
import { createAuditLog } from "@/lib/audit";
import { getSuperadminSession } from "@/lib/auth/requireAdmin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { loadFamilies, loadResidences, loadStudents } from "@/lib/admin/preapertura/data";
import { entryLabel, profileComplete, roomLabel } from "@/lib/admin/preapertura/summary";
import { toCsv } from "@/lib/ops/sanitize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fmt = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour12: false }) : "";
const utm = (a: Record<string, string> | null) => (a ? [a.utm_source, a.utm_medium, a.utm_campaign, a.utm_content].filter(Boolean).join(" / ") : "");

/**
 * CSV de la preapertura (DR83 a). Un route handler NO hereda la guarda del layout de `/admin`: exige acá superadmin + MFA.
 * Cada exportación queda auditada (son datos personales).
 */
export async function GET(request: Request) {
  const user = await getSuperadminSession();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 403 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "No disponible." }, { status: 503 });

  const tipo = new URL(request.url).searchParams.get("tipo");
  let csv: string;
  if (tipo === "estudiantes") {
    const { rows } = await loadStudents(admin);
    csv = toCsv(
      ["N.º", "Fecha", "Prueba", "Email", "Nombre", "Edad", "País", "Provincia", "Universidad", "Carrera", "Ingreso", "Habitación", "Hábitos", "Intereses", "Residencia actual", "Comunidad", "Perfil completo", "Invitado por", "Fuente"],
      rows.map((r) => [r.registration_number, fmt(r.created_at), r.is_test ? "sí" : "", r.email, r.first_name, r.age, r.country, r.province, r.university, r.career, entryLabel(r), roomLabel(r.room_type), r.habits, r.interests, r.current_residence, r.consent_comunidad ? "sí" : "no", profileComplete(r) ? "sí" : "no", r.invited_by_email, utm(r.attribution)]),
    );
  } else if (tipo === "familiares") {
    const { rows } = await loadFamilies(admin);
    csv = toCsv(
      ["Fecha", "Prueba", "Email", "Invitó a", "Invitación vence", "Invitación usada", "Estudiante vinculado", "N.º del estudiante", "Estado del vínculo", "Fuente"],
      rows.map((r) => [fmt(r.created_at), r.is_test ? "sí" : "", r.email, r.invitee_email, fmt(r.invite_expires_at), fmt(r.invite_redeemed_at), r.linked_student?.email ?? "", r.linked_student?.registration_number ?? "", r.link_status ?? "", utm(r.attribution)]),
    );
  } else if (tipo === "residencias") {
    const { rows } = await loadResidences(admin);
    csv = toCsv(
      ["Fecha", "Prueba", "Residencia", "Dirección", "Barrio", "Contacto", "Email", "Teléfono", "Instagram o web", "Camas aprox.", "Estado", "Email confirmado", "Notas", "Fuente"],
      rows.map((r) => [fmt(r.created_at), r.is_test ? "sí" : "", r.residence_name, r.address, r.neighborhood, r.contact_name, r.email, r.phone, r.instagram_or_web, r.approx_beds, r.status, fmt(r.email_confirmed_at), r.admin_notes, utm(r.attribution)]),
    );
  } else {
    return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
  }

  await createAuditLog(admin, { actorUserId: user.id, actorRole: "superadmin", action: "preapertura_export_csv", entityType: tipo, source: "admin" });
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="estured-${tipo}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
