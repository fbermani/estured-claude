// Capturas del storyboard «Costos». Solo staging, sesiones demo de CAP/capturar.mjs. Sin difuminar ni tapar montos: todo es ficticio.
// Solo oculta controles de desarrollo, residencias que no son -demo y filas de «Test Integración».
// Uso (desde la raíz del repo): node marketing/instagram/produccion/HL/costos/storyboard/cap-costos.mjs [trabajo...]
import { chromium } from "playwright";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = "https://estured.vercel.app";
if (new URL(BASE).hostname !== "estured.vercel.app") throw new Error("Solo staging.");
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
const OUT = join(HERE, "capturas");
const VIEW = { celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } };
const LIMPIAR = `(() => {
  const DEV = [/^Simular usuario$/, /Pantallas \\(dev\\)/, /Cerrar \\(solo dev\\)/, /^Cambiando/];
  for (const el of document.querySelectorAll("button, a, div, span")) { const t = (el.textContent || "").trim(); if (t.length < 70 && el.children.length <= 3 && DEV.some((r) => r.test(t))) (el.closest("button, a") ?? el).style.display = "none"; }
  for (const a of document.querySelectorAll('a[href^="/residencias/"]')) { const slug = a.getAttribute("href").split("/")[2]?.split(/[?#]/)[0] ?? ""; if (!slug || slug.endsWith("-demo") || location.pathname.includes(slug)) continue; const art = a.closest("article"); if (art) art.style.display = "none"; }
  for (const e of document.querySelectorAll("body *")) if (getComputedStyle(e).position === "fixed") e.style.display = "none";
})()`;
// Recortes por elemento: `sel` corre en la página y devuelve el elemento a recortar (con `pad` px de aire).
const caja = (fn) => `(() => { const el = (${fn})(); if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`;
const porTexto = (re, sube = 0) => caja(`() => { let el = [...document.querySelectorAll("p,span,h2,h3,dt,button")].find((e) => ${re}.test((e.textContent || "").trim())); for (let i = 0; el && i < ${sube}; i++) el = el.parentElement; return el; }`);
const JOBS = {
  solicitud: { rol: "lucia", v: "celular", url: "/students/applications/d7300000-0000-4000-8000-000000000001" },
  ficha: { rol: "lucia", v: "escritorio", url: "/residencias/residencia-norte-demo" },
  "ficha-cel": { rol: "lucia", v: "celular", url: "/residencias/residencia-norte-demo" },
  // Búsqueda: las -demo arriba; se ocultan (no se difuminan) los contadores de resultados, como en «Cómo funciona» v5.
  search: { rol: "lucia", v: "escritorio", url: "/search?vista=grilla", vista: true, pre: `(() => {
    const ws = [...document.querySelectorAll("article")].map((a) => a.parentElement?.className.includes("@container/card") ? a.parentElement : a);
    for (const w of ws.reverse()) w.parentElement.prepend(w);
    for (const e of document.querySelectorAll("span,p,div,strong,dd,dt")) { const t = (e.textContent || "").trim(); if (e.children.length === 0 && (/^\\(?\\d{1,4}\\)?$/.test(t) || /residencias? encontradas?/.test(t))) e.style.visibility = "hidden"; }
  })()` },
  "e-desglose": { rol: "lucia", v: "celular", url: "/students/applications/d7300000-0000-4000-8000-000000000001", el: porTexto("/^Qué pagás y a quién$/", 1), pad: 0 },
  "e-precio": { rol: "lucia", v: "escritorio", dsf: 3, url: "/residencias/residencia-norte-demo", el: porTexto("/^desde USD \\d+\\/mes$/", 3), pad: 0 },
  "e-cta": { rol: "lucia", v: "escritorio", dsf: 3, url: "/residencias/residencia-norte-demo", el: porTexto("/^Elegir habitación$/", 1), pad: 24 },
  "e-aparte": { rol: "lucia", v: "escritorio", dsf: 3, url: "/residencias/residencia-norte-demo", el: porTexto("/^Se paga aparte$/", 1), pad: 0 },
};
// v2 (dueño, 2026-11-29): más escritorio, búsqueda con movimiento y medios de cobro reales (Residencia Norte los tiene cargados en dev).
const SOLO_DEMO = `(() => { let n = 0; for (const a of document.querySelectorAll("article")) { const demo = [...a.querySelectorAll('a[href^="/residencias/"]')].some((l) => l.getAttribute("href").split("/")[2].split(/[?#]/)[0].endsWith("-demo")); const w = a.parentElement?.className.includes("@container/card") ? a.parentElement : a; if (!demo) w.style.display = "none"; else n++; }
  for (const e of document.querySelectorAll("span,p,div,strong,dd,dt,h2")) { const t = (e.textContent || "").trim(); if (e.children.length <= 1 && (/^\\(?\\d{1,4}\\)?$/.test(t) || /^\\d+ residencias? encontradas?$/.test(t) || /más tiene otro rango de edad/.test(t))) e.style.visibility = "hidden"; }
  return n; })()`;
