// Portada 1080×1080 de «Verificadas». Uso (desde la raíz del repo): node marketing/instagram/produccion/HL/verificadas/storyboard/portada.mjs
import { chromium } from "playwright";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 1100 } });
await p.goto(pathToFileURL(join(HERE, "portada.html")).href);
await (await p.$("#p")).screenshot({ path: join(HERE, "..", "portada.png") });
await b.close(); console.log("portada.png");
