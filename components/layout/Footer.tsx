import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import { Icon } from "@/components/ui/Icon";
import { FooterContact } from "@/components/layout/FooterContact";
import { LEGAL_TEXTS_UPDATED_LABEL } from "@/lib/legal/versions";

const link =
  "inline-flex min-h-10 items-center rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-8";
const legalLink =
  "inline-flex min-h-9 items-center rounded-sm underline transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-8";

/**
 * B2: firma de marca con contacto + 2 grupos de links + legal en una línea.
 * Desde `lg`, tres columnas. Debajo (celular y tablet), compacto: logo y contacto en una fila, links en línea
 * con salto, sin bajada ni títulos de grupo (quedan para lectores de pantalla).
 * `staffView`: lo usan las pantallas de quien administra una residencia; saca «Crear cuenta», «Soporte» y el botón de
 * arrepentimiento, que son de estudiantes y a ese rol lo devolvían al panel sin avisar.
 * `entryHref`: destino directo de los enlaces que en preapertura redirigen al registro (solo lo pasan los fondos de preapertura).
 */
export function Footer({ hideSignup = false, staffView = false, entryHref }: { hideSignup?: boolean; staffView?: boolean; entryHref?: string } = {}) {
  // `entryHref`: detrás del popup de preapertura esas rutas redirigen (307) al registro; se enlaza directo al destino final.
  const to = (href: string) => entryHref ?? href;
  return (
    <footer className="border-t border-line surface-forest bg-forest-ink text-white">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:grid lg:grid-cols-[1.1fr_1.5fr_1.4fr] lg:gap-x-6 lg:py-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 lg:block">
          <BrandMark size={32} tone="dark" />
          <span className="sr-only">EstuRed</span>
          <p className="mt-2 hidden max-w-sm text-sm text-white/70 lg:block">
            La convivencia también se elige. Residencias estudiantiles verificadas presencialmente en CABA.
          </p>
          <FooterContact inline className="lg:mt-1" />
        </div>
        <nav aria-label="Explorar" className="mt-2 border-t border-white/10 pt-1 lg:mt-0 lg:border-0 lg:pt-0">
          <p className="sr-only text-sm font-bold text-white/60 lg:not-sr-only">Explorar</p>
          <ul className="grid grid-cols-2 gap-x-4 text-sm text-white/80 sm:grid-cols-3 md:grid-cols-4 lg:mt-1 lg:grid-cols-2">
            <li>
              <Link href={to("/search")} className={link}>
                Buscar residencias
              </Link>
            </li>
            <li>
              <Link href="/for-students" className={link}>
                Para estudiantes y familias
              </Link>
            </li>
            <li>
              <Link href="/for-residences" className={link}>
                Para residencias
              </Link>
            </li>
            <li>
              <Link href="/guias" className={link}>
                Guías
              </Link>
            </li>
            <li>
              <Link href="/nosotros" className={link}>
                Nosotros
              </Link>
            </li>
            <li>
              <Link href="/instalar" className={link}>
                Instalá la app
              </Link>
            </li>
            {/* Sin leer la sesión en el servidor (para que las páginas públicas puedan cachearse): quien ya está logueado
                lleva `data-session-hint` en <html> (app/layout.tsx) y el enlace se oculta por CSS. */}
            {!hideSignup && !staffView && (
              <li className="[html[data-session-hint]_&]:hidden">
                <Link href={to("/register")} className={link}>
                  Crear cuenta
                </Link>
              </li>
            )}
            {/* Debajo de `lg`, «Soporte» entra en la misma grilla (la columna «Ayuda» se oculta) para no quedar suelto. */}
            {!staffView && (
              <li className="lg:hidden">
                <Link href={to("/students/support")} className={`${link} gap-1.5 font-semibold text-white`}>
                  <Icon name="support_agent" className="text-lg text-amber-soft-300" />
                  Soporte
                </Link>
              </li>
            )}
          </ul>
        </nav>
        {/* «Preguntas frecuentes», «Cómo funciona» y «Qué pagás y cuándo» se sacaron (2026-12-11): eran anclas dentro de
            /for-students y la home, que ya están enlazadas arriba. */}
        {!staffView && (
          <nav aria-label="Ayuda" className="hidden lg:block">
            <p className="text-sm font-bold text-white/60">Ayuda</p>
            <ul className="mt-1 text-sm text-white/80">
              <li>
                <Link href={to("/students/support")} className={`${link} gap-1.5 font-semibold text-white`}>
                  <Icon name="support_agent" className="text-lg text-amber-soft-300" />
                  Soporte
                </Link>
              </li>
            </ul>
            <p className="mt-1 text-xs text-white/60">
              ¿Tenés una reserva y algo no coincide? Abrí un caso desde tu panel.
            </p>
          </nav>
        )}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6 lg:py-3">
          <ul className="flex flex-wrap gap-x-4 text-xs text-white/70 lg:gap-x-5">
            {!staffView && (
              <li>
                <Link href={to("/students/revocation")} className={legalLink}>
                  Botón de arrepentimiento
                </Link>
              </li>
            )}
            <li>
              <Link href="/terms" className={legalLink}>
                Términos y condiciones
              </Link>
            </li>
            <li>
              <Link href="/privacy" className={legalLink}>
                Política de privacidad
              </Link>
            </li>
            <li>
              <Link href="/verify" className={legalLink}>
                Verificar un comprobante
              </Link>
            </li>
          </ul>
          <details className="group mt-1 rounded-field border border-white/10">
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-field px-3 text-xs font-semibold text-white/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:min-h-8 [&::-webkit-details-marker]:hidden">
              <span>Información legal</span>
              <Icon name="expand_more" className="ml-auto text-lg motion-safe:transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-3 pb-3">
              <p className="text-xs text-white/60">
                EstuRed actúa como plataforma intermediaria de búsqueda, solicitud, registro y comprobante. No presta
                directamente el alojamiento. Los precios en ARS son referenciales al dólar blue del día. Última actualización
                de los textos legales: {LEGAL_TEXTS_UPDATED_LABEL}.
              </p>
              <Link href="/terms/residencias" className={`${legalLink} mt-1 text-xs text-white/70`}>
                Condiciones para residencias
              </Link>
            </div>
          </details>
        </div>
      </div>
    </footer>
  );
}
