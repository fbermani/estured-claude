"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

/**
 * «Ver más» de /search (DR97 (c)). Un `<a>` común (sin JS sigue funcionando) que navega con `router.push`.
 * No usa `next/link`: en staging, el click del `<Link>` desde `/search` sin params quedaba sin completar la navegación
 * (2026-12-11), mientras que `router.push` con la misma URL sí funciona.
 */
export function LoadMoreLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        router.push(href);
      }}
    >
      {children}
    </a>
  );
}
