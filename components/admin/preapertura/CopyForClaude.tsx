"use client";

import { useState } from "react";
import { cmd } from "@/components/admin/ui/tokens";

/** Copia el reporte del evento (DR83 g) para pegarlo en una sesión de Claude. */
export function CopyForClaude({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "ok" | "error">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("ok");
        } catch {
          setState("error");
        }
        window.setTimeout(() => setState("idle"), 2500);
      }}
      className="inline-flex min-h-9 cursor-pointer items-center rounded-full px-3 text-xs font-bold text-paper"
      style={{ backgroundColor: cmd.primary }}
    >
      <span aria-live="polite">{state === "ok" ? "Copiado" : state === "error" ? "No se pudo copiar" : "Copiar para Claude"}</span>
    </button>
  );
}
