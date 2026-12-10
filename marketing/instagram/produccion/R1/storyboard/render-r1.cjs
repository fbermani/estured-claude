// Render de R1 con audio por API (la CLI falla en esta máquina). Correr desde video/: node ../marketing/instagram/produccion/R1/storyboard/render-r1.cjs <salida.mp4>
const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderMedia } = r("@remotion/renderer");
(async () => {
  const serveUrl = await bundle({ entryPoint: V + "/src/index.ts", publicDir: V + "/public" });
  const composition = await selectComposition({ serveUrl, id: "R1-pausa", timeoutInMilliseconds: 180000 });
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, concurrency: 4, timeoutInMilliseconds: 180000, outputLocation: process.argv[2] });
  console.log("ok");
})().catch((e) => { console.error(e); process.exit(1); });
