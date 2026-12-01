/**
 * Pieza CAP: capturas K01–K19 de la app para Instagram.
 * Fuente: staging (https://estured.vercel.app, base estured-dev, datos ficticios). Nunca producción.
 * Celular 390×844 en 3x; escritorio 1440×900 en 2x. Al capturar: oculta contadores de resultados y cupo, la barra demo
 * y las residencias reales (solo quedan las de `slug` *-demo).
 *
 * Uso (desde la raíz del repo):
 *   node marketing/instagram/produccion/CAP/capturar.mjs            (todas)
 *   node marketing/instagram/produccion/CAP/capturar.mjs K04 K05    (solo esas)
 * Sesiones demo: se guardan fuera del repo (CAP_AUTH_DIR o el tmp del sistema). Son tokens reales: no versionar.
 */
import { chromium } from "playwright";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const BASE = "https://estured.vercel.app";
if (new URL(BASE).hostname !== "estured.vercel.app") throw new Error("CAP solo captura staging.");
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "export");
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
mkdirSync(OUT, { recursive: true });
mkdirSync(AUTH, { recursive: true });

const NORTE = "residencia-norte-demo";
const NORTE_ID = "1c4daf03-e33f-490d-a0c9-c1e46f8bb82e";
const ROLES = { camila: "Camila", lucia: "Lucía", martin: "Martín", owner: "Ricardo" };
const VIEW = {
  celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
};

