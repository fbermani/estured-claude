"use client";

import { useEffect, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Tarjeta plegable de la configuración del perfil (`<details>` nativo: teclado y lector de pantalla sin JS extra).
 * El `id` (`perfil-*`) queda en el `<details>` para que el checklist y el índice móvil sigan anclando.
 */
export function CollapsibleProfileCard({
  id,
  title,
  hint,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      id={id}
      open={defaultOpen || undefined}
      className="group rounded-card border-[1.5px] border-line bg-paper shadow-card max-lg:scroll-mt-14"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-card px-6 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
        </span>
        <Icon name="expand_more" className="ml-auto shrink-0 text-xl text-ink-soft motion-safe:transition-transform group-open:rotate-180" />
      </summary>
      <div className="px-6 pb-6">{children}</div>
    </details>
  );
}

/**
 * Abre la sección plegada a la que apunta un ancla (`#perfil-*`): al llegar con hash, al cambiarlo y al hacer clic en un link interno
 * (el checklist y el índice móvil). Se monta una sola vez en el formulario.
 */
export function OpenCollapsedOnAnchor() {
  useEffect(() => {
    const openFor = (hash: string) => {
      if (!hash.startsWith("#perfil-")) return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      let node: HTMLElement | null = target;
      while (node) {
        if (node instanceof HTMLDetailsElement && !node.open) node.open = true;
        node = node.parentElement;
      }
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href^='#perfil-']");
      if (a) openFor(a.getAttribute("href") ?? "");
    };
    // Un control inválido dentro de un <details> cerrado bloquea el envío sin mostrar nada: abrimos la sección y enfocamos el control.
    const onInvalid = (e: Event) => {
      const el = e.target as HTMLElement | null;
      let node: HTMLElement | null = el;
      let opened = false;
      while (node) {
        if (node instanceof HTMLDetailsElement && !node.open) {
          node.open = true;
          opened = true;
        }
        node = node.parentElement;
      }
      if (opened) el?.focus();
    };
    const onHash = () => openFor(window.location.hash);
    onHash();
    document.addEventListener("click", onClick, true);
    document.addEventListener("invalid", onInvalid, true);
    window.addEventListener("hashchange", onHash);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("invalid", onInvalid, true);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);
  return null;
}
