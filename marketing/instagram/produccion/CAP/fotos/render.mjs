/** Renderiza escenas a PNG. Uso: node render.mjs [--muestra] */
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ESCENAS, PALETAS, W, H } from "./escenas.mjs";
const out = fileURLToPath(new URL("./png/", import.meta.url));
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H } });
const muestra = process.argv.includes("--muestra");
for (const [pi, pal] of PALETAS.entries()) {
  if (muestra && pi > 0) break;
  for (const [name, fn] of Object.entries(ESCENAS)) {
    await p.setContent(`<html><body style="margin:0">${fn(pal)}</body></html>`);
    await p.screenshot({ path: `${out}${name}-p${pi}.png`, type: "png" });
  }
}
if (muestra) {
  const imgs = Object.keys(ESCENAS).map((n) => `<img src="data:image/png;base64,${readFileSync(out + n + "-p0.png").toString("base64")}" style="width:400px;margin:4px">`).join("");
  await p.setViewportSize({ width: 1640, height: 1000 });
  await p.goto("about:blank");
  await p.setContent(`<body style="margin:0;background:#333">${imgs}</body>`);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}_hoja.png`, fullPage: true });
}
await b.close();
