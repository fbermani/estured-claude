// Capturas del storyboard P4 «Filtros». Solo staging, sesión de estudiante demo (lucia) de CAP/capturar.mjs. Sin difuminar nada: todo es ficticio.
// Oculta (no difumina): controles de desarrollo, contadores de resultados, el botón «Ver N residencias», pines y tarjetas de residencias que no son -demo.
// Uso (desde la raíz del repo): node marketing/instagram/produccion/P4/storyboard/cap-p4.mjs [trabajo...]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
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
const D3 = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 };
const M = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DEMO_NAMES = ["Residencia Río de la Plata", "Residencia Norte", "Casa Colegiales", "Residencia Núñez Río", "Residencia Villa Crespo", "Casa San Telmo", "Residencia Belgrano R", "Residencia Balvanera Centro", "Residencia Caballito Parque", "Casa Almagro Estudiantes", "Residencia Recoleta Plaza", "Residencia Palermo Soho"];

const LIMPIAR = `((demo, pins) => {
  const DEV = [/^Simular usuario$/, /Pantallas \\(dev\\)/, /Cerrar \\(solo dev\\)/, /^Cambiando/, /^\\S+ — (Estudiante|Dueñ|Familiar|Admin|Staff|Super)/];
  for (const el of document.querySelectorAll("button, a, div, span")) { const t = (el.textContent || "").trim(); if (t.length < 70 && el.children.length <= 3 && DEV.some((r) => r.test(t))) (el.closest("button, a") ?? el).style.display = "none"; }
  for (const a of document.querySelectorAll('a[href^="/residencias/"]')) { const slug = a.getAttribute("href").split("/")[2]?.split(/[?#]/)[0] ?? ""; if (!slug || slug.endsWith("-demo") || location.pathname.includes(slug)) continue; const art = a.closest("article"); if (art) (art.parentElement?.className.includes("@container/card") ? art.parentElement : art).style.display = "none"; }
  for (const e of document.querySelectorAll("body *")) if (getComputedStyle(e).position === "fixed" && !e.closest('[role="dialog"]')) e.style.display = "none";
  // Contadores: números de cada opción, botón «Ver N residencias», «N residencias…», avisos de residencias sin ubicación.
  for (const e of document.querySelectorAll("[aria-label]")) if (/^\\d+ resultados?$/.test(e.getAttribute("aria-label"))) e.style.visibility = "hidden";
  for (const b of document.querySelectorAll("button, a")) if (/^Ver \\d+ residencias?/.test((b.textContent || "").trim())) b.style.visibility = "hidden";
  for (const e of document.querySelectorAll("p, span, h2, div, dd")) { const t = (e.textContent || "").trim(); if (e.children.length <= 1 && t.length < 120 && (/^\\d+ residencias? (encontradas?|con estudiantes)/.test(t) || /residencias? sin ubicación/.test(t) || /^Mostrando \\d+ de \\d+ sedes/.test(t) || /más tiene otro rango de edad/.test(t))) e.style.visibility = "hidden"; }
  for (const e of document.querySelectorAll("span, div, p, strong")) if (e.children.length <= 1 && /^\\d{1,3}\\+$/.test((e.textContent || "").trim())) e.style.visibility = "hidden";
  for (const e of document.querySelectorAll("p, div")) if (e.children.length <= 3 && /^Ya tenés una reserva hasta/.test((e.textContent || "").trim())) e.style.display = "none";
  // Pines de residencias en el mapa: solo -demo («demo») o ninguno («none»). Los pines de universidades (aria-label «Universidad N: …») quedan.
  for (const b of document.querySelectorAll('[aria-label*="desde USD"]')) { const n = b.getAttribute("aria-label").split(", desde")[0]; if (pins === "none" || !demo.includes(n)) b.style.display = "none"; }
  // Marcadores agrupados con número (clusters): también son contadores.
  for (const b of document.querySelectorAll("button")) if (!b.getAttribute("aria-label") && /^\\d{1,3}$/.test((b.textContent || "").trim()) && b.closest('div[class*="touch-none"]')) b.style.display = "none";
})`;
const limpiar = (p, pins = "demo") => p.evaluate(`${LIMPIAR}(${JSON.stringify(DEMO_NAMES)}, ${JSON.stringify(pins)})`);
const cargar = async (p, url, pins) => {
  await p.goto(url); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(4500);
  if (p.url().includes("/login")) throw new Error("Sesión vencida");
  await limpiar(p, pins); await p.waitForTimeout(500);
};
const seccion = (p, re) => p.locator("section", { has: p.locator("h3", { hasText: re }) }).first();
const mapa = (p) => p.locator("div.touch-none.cursor-grab").first();
const foto = async (loc, name, pad = 0) => {
  await loc.scrollIntoViewIfNeeded(); await loc.page().waitForTimeout(500);
  const b = await loc.boundingBox();
  await loc.page().screenshot({ path: join(OUT, name + ".png"), fullPage: true, clip: { x: b.x - pad, y: b.y + (await loc.page().evaluate(() => scrollY)) - pad, width: b.width + 2 * pad, height: b.height + 2 * pad } });
  console.log("✓", name);
};
const FILTROS = "/search?vista=mapa&uni=UBA+-+Facultad+de+Derecho&barrio=Palermo&max=300&hab=Individual&servicios=Wifi%2CLavander%C3%ADa";

