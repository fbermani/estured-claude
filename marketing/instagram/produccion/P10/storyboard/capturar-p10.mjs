/**
 * Capturas del reel P10 (staging, estured-dev, datos ficticios). Nunca producción. No se guarda ni se envía nada:
 * los selects, casillas y el panel de la ficha se tocan solo en el navegador.
 * - 1.1 disponibilidad de Río de la Plata (sesión demo de Ricardo): «Completa» y «Disponible».
 * - 2.1 ficha de Núñez Río (tipos completos) con la sesión de Camila: botón y panel «Lista de espera», sin enviar.
 * - 3.1 lista de espera de Río de la Plata: tres casillas tildadas y la barra «Avisar a 3», sin tocarla.
 * - 3.2 pestaña «Decidieron esperar».
 * Uso (desde la raíz): node --env-file=.env.local marketing/instagram/produccion/P10/storyboard/capturar-p10.mjs [disp|ficha|lista]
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
const RDP = "6f3cfe08-b2e6-4e6b-b59d-2a8efe61b9de";

const cap = readFileSync(join(HERE, "../../CAP/capturar.mjs"), "utf8");
const LIMPIAR = "(" + cap.slice(cap.indexOf("function limpiar()"), cap.indexOf("async function sesion(")).trim() + ")()";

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
const caja = (p, sel) => p.locator(sel).first().evaluate((el) => { const b = el.getBoundingClientRect(); return [b.x + scrollX, b.y + scrollY, b.width, b.height].map((n) => Math.round(n * 2)); });

const SOLO = process.argv[2];
const browser = await chromium.launch();
try {
  if (!SOLO || SOLO === "disp") {
    const c = await demo(browser, "owner", "Ricardo");
    const p = await c.newPage();
    await p.goto(`/residence/${RDP}/availability`); await listo(p);
    if (p.url().includes("/login")) throw new Error("Sesión de Ricardo vencida: borrá owner.json en " + AUTH);
    const sel = p.locator("select[id^='status-']").first();
    console.log("estado guardado:", await sel.inputValue(), "tarjeta:", await caja(p, "select[id^='status-']"));
    await sel.selectOption("full"); await foto(p, "disp-completa");
    await sel.selectOption("available_to_confirm");
    await p.locator("input[id^='count-']").first().fill("1"); await foto(p, "disp-disponible");
    await c.close();
  }

  if (!SOLO || SOLO === "ficha") {
    const c = await demo(browser, "camila", "Camila");
    const p = await c.newPage();
    await p.goto("/residencias/residencia-nunez-rio-demo"); await listo(p);
    const b = p.getByRole("button", { name: /^Lista de espera/ }).first();
    await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
    await b.click(); await p.waitForTimeout(1500);
    // Solo el panel lateral: sin fotos ni precios de la ficha.
    const enviar = p.locator("button:visible", { hasText: /^Sumarme a lista de espera/ }).first();
    const panel = enviar.locator("xpath=ancestor::*[contains(@class,'rounded-card')][1]");
    await p.evaluate(LIMPIAR); await p.mouse.move(0, 0);
    await panel.screenshot({ path: join(OUT, "panel-vacio.png") }); console.log("✓ panel-vacio");
    const mes = p.locator("select[name=desired_start_date]:visible").first();
    const ops = await mes.locator("option").evaluateAll((o) => o.map((x) => x.value + "=" + x.text));
    console.log("meses:", ops.slice(0, 8));
    const marzo = ops.find((o) => /marzo/i.test(o));
    if (marzo) await mes.selectOption(marzo.split("=")[0]);
    await panel.screenshot({ path: join(OUT, "panel-mes.png") }); console.log("✓ panel-mes");
    await c.close();
  }

  if (!SOLO || SOLO === "lista") {
    const c = await demo(browser, "owner", "Ricardo");
    const p = await c.newPage();
    await p.setViewportSize({ width: 1440, height: 1200 });
    await p.goto(`/residence/${RDP}/waitlist`); await listo(p);
    // Estados positivos solamente (como K17P3).
    await p.evaluate(() => { for (const tr of document.querySelectorAll("tbody tr")) if (/Chequeo de 90|Este mes|Vencid|Sin respuesta/i.test(tr.textContent)) tr.style.display = "none"; });
    await foto(p, "lista-todos", false);
    const casillas = p.locator("tbody tr:visible input[type=checkbox]:not([disabled])");
    for (let i = 0; i < 3; i++) await casillas.nth(i).check();
    await p.waitForTimeout(800);
    console.log("barra:", await p.getByRole("button", { name: /^Avisar a 3/ }).count());
    await foto(p, "lista-avisar-3", false);
    await p.goto(`/residence/${RDP}/waitlist?estado=decidieron-esperar`); await listo(p);
    await foto(p, "lista-decidieron", false);
    await c.close();
  }
} finally {
  await browser.close();
}
