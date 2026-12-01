import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { bumpCounter } from "@/lib/ops/record";
import { isBotUserAgent, visitPath } from "@/lib/ops/sanitize";
import { clientKeyFromHeaders, createRateLimiter } from "@/lib/receipts/verifyRateLimit";

export const runtime = "nodejs";

/** Freno por instancia: una pestaña real manda pocas visitas por minuto. */
const visitAllowed = createRateLimiter({ limit: 60, windowMs: 60_000 });
const NO_CONTENT = () => new NextResponse(null, { status: 204 });

/**
 * Contador de visitas de la preapertura (DR83 b). Solo totales diarios: sin cookies, sin IP guardada, sin identificadores. El cliente
 * (`OpsBeacon`) avisa si es la primera página de la pestaña (`s`) y si es la primera vez que ve esta página en la pestaña (`n`).
 * Siempre responde 204: el navegador no espera nada.
 */
export async function POST(request: Request) {
  const raw = await request.text().catch(() => "");
  if (raw.length > 300) return NO_CONTENT();
  if (isBotUserAgent(request.headers.get("user-agent"))) return NO_CONTENT();
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NO_CONTENT();
  if (!visitAllowed(clientKeyFromHeaders(request.headers))) return NO_CONTENT();

  let body: { p?: unknown; s?: unknown; n?: unknown } = {};
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    return NO_CONTENT();
  }
  const path = visitPath(body.p);
  if (!path) return NO_CONTENT();

  // Un admin navegando la preapertura no cuenta. Solo se consulta la sesión si hay cookie de Supabase.
  if ((request.headers.get("cookie") ?? "").includes("sb-")) {
    const user = await getSessionUser().catch(() => null);
    if (user && (user.roles.includes("admin") || user.roles.includes("superadmin"))) return NO_CONTENT();
  }

  const key = path === "/preapertura" ? "/" : path === "/register/residence" ? "/fundadoras/datos" : path;
  bumpCounter("pv", key);
  if (body.n === true) bumpCounter("uv", key);
  if (body.s === true) bumpCounter("visit", "");
  return NO_CONTENT();
}
