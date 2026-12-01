import "server-only";
import { recordOpsEventNow } from "@/lib/ops/record";

/**
 * Error no manejado de una página, ruta o server action (hook `onRequestError` de Next, ver `instrumentation.ts`). Guarda la ruta sin
 * query, el tipo de ruta, el digest (el mismo que ve el usuario en la pantalla de error) y el stack corto.
 */
export async function recordRequestError(
  error: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string; renderSource?: string },
): Promise<void> {
  const err = error instanceof Error ? error : new Error(String(error));
  const digest = (error as { digest?: unknown } | null)?.digest;
  await recordOpsEventNow({
    kind: "server_error",
    flow: "request",
    code: err.name || "Error",
    route: request.path ?? null,
    message: err.message,
    detail: {
      method: request.method ?? null,
      routePath: context.routePath ?? null,
      routeType: context.routeType ?? null,
      routerKind: context.routerKind ?? null,
      renderSource: context.renderSource ?? null,
      digest: typeof digest === "string" ? digest : null,
      stack: err.stack ? err.stack.slice(0, 1500) : null,
    },
  });
}
