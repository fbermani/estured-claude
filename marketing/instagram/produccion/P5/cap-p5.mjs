// Capturas de P5 «Verificación». Solo staging, sesiones demo creadas por CAP/capturar.mjs. Sin difuminar: todo es ficticio.
// Oculta controles de desarrollo, insignias de avisos y residencias que no son -demo. No envía formularios.
// Uso (desde la raíz del repo): node marketing/instagram/produccion/P5/cap-p5.mjs [ficha|celular|verif|bloques|hero|caso|soporte]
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
const M = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const ROLES = { camila: "Camila", lucia: "Lucía" };
const FICHA = "/residencias/residencia-norte-demo";

const limpiar = (p) => p.evaluate(() => {
  const DEV = [/^Simular usuario$/, /Pantallas \(dev\)/, /Cerrar \(solo dev\)/, /^Cambiando/, /^\S+ — (Estudiante|Dueñ|Familiar|Admin|Staff|Super)/];
  for (const el of document.querySelectorAll("button, a, div, span")) {
    const t = (el.textContent || "").trim();
    if (t.length < 70 && el.children.length <= 3 && DEV.some((r) => r.test(t))) (el.closest("button, a") ?? el).style.display = "none";
  }
  for (const a of document.querySelectorAll('a[href^="/residencias/"]')) {
    const slug = a.getAttribute("href").split("/")[2]?.split(/[?#]/)[0] ?? "";
    if (!slug || slug.endsWith("-demo") || location.pathname.includes(slug)) continue;
    const art = a.closest("article");
    if (art) art.style.display = "none";
  }
  for (const e of document.querySelectorAll("span, div, p, strong")) {
    if (e.children.length <= 1 && /^\d{1,3}\+$/.test((e.textContent || "").trim())) e.style.visibility = "hidden";
  }
});

async function contexto(browser, rol, view) {
  const file = join(AUTH, `${rol}.json`);
  for (let intento = 0; intento < 2; intento++) {
    if (!existsSync(file)) {
      const c = await browser.newContext({ ...D, baseURL: BASE });
      const p = await c.newPage();
      await p.goto("/login");
      await p.getByRole("button", { name: /Simular usuario/ }).last().click({ timeout: 30000 });
      await p.getByRole("button", { name: new RegExp(`^${ROLES[rol]}`) }).first().click();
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
  throw new Error("No pude iniciar sesión: " + rol);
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

/** Página completa + cajas (px CSS) de títulos, secciones y botones, para armar los recortes. */
async function pagina(p, nombre) {
  await p.screenshot({ path: join(OUT, `${nombre}.png`), fullPage: true });
  const cajas = await p.evaluate(() => [...document.querySelectorAll("h1,h2,h3,section[aria-labelledby],button")]
    .map((e) => { const r = e.getBoundingClientRect(); return { tag: e.tagName, t: (e.textContent || "").trim().slice(0, 60), x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((c) => c.w > 0 && c.h > 0 && c.t));
  writeFileSync(join(OUT, `${nombre}.json`), JSON.stringify(cajas, null, 1));
  console.log("✓", nombre);
}

const JOBS = {
  ficha: ["camila", D, async (p) => { await cargar(p, FICHA); await pagina(p, "ficha-escritorio"); }],
  celular: ["camila", M, async (p) => {
    await cargar(p, FICHA);
    await p.screenshot({ path: join(OUT, "ficha-celular.png") });
    console.log("✓ ficha-celular");
  }],
  // Bloque «Residencia verificada» a ancho angosto (una columna): texto grande y legible para la diapositiva 3.
  verif: ["camila", { viewport: { width: 640, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    const bloque = p.locator("div", { has: p.locator("> p > strong", { hasText: /^Residencia verificada$/ }) }).last();
    await bloque.scrollIntoViewIfNeeded();
    await p.waitForTimeout(2500); // el sello se estampa al entrar en pantalla
    await limpiar(p);
    await p.addStyleTag({ content: "header, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    await bloque.screenshot({ path: join(OUT, "verificada.png") });
    console.log("✓ verificada");
  }],
  // Preguntas y reglas a ancho angosto en 3x, para la diapositiva 4.
  bloques: ["camila", { viewport: { width: 480, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    for (const [re, n] of [[/Preguntas que/, "preguntas"], [/Reglas de casa/, "reglas"]]) {
      const s = p.locator("section", { has: p.locator("h2", { hasText: re }) }).last();
      await s.scrollIntoViewIfNeeded();
      await p.waitForTimeout(1500);
      await s.screenshot({ path: join(OUT, `${n}.png`) });
      console.log("✓", n);
    }
  }],
  // Portada de la ficha en 3x: la lupa del sello (diapositiva 2) no se estira.
  hero: ["camila", { ...D, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.screenshot({ path: join(OUT, "hero.png") });
    console.log("✓ hero");
  }],
  // Soporte a ancho angosto en 3x (diapositiva 5). No se envía nada.
  caso: ["lucia", { viewport: { width: 600, height: 1100 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, "/students/support");
    await p.screenshot({ path: join(OUT, "soporte-angosto.png") });
    console.log("✓ soporte-angosto");
  }],
  soporte: ["lucia", D, async (p) => {
    await cargar(p, "/students/residency"); await pagina(p, "residencia-lucia");
    await cargar(p, "/students/support"); await pagina(p, "soporte-lucia");
  }],

  // ---- Reel (archivos «r-*»; no pisan las capturas del carrusel) ----

  // Origen de cada foto de la ficha: solo se usan las «stock-*» (marketing/CREDITOS_FOTOS.md).
  "r-fotos": ["camila", D, async (p) => {
    await cargar(p, FICHA);
    const srcs = await p.evaluate(() => [...document.images].map((i) => ({ alt: i.alt, src: decodeURIComponent(i.currentSrc || i.src).split("?url=").pop().split("/").pop().slice(0, 90) })));
    writeFileSync(join(OUT, "r-fotos.json"), JSON.stringify(srcs, null, 1));
    console.log("✓ r-fotos", srcs.length);
  }],
  // Portada sin el sello y el sello solo, en grande y con fondo transparente (2.1: se estampa).
  "r-sello": ["camila", { ...D, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    const caja = await p.evaluate(() => {
      const svg = [...document.querySelectorAll("svg")].find((s) => /VERIFICADA/i.test(s.textContent || "") && s.getBoundingClientRect().top < innerHeight && s.getBoundingClientRect().width > 50);
      if (!svg) return null;
      svg.id = "r-sello";
      const r = svg.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    if (!caja) throw new Error("No encontré el sello en la portada");
    writeFileSync(join(OUT, "r-sello.json"), JSON.stringify(caja));
    await p.addStyleTag({ content: "#r-sello { visibility: hidden !important; }" });
    await p.screenshot({ path: join(OUT, "r-hero-sin-sello.png") });
    await p.addStyleTag({ content: `
      html, body, body * { visibility: hidden !important; background: transparent !important; }
      #r-sello, #r-sello * { visibility: visible !important; }
      body *:has(#r-sello) { transform: none !important; filter: none !important; backdrop-filter: none !important; overflow: visible !important; opacity: 1 !important; animation: none !important; }
      #r-sello { position: fixed !important; left: 40px !important; top: 40px !important; width: 600px !important; height: 600px !important; z-index: 2147483647 !important; }` });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: join(OUT, "r-sello.png"), omitBackground: true, clip: { x: 20, y: 20, width: 640, height: 640 } });
    console.log("✓ r-sello", JSON.stringify(caja));
  }],
  // Bloque «Residencia verificada» angosto, con las cajas (px de la imagen) de las tres frases a resaltar.
  "r-verif": ["camila", { viewport: { width: 480, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    const bloque = p.locator("div", { has: p.locator("> p > strong", { hasText: /^Residencia verificada$/ }) }).last();
    await bloque.scrollIntoViewIfNeeded();
    await p.waitForTimeout(2500);
    await limpiar(p);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const cajas = await bloque.evaluate((el, frases) => {
      const base = el.getBoundingClientRect();
      const nodo = [...el.querySelectorAll("span")].map((s) => [...s.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(frases[0]))).find(Boolean);
      const out = { ancho: Math.round(base.width * 3), alto: Math.round(base.height * 3), frases: {} };
      for (const f of frases) {
        const i = nodo.textContent.indexOf(f);
        const r = document.createRange(); r.setStart(nodo, i); r.setEnd(nodo, i + f.length);
        out.frases[f] = [...r.getClientRects()].map((c) => ({ x: Math.round((c.x - base.x) * 3), y: Math.round((c.y - base.y) * 3), w: Math.round(c.width * 3), h: Math.round(c.height * 3) }));
      }
      return out;
    }, ["identidad del responsable", "la dirección", "que las fotos coincidan"]);
    await bloque.screenshot({ path: join(OUT, "r-verificada.png") });
    writeFileSync(join(OUT, "r-verificada.json"), JSON.stringify(cajas, null, 1));
    console.log("✓ r-verificada", cajas.ancho, cajas.alto);
  }],
  // Mapa «Dónde está», con la posición del pin (px de la imagen).
  "r-mapa": ["camila", { viewport: { width: 500, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const mapa = p.locator('[role="img"][aria-label^="Mapa"]').first();
    await mapa.scrollIntoViewIfNeeded();
    // La atribución de OpenStreetMap la pone el video, entera y legible (acá quedaría cortada por el acercamiento).
    await p.addStyleTag({ content: 'a[href*="openstreetmap.org/copyright"] { visibility: hidden !important; }' });
    await p.waitForTimeout(5000);
    const info = await mapa.evaluate((el) => {
      const b = el.getBoundingClientRect();
      const pin = el.querySelector("span.z-10")?.getBoundingClientRect();
      return { etiqueta: el.getAttribute("aria-label"), ancho: Math.round(b.width * 3), alto: Math.round(b.height * 3), pin: pin && { x: Math.round((pin.x + pin.width / 2 - b.x) * 3), y: Math.round((pin.y + pin.height / 2 - b.y) * 3) }, teselas: [...el.querySelectorAll("img")].every((i) => i.complete && i.naturalWidth > 0) };
    });
    await mapa.screenshot({ path: join(OUT, "r-mapa.png") });
    await mapa.locator("xpath=..").screenshot({ path: join(OUT, "r-mapa-tarjeta.png") });
    writeFileSync(join(OUT, "r-mapa.json"), JSON.stringify(info, null, 1));
    console.log("✓ r-mapa", JSON.stringify(info));
  }],
  // Visor de fotos: una foto de stock en pantalla completa.
  "r-galeria": ["camila", { viewport: { width: 1000, height: 920 }, deviceScaleFactor: 2 }, async (p) => {
    await cargar(p, FICHA);
    await p.getByRole("button", { name: /Ver las \d+ fotos/ }).first().click();
    await p.waitForTimeout(2500);
    await limpiar(p);
    await p.screenshot({ path: join(OUT, "r-galeria.png") });
    const botones = p.getByRole("button", { name: /^Ampliar foto/ });
    const lista = await botones.evaluateAll((bs) => bs.map((b) => ({ n: b.getAttribute("aria-label"), src: decodeURIComponent(b.querySelector("img")?.currentSrc || "").split("/").pop().slice(0, 90) })));
    writeFileSync(join(OUT, "r-galeria.json"), JSON.stringify(lista, null, 1));
    for (const [archivo, n] of [["stock-mesas-compartidas", "mesas"], ["stock-sala-lectura", "lectura"]]) {
      const i = lista.findIndex((x) => x.src.includes(archivo));
      if (i < 0) { console.log("✗ sin foto", archivo); continue; }
      await botones.nth(i).scrollIntoViewIfNeeded();
      await botones.nth(i).click();
      await p.waitForTimeout(2500);
      await limpiar(p);
      await p.screenshot({ path: join(OUT, `r-foto-${n}.png`) });
      await p.getByRole("button", { name: "Cerrar foto ampliada" }).click();
      await p.waitForTimeout(800);
      console.log("✓ r-foto", n);
    }
  }],
  // Tarjetas de habitación, cada una recortada antes del botón «Pedir esta habitación».
  "r-habitaciones": ["camila", { viewport: { width: 640, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const botones = p.getByRole("button", { name: /Pedir esta habitación/ });
    const n = Math.min(3, await botones.count());
    const info = [];
    for (let i = 0; i < n; i++) {
      const card = botones.nth(i).locator("xpath=ancestor::*[.//img][1]");
      await card.scrollIntoViewIfNeeded();
      await p.waitForTimeout(1200);
      const c = await card.boundingBox();
      const b = await botones.nth(i).boundingBox();
      await p.screenshot({ path: join(OUT, `r-hab-${i + 1}.png`), clip: { x: c.x, y: c.y, width: c.width, height: b.y - c.y - 8 } });
      info.push({ texto: (await card.innerText()).replace(/\n+/g, " · "), foto: await card.locator("img").first().evaluate((im) => decodeURIComponent(im.currentSrc).split("/").pop().slice(0, 90)) });
    }
    writeFileSync(join(OUT, "r-habitaciones.json"), JSON.stringify(info, null, 1));
    console.log("✓ r-habitaciones", n);
  }],
  // Reglas, y preguntas antes y después del toque.
  "r-preguntas": ["camila", { viewport: { width: 480, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const s = p.locator("section", { has: p.locator("h2", { hasText: /Preguntas que/ }) }).last();
    await s.scrollIntoViewIfNeeded();
    await p.waitForTimeout(1500);
    const botones = await s.locator("button, summary").evaluateAll((bs) => bs.map((b) => { const base = b.closest("section").getBoundingClientRect(); const r = b.getBoundingClientRect(); return { t: (b.textContent || "").trim().slice(0, 90), abierta: b.getAttribute("aria-expanded"), x: Math.round((r.x - base.x) * 3), y: Math.round((r.y - base.y) * 3), w: Math.round(r.width * 3), h: Math.round(r.height * 3) }; }));
    writeFileSync(join(OUT, "r-preguntas.json"), JSON.stringify(botones, null, 1));
    await s.screenshot({ path: join(OUT, "r-preguntas-1.png") });
    const abiertas = botones.findIndex((b) => b.abierta === "true");
    const elegida = botones.findIndex((b, i) => i !== abiertas && /\?/.test(b.t));
    await s.locator("button, summary").nth(elegida).click();
    await p.waitForTimeout(1200);
    await s.screenshot({ path: join(OUT, "r-preguntas-2.png") });
    console.log("✓ r-preguntas", botones.length, "toqué:", botones[elegida]?.t);
  }],
  // «Nosotros»: título «Cada cuánto se renueva» y su primera oración, sin la segunda.
  "r-nosotros": ["camila", { viewport: { width: 480, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, "/nosotros");
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const h2 = p.locator("h2", { hasText: "Cada cuánto se renueva" });
    const medir = () => h2.evaluate((h) => {
      const par = h.nextElementSibling;
      const t = [...par.childNodes].find((n) => n.nodeType === 3);
      const fin = t.textContent.indexOf("años.") + 5;
      const caja = (a, b) => { const r = document.createRange(); r.setStart(t, a); r.setEnd(t, b); return [...r.getClientRects()]; };
      const una = caja(0, fin), dos = caja(fin + 1, fin + 3);
      const hb = h.getBoundingClientRect(), pb = par.getBoundingClientRect();
      const abajo = Math.max(...una.map((c) => c.bottom));
      return { limpio: dos[0].top >= abajo - 2, clip: { x: pb.x, y: hb.y + scrollY, width: pb.width, height: abajo - hb.y }, segunda: dos[0].top, abajo };
    });
    let m, ancho;
    for (ancho = 480; ancho >= 340; ancho -= 4) {
      await p.setViewportSize({ width: ancho, height: 900 });
      await p.waitForTimeout(250);
      m = await medir();
      if (m.limpio) break;
    }
    if (!m.limpio) throw new Error("La segunda oración comparte renglón en todos los anchos");
    await h2.scrollIntoViewIfNeeded();
    await p.waitForTimeout(800);
    m = await medir();
    await p.screenshot({ path: join(OUT, "r-renueva.png"), fullPage: true, clip: { ...m.clip, y: m.clip.y - 6, height: m.clip.height + 8 } });
    await p.locator("h1").first().screenshot({ path: join(OUT, "r-nosotros-h1.png") });
    console.log("✓ r-renueva ancho", ancho);
  }],
  // Formulario de Soporte angosto, desde el título hasta el final del relato. Sin escribir ni enviar.
  "r-form": ["lucia", { viewport: { width: 480, height: 1100 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, "/students/support");
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    await p.evaluate(() => scrollTo(0, 0));
    const a = await p.locator("h1").first().boundingBox();
    const b = await p.locator("textarea").first().boundingBox();
    await p.screenshot({ path: join(OUT, "r-soporte-form.png"), clip: { x: 0, y: a.y - 20, width: 480, height: b.y + b.height - a.y + 40 } });
    console.log("✓ r-soporte-form");
  }],
  // Cierre de la ficha: «¿Te ves viviendo acá?» con su línea y la CTA. No se hace clic.
  "r-reserva": ["camila", { viewport: { width: 480, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, FICHA);
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const s = p.locator("section[aria-labelledby='h-cierre']").first();
    await s.scrollIntoViewIfNeeded();
    await p.waitForTimeout(1500);
    await limpiar(p);
    await s.screenshot({ path: join(OUT, "r-reserva.png") });
    console.log("✓ r-reserva", (await s.innerText()).replace(/\n+/g, " · "));
  }],
  // Soporte: tarjeta con el botón «Ir a Soporte» (el resto de la pantalla no se usa). No se envía nada.
  "r-boton": ["lucia", { viewport: { width: 340, height: 900 }, deviceScaleFactor: 3 }, async (p) => {
    await cargar(p, "/students/residency");
    await p.addStyleTag({ content: "header, nav, [class*='fixed'], [class*='sticky'] { visibility: hidden !important; }" });
    const card = p.getByRole("link", { name: "Ir a Soporte" }).locator("xpath=ancestor::*[contains(., 'Contacto y soporte') or contains(., 'CONTACTO Y SOPORTE')][1]").last();
    await card.scrollIntoViewIfNeeded();
    await p.waitForTimeout(800);
    await card.screenshot({ path: join(OUT, "r-soporte-boton.png") });
    console.log("✓ r-soporte-boton");
  }],
};

const pedidos = process.argv.slice(2);
const browser = await chromium.launch();
for (const [k, [rol, view, run]] of Object.entries(JOBS)) {
  if (pedidos.length && !pedidos.includes(k)) continue;
  try {
    const ctx = await contexto(browser, rol, view);
    const p = await ctx.newPage();
    await run(p);
    await ctx.close();
  } catch (e) { console.log("✗", k, e.message.split("\n")[0]); }
}
await browser.close();
