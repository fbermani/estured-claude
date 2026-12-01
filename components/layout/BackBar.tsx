"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { backBarVisible, canGoBackIn, fallbackFor } from "@/lib/navigation/backNav";
import { readNavStack } from "@/components/layout/NavTracker";

/** Atrás del historial, salteando los saltos con `#` de la misma página. El navegador restaura el scroll de la anterior. */
function historyBackToPreviousPage() {
  const start = window.location.pathname + window.location.search;
  let steps = 0;
  const onPop = () => {
    if (window.location.pathname + window.location.search === start && steps < 30) {
      steps += 1;
      window.history.back();
    } else {
      window.removeEventListener("popstate", onPop);
    }
  };
  window.addEventListener("popstate", onPop);
  window.history.back();
}

/**
 * «Volver» de toda la navegación: vuelve a la página anterior, en el punto donde se hizo click. Sin página anterior de EstuRed, va a la
 * sección madre. Se oculta en las raíces de cada área y en pantallas con su propio «Volver …» (marcado con `data-own-back`).
 */
export function BackBar({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  if (!backBarVisible(pathname)) return null;
  const fallback = fallbackFor(pathname);
  return (
    <div className={`[body:has([data-own-back])_&]:hidden ${className}`}>
      <Link
        href={fallback}
        id="global-back"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          const current = window.location.pathname + window.location.search;
          if (!canGoBackIn(readNavStack(), current)) return; // sigue el Link a la sección madre
          e.preventDefault();
          historyBackToPreviousPage();
        }}
        className="inline-flex min-h-11 items-center gap-1 rounded-field pr-2 text-sm font-bold text-forest-700 hover:underline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-forest-ink"
      >
        <Icon name="arrow_back" className="text-xl" />
        Volver
      </Link>
    </div>
  );
}
