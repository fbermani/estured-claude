/**
 * Plantilla de carrusel de EstuRed: exporta cada <section class="slide"> de un HTML a PNG 1080×1350.
 *
 * Uso (desde la raíz del repo):
 *   node marketing/instagram/plantillas/carrusel/render.mjs marketing/instagram/produccion/P1/diapositivas.html
 *   node … render.mjs <html> 3 5        (solo esas diapositivas)
 *   node … render.mjs <html> --hoja     (además arma hoja-revision.png con todas en miniatura)
 *
 * Salida: <carpeta del html>/export/01.png, 02.png… Lee fuentes locales: no necesita red.
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const file = args.find((a) => a.endsWith(".html"));
if (!file) throw new Error("Pasá la ruta del HTML de la pieza.");
const only = args.filter((a) => /^\d+$/.test(a)).map(Number);
const hoja = args.includes("--hoja");

const html = resolve(file);
const out = join(dirname(html), "export");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(html).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.querySelectorAll(".shot > img")].every((i) => i.dataset.ready === "1"));

const slides = await page.$$("section.slide");
for (const [i, el] of slides.entries()) {
  const n = i + 1;
  if (only.length && !only.includes(n)) continue;
  const name = String(n).padStart(2, "0") + ".png";
  await el.screenshot({ path: join(out, name) });
  console.log("export/" + name);
}

if (hoja) {
  const imgs = slides.map((_, i) => String(i + 1).padStart(2, "0") + ".png");
  const sheet = await browser.newPage({ viewport: { width: 1800, height: 800 } });
  const tmp = join(out, "_hoja.html");
  writeFileSync(tmp, `<body style="margin:0;padding:40px;background:#e9e2d4;font:700 22px system-ui;display:grid;grid-template-columns:repeat(4,405px);gap:30px 32px;width:max-content">
    ${imgs.map((src, i) => `<figure style="margin:0"><img src="${src}" style="width:405px;display:block;border-radius:10px"><figcaption style="margin-top:8px">${i + 1}</figcaption></figure>`).join("")}</body>`);
  await sheet.goto(pathToFileURL(tmp).href);
  await sheet.waitForLoadState("load");
  await sheet.screenshot({ path: join(dirname(html), "hoja-revision.png"), fullPage: true });
  rmSync(tmp);
  console.log("hoja-revision.png");
}
await browser.close();