/** Limpieza que corre en la página antes de cada captura. */
function limpiar() {
  const blur = (el) => el && (el.style.filter = "blur(7px)");
  const hide = (el) => el && (el.style.visibility = "hidden");
  // Barra y botones de desarrollo: se oculta solo el control, nunca el contenedor (el popup también es fixed).
  const DEV = [/^Simular usuario$/, /Pantallas \(dev\)/, /Cerrar \(solo dev\)/, /^Cambiando/, /^\S+ — (Estudiante|Dueñ|Familiar|Admin|Staff|Super)/];
  for (const el of document.querySelectorAll("button, a, div, span")) {
    const t = (el.textContent || "").trim();
    if (t.length < 70 && el.children.length <= 3 && DEV.some((r) => r.test(t))) {
      const ctl = el.closest("button, a") ?? el;
      ctl.style.display = "none";
    }
  }
  // Residencias reales: fuera de listas y tarjetas (solo quedan las *-demo). Se oculta el ítem de la grilla para que no queden huecos.
  for (const a of document.querySelectorAll('a[href^="/residencias/"]')) {
    const slug = a.getAttribute("href").split("/")[2]?.split(/[?#]/)[0] ?? "";
    if (!slug || slug.endsWith("-demo") || location.pathname.includes(slug)) continue;
    const art = a.closest("article");
    const item = art ? (art.parentElement?.className.includes("@container/card") ? art.parentElement : art) : a;
    item.style.display = "none";
  }
  if (location.pathname.startsWith("/search") || location.pathname.endsWith("/comunidad")) {
    // Contadores sueltos (por barrio, totales, números de los marcadores del mapa).
    for (const el of document.querySelectorAll("span, div, p, strong, b, dd, dt, small")) {
      if (el.children.length === 0 && /^\(?\d{1,4}\)?$/.test((el.textContent || "").trim())) el.style.visibility = "hidden";
    }
    for (const el of document.querySelectorAll("p, span, div")) {
      if (el.children.length <= 2 && /residencias? sin ubicación/i.test(el.textContent || "") && el.textContent.length < 160) el.style.visibility = "hidden";
    }
  }
  // Insignias de avisos («99+») y número de registro de la preapertura (contador).
  for (const el of document.querySelectorAll("span, div, p, strong")) {
    if (el.children.length <= 1 && /^\d{1,3}\+$/.test((el.textContent || "").trim())) el.style.visibility = "hidden";
  }
  // Residencias de tests de integración: fuera (nombre técnico).
  for (const el of document.querySelectorAll("p, span, h2, h3, h4, a, div")) {
    if (el.children.length === 0 && /Test Integración/.test(el.textContent || "")) {
      let card = el;
      for (let i = 0; i < 6 && card.parentElement; i++) {
        card = card.parentElement;
        if (/rounded|border/.test(card.className?.toString?.() ?? "") && card.offsetHeight > 60) break;
      }
      card.style.display = "none";
    }
  }
  // Avisos propios de la cuenta demo que no aportan a la pieza.
  for (const el of document.querySelectorAll("p, div")) {
    if (el.children.length <= 3 && /^Ya tenés una reserva hasta/.test((el.textContent || "").trim())) el.style.display = "none";
  }
  // Cifras por filtro en chips («Todos 34», «Individual 8»).
  for (const el of document.querySelectorAll("button span, a span, [role=tab] span")) {
    if (el.children.length === 0 && /^\d{1,4}$/.test((el.textContent || "").trim())) el.style.visibility = "hidden";
  }
  for (const el of document.querySelectorAll("button, a")) {
    if (/^Ver \d+ residencias?$/.test((el.textContent || "").trim())) el.textContent = "Ver residencias";
  }
  // Texto: precios, contactos, contadores.
  const PRECIO = /(USD|US\$|ARS|\$\s?\d|\d[\d.,]*\s?\/\s?mes)/;
  const CONTACTO = /([\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d\s-]{8,}\d|DNI\s?\d)/;
  const CONTADOR = /^\s*\d+\s+(residencias?|resultados?|solicitudes|pedidos|personas)\b|Quedan\s+\d+\s+de\s+\d+|\b\d+\s+de\s+\d+\s+lugares/i;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const t = n.textContent || "";
    const el = n.parentElement;
    if (!el || el.closest("script, style")) continue;
    if (CONTADOR.test(t) || CONTADOR.test(el.textContent || "")) hide(el.textContent.length < 80 ? el : null) ;
    // Sin difuminado: todo es ficticio (decisión del dueño, 2026-11-26).
  }
  // Barra de cupo de fundadoras (contador visual).
  for (const el of document.querySelectorAll('[role="progressbar"], [aria-label*="lugares" i]')) hide(el);
}

async function sesion(browser, rol, vista) {
  const file = join(AUTH, `${rol}.json`);
  if (!existsSync(file)) {
    const ctx = await browser.newContext({ ...VIEW.escritorio, baseURL: BASE });
    const p = await ctx.newPage();
    await p.goto("/login");
    await p.getByRole("button", { name: /Simular usuario/ }).last().click({ timeout: 30000 });
    await p.getByRole("button", { name: new RegExp(`^${ROLES[rol]}`) }).first().click();
    await p.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60000 });
    await ctx.storageState({ path: file });
    await ctx.close();
  }
  return browser.newContext({ ...VIEW[vista], baseURL: BASE, storageState: file });
}

/**
 * Sesión de una cuenta ficticia de la preapertura (`seed-preap-*@estured.test`) sin contraseña: enlace mágico generado con la service
 * role de estured-dev, canjeado acá y escrito como cookie de @supabase/ssr. Requiere correr con --env-file=.env.local.
 */
async function sesionPreapertura(browser, email, vista) {
  if (!/^seed-preap-[a-z0-9-]+@estured\.test$/.test(email)) throw new Error("Solo cuentas seed-preap de prueba.");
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
  const cookies = (chunks.length === 1 ? [[name, value]] : chunks.map((c, i) => [`${name}.${i}`, c])).map(([n, v]) => ({
    name: n, value: v, domain: "estured.vercel.app", path: "/", httpOnly: false, secure: true, sameSite: "Lax",
  }));
  const ctx = await browser.newContext({ ...VIEW[vista], baseURL: BASE });
  await ctx.addCookies(cookies);
  return ctx;
}

async function preparar(page) {
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(4500); // apertura con el sello y animaciones
  await page.evaluate(limpiar);
  await page.waitForTimeout(400);
}

