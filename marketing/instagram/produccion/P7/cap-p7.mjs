// Capturas de P7 «La ficha por dentro». Solo staging, escritorio, estudiante demo `camila`. Sin difuminar: todo es ficticio.
// Oculta controles de desarrollo e insignias de avisos. No envía formularios.
// Uso (desde la raíz del repo): node marketing/instagram/produccion/P7/cap-p7.mjs [ficha|comunidad|faq]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, existsSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = "https://estured.vercel.app";
if (new URL(BASE).hostname !== "estured.vercel.app") throw new Error("Solo staging.");
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
const OUT = join(HERE, "capturas");
mkdirSync(OUT, { recursive: true });
const D = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
const FICHA = "/residencias/residencia-norte-demo";

const limpiar = (p) => p.evaluate(() => {
  const DEV = [/^Simular usuario$/, /Pantallas \(dev\)/, /Cerrar \(solo dev\)/, /^Cambiando/, /^\S+ — (Estudiante|Dueñ|Familiar|Admin|Staff|Super)/];
  for (const el of document.querySelectorAll("button, a, div, span")) {
    const t = (el.textContent || "").trim();
    if (t.length < 70 && el.children.length <= 3 && DEV.some((r) => r.test(t))) (el.closest("button, a") ?? el).style.display = "none";
  }
  for (const e of document.querySelectorAll("span, div, p, strong")) {
    if (e.children.length <= 1 && /^\d{1,3}\+$/.test((e.textContent || "").trim())) e.style.visibility = "hidden";
  }
});

async function contexto(browser, view) {
  const file = join(AUTH, "camila.json");
  for (let intento = 0; intento < 2; intento++) {
    if (!existsSync(file)) {
      mkdirSync(AUTH, { recursive: true });
      const c = await browser.newContext({ ...D, baseURL: BASE });
      const p = await c.newPage();
      await p.goto("/login");
      await p.getByRole("button", { name: /Simular usuario/ }).last().click({ timeout: 30000 });
      await p.getByRole("button", { name: /^Camila/ }).first().click();
      await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60000 });
      await c.storageState({ path: file });
      await c.close();
    }
    const ctx = await browser.newContext({ ...view, baseURL: BASE, storageState: file });
    const p = await ctx.newPage();
    await p.goto("/students/dashboard");
    await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
    if (!p.url().includes("/login")) { await p.close(); return ctx; }
    await ctx.close();
    unlinkSync(file);
  }
  throw new Error("No pude iniciar sesión con camila");
}

async function cargar(p, url) {
  await p.goto(url);
  await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4500);
  if (p.url().includes("/login")) throw new Error("Sesión vencida");
  for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 2000); await p.waitForTimeout(300); }
  await p.evaluate(() => scrollTo(0, 0));
  await p.waitForTimeout(900);
  await limpiar(p);
  await p.waitForTimeout(300);
}

/** Cajas (px CSS de la página) de títulos, secciones y botones, para armar los recortes. */
const cajas = (p) => p.evaluate(() => [...document.querySelectorAll("h1,h2,h3,section[aria-labelledby],button,[role=dialog]")]
  .map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, id: e.id || undefined, t: (e.textContent || "").trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; })
  .filter((c) => c.w > 0 && c.h > 0 && c.t));

