import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PreaperturaStage } from "@/components/preapertura/PreaperturaStage";
import { HomeBackdrop } from "@/components/preapertura/HomeBackdrop";
import { ProfileForm, type ProfileInitial } from "@/components/preapertura/ProfileForm";
import { WhatsAppBlock } from "@/components/preapertura/WhatsAppBlock";
import { loadWhatsAppView } from "@/lib/whatsapp/view";
import { careerList, resolveCareer } from "@/lib/preapertura/careers";
import { loadCareerReviews } from "@/lib/preapertura/careersData";
import { OTHER_CAREER, OTHER_UNIVERSITY, UNIVERSITY_OPTIONS } from "@/lib/preapertura/options";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSafeUser } from "@/lib/supabase/safe-get-user";
import { devAutoAccountsEnabled, isDevAutoEmail } from "@/lib/preapertura/devAccounts";
import { ageByBirthDate, isMinorByBirthDate } from "@/lib/students/isMinorByBirthDate";

export const metadata: Metadata = { title: "Completá tu perfil", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Row = {
  role: string;
  birth_date: string | null;
  consent_comunidad: boolean;
  first_name: string | null;
  country: string | null;
  province: string | null;
  university: string | null;
  career: string | null;
  entry_month: number | null;
  entry_unsure: boolean;
  room_type: string | null;
  habits: string[] | null;
  interests: string[] | null;
  current_residence: string | null;
};

/** Perfil del estudiante (obligatorio desde DR67). Requiere sesión de estudiante de la preapertura; también sirve para «Editar mi perfil» (parte de lo guardado). */
export default async function PerfilPage() {
  const supabase = await getSupabaseServer();
  const user = supabase ? await getSafeUser(supabase) : null;
  // Se llega también desde el mail de bienvenida, a veces en otro navegador: sin sesión se ingresa y se vuelve acá.
  if (!user) redirect(`/login?next=${encodeURIComponent("/preregistro/perfil")}`);

  const admin = getSupabaseAdmin();
  if (!admin) redirect("/preregistro/listo");
  const { data } = await admin.from("preapertura_estudiantes").select("*").eq("user_id", user.id).maybeSingle();
  const row = data as Row | null;
  // Familiares y cuentas que no son de la preapertura no tienen perfil de búsqueda.
  if (!row || row.role !== "student") redirect("/preregistro/listo");

  const reviews = await loadCareerReviews(admin);
  const careers = careerList(reviews);
  const careerKnown = row.career != null ? resolveCareer(row.career, reviews) : null;
  const universityKnown = row.university != null && (UNIVERSITY_OPTIONS as readonly string[]).includes(row.university);
  const initial: ProfileInitial = {
    firstName: row.first_name ?? "",
    country: row.country ?? "",
    province: row.province ?? "",
    university: row.university == null ? "" : universityKnown ? row.university : OTHER_UNIVERSITY,
    universityOther: row.university != null && !universityKnown ? row.university : "",
    career: row.career == null ? "" : (careerKnown ?? OTHER_CAREER),
    careerOther: row.career != null && !careerKnown ? row.career : "",
    entry: row.entry_unsure ? "unsure" : row.entry_month ? String(row.entry_month) : "",
    roomType: row.room_type ?? "",
    habits: row.habits ?? [],
    interests: row.interests ?? [],
    inResidence: Boolean(row.current_residence),
    currentResidence: row.current_residence ?? "",
    community: row.consent_comunidad,
  };

  const whatsapp = await loadWhatsAppView(admin, user.id);

  return (
    <PreaperturaStage preview={<HomeBackdrop />} labelledBy="pre-profile-title" size="xl" fullOnMobile initialFocus="#pre-first_name">
      <ProfileForm
        initial={initial}
        careers={careers}
        age={ageByBirthDate(row.birth_date)}
        isMinor={isMinorByBirthDate(row.birth_date)}
        devAccount={devAutoAccountsEnabled() && isDevAutoEmail(user.email)}
      />
      {/* El perfil ya guardado puede sumar o quitar el WhatsApp; durante el primer llenado no distrae. */}
      {whatsapp && row.first_name && (
        <div className="px-5 pb-6 @min-[640px]:px-9">
          <WhatsAppBlock view={whatsapp} />
        </div>
      )}
    </PreaperturaStage>
  );
}