async function foto(page, nombre, { completa = false } = {}) {
  await page.evaluate(limpiar);
  await page.screenshot({ path: join(OUT, `${nombre}.png`), fullPage: completa });
  console.log("✓", nombre);
}

/** La búsqueda carga tarjetas al hacer scroll: bajar hasta el final y volver arriba para que la limpieza las vea todas. */
async function cargarTodo(page) {
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 3000); await page.waitForTimeout(500); }
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function irA(page, texto) {
  const el = typeof texto === "string" ? page.locator(texto).first() : page.getByRole("heading", { name: texto }).first();
  await el.scrollIntoViewIfNeeded({ timeout: 8000 });
  await page.evaluate(() => window.scrollBy(0, -120));
  await page.waitForTimeout(700);
}

async function primerLink(page, prefijo) {
  const href = await page.locator(`a[href^="${prefijo}"]`).first().getAttribute("href", { timeout: 15000 });
  return href;
}

/** Cada captura: código, rol (null = anónimo), vistas y pasos. */
const CAPTURAS = [
  { k: "K01", nombre: "popup", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/"); await preparar(p); await foto(p, `K01-popup-${v}`);
  } },
  { k: "K02", nombre: "busqueda", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    for (const vista of ["lista", "grilla", "mapa"]) {
      await p.goto(`/search?vista=${vista}`); await cargarTodo(p); await preparar(p);
      await foto(p, `K02-busqueda-${vista}-${v}`);
    }
  } },
  { k: "K03", nombre: "filtros", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/search"); await preparar(p);
    await p.getByRole("button", { name: /Filtros/ }).first().click().catch(() => {});
    await p.waitForTimeout(1500); await foto(p, `K03-filtros-${v}`);
  } },
  // P2: filtros con opciones elegidas (panel completo, por eso el viewport alto).
  { k: "K03P2", nombre: "filtros-elegidos", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.setViewportSize({ width: 1440, height: 2600 });
    await p.goto("/search"); await preparar(p);
    const panel = p.locator("#search-filters");
    for (const [grupo, opcion] of [["barrio", /^Palermo/], ["uni", /UBA.*Derecho|Derecho/], ["room", /^Individual/], ["services", /WiFi/i]]) {
      const label = panel.locator(`section:has(h3#g-${grupo}) label, [aria-labelledby="g-${grupo}"] label`).filter({ hasText: opcion }).first();
      await label.click({ timeout: 10000 });
      await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 20000 }).catch(() => {});
      await p.waitForTimeout(1800);
    }
    await preparar(p); await foto(p, "K03-filtros-elegidos-escritorio");
    console.log(JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("#search-filters h3, #search-filters label")].map((e) => {
      const r = e.getBoundingClientRect(); return [e.textContent.trim().slice(0, 28), Math.round(r.y * 2), !!e.querySelector("input:checked")];
    }))), p.url());
  } },
  // P2: mapa sin montos (cada pin queda como punto) y solo con residencias ficticias, con una universidad abierta.
  { k: "K02P2", nombre: "mapa-sin-montos", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.goto("/search?vista=grilla"); await cargarTodo(p); await preparar(p);
    const demo = await p.evaluate(() => [...document.querySelectorAll('article a[href^="/residencias/"]')]
      .filter((a) => a.getAttribute("href").split("/")[2].split(/[?#]/)[0].endsWith("-demo"))
      .map((a) => a.closest("article").querySelector("h2, h3")?.textContent.trim()).filter(Boolean));
    await p.goto("/search?vista=mapa"); await cargarTodo(p); await preparar(p);
    const mapa = p.getByRole("group", { name: /Mapa de residencias/ });
    await mapa.scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 200));
    await p.getByRole("button", { name: "Acercar" }).click(); await p.waitForTimeout(2500);
    await p.getByRole("button", { name: /^Universidad .*Derecho/ }).first().click({ force: true }).catch(() => console.log("sin pin de Derecho"));
    await p.waitForTimeout(2500); await p.evaluate(limpiar);
    const n = await p.evaluate((nombres) => {
      let ok = 0, fuera = 0;
      for (const b of document.querySelectorAll('button[aria-label*="desde USD"]')) {
        const nombre = b.getAttribute("aria-label").replace(/, desde USD.*$/, "");
        if (!nombres.includes(nombre)) { b.style.display = "none"; fuera++; continue; }
        b.textContent = ""; ok++;
        Object.assign(b.style, { width: "22px", height: "22px", minHeight: "0", padding: "0", borderRadius: "999px", background: "#c0521d", border: "3px solid #fffdf8" });
      }
      return { ficticias: ok, ocultas: fuera };
    }, demo);
    console.log("pines", JSON.stringify(n), "nombres demo", demo.length);
    await p.screenshot({ path: join(OUT, "K02-busqueda-mapa-sin-montos-escritorio.png") }); console.log("✓ K02 mapa sin montos");
  } },
  // P2: portada de la ficha sin la fila de precio, para mostrar entera la placa con nombre y sello.
  { k: "K04P2", nombre: "ficha-sin-precio", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    const ok = await p.evaluate(() => {
      let el = [...document.querySelectorAll("span, p, b")].find((e) => /^desde USD/.test((e.textContent || "").trim()) && e.getBoundingClientRect().top < 900);
      while (el && !/≈\s*ARS/.test(el.textContent || "")) el = el.parentElement;
      if (el) el.style.display = "none";
      return !!el;
    });
    if (!ok) throw new Error("No encontré la fila de precio.");
    await p.waitForTimeout(400); await foto(p, "K04-ficha-sin-precio-escritorio");
  } },
  { k: "K04", nombre: "ficha", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    await foto(p, `K04-ficha-${v}`);
    await foto(p, `K04-ficha-${v}-completa`, { completa: true });
  } },
  { k: "K05", nombre: "sello", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    await irA(p, '[aria-label^="Verificada por EstuRed"]'); await foto(p, `K05-sello-${v}`);
  } },
  { k: "K06", nombre: "reglas", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    await irA(p, "#convivencia"); await foto(p, `K06-reglas-${v}`);
    await irA(p, /Habitaciones y precio/); await p.evaluate(() => window.scrollBy(0, 330)); await p.waitForTimeout(500); await foto(p, `K06-tarifas-${v}`);
    await irA(p, "#preguntas"); await foto(p, `K06-preguntas-${v}`);
  } },
  { k: "K07", nombre: "comunidad", rol: "camila", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residencias/${NORTE}/comunidad`); await preparar(p); await foto(p, `K07-comunidad-${v}`);
  } },
  { k: "K08", nombre: "solicitud", rol: "lucia", vistas: ["celular", "escritorio"], run: async (p, v) => {
    // Recorre los pasos sin enviar: nunca toca «Enviar solicitud de reserva».
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    let zona = p.locator("body");
    if (v === "celular") {
      await p.getByRole("button", { name: /Elegir habitación/ }).first().click();
      zona = p.getByRole("dialog").last();
    } else {
      await irA(p, /Vivir acá/);
    }
    await p.waitForTimeout(1500); await foto(p, `K08-solicitud-1-${v}`);
    await zona.getByRole("radio").first().check({ force: true }).catch(() => zona.locator("label").first().click());
    await zona.locator('input[type="date"]').first().fill("2027-08-02").catch(() => {}); // después de la estadía vigente de la cuenta demo
    await zona.getByRole("button", { name: /^Continuar/ }).first().click();
    await p.waitForTimeout(1500); await foto(p, `K08-solicitud-2-${v}`);
    if (v === "celular") {
      await zona.evaluate((d) => d.querySelectorAll("*").forEach((n) => n.scrollHeight > n.clientHeight + 40 && (n.scrollTop = n.scrollHeight)));
      await p.waitForTimeout(600); await foto(p, `K08-solicitud-2b-${v}`);
    }
  } },
  { k: "K09", nombre: "seguimiento", rol: "lucia", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/students/applications/c58f4b64-a00a-424c-94e2-d03845a80091"); await preparar(p); await foto(p, `K09-seguimiento-${v}`);
    await foto(p, `K09-seguimiento-${v}-completa`, { completa: true });
  } },
  { k: "K10", nombre: "comprobante", rol: "camila", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/students/receipts/1af3fe02-1c1e-46fe-aaea-7dc9a925cd56"); await preparar(p); await foto(p, `K10-comprobante-${v}`);
    await foto(p, `K10-comprobante-${v}-completa`, { completa: true });
  } },
  { k: "K11", nombre: "familiar", rol: "lucia", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/students/family-proposals"); await preparar(p); await foto(p, `K11-propuesta-familiar-${v}`);
    await foto(p, `K11-propuesta-familiar-${v}-completa`, { completa: true });
  } },
  { k: "K11", nombre: "panel-familiar", rol: "martin", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/students/dashboard"); await preparar(p); await foto(p, `K11-panel-familiar-${v}`);
    await foto(p, `K11-panel-familiar-${v}-completa`, { completa: true });
  } },
  { k: "K12", nombre: "perfil-preapertura", preapertura: "seed-preap-joaquin@estured.test", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/preregistro/perfil"); await preparar(p); await foto(p, `K12-perfil-preapertura-${v}`);
    await foto(p, `K12-perfil-preapertura-${v}-completa`, { completa: true });
    await p.goto("/mi-lugar"); await preparar(p); await foto(p, `K12-mi-lugar-${v}`);
    await foto(p, `K12-mi-lugar-${v}-completa`, { completa: true });
  } },
  { k: "K13", nombre: "guias", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/guias"); await preparar(p); await foto(p, `K13-guias-${v}`);
  } },
  { k: "K14", nombre: "panel", rol: "owner", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residence/${NORTE_ID}`); await preparar(p); await foto(p, `K14-panel-${v}`);
  } },
  { k: "K15", nombre: "solicitudes", rol: "owner", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residence/${NORTE_ID}/applications`); await preparar(p); await foto(p, `K15-solicitudes-${v}`);
  } },
  { k: "K16", nombre: "disponibilidad", rol: "owner", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residence/${NORTE_ID}/availability`); await preparar(p); await foto(p, `K16-disponibilidad-${v}`);
  } },
  { k: "K17", nombre: "lista-espera", rol: "owner", vistas: ["celular", "escritorio"], run: async (p, v) => {
    // Río de la Plata: tiene la lista de espera demo.
    await p.goto("/residence/6f3cfe08-b2e6-4e6b-b59d-2a8efe61b9de/waitlist"); await preparar(p); await foto(p, `K17-lista-espera-${v}`);
  } },
  { k: "K18", nombre: "compartir", rol: "owner", vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto(`/residence/${NORTE_ID}/share`); await preparar(p); await foto(p, `K18-compartir-${v}`);
  } },
  { k: "K19", nombre: "fundadoras", rol: null, vistas: ["celular", "escritorio"], run: async (p, v) => {
    await p.goto("/fundadoras"); await preparar(p); await foto(p, `K19-fundadoras-${v}`);
  } },
  // P3: mensaje para compartir sin montos ni condiciones y con el dominio público. No toca «Guardar».
  { k: "K18P3", nombre: "compartir-sin-montos", rol: "owner", vistas: ["escritorio"], run: async (p) => {
    await p.goto(`/residence/${NORTE_ID}/share`); await preparar(p);
    const caja = p.locator("textarea").first();
    const texto = await caja.inputValue();
    const sinMontos = texto.split("\n").filter((l) => !/\{PRICE_FROM|\{STAY_CONDITIONS\}/.test(l)).join("\n");
    if (sinMontos === texto) throw new Error("El mensaje no tenía las líneas esperadas.");
    await caja.fill(sinMontos); await p.waitForTimeout(1200); await p.evaluate(limpiar);
    const n = await p.evaluate(() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n = 0;
      while (w.nextNode()) if (w.currentNode.textContent.includes("estured.vercel.app")) {
        w.currentNode.textContent = w.currentNode.textContent.replaceAll("estured.vercel.app", "estured.com"); n++;
      }
      return n;
    });
    if (!n) throw new Error("No encontré el link.");
    await p.screenshot({ path: join(OUT, "K18-compartir-sin-montos-escritorio.png") }); console.log("✓ K18 sin montos");
  } },
  // P3: solicitud con contacto establecido, sin el aviso de visibilidad (DR67 k) y con origen de las banderas pedidas.
  { k: "K15P3", nombre: "solicitud-positiva", rol: "owner", vistas: ["escritorio"], run: async (p) => {
    await p.goto(`/residence/${NORTE_ID}/applications`); await preparar(p);
    await p.getByText("Contacto establecido").first().click();
    await p.getByRole("heading", { name: /Solicitud de Camila/ }).waitFor({ timeout: 20000 });
    await preparar(p);
    const r = await p.evaluate(() => {
      let aviso = 0, origen = 0;
      for (const el of document.querySelectorAll("p, div")) {
        if (el.children.length <= 2 && /^El estudiante eligió no compartir/.test(el.textContent.replace(/^visibility_off/, "").trim())) { el.style.display = "none"; aviso++; }
      }
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) if (w.currentNode.textContent.trim() === "Santiago, Chile") { w.currentNode.textContent = "Lima, Perú"; origen++; }
      return { aviso, origen };
    });
    if (!r.aviso || !r.origen) throw new Error("Faltó ocultar el aviso o cambiar el origen: " + JSON.stringify(r));
    await foto(p, "K15-solicitud-positiva-escritorio");
  } },
  // P3: lista de espera solo con estados positivos. Viewport angosto para que el texto se lea en el carrusel.
  { k: "K17P3", nombre: "lista-positiva", rol: "owner", vistas: ["escritorio"], run: async (p) => {
    await p.setViewportSize({ width: 1440, height: 1200 });
    await p.goto("/residence/6f3cfe08-b2e6-4e6b-b59d-2a8efe61b9de/waitlist"); await preparar(p);
    const r = await p.evaluate(() => {
      let ocultas = 0, visibles = 0;
      for (const tr of document.querySelectorAll("tbody tr")) {
        if (/Chequeo de 90|Este mes|Vencid|Sin respuesta/i.test(tr.textContent)) { tr.style.display = "none"; ocultas++; } else visibles++;
      }
      // Menos columnas: sin «Ingreso», «En lista» ni «Sacar», para que el texto se lea en el carrusel.
      const tabla = document.querySelector("table");
      const cols = [...tabla.querySelectorAll("thead th")].map((th, i) => (/^(Ingreso|En lista)/i.test(th.textContent.trim()) ? i : -1)).filter((i) => i >= 0);
      for (const tr of tabla.querySelectorAll("tr")) for (const i of cols) if (tr.children[i]) tr.children[i].style.display = "none";
      for (const b of tabla.querySelectorAll("button")) if (b.textContent.trim() === "Sacar") b.style.display = "none";
      tabla.style.width = "600px"; tabla.style.minWidth = "0";
      return { ocultas, visibles, columnas: cols.length };
    });
    if (r.visibles < 3) throw new Error("Quedan pocas filas: " + JSON.stringify(r));
    console.log(JSON.stringify(r));
    await foto(p, "K17-lista-positiva-escritorio");
    console.log(JSON.stringify(await p.evaluate(() => {
      const caja = (el) => { const b = el.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 2)); };
      return { tabla: caja(document.querySelector("table")), filas: [...document.querySelectorAll("tbody tr")].filter((tr) => tr.offsetHeight).slice(0, 8).map((tr) => ({ fila: caja(tr), avisar: [...tr.querySelectorAll("button")].filter((b) => b.textContent.trim() === "Avisar").map(caja)[0] ?? null })) };
    })));
  } },
  // P3: preguntas frecuentes con la columna angosta, para que las tarjetas entren enteras en la lupa.
  { k: "K06P3", nombre: "preguntas-angostas", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.goto(`/residencias/${NORTE}`); await preparar(p);
    const ok = await p.evaluate(() => { const s = document.querySelector("#preguntas"); if (s) s.style.maxWidth = "470px"; return !!s; });
    if (!ok) throw new Error("No encontré las preguntas.");
    await irA(p, "#preguntas");
    await p.getByText("¿Qué es una Residencia Verificada?").first().click(); await p.mouse.move(5, 500); // la cierra: entran las preguntas
    await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(900);
    await foto(p, "K06-preguntas-angostas-escritorio");
    console.log(JSON.stringify(await p.evaluate(() => { const b = document.querySelector("#preguntas").getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((n) => Math.round(n * 2)); })));
  } },
  // P3: popup de fundadoras como se ve en producción (15 lugares). Staging muestra un cupo de prueba.
  { k: "K19P3", nombre: "fundadoras-15", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.setViewportSize({ width: 1440, height: 1100 });
    await p.goto("/fundadoras"); await preparar(p);
    const r = await p.evaluate(() => {
      const barra = document.querySelector('[aria-label^="Lugares de fundadora"]');
      let linea = 0;
      for (const el of document.querySelectorAll("span, p, em, strong, h1, h2")) {
        if (el.textContent.trim() === "Sin costo para tu residencia." && el.getClientRects().length) { el.style.display = "none"; linea++; }
      }
      for (const el of document.querySelectorAll("a, button")) if (/Volver al inicio$/.test(el.textContent.trim())) el.style.visibility = "hidden";
      if (barra) {
        const caja = barra.parentElement;
        const t = document.createElement("p"); t.className = "font-bold text-white"; t.textContent = "15 lugares de fundadora";
        caja.replaceWith(t);
      }
      return { barra: !!barra, linea };
    });
    if (!r.barra || !r.linea) throw new Error("No encontré el medidor o la línea: " + JSON.stringify(r));
    await foto(p, "K19-fundadoras-15-escritorio");
  } },
  // P3: imagen que muestra el link de la ficha al compartirlo. Trae un monto arriba a la derecha: la pieza lo recorta.
  { k: "K18V", nombre: "vista-previa-link", rol: null, vistas: ["escritorio"], run: async (p) => {
    await p.goto(`/residencias/${NORTE}`);
    const meta = (n) => p.locator(`meta[property="og:${n}"]`).getAttribute("content");
    const img = new URL(await meta("image")); // se pide a staging: el meta apunta al dominio del despliegue
    const r = await p.request.get(img.pathname + img.search);
    if (!r.ok() || r.headers()["content-type"] !== "image/jpeg") throw new Error(`Vista previa: ${r.status()}`);
    writeFileSync(join(OUT, "K18-vista-previa-link.jpg"), await r.body()); console.log("✓ K18 vista previa");
    console.log(JSON.stringify({ titulo: await meta("title"), descripcion: await meta("description") }));
  } },
];

const pedidas = process.argv.slice(2).map((s) => s.toUpperCase());
const browser = await chromium.launch();
const fallos = [];
for (const c of CAPTURAS) {
  if (pedidas.length && !pedidas.includes(c.k)) continue;
  for (const v of c.vistas) {
    const ctx = c.preapertura
      ? await sesionPreapertura(browser, c.preapertura, v)
      : c.rol ? await sesion(browser, c.rol, v) : await browser.newContext({ ...VIEW[v], baseURL: BASE });
    const page = await ctx.newPage();
    try {
      await c.run(page, v);
    } catch (e) {
      fallos.push(`${c.k} ${v}: ${e.message.split("\n")[0]}`);
      await page.screenshot({ path: join(OUT, `_fallo-${c.k}-${v}.png`) }).catch(() => {});
    }
    await ctx.close();
  }
}
await browser.close();
if (fallos.length) console.log("\nFallos:\n" + fallos.join("\n"));
