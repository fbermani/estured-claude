import type { GuideAudience, GuideCta } from "@/lib/guides/types";

export type GuideAction = GuideCta & { variant: "secondary" | "outline" };

/**
 * Botones al final de una guía. Fuera de la preapertura, el botón propio de la guía. Con la preapertura encendida se suma primero el
 * registro (única acción primaria): estudiantes y familias a `/preregistro`; una guía solo para residencias, a `/fundadoras`.
 * El botón a `/search` se quita porque en preapertura solo redirige al registro. Los textos son los del popup de preapertura (DR67).
 */
export function guideActions(opts: { audience: readonly GuideAudience[]; cta?: GuideCta; preapertura: boolean; foundersClosed: boolean }): GuideAction[] {
  const { audience, cta, preapertura, foundersClosed } = opts;
  if (!preapertura) return cta ? [{ ...cta, variant: "secondary" }] : [];
  const operators = audience.length > 0 && audience.every((a) => a === "residencias");
  const signup: GuideAction = operators
    ? { label: foundersClosed ? "Sumar mi residencia" : "Quiero ser fundadora", href: "/fundadoras", variant: "secondary" }
    : { label: "Quiero enterarme primero", href: "/preregistro", variant: "secondary" };
  return cta && cta.href !== "/search" ? [signup, { ...cta, variant: "outline" }] : [signup];
}
