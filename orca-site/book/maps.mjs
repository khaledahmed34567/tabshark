/* The mind-map pages of the book, one per chapter.  node book/maps.mjs <out dir>  -> maps-{ar,en}.html (printed to PDF by print.cjs) */
import { writeFileSync } from "node:fs";
import { chapterMap, shortTitle } from "../src/content/chmap.mjs";
import { LESSONS, CHAPTERS } from "../src/content/lessons.mjs";
const S = new URL("../site/", import.meta.url).href, AR = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
const md = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/`([^`]+)`/g, "<code>$1</code>");
for (const l of ["ar", "en"]) {
  const ar = l === "ar", L = (e, a) => (ar ? a : e), first = { ar: 730, en: 753 }[l];
  const pages = CHAPTERS.map((c, i) => {
    const svg = chapterMap(l, c, LESSONS, { link: false }), h = +svg.match(/viewBox="0 0 1000 (\d+)"/)[1] * .52, take = (c.takeaways?.[l] || []).slice(0, h > 262 ? 0 : 3);
    return `<section><header><b>${ar ? "الفصل " + AR(c.no) : "Chapter " + c.no}</b><span>${md(shortTitle(c.title[l]))}</span></header><div class="m"${h > 325 ? ' style="max-width:' + (520 * 325 / h).toFixed(0) + 'pt"' : ""}>${svg}</div>${take.length ? `<ul>${take.map((t) => `<li>${md(t)}</li>`).join("")}</ul>` : ""}<footer>${first + i}</footer></section>`;
  }).join("");
  writeFileSync(process.argv[2] + `/maps-${l}.html`, `<!doctype html><html lang="${l}" dir="${ar ? "rtl" : "ltr"}"><meta charset="utf-8"><title>${L("Mind maps", "خرايط ذهنية")}</title><style>
@font-face{font-family:RB;src:url(${S}fonts/RB-Regular.woff2);font-weight:400}@font-face{font-family:RB;src:url(${S}fonts/RB-Bold.woff2);font-weight:700}@font-face{font-family:Khalaya;src:url(${S}fonts/Khalaya.woff2);unicode-range:U+0600-06FF,U+FB50-FDFF,U+FE70-FEFF}@font-face{font-family:Azer;src:url(${S}fonts/Azer-Bold.woff2);font-weight:700}@font-face{font-family:TSMono;src:url(${S}assets/fonts/tsmono-700.woff2)}
@page{size:595.276pt 419.528pt;margin:0}*{box-sizing:border-box;margin:0}body{font-family:RB;color:#262335;-webkit-print-color-adjust:exact}
section{position:relative;width:595.276pt;height:419.52pt;overflow:hidden;break-after:page;padding:16pt 36pt;display:flex;flex-direction:column;background:#fff}section:last-child{break-after:auto}
header{display:flex;gap:9pt;align-items:baseline;font-size:9pt;color:#6B6880;border-bottom:.8pt solid #E7E1D6;padding-bottom:6pt}header b{color:#2563EB}
.m{flex:1;display:flex;align-items:center;margin:0 auto;width:100%;min-height:0}.m svg{width:100%;height:auto}
ul{list-style:none;padding:8pt 13pt;background:#FAF7F2;border-radius:9pt 12pt 8pt 13pt;font-size:8.8pt;line-height:1.6;margin-bottom:8pt}li{padding-inline-start:11pt;background:linear-gradient(#F59E0B,#F59E0B) ${ar ? "right" : "left"} 5pt/5pt 2.4pt no-repeat;}code{font:700 .9em TSMono;background:#E7E1D6;border-radius:2pt;padding:0 2pt;unicode-bidi:isolate;direction:ltr}
footer{text-align:center;font-size:7pt;color:#6B6880}
.op{background:#071330;color:#fff;justify-content:center;gap:12pt;padding:40pt 48pt}.op h1{font:${ar ? "400 40pt Khalaya" : "700 38pt Azer"}}.op p{font-size:12pt;line-height:1.7;max-width:330pt;color:#dce8ff}.op img{position:absolute;inset-block:0;inset-inline-end:0;height:100%;width:52%;object-fit:cover;object-position:50% 22%;-webkit-mask-image:linear-gradient(${ar ? "to left" : "to right"},transparent,#000 60%)}.op h1,.op p{position:relative}
</style><section class="op"><img src="${process.argv[3] || ""}"><h1>${L("Mind maps", "الخرايط الذهنية")}</h1><p>${L("One map for each of the 32 chapters: the lessons are the branches, and under each branch stand the words of the language it teaches.", "خريطة لكل فصل من الـ٣٢: الدروس هي الفروع، وتحت كل فرع كلمات اللغة اللي بيشرحها.")}</p></section>${pages}</html>`);
}
