"use client";

import { useSyncExternalStore } from "react";

type PriceView = "usd" | "ars";

const STORAGE_KEY = "er-price-view";
const EVENT = "er-price-view";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}
const getSnapshot = (): PriceView => (document.documentElement.getAttribute("data-price") === "ars" ? "ars" : "usd");
const getServerSnapshot = (): PriceView => "usd";

function setView(view: PriceView) {
  if (view === "ars") document.documentElement.setAttribute("data-price", "ars");
  else document.documentElement.removeAttribute("data-price");
  try {
    localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // Sin localStorage (modo privado): la preferencia vale solo para esta visita.
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * DR89: alterna el número grande de las tarifas entre dólares y pesos (tarjetas de /search y tipos de habitación de la ficha).
 * Las dos variantes ya están en el HTML (`.pv-usd` / `.pv-ars`); este botón solo cambia `data-price` y recuerda la elección.
 */
export function PriceViewToggle({ className = "" }: { className?: string }) {
  const view = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const base =
    "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest";
  const on = "bg-forest text-white";
  const off = "text-ink-soft hover:text-ink";
  return (
    <div role="group" aria-label="Ver precios en" className={`inline-flex rounded-full bg-cream-2 p-0.5 ${className}`}>
      <button type="button" aria-pressed={view === "usd"} onClick={() => setView("usd")} className={`${base} ${view === "usd" ? on : off}`}>
        Ver en USD
      </button>
      <button type="button" aria-pressed={view === "ars"} onClick={() => setView("ars")} className={`${base} ${view === "ars" ? on : off}`}>
        Ver en pesos
      </button>
    </div>
  );
}
