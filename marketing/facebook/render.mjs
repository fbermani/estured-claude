/**
 * Exporta la portada de Facebook (1640×924).
 * Uso (desde la raíz del repo): node marketing/facebook/render.mjs
 * Salida: marketing/facebook/export/portada-facebook.png
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const out = join(dir, "export");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1640, height: 924 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(dir, "portada.html")).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.querySelectorAll(".shot > img")].every((i) => i.dataset.ready === "1"));
await (await page.$("section.slide")).screenshot({ path: join(out, "portada-facebook.png") });

await browser.close();
console.log("listo");
