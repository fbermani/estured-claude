import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const [out, w, ...files] = process.argv.slice(2);
const html = files.map(f=>`<figure style="display:inline-block;margin:4px;vertical-align:top"><img src="data:image/png;base64,${readFileSync(f).toString("base64")}" style="width:${w}px;max-height:1400px;object-fit:cover;object-position:top"><figcaption style="color:#fff;font:12px sans-serif">${f.split("/").pop()}</figcaption></figure>`).join("");
const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1600,height:900}});
await p.setContent(`<body style="margin:0;background:#333">${html}</body>`); await p.waitForTimeout(800);
await p.screenshot({path:out, fullPage:true}); await b.close();
