"use client";

import { useEffect, useState } from "react";
import { applyConsentChoice, readConsent, type Consent } from "@/lib/analytics/consent";
import { CONSENT_BUTTON_CLASS } from "@/components/analytics/consentButton";

const STATUS: Record<Consent, string> = {
  granted: "Tu elección: aceptaste las cookies de Meta.",
  denied: "Tu elección: solo las necesarias.",
};

/** «Cambiar cookies», en `/privacy` (decisión del dueño 2026-11-28): la persona cambia su elección sin escribir a Soporte. */
export function CookieChoice() {
  // `undefined` = todavía no leímos la cookie (render del servidor): sin estado para no mostrar uno falso.
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => setConsent(readConsent()), []);

  function choose(value: Consent) {
    const saved = applyConsentChoice(value, {
      previous: readConsent(),
      hostname: window.location.hostname,
      secure: window.location.protocol === "https:",
      reload: () => window.location.reload(),
    });
    setBlocked(!saved);
    setConsent(saved ? value : null);
  }

  let status = "";
  if (blocked) status = "Tu navegador no deja guardar la elección. Revisá su configuración de cookies.";
  else if (consent === null) status = "Todavía no elegiste: las cookies de Meta están apagadas.";
  else if (consent) status = STATUS[consent];

  return (
    <section
      id="cambiar-cookies"
      aria-labelledby="cambiar-cookies-titulo"
      className="mt-10 scroll-mt-20 rounded-card border-[1.5px] border-line-2 bg-paper p-5 sm:p-6"
    >
      <h2 id="cambiar-cookies-titulo" className="text-xl font-bold text-ink">
        Cambiar cookies
      </h2>
      <p className="mt-2 text-sm text-ink-soft">Cookies de Meta para medir y mostrarte anuncios.</p>
      <p role="status" className="mt-2 min-h-5 text-sm font-semibold text-ink">
        {status}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => choose("granted")} className={CONSENT_BUTTON_CLASS}>
          Aceptar
        </button>
        <button type="button" onClick={() => choose("denied")} className={CONSENT_BUTTON_CLASS}>
          Solo las necesarias
        </button>
      </div>
    </section>
  );
}
