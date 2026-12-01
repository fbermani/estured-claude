// Capturas v5 del storyboard «Cómo funciona». Solo staging, sesiones demo de capturar.mjs. Uso: node cap-v5.mjs [trabajo...]
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = "https://estured.vercel.app";
const AUTH = process.env.CAP_AUTH_DIR ?? join(os.tmpdir(), "estured-cap-auth");
const OUT = join(HERE, "capturas");
const src = readFileSync(join(HERE, "../../../CAP/capturar.mjs"), "utf8");
const limpiarSrc = src.slice(src.indexOf("function limpiar()"), src.indexOf("async function sesion(")).trim();
const VIEW = { celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, escritorio: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } };
const SIN_PRECIO = `(() => { const re=/(USD|US\\$|ARS)\\s?[\\d.,]+|desde USD|\\/\\s?mes|^\\$\\s?\\d/;
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const ns=[]; while(w.nextNode()) ns.push(w.currentNode);
  let n=0; for (const t of ns){ if(re.test(t.textContent)&&t.parentElement&&!t.parentElement.closest('script,style')){ const sp=document.createElement('span'); sp.style.visibility='hidden'; sp.textContent=t.textContent; t.replaceWith(sp); n++; } } return n; })()`;
const SIN_FIJOS = `(() => { for (const e of document.querySelectorAll('body *')) if (getComputedStyle(e).position==='fixed') e.style.display='none'; })()`;
const DEMO_ARRIBA = `(() => { const ws=[...document.querySelectorAll('article')].filter(a=>[...a.querySelectorAll('a[href^="/residencias/"]')].some(l=>l.getAttribute('href').split('/')[2].endsWith('-demo')));
  const out=[]; for (const a of ws.reverse()) { const w=a.parentElement?.className.includes('@container/card')?a.parentElement:a; w.parentElement.prepend(w); out.push(a.querySelector('h2,h3')?.textContent); } return out; })()`;
const SOLO_DEMO = `(() => { let n=0; for (const a of document.querySelectorAll('article')) { const demo=[...a.querySelectorAll('a[href^="/residencias/"]')].some(l=>l.getAttribute('href').split('/')[2].endsWith('-demo')); const w=a.parentElement?.className.includes('@container/card')?a.parentElement:a; if(!demo) w.style.display='none'; else n++; }
  return n; })()`;
const LITE = `(() => { for (const e of document.querySelectorAll('button,a')) if (/Simular usuario|Pantallas \\(dev\\)/.test(e.textContent.trim())) e.style.display='none';
  for (const e of document.querySelectorAll('span,p,div,strong,h2,dd,dt')) { const t=(e.textContent||'').trim(); if (e.children.length===0 && (/^\\(?\\d{1,4}\\)?$/.test(t) || /residencias? encontradas?|^USD \\d+$/.test(t))) e.style.visibility='hidden'; } })()`;
