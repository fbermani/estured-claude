// Render de R2 por API (la CLI falla en esta máquina). Desde video/: node ../marketing/instagram/produccion/R2/storyboard/render-r2.cjs <salida.mp4> | stills <dir> f1 f2 ...
const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderMedia, renderStill } = r("@remotion/renderer");
(async () => {
  const serveUrl = await bundle({ entryPoint: V + "/src/index.ts", publicDir: V + "/public" });
  const composition = await selectComposition({ serveUrl, id: "R2-existe", timeoutInMilliseconds: 180000 });
  if (process.argv[2] === "stills") {
    for (const f of process.argv.slice(4)) await renderStill({ composition, serveUrl, frame: +f, output: `${process.argv[3]}/f${f}.png`, timeoutInMilliseconds: 180000 });
  } else {
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, concurrency: 4, timeoutInMilliseconds: 180000, outputLocation: process.argv[2] });
  }
  console.log("ok");
})().catch((e) => { console.error(e); process.exit(1); });