const JOBS = {
  // 1.1 y 2.1: mapa. «m-unis»: solo pines de universidades. «m-unis-fac»: una facultad abierta. «m-alejado»: residencias -demo junto a los pines, alejado.
  mapa: async (p) => {
    await cargar(p, "/search?vista=mapa", "none"); await foto(mapa(p), "m-unis");
    await p.locator('[aria-label^="Universidad 1:"]').first().click(); await p.waitForTimeout(1200); await limpiar(p, "none"); await foto(mapa(p), "m-unis-fac");
    await cargar(p, "/search?vista=mapa", "demo"); await foto(mapa(p), "m-demo");
    await p.getByRole("button", { name: /Alejar|Zoom out|^−$/ }).first().click().catch(async () => { await p.locator("button", { hasText: "−" }).first().click(); });
    await p.waitForTimeout(1800); await limpiar(p, "demo"); await foto(mapa(p), "m-alejado");
  },
  // 1.2 a 1.4 (escritorio): secciones del panel de filtros con la selección puesta.
  filtros: async (p) => {
    await cargar(p, FILTROS, "demo");
    for (const [re, n] of [[/Universidad cercana/, "f-uni"], [/^Barrio$/, "f-barrio"], [/Presupuesto mensual/, "f-presup"], [/Tipo de habitación/, "f-hab"], [/^Servicios$/, "f-serv"]]) await foto(seccion(p, re), n);
    await cargar(p, "/search?vista=mapa&barrio=Palermo", "demo"); await foto(seccion(p, /Presupuesto mensual/), "f-presup0");
    // 1.2: la fila «UBA - Facultad de Derecho» sola, vacía y tildada (con la selección la lista cambia de orden: se recorta la misma fila en cada estado).
    const FILA = `(() => { const sec = [...document.querySelectorAll("section")].find((s) => /Universidad cercana/.test(s.querySelector("h3")?.textContent || "")); const sr = sec.getBoundingClientRect(); let el = [...sec.querySelectorAll("span,p,div,label")].find((e) => e.children.length === 0 && e.textContent.trim() === "UBA - Facultad de Derecho"); while (el.parentElement && el.getBoundingClientRect().width < sr.width * 0.85) el = el.parentElement; el.setAttribute("data-p4fila", "1"); const r = el.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height, sx: sr.x, sy: sr.y + scrollY, sw: sr.width }; })()`;
    const fila = async (nombre) => { const b = await p.evaluate(`(() => { const r = ${FILA}; return r; })()`); await p.evaluate(() => document.querySelector("[data-p4fila]").scrollIntoView({ block: "center" })); await p.waitForTimeout(500); await p.locator("[data-p4fila]").screenshot({ path: join(OUT, nombre + ".png") }); return b; };
    await cargar(p, "/search?vista=mapa", "demo"); const f0 = await fila("f-uni-fila0");
    await cargar(p, "/search?vista=mapa&uni=UBA+-+Facultad+de+Derecho", "demo"); const f1 = await fila("f-uni-fila");
    writeFileSync(join(OUT, "f-uni-fila.json"), JSON.stringify({ sinTildar: { yEnSeccion: f0.y - f0.sy, h: f0.h }, tildada: { yEnSeccion: f1.y - f1.sy, h: f1.h } }));
    console.log("✓ f-uni-fila");
    // Estados «antes del toque» (sin selección): el video cambia de imagen en el clic.
    await cargar(p, "/search?vista=mapa", "demo");
    for (const [re, n] of [[/Universidad cercana/, "f-uni0"], [/^Barrio$/, "f-barrio0"], [/Tipo de habitación/, "f-hab0"], [/^Servicios$/, "f-serv0"]]) await foto(seccion(p, re), n);
  },
  // 1.4 (celular): cajón de filtros con tipo de habitación y servicios tildados.
  cajon: async (p) => {
    await cargar(p, "/search", "demo");
    await p.getByRole("button", { name: /Filtros/ }).first().click(); await p.waitForTimeout(1500); await limpiar(p, "demo");
    await p.getByText("Tipo de habitación", { exact: true }).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    await p.screenshot({ path: join(OUT, "c-cajon0.png") }); console.log("✓ c-cajon0");
    await cargar(p, "/search?hab=Individual&hab=Doble&servicios=Wifi%2CLavander%C3%ADa", "demo");
    await p.getByRole("button", { name: /Filtros/ }).first().click(); await p.waitForTimeout(1500); await limpiar(p, "demo");
    await p.getByText("Tipo de habitación", { exact: true }).first().scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    await p.screenshot({ path: join(OUT, "c-cajon.png") }); console.log("✓ c-cajon");
  },
  // 2.3 (a) y (b): habitación elegida y botón «Enviar solicitud de reserva» (no se envía nada). Sesión de camila.
  reservaC: async (p) => {
    await cargar(p, "/residencias/residencia-norte-demo", "demo");
    await p.getByRole("button", { name: /Pedir esta habitación/ }).first().click(); await p.waitForTimeout(2500);
    await p.getByLabel(/Fecha de ingreso/).fill("2027-08-02").catch(() => {}); await p.waitForTimeout(1500);
    await limpiar(p, "demo");
    // (a) tarjeta de la habitación elegida
    const caja = await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^checkPedir esta habitación/.test(x.textContent.trim())); let a = b; while (a && a.offsetHeight < 380) a = a.parentElement; a.scrollIntoView({ block: "center" }); const r = a.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.waitForTimeout(600);
    const c2 = await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^checkPedir esta habitación/.test(x.textContent.trim())); let a = b; while (a && a.offsetHeight < 380) a = a.parentElement; const r = a.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.screenshot({ path: join(OUT, "r-elegida.png"), clip: { x: c2.x - 8, y: c2.y - 8, width: c2.w + 16, height: c2.h + 16 } }); console.log("✓ r-elegida");
    // (b) primer plano del botón de enviar: se pasa al paso 2 del panel (sin enviar)
    await p.getByRole("button", { name: /^Continuar$/ }).click(); await p.waitForTimeout(2500); await limpiar(p, "demo");
    const bt = p.getByRole("button", { name: /Enviar solicitud de reserva/ }).first(); await bt.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    const bb = await bt.boundingBox();
    await p.screenshot({ path: join(OUT, "r-boton.png"), clip: { x: bb.x - 30, y: bb.y - 60, width: bb.width + 60, height: bb.height + 60 + 100 } }); console.log("✓ r-boton");
  },
  // 2.3 (c): aviso de reserva confirmada (lucia tiene una reserva confirmada). Se recorta solo el aviso y la etiqueta, sin el nombre de la residencia.
  reservaL: async (p) => {
    await cargar(p, "/students/applications", "demo");
    await p.locator("button", { hasText: /Ciclo 19/ }).first().click().catch(() => {}); await p.waitForTimeout(1500);
    // El aviso ocupa todo el ancho de la tarjeta: se ajusta al texto (solo ancho) para encuadrarlo grande. Captura en 3x.
    await p.evaluate(() => { const e = [...document.querySelectorAll("p")].find((x) => /^Ya pagaste el fee EstuRed/.test(x.textContent.trim())); e.style.display = "inline-block"; e.style.width = "fit-content"; });
    const bx = await p.evaluate(() => { const f = (re) => [...document.querySelectorAll("p,span,div")].find((e) => e.children.length === 0 && re.test(e.textContent.trim())); const o = {}; for (const [k, re] of [["chip", /^Reserva confirmada$/], ["msg", /^Ya pagaste el fee EstuRed/]]) { const e = f(re); e.scrollIntoView({ block: "center" }); } for (const [k, re] of [["chip", /^Reserva confirmada$/], ["msg", /^Ya pagaste el fee EstuRed/]]) { const r = f(re).getBoundingClientRect(); o[k] = { x: r.x, y: r.y, w: r.width, h: r.height }; } return o; });
    await p.waitForTimeout(600);
    const m = bx.msg, c = bx.chip;
    await p.screenshot({ path: join(OUT, "r-confirmada.png"), clip: { x: m.x - 6, y: m.y - 6, width: m.w + 12, height: m.h + 12 } }); console.log("✓ r-confirmada");
    await p.screenshot({ path: join(OUT, "r-chip.png"), clip: { x: c.x - 14, y: c.y - 10, width: c.w + 28, height: c.h + 20 } }); console.log("✓ r-chip");
  },
  // 2.2: ficha de Residencia Norte, celular y escritorio.
  ficha: async (p, v) => {
    await cargar(p, "/residencias/residencia-norte-demo", "demo");
    for (let i = 0; i < 10; i++) { await p.mouse.wheel(0, 2500); await p.waitForTimeout(350); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800); await limpiar(p, "demo");
    await p.screenshot({ path: join(OUT, `ficha-${v}.png`), fullPage: true }); console.log("✓ ficha-" + v);
    // Cajas (px CSS) de los bloques que usa el storyboard para recortar: portada, galería, habitaciones y reglas.
    const cajas = await p.evaluate(() => { const o = {}; const h = (re) => [...document.querySelectorAll("h1,h2,h3")].find((e) => re.test(e.textContent.trim())); for (const [k, re] of [["hero", /^Residencia Norte$/], ["vivir", /Vivir acá/], ["habitaciones", /Habitaciones y precio/], ["incluye", /Qué incluye/], ["reglas", /Reglas de casa/], ["donde", /Dónde está/]]) { const e = h(re); if (e) { const r = e.getBoundingClientRect(); o[k] = { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; } } const g = [...document.querySelectorAll("button")].find((b) => /Ver todas las fotos/.test(b.textContent)); if (g) { const r = g.getBoundingClientRect(); o.verFotos = { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; } o.pageH = document.documentElement.scrollHeight; return o; });
    writeFileSync(join(OUT, `ficha-${v}.json`), JSON.stringify(cajas, null, 1));
  },
};
// La ficha va con «camila»: estudiante demo sin reserva ni solicitud en Residencia Norte (lucia sí tiene una y la ficha muestra avisos de su reserva).
const RUNS = [["reservaC", D, undefined, "camila"], ["reservaL", D3, undefined, "lucia"], ["mapa", D, undefined, "lucia"], ["filtros", D, undefined, "lucia"], ["cajon", M, undefined, "lucia"], ["ficha", D, "d", "camila"]];
const pedidos = process.argv.slice(2);
const browser = await chromium.launch();
for (const [k, view, v, rol] of RUNS) {
  if (pedidos.length && !pedidos.includes(k) && !pedidos.includes(k + (v ?? ""))) continue;
  const ctx = await browser.newContext({ ...view, baseURL: BASE, storageState: join(AUTH, rol + ".json") });
  const p = await ctx.newPage();
  try { await JOBS[k](p, v); } catch (e) { console.log("✗", k, e.message.split("\n")[0]); await p.screenshot({ path: join(OUT, `_err-${k}${v ?? ""}.png`) }).catch(() => {}); }
  await ctx.close();
}
await browser.close();
