import Link from "next/link";
import { cmd } from "@/components/admin/ui/tokens";
import { SCROLL_ROW } from "@/components/ui/scrollRow";

export { SCROLL_ROW };

export type AdminFilterLink = { key: string; label: string; href: string; on: boolean };

/** Chips de filtro del admin como enlaces (el estado vive en la URL; sin JS de cliente). En celular, una sola fila con desplazamiento lateral. */
export function AdminFilterLinks({ label, items, className = "" }: { label: string; items: AdminFilterLink[]; className?: string }) {
  return (
    <nav aria-label={label} className={`${SCROLL_ROW} ${className}`}>
      {items.map((f) => (
        <Link
          key={f.key}
          href={f.href}
          aria-current={f.on ? "page" : undefined}
          className={`inline-flex min-h-11 flex-none items-center whitespace-nowrap rounded-full px-4 text-sm font-bold ${f.on ? "text-paper" : ""}`}
          style={f.on ? { backgroundColor: cmd.primary } : { border: `1.5px solid ${cmd.border}`, color: cmd.onSurfaceVariant }}
        >
          {f.label}
        </Link>
      ))}
    </nav>
  );
}