const JOBS = {
  // Ficha completa: portada (1), Vivir acá (2), condiciones e incluye (3), reglas (5), dónde está (6), cierre (8).
  ficha: async (p) => {
    await cargar(p, FICHA);
    await p.screenshot({ path: join(OUT, "ficha.png"), fullPage: true });
    writeFileSync(join(OUT, "ficha.json"), JSON.stringify(await cajas(p), null, 1));
    console.log("✓ ficha");
  },
  // Comunidad (4): filtro «Doble» y el perfil de Nadia abierto con el mouse encima.
  comunidad: async (p) => {
    await cargar(p, `${FICHA}/comunidad`);
    await p.locator("button:visible", { hasText: /^Doble/ }).first().click();
    await p.waitForTimeout(1500);
    // El filtro deja la sección cerrada: se abre con su encabezado («Doble · 7 residentes»).
    const grupo = p.locator("button:visible", { hasText: /^Doble\s*7 residentes/ }).first();
    if ((await grupo.getAttribute("aria-expanded")) !== "true") { await grupo.click(); await p.waitForTimeout(1500); }
    const nadia = p.locator("button:visible", { hasText: "Nadia" }).first();
    await nadia.scrollIntoViewIfNeeded();
    await p.evaluate(() => scrollBy(0, -220));
    await p.waitForTimeout(800);
    const b = await nadia.boundingBox({ timeout: 5000 });
    console.log("  nadia", JSON.stringify(b));
    if (!b) throw new Error("No encontré a Nadia en Doble");
    await p.mouse.move(b.x - 40, b.y + b.height / 2);
    await p.mouse.move(b.x + b.width * 0.35, b.y + b.height / 2, { steps: 8 });
    await p.waitForTimeout(1500);
    if (!(await p.getByRole("dialog", { name: /Nadia/ }).count())) { await nadia.focus(); await p.keyboard.press("Tab"); await p.keyboard.press("Shift+Tab"); await p.waitForTimeout(1200); }
    console.log("  perfil abierto:", await p.getByRole("dialog", { name: /Nadia/ }).count());
    await limpiar(p);
    await p.screenshot({ path: join(OUT, "comunidad-nadia.png") });
    const dlg = await p.getByRole("dialog", { name: /Nadia/ }).boundingBox({ timeout: 5000 }).catch(() => null);
    const texto = await p.getByRole("dialog", { name: /Nadia/ }).innerText().catch(() => "");
    writeFileSync(join(OUT, "comunidad-nadia.json"), JSON.stringify({ puntero: { x: Math.round(b.x + b.width * 0.35), y: Math.round(b.y + b.height / 2) }, boton: b, perfil: dlg, texto, cajas: await p.evaluate(() => [...document.querySelectorAll("h1,h2,button")].map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || "").trim().slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((c) => c.w && c.y > -50 && c.y < 950)) }, null, 1));
    console.log("✓ comunidad-nadia", texto.replace(/\n+/g, " · ").slice(0, 200));
  },
  // Preguntas frecuentes (7): modal, «¿No encontraste lo que buscabas?» abierto y el formulario sin escribir.
  faq: async (p) => {
    await cargar(p, FICHA);
    const abrir = p.locator("button:visible, a:visible", { hasText: "Leé las respuestas rápidas" }).first();
    await abrir.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await p.waitForTimeout(800);
    await abrir.click({ force: true });
    await p.waitForTimeout(1500);
    await limpiar(p);
    await p.screenshot({ path: join(OUT, "faq-modal.png") });
    const toggle = p.getByRole("button", { name: /No encontraste lo que buscabas/ });
    await toggle.evaluate((e) => e.scrollIntoView({ block: "center" }));
    await toggle.click({ force: true });
    await p.waitForTimeout(1200);
    await p.locator("dialog textarea").first().evaluate((e) => e.scrollIntoView({ block: "end" }));
    await p.waitForTimeout(800);
    await p.locator("dialog textarea").first().blur();
    await limpiar(p);
    await p.screenshot({ path: join(OUT, "faq-form.png") });
    writeFileSync(join(OUT, "faq.json"), JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("dialog h2,dialog h3,dialog button,dialog textarea,dialog p")].map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.tagName).trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((c) => c.w && c.y > -50 && c.y < 950)), null, 1));
    console.log("✓ faq");
  },
};

const pedidos = process.argv.slice(2);
const browser = await chromium.launch();
for (const [k, run] of Object.entries(JOBS)) {
  if (pedidos.length && !pedidos.includes(k)) continue;
  try {
    const ctx = await contexto(browser, D);
    const p = await ctx.newPage();
    await run(p);
    await ctx.close();
  } catch (e) { console.log("✗", k, e.message.split("\n")[0]); }
}
await browser.close();
