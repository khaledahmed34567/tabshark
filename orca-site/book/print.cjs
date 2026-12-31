/* node book/print.cjs a.html a.pdf [b.html b.pdf ...] */
const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(), a = process.argv.slice(2); await Promise.all(a.filter((_, i) => i % 2 === 0).map(async (f, i) => { const p = await b.newPage(); await p.goto("file://" + f); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: a[i * 2 + 1], preferCSSPageSize: true, printBackground: true }); })); await b.close(); })();
