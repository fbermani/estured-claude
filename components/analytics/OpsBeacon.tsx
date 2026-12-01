"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SESSION_KEY = "er-ops-v";

function send(url: string, body: unknown): void {
  try {
    const payload = JSON.stringify(body);
    if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
    else void fetch(url, { method: "POST", body: payload, keepalive: true, headers: { "content-type": "application/json" } });
  } catch {
    // mejor esfuerzo
  }
}

/** Páginas ya vistas en esta pestaña. Sin storage disponible, cada vista cuenta como nueva. */
function markSeen(path: string): { firstInTab: boolean; firstOfPath: boolean } {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    const seen: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const firstOfPath = !seen.includes(path);
    if (firstOfPath) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify([...seen, path].slice(-30)));
    return { firstInTab: raw === null, firstOfPath };
  } catch {
    return { firstInTab: true, firstOfPath: true };
  }
}

/**
 * Contador de visitas y captura de errores del navegador de la preapertura (DR83). Sin cookies ni identificadores: solo la ruta (sin
 * query, así un `?invitacion=` nunca sale) y dos marcas de la pestaña. Los errores mandan mensaje y stack; el servidor los limpia.
 */
export function OpsBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    const { firstInTab, firstOfPath } = markSeen(pathname);
    send("/api/ops/visit", { p: pathname, s: firstInTab, n: firstOfPath });
  }, [pathname]);

  useEffect(() => {
    let sent = 0;
    const report = (name: string, message: string, stack?: string, source?: string) => {
      if (sent >= 5) return;
      sent += 1;
      send("/api/ops/client-error", { name, message, stack, source, path: window.location.pathname });
    };
    const onError = (event: ErrorEvent) => {
      const err = event.error as Error | undefined;
      report(err?.name ?? "Error", err?.message ?? event.message, err?.stack, event.filename ? `${event.filename}:${event.lineno}` : undefined);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason as Error | undefined;
      report(reason?.name ?? "UnhandledRejection", reason?.message ?? String(event.reason), reason?.stack);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
