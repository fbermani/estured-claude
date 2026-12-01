const V = "/Users/fabriciobermani/Desktop/EstuRed Claude/video";
const { createRequire } = require("module"); const r = createRequire(V + "/package.json");
const { bundle } = r("@remotion/bundler"); const { selectComposition, renderMedia } = r("@remotion/renderer");
const path = require("path");
const OUT = process.argv[2]; const IDS = process.argv.slice(3);
(async () => {
  const serveUrl = await bundle({ entryPoint: V + "/src/index.ts", publicDir: V + "/public" });
  for (const id of IDS) {
    const composition = await selectComposition({ serveUrl, id: "HL-" + id });
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, concurrency: 4, outputLocation: path.join(OUT, "r-" + id + ".mp4") });
    console.log("ok", id);
  }
})().catch((e) => { console.error(e); process.exit(1); });
