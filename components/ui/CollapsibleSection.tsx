import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Sección plegable nativa (`<details>`): teclado, foco y lector de pantalla sin JS. Para el contenido secundario de una pantalla cuya
 * acción principal va arriba (DR88 (d)). `meta` es un resumen corto al lado del título (p. ej. «Faltan 2 de 4»).
 */
export function CollapsibleSection({
  title,
  icon,
  meta,
  defaultOpen = false,
  className = "",
  children,
}: {
  title: string;
  icon?: string;
  meta?: string;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details open={defaultOpen} className={`group rounded-field border border-line bg-paper ${className}`}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden">
        {icon && <Icon name={icon} className="text-base" />}
        <span>{title}</span>
        {meta && <span className="text-xs font-semibold text-ink-faint">{meta}</span>}
        <Icon name="expand_more" className="ml-auto text-xl text-ink-soft motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
