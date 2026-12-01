"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { nextStack } from "@/lib/navigation/backNav";

const STACK_KEY = "er-nav-stack";
let lastPopAt = 0;

export function readNavStack(): string[] {
  try {
    const raw = window.sessionStorage.getItem(STACK_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Registra las páginas de EstuRed visitadas en esta pestaña (sessionStorage), para que «Volver» sepa si la anterior es propia.
 * Los saltos con `#` dentro de una página no cuentan: no cambian ruta ni query.
 */
export function NavTracker() {
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    const onPop = () => {
      lastPopAt = Date.now();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const key = search ? `${pathname}?${search}` : pathname;
    const isTraversal = Date.now() - lastPopAt < 1500;
    try {
      window.sessionStorage.setItem(STACK_KEY, JSON.stringify(nextStack(readNavStack(), key, isTraversal)));
    } catch {
      // Sin sessionStorage (modo privado estricto): «Volver» usa la sección madre.
    }
  }, [pathname, search]);

  return null;
}
