/**
 * Historias fijas de HL (Guías, Familias, Fundadoras): 14 PNG 1080×1920, 3 portadas 1080×1080 y una hoja de revisión.
 * Uso (desde la raíz del repo): python3 marketing/instagram/produccion/HL/fijas/prep.py && node marketing/instagram/produccion/HL/fijas/render.mjs
 * Salida: produccion/HL/<guias|familias|fundadoras>/NN.png y portada.png, y fijas/hoja-revision.png.
 */
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const HL = join(HERE, "..");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(HERE, "historias.html")).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.querySelectorAll(".story img")].every((i) => i.dataset.ready === "1"));
for (const el of await page.$$("section.story")) {
  const d = await el.getAttribute("data-dest"), n = String(await el.getAttribute("data-n")).padStart(2, "0");
  mkdirSync(join(HL, d), { recursive: true });
  await el.screenshot({ path: join(HL, d, n + ".png") });
  console.log(d + "/" + n + ".png");
}
const pp = await browser.newPage({ viewport: { width: 3500, height: 1200 } });
await pp.goto(pathToFileURL(join(HERE, "portadas.html")).href);
for (const d of ["guias", "familias", "fundadoras"]) {
  await (await pp.$("#" + d)).screenshot({ path: join(HL, d, "portada.png") });
  console.log(d + "/portada.png");
}
// Hoja de revisión: 14 miniaturas + 3 portadas (HTML auxiliar en fijas/_hoja.html, se sobrescribe en cada corrida)
const u = (d, f) => pathToFileURL(join(HL, d, f)).href;
const rows = [["guias", 5], ["familias", 5], ["fundadoras", 4]].map(([d, k]) =>
  `<div class="r">${Array.from({ length: k }, (_, i) => { const n = String(i + 1).padStart(2, "0"); return `<figure><img src="${u(d, n + ".png")}"><figcaption>${d} ${n}</figcaption></figure>`; }).join("")}<figure class="c"><img src="${u(d, "portada.png")}"><figcaption>${d} portada</figcaption></figure></div>`).join("");
const tmp = join(HERE, "_hoja.html");
writeFileSync(tmp, `<body style="margin:0;padding:30px;background:#e9e2d4;font:700 20px system-ui"><style>.r{display:flex;gap:20px;margin-bottom:26px;align-items:flex-start}figure{margin:0}img{width:300px;display:block;border-radius:10px}.c img{width:200px;border-radius:50%}figcaption{margin-top:6px}</style>${rows}</body>`);
const sh = await browser.newPage({ viewport: { width: 2000, height: 800 } });
await sh.goto(pathToFileURL(tmp).href);
await sh.waitForLoadState("load");
await sh.screenshot({ path: join(HERE, "hoja-revision.png"), fullPage: true });
console.log("hoja-revision.png");
await browser.close();
