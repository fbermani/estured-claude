import { Icon } from "@/components/ui/Icon";
import { InstagramIcon } from "@/components/ui/InstagramIcon";
import { CONTACT_EMAIL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/constants/contact";

const contactLink =
  "inline-flex min-h-11 items-center gap-2 rounded-sm transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-h-8";

/**
 * Instagram y email, compartidos por el footer público y el de preapertura.
 * `inline`: en fila hasta `lg` (footer público compacto en celular y tablet), en columna desde `lg`.
 */
export function FooterContact({ className = "", inline = false }: { className?: string; inline?: boolean }) {
  const layout = inline ? "flex-row flex-wrap gap-x-5 lg:flex-col lg:gap-x-0" : "flex-col";
  return (
    <ul className={`flex ${layout} text-sm text-white/80 ${className}`}>
      <li>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={contactLink}>
          <InstagramIcon className="text-amber-soft-300" />
          <span className="sr-only">Instagram: </span>
          {INSTAGRAM_HANDLE}
        </a>
      </li>
      <li>
        <a href={`mailto:${CONTACT_EMAIL}`} className={contactLink}>
          <Icon name="mail" className="text-amber-soft-300" style={{ fontSize: 20 }} />
          <span className="sr-only">Contacto: </span>
          {CONTACT_EMAIL}
        </a>
      </li>
    </ul>
  );
}