const JOBS = {
  "1.2": { rol: "anon", v: "escritorio", url: "/search?vista=grilla", pre: SOLO_DEMO + ';' + SIN_PRECIO, scroll: true, nolimp: true, pre0: DEMO_ARRIBA },
  // v6 (2026-11-28): sesión de usuario activo (estudiante logueada), alta resolución, sin tapados ni difuminados.
  "1.1": { rol: "lucia", v: "escritorio", dsf: 3, run: async (p) => {
    await p.goto("/search?vista=grilla"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(500); }
    const demo = await p.evaluate(() => [...document.querySelectorAll('article a[href^="/residencias/"]')].filter((a) => a.getAttribute("href").split("/")[2].split(/[?#]/)[0].endsWith("-demo")).map((a) => a.closest("article").querySelector("h2, h3")?.textContent.trim()).filter(Boolean));
    console.log("demo", demo.length);
    await p.goto("/search?vista=mapa"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(4500);
    await p.evaluate("(" + limpiarSrc + ")()");
    const mapa = p.getByRole("group", { name: /Mapa de residencias/ });
    await mapa.scrollIntoViewIfNeeded(); await p.waitForTimeout(800);
    await p.getByRole("button", { name: "Acercar" }).click(); await p.waitForTimeout(2500);
    await p.evaluate("(" + limpiarSrc + ")()");
    const n = await p.evaluate((nombres) => { let ok = 0, fuera = 0; for (const b of document.querySelectorAll('button[aria-label*="desde USD"]')) { const nombre = b.getAttribute("aria-label").replace(/, desde USD.*$/, ""); if (!nombres.includes(nombre)) { b.style.display = "none"; fuera++; } else ok++; } return { ok, fuera }; }, demo);
    console.log("pines", JSON.stringify(n));
    await p.waitForTimeout(800);
    await mapa.screenshot({ path: join(OUT, "1.1-mapa.png") });
  } },
  "1.4": { rol: "lucia", v: "escritorio", url: "/residencias/residencia-norte-demo", full: true },
  "2.1": { rol: "lucia", v: "escritorio", run: async (p) => {
    await p.goto("/residencias/residencia-norte-demo/comunidad"); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(4500);
    await p.getByRole("button", { name: /^Doble/ }).first().click().catch(async () => { await p.getByText(/^Doble/).first().click(); });
    await p.waitForTimeout(1200);
    const cab = p.getByText(/camas? libres?/).filter({ hasText: /residentes/ }).first();
    if (await cab.isVisible().catch(() => false)) await cab.click();
    await p.waitForTimeout(1500); await p.evaluate(SIN_FIJOS); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600);
    await p.screenshot({ path: join(OUT, "2.1-doble.png"), fullPage: true });
  } },
  "3.2": { rol: "camila", v: "celular", url: "/students/dashboard", pre: SIN_FIJOS, full: true },
  "1.3": { rol: "anon", v: "escritorio", url: "/residencias/residencia-norte-demo", sello: true },
  "3.3": { rol: "lucia", v: "celular", url: "/students/dashboard", pre: SIN_FIJOS, full: true },
  "4.1": { rol: "lucia", v: "celular", url: "/students/applications/d7300000-0000-4000-8000-000000000001", pre: SIN_FIJOS, full: true },
  "4.2": { rol: "lucia", v: "celular", url: "/students/applications/c58f4b64-a00a-424c-94e2-d03845a80091", pre: SIN_FIJOS, full: true },
  "5.2": { rol: "anon", v: "celular", url: "/verify/2dd7beb0-6bd6-4538-9cdd-97da333bf352", pre: SIN_FIJOS, full: true },
};
const pedidos = process.argv.slice(2);
const browser = await chromium.launch();
for (const [k, j] of Object.entries(JOBS)) {
  if (pedidos.length && !pedidos.includes(k)) continue;
  const ctx = await browser.newContext({ ...VIEW[j.v], ...(j.dsf ? { deviceScaleFactor: j.dsf } : {}), baseURL: BASE, ...(j.rol !== "anon" ? { storageState: join(AUTH, j.rol + ".json") } : {}) });
  const p = await ctx.newPage();
  if (j.run) { await j.run(p); console.log("✓", k); await ctx.close(); continue; }
  await p.goto(j.url); await p.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(4500);
  if (j.scroll) { for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(500); } await p.evaluate(() => scrollTo(0, 0)); }
  if (j.nolimp) { await p.evaluate(j.pre0); console.log(k, "pre", await p.evaluate(j.pre)); await p.evaluate(LITE); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800); }
  else { await p.evaluate("(" + limpiarSrc + ")()"); await p.waitForTimeout(1500); await p.evaluate("(" + limpiarSrc + ")()"); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(800); }
  if (j.pre && !j.nolimp) console.log(k, "pre", await p.evaluate(j.pre));
  if (j.sello) {
    const ok = await p.evaluate(() => {
      const s = document.querySelector('[aria-label^="Verificada por EstuRed"]'); const svg = s?.querySelector("svg"); if (!svg) return false;
      const c = svg.cloneNode(true); c.setAttribute("width", "720"); c.setAttribute("height", "720"); c.setAttribute("class", "text-paper");
      c.style.color = "#fffdf8";
      const o = document.createElement("div"); o.style.cssText = "position:fixed;inset:0;z-index:99999;background:#16302a;display:flex;align-items:center;justify-content:center";
      o.appendChild(c); document.body.appendChild(o); return true;
    });
    console.log(k, "sello", ok);
  }
  await p.waitForTimeout(500);
  await p.screenshot({ path: join(OUT, `${k}.png`), fullPage: !!j.full });
  console.log("✓", k, p.url());
  await ctx.close();
}
await browser.close();
