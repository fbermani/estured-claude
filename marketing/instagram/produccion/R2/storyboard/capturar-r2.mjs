/** Capturas de R1: habitación cuádruple de la comunidad demo, vista celular (staging). */
import { chromium } from "playwright";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const BASE = "https://estured.vercel.app";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "../../../../../video/public/hl/r2");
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

const OCULTAR = `(()=>{for(const e of document.querySelectorAll("*")){const s=getComputedStyle(e);if(s.position==="fixed"||s.position==="sticky")e.style.setProperty("display","none","important");}})()`;
const browser = await chromium.launch();
try {
  const c = await demo(browser, "camila", "Camila");
  const f = await c.newPage();
  await f.goto("/residencias/residencia-norte-demo"); await listo(f);
  await f.evaluate(OCULTAR); await f.waitForTimeout(500);
  await foto(f, "ficha");
  const pos = await f.evaluate(() => [...document.querySelectorAll("h1,h2")].map((h) => [h.textContent.trim().slice(0, 40), Math.round(h.getBoundingClientRect().top + scrollY)]));
  console.log(JSON.stringify(pos));
  const a = await c.newPage();
  await a.goto("/students/applications"); await listo(a);
  const href = await a.locator('a[href^="/students/applications/"]').first().getAttribute("href");
  await a.goto(href); await listo(a);
  await a.evaluate(OCULTAR); await a.waitForTimeout(500);
  const card = a.getByText("Cómo viene la solicitud").first().locator("xpath=ancestor::section[1] | ancestor::div[contains(@class,'rounded-card')][1]").first();
  await card.screenshot({ path: join(OUT, "timeline.png") }); console.log("✓ timeline");
  await foto(a, "solicitud");
} finally { await browser.close(); }
