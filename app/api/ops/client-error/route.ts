import { NextResponse } from "next/server";
import { bumpCounter, recordOpsEventNow, seenRecently, underDailyCap } from "@/lib/ops/record";
import { isBotUserAgent, pathOnly, scrubText } from "@/lib/ops/sanitize";
import { clientKeyFromHeaders, createRateLimiter } from "@/lib/receipts/verifyRateLimit";

export const runtime = "nodejs";

/** Por instancia y por IP: un navegador con un error en bucle no llena la tabla. */
const errorAllowed = createRateLimiter({ limit: 10, windowMs: 10 * 60_000 });
const NO_CONTENT = () => new NextResponse(null, { status: 204 });

/** Errores del navegador en la preapertura (DR83 c). Sin IP; mensaje y stack limpios (emails y tokens enmascarados). */
export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (raw.length === 0 || raw.length > 6000) return NO_CONTENT();
  const ua = request.headers.get("user-agent");
  if (isBotUserAgent(ua)) return NO_CONTENT();
  // Solo pedidos del propio sitio (el navegador manda `Sec-Fetch-Site`; un script externo no puede falsearlo desde otra página).
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NO_CONTENT();
  if (!errorAllowed(clientKeyFromHeaders(request.headers))) return NO_CONTENT();

  let body: { message?: unknown; stack?: unknown; path?: unknown; name?: unknown; source?: unknown } = {};
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NO_CONTENT();
  }
  const message = scrubText(body.message, 500);
  if (!message) return NO_CONTENT();
  // Fallo específico del navegador interno de Instagram/Facebook observado en producción; no confundirlo con `Script error.`.
  const metaSource = typeof body.source === "string" && body.source.startsWith("iabjs://navigation_performance_logger_android:");
  if (message === "Error invoking postMessage: Java object is gone" && metaSource) {
    if (await underDailyCap("meta_iab_postmessage", 300)) bumpCounter("ignored", "meta_iab_postmessage");
    return NO_CONTENT();
  }
  const code = typeof body.name === "string" && /^[A-Za-z]{1,40}$/.test(body.name) ? body.name : "Error";
  if (seenRecently(`client:${code}:${message.slice(0, 120)}`)) return NO_CONTENT();
  if (!(await underDailyCap("client_error", 300))) return NO_CONTENT();

  await recordOpsEventNow({
    kind: "client_error",
    flow: "navegador",
    code,
    route: pathOnly(body.path),
    message,
    detail: {
      stack: scrubText(body.stack, 1500),
      source: scrubText(body.source, 200),
      userAgent: scrubText(ua, 200),
    },
  });
  return NO_CONTENT();
}
