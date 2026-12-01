import { NextResponse } from "next/server";
import { recordOpsEventNow } from "@/lib/ops/record";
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
  if (!errorAllowed(clientKeyFromHeaders(request.headers))) return NO_CONTENT();

  let body: { message?: unknown; stack?: unknown; path?: unknown; name?: unknown; source?: unknown } = {};
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NO_CONTENT();
  }
  const message = scrubText(body.message, 500);
  if (!message) return NO_CONTENT();
  const code = typeof body.name === "string" && /^[A-Za-z]{1,40}$/.test(body.name) ? body.name : "Error";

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
