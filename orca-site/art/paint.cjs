/* node paint.cjs <out.png> <width> <height> <wide|tall|orca> [samples] : needs Playwright */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const [out, w, h, view, aa = "1", over = "{}"] = process.argv.slice(2);
(async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); p.setDefaultTimeout(0);
  await p.goto("file://" + path.join(__dirname, "sea.html")); const d = await p.evaluate(([w, h, m, v, a, o]) => paint(w, h, m, v, a, o).catch((e) => "ERR " + e), [+w, +h, view === "orca" ? 1 : 0, view, aa, JSON.parse(over)]);
  if (d.startsWith("ERR")) console.log(d.slice(0, 900)); else fs.writeFileSync(out, Buffer.from(d.split(",")[1], "base64")); await b.close(); })();
