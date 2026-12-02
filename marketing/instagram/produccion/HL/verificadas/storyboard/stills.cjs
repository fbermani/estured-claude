const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderStill } = r("@remotion/renderer");
const path = require("path");
const OUT = process.argv[2];
const FRAMES = JSON.parse(process.argv[3]);
(async () => {
  const serveUrl = await bundle({ entryPoint: V + "/src/hl/verificadas-index.tsx", publicDir: V + "/public" });
  for (const [id, frame, name] of FRAMES) {
    const composition = await selectComposition({ serveUrl, id, timeoutInMilliseconds: 180000 });
    await renderStill({ composition, serveUrl, timeoutInMilliseconds: 180000, frame, output: path.join(OUT, name + ".jpg"), imageFormat: "jpeg", jpegQuality: 88 });
    console.log("✓", name);
  }
})().catch((e) => { console.error(e); process.exit(1); });
