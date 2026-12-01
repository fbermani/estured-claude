// Render por API (la CLI falla en esta máquina). Correr desde video/: cd video && node ../marketing/instagram/produccion/P10/storyboard/render-p10.cjs <salida.mp4>
const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderMedia } = r("@remotion/renderer");
(async () => {
  const serveUrl = await bundle({ entryPoint: V + "/src/reel/p10-index.tsx", publicDir: V + "/public" });
  const composition = await selectComposition({ serveUrl, id: "P10-lista-espera", timeoutInMilliseconds: 180000 });
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, concurrency: 4, timeoutInMilliseconds: 180000, outputLocation: process.argv[2] });
  console.log("ok");
})().catch((e) => { console.error(e); process.exit(1); });
