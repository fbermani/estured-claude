import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, roleHome } from "@/lib/auth/session";
import { isPreaperturaOn } from "@/lib/preapertura/flag";
import { RegisterFamilyForm } from "@/app/(public)/register/family/RegisterFamilyForm";

export const metadata: Metadata = { title: "Cuenta de familiar", robots: { index: false, follow: false } };

export default async function RegisterFamilyPage() {
  // DR42: con la preapertura encendida el alta familiar es `/preregistro/familiar` (cuenta + invitación al estudiante). La acción
  // `registerFamily` también se corta en el servidor.
  if (isPreaperturaOn()) redirect("/preregistro/familiar");
  const sessionUser = await getSessionUser();
  if (sessionUser) redirect(roleHome(sessionUser));

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:py-20">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-ink">
          Acompañá a tu estudiante en su búsqueda
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          Creá tu cuenta y pedí vincularte. El estudiante tiene que aprobar el vínculo antes
          de que puedas ver su búsqueda.
        </p>
      </div>
      <div className="mt-8">
        <RegisterFamilyForm />
      </div>
      <p className="mt-6 text-center text-sm text-ink-soft">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className="font-semibold text-forest-700 hover:text-forest-700">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
