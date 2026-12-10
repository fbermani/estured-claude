/** Capturas de R1: habitación cuádruple de la comunidad demo, vista celular (staging). */
import { chromium } from "playwright";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const BASE = "https://estured.vercel.app";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../../../../video/public/hl/r1");
mkdirSync(OUT, { recursive: true });
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
const ESC = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

const cap = readFileSync(join(HERE, "../../CAP/capturar.mjs"), "utf8");
const LIMPIAR = "(" + cap.slice(cap.indexOf("function limpiar()"), cap.indexOf("async function sesion(")).trim() + ")()";

async function preapertura(browser, email) {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error: e2 } = await anon.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (e2) throw e2;
  const ref = new URL(url).hostname.split(".")[0];
  const value = "base64-" + Buffer.from(JSON.stringify(data.session)).toString("base64url");
  const name = `sb-${ref}-auth-token`;
  const chunks = value.match(/.{1,3180}/g);
  const ctx = await browser.newContext({ ...ESC, baseURL: BASE });
  await ctx.addCookies((chunks.length === 1 ? [[name, value]] : chunks.map((c, i) => [`${name}.${i}`, c])).map(([n, v]) => ({ name: n, value: v, domain: "estured.vercel.app", path: "/", httpOnly: false, secure: true, sameSite: "Lax" })));
  return ctx;
}

async function demo(browser, rol, nombre) {
  const file = join(AUTH, `${rol}.json`);
  if (!existsSync(file)) {
    const ctx = await browser.newContext({ ...ESC, baseURL: BASE });
    const p = await ctx.newPage();
    await p.goto("/login");
    await p.getByRole("button", { name: /Simular usuario/ }).last().click({ timeout: 30000 });
    await p.getByRole("button", { name: new RegExp(`^${nombre}`) }).first().click();
    await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60000 });
    await ctx.storageState({ path: file });
    await ctx.close();
  }
  return browser.newContext({ ...ESC, baseURL: BASE, storageState: file });
}

const listo = async (p) => { await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(4500); await p.evaluate(LIMPIAR); await p.waitForTimeout(400); };
const foto = async (p, n, completa = true) => { await p.evaluate(LIMPIAR); await p.waitForTimeout(300); await p.screenshot({ path: join(OUT, n + ".png"), fullPage: completa }); console.log("✓", n); };

const browser = await chromium.launch();
try {
  const c = await demo(browser, "camila", "Camila");
  const q = await c.newPage();
  await q.goto("/residencias/residencia-norte-demo/comunidad"); await listo(q);
  if (await q.getByText(/Iniciá sesión para ver/).count()) throw new Error("Sesión vencida: borrá camila.json en " + AUTH);
  await q.getByRole("button", { name: /^Cuádruple/ }).or(q.getByRole("tab", { name: /^Cuádruple/ })).first().click();
  await q.waitForTimeout(1500);
  const abrir = q.getByRole("button", { name: /Cuádruple.*residentes/ });
  if (await abrir.count() && (await abrir.first().getAttribute("aria-expanded")) === "false") await abrir.first().click();
  await q.waitForTimeout(1200);
  await foto(q, "cuadruple-pagina");
} finally { await browser.close(); }
