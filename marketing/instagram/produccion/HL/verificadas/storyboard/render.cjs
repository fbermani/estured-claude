// Render por API (la CLI falla). Uso: node render.cjs <carpeta de salida> [ids...]  (ids: 1 2 3 4 5 completa)
const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderMedia } = r("@remotion/renderer");
(async () => {
  const out = process.argv[2]; const ids = process.argv.slice(3).length ? process.argv.slice(3) : ["1", "2", "3", "4", "5", "completa"];
  const serveUrl = await bundle({ entryPoint: V + "/src/hl/verificadas-index.tsx", publicDir: V + "/public" });
  for (const id of ids) {
    const composition = await selectComposition({ serveUrl, id: `HL-verificadas-${id}`, timeoutInMilliseconds: 180000 });
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, concurrency: 4, timeoutInMilliseconds: 180000, outputLocation: `${out}/raw-${id}.mp4` });
    console.log("ok", id);
  }
})().catch((e) => { console.error(e); process.exit(1); });