const SIN_AVISO = `(() => { for (const e of document.querySelectorAll("p, div")) if (e.children.length <= 3 && /^Ya tenés una reserva hasta/.test((e.textContent || "").trim())) e.style.display = "none"; })()`;
const D2 = { ...VIEW.escritorio };
async function abrirPanel(p) {
  await p.goto("/residencias/residencia-norte-demo"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(3500);
  await p.evaluate(LIMPIAR); await p.evaluate(SIN_AVISO);
  await p.getByRole("button", { name: /Pedir esta habitación/ }).first().click(); await p.waitForTimeout(2500);
  await p.getByLabel(/Fecha de ingreso/).fill("2027-08-02"); await p.waitForTimeout(2000);
  await p.evaluate(LIMPIAR); await p.evaluate(SIN_AVISO);
}
const bloque = (p, re, sube) => p.locator("h2, h3, p, span, div").filter({ hasText: re }).last().locator(`xpath=${"../".repeat(sube).replace(/\/$/, "")}`);
const RUNS = {
  "d-search": async (p) => {
    await p.goto("/search?vista=grilla"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(450); }
    await p.evaluate(LIMPIAR); console.log("demo", await p.evaluate(SOLO_DEMO)); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(1500);
    await p.screenshot({ path: join(OUT, "d-search.png"), fullPage: true });
  },
  "d-condiciones": async (p) => {
    await p.goto("/residencias/residencia-norte-demo"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(3500);
    await p.evaluate(LIMPIAR);
    const h = p.getByText("Condiciones de la reserva", { exact: true }).first();
    await h.locator("xpath=..").screenshot({ path: join(OUT, "d-condiciones.png") });
  },
  "d-fee": async (p) => {
    await abrirPanel(p);
    const fila = p.getByText(/^A EstuRed: fee/).first().locator("xpath=ancestor::div[.//*[contains(., 'Se abona solo al confirmarse')]][1]");
    await fila.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await fila.screenshot({ path: join(OUT, "d-fee.png") });
    const panel = p.getByText("Tu solicitud de reserva", { exact: true }).first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await panel.screenshot({ path: join(OUT, "d-panel.png") }).catch(() => {});
  },
  "d-paso2": async (p) => {
    await abrirPanel(p);
    await p.getByRole("button", { name: /^Continuar$/ }).click(); await p.waitForTimeout(2500); await p.evaluate(LIMPIAR);
    const imp = p.getByText("Importes estimados", { exact: true }).first().locator("xpath=..");
    await imp.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await imp.screenshot({ path: join(OUT, "d-importes.png") });
    const med = p.getByText(/Cómo te van a cobrar la reserva/).first().locator("xpath=ancestor::*[.//*[contains(., 'EstuRed no custodia')]][1]");
    await p.getByText("MercadoPago", { exact: true }).first().click().catch(() => {}); await p.waitForTimeout(800);
    await med.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await med.screenshot({ path: join(OUT, "d-medios.png") });
  },
  "d-linea": async (p) => {
    await p.goto("/students/applications/d7300000-0000-4000-8000-000000000001"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(3500);
    await p.evaluate(LIMPIAR); await p.screenshot({ path: join(OUT, "d-solicitud.png"), fullPage: true });
  },
};
const pedidos = process.argv.slice(2);
const browser = await chromium.launch();
for (const [k, run] of Object.entries(RUNS)) {
  if (!pedidos.includes(k)) continue;
  const ctx = await browser.newContext({ ...D2, baseURL: BASE, storageState: join(AUTH, "lucia.json") });
  const p = await ctx.newPage(); await run(p); if (p.url().includes("/login")) throw new Error("Sesión vencida");
  console.log("✓", k); await ctx.close();
}
for (const [k, j] of Object.entries(JOBS)) {
  if (pedidos.length && !pedidos.includes(k)) continue;
  const ctx = await browser.newContext({ ...VIEW[j.v], ...(j.dsf ? { deviceScaleFactor: j.dsf } : {}), baseURL: BASE, storageState: join(AUTH, j.rol + ".json") });
  const p = await ctx.newPage();
  await p.goto(j.url); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4500);
  for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 2500); await p.waitForTimeout(350); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800);
  await p.evaluate(LIMPIAR); if (j.pre) await p.evaluate(j.pre); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  if (p.url().includes("/login")) throw new Error(`Sesión vencida: ${j.rol}`);
  if (j.el) {
    const r = await p.evaluate(j.el); if (!r) { console.log("✗ sin elemento", k); await ctx.close(); continue; }
    await p.waitForTimeout(600); const r2 = await p.evaluate(j.el); const pad = j.pad ?? 0;
    await p.screenshot({ path: join(OUT, `${k}.png`), fullPage: true, clip: { x: r2.x - pad, y: r2.y - pad, width: r2.w + 2 * pad, height: r2.h + 2 * pad } });
  } else await p.screenshot({ path: join(OUT, `${k}.png`), fullPage: !j.vista });
  console.log("✓", k, p.url());
  await ctx.close();
}
await browser.close();
