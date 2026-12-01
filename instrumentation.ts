import { installLogRedaction } from "@/lib/logging/redactLogArg";

/** Next llama a `register` una vez al arrancar el servidor. */
export async function register() {
  installLogRedaction();
  // DR83: las líneas `console.error("[etiqueta] …")` del servidor también quedan en el registro de operación del panel.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { installOpsErrorSink } = await import("@/lib/ops/consoleSink");
    installOpsErrorSink();
  }
}

/** DR83: errores no manejados de páginas, rutas y server actions al registro de operación. Nunca lanza. */
export async function onRequestError(
  error: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string; renderSource?: string },
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { recordRequestError } = await import("@/lib/ops/requestError");
    await recordRequestError(error, request, context);
  } catch {
    // mejor esfuerzo
  }
}
