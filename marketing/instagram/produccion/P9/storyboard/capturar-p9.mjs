/**
 * Capturas del reel P9 (staging, estured-dev, datos ficticios). Nunca producción.
 * - K12 en estados: el formulario de Joaquín se toca solo en el navegador. No se guarda nada.
 * - K07 nueva: comunidad de Residencia Norte (sesión demo de Camila).
 * Reusa la limpieza y las sesiones de ../../CAP/capturar.mjs.
 * Uso (desde la raíz): node --env-file=.env.local marketing/instagram/produccion/P9/storyboard/capturar-p9.mjs
 */
import { chromium } from "playwright";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const BASE = "https://estured.vercel.app";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../capturas");
mkdirSync(OUT, { recursive: true });
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
const ESC = { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 };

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

const SOLO = process.argv[2]; // "k12" o "k07" para una sola
const browser = await chromium.launch();
try {
  if (SOLO !== "k07") {
  // K12: perfil de Joaquín
  const c1 = await preapertura(browser, "seed-preap-joaquin@estured.test");
  const p = await c1.newPage();
  await p.goto("/preregistro/perfil"); await listo(p);
  if (p.url().includes("/login")) throw new Error("Sesión de Joaquín sin abrir");
  const box = p.locator('input[name="community"]');
  console.log("comunidad guardada:", await box.isChecked());
  const uni = await p.locator("#pre-university").inputValue(), car = await p.locator("#pre-career").inputValue();
  const hab = await p.locator('input[name="habits"]:checked').evaluateAll((els) => els.map((e) => e.value));
  console.log({ uni, car, hab });
  if (!(await box.isChecked())) await box.check();
  await foto(p, "k12-lleno");
  // Sin hábitos (para 2.2)
  for (const h of hab) await p.locator(`input[name="habits"][value="${h}"]`).uncheck({ force: true });
  await foto(p, "k12-sin-habitos");
  for (const h of hab) await p.locator(`input[name="habits"][value="${h}"]`).check({ force: true });
  // Casillero sin tildar (para 2.3)
  await box.uncheck({ force: true });
  await foto(p, "k12-comunidad-off");
  await box.check({ force: true });
  // A medio completar (para 2.1): sin universidad ni carrera
  await p.selectOption("#pre-university", ""); await p.selectOption("#pre-career", "");
  await foto(p, "k12-medio");
  await c1.close();
  }

  if (SOLO !== "k12") {
  // K07: comunidad de Residencia Norte
  const c2 = await demo(browser, "camila", "Camila");
  const q = await c2.newPage();
  await q.goto("/residencias/residencia-norte-demo/comunidad"); await listo(q);
  if (await q.getByText(/Iniciá sesión para ver/).count()) throw new Error("Sesión de Camila vencida: borrá camila.json en " + AUTH);
  await foto(q, "k07-comunidad");
  await c2.close();
  }
} finally {
  await browser.close();
}
