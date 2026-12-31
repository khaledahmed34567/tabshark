import { AXES, leavesOf, mapSvg } from "../content/map.mjs";

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

/* Arabic-Indic digits and Arabic counting for the Arabic page. */
const AR_D = ["\u0660","\u0661","\u0662","\u0663","\u0664","\u0665","\u0666","\u0667","\u0668","\u0669"];
const num = (lang, n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => AR_D[+d]) : String(n));
function countWord(lang, n, enOne, enMany, arOne, arTwo, arFew, arMany) {
  if (lang === "en") return n === 1 ? enOne : enMany;
  if (n === 1) return arOne;
  if (n === 2) return arTwo;
  if (n >= 3 && n <= 10) return arFew;
  return arMany;
}
function chapterCount(lang, n) {
  if (lang === "en") return `${n} ${n === 1 ? "chapter" : "chapters"}`;
  if (n === 1) return "فصل واحد";
  if (n === 2) return "فصلان";
  return `${num(lang, n)} ${n >= 3 && n <= 10 ? "فصول" : "فصلًا"}`;
}
function lessonWord(lang, n) {
  if (lang === "en") return n === 1 ? "lesson" : "lessons";
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  return n >= 3 && n <= 10 ? "دروس" : "درسًا";
}
function lessonCount(lang, n) {
  if (lang === "en") return `${n} ${n === 1 ? "lesson" : "lessons"}`;
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  return `${num(lang, n)} ${n >= 3 && n <= 10 ? "دروس" : "درسًا"}`;
}

/* The SVG carries classes; the export needs the same rules inline. */
const EXPORT_CSS = `
.mm{background:#FAF7F2}
.mm-link{stroke:#262335;stroke-width:2;fill:none}
.mm-link-2{stroke-width:1.5;stroke-dasharray:4 4}
.mm-root-c{fill:#2563EB;stroke:#262335;stroke-width:3}
.mm-root-t{fill:#FFFFFF;font:700 34px "Azer","Helvetica Neue",Arial,sans-serif;text-anchor:middle}
.mm-root-s{fill:#FFFFFF;font:500 14px TSMono,Consolas,monospace;text-anchor:middle;opacity:.9}
.mm-axis-box{fill:#FFFFFF;stroke:#262335;stroke-width:2.5}
.mm-axis-t{fill:#262335;font:700 16px "Khalaya","Azer",Arial,sans-serif}
.mm-axis-n{fill:#6B6880;font:500 10.5px TSMono,Consolas,monospace}
.mm-leaf-box{fill:#FFFDF8;stroke:#262335;stroke-width:1.6}
.mm-leaf-t{fill:#262335;font:600 12.5px "Khalaya","Azer",Arial,sans-serif}
.mm-leaf-n{fill:#6B6880;font:500 9.5px TSMono,Consolas,monospace}
.mm-axis[data-open="false"] .mm-leaf{display:none}
.mm-axis[data-open="true"] .mm-axis-box{fill:#F59E0B}
`;

export function mapPage(lang, chapters, lessons) {
  const svgExport = mapSvg(lang, chapters, lessons);
  const tree = AXES.map((ax) => {
    const leaves = leavesOf(ax, chapters, lessons);
    const items = leaves
      .map((lf) => `<li class="mm-leaf"><a href="/${lang}/map/${ax.id}/#ch${lf.no}">
          <span class="mm-leaf-t">${String(lf.title[lang]).replace(/^Chapter \d+ — /, "").replace(/^الفصل [^-—]+— /, "")}</span>
          <span class="mm-leaf-n"><bdi dir="ltr">${num(lang, lf.no)} · ${num(lang, lf.lessons.length)}</bdi> ${lessonWord(lang, lf.lessons.length)}</span>
        </a></li>`)
      .join("");
    return `<li class="mm-axis" data-axis="${ax.id}">
      <button class="mm-ax" type="button" aria-expanded="false">
        <span class="mm-ax-no">${num(lang, ax.no)}</span>
        <span class="mm-ax-t">${ax.title[lang]}</span>
        <span class="mm-ax-n">${chapterCount(lang, leaves.length)}</span>
      </button>
      <ul class="mm-leaves">${items}</ul>
    </li>`;
  }).join("");

  return `<section class="band" style="padding-bottom:10px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "The map", "الخريطة")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "The whole language on one page.", "اللغة كلها في صفحة واحدة.")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "Nine axes, nineteen chapters, every lesson. Open an axis to see its chapters, open a chapter for the short explanation with an example and the links to its lessons.",
      "تسع محاور، وتسعتاشر فصل، وكل الدروس. افتح محور تشوف فصوله، وافتح فصل تقرا الشرح المختصر مع مثال ولينكات الدروس."
    )}</p>
    <div class="mmbar">
      <button class="btn sm" type="button" data-mm-all>${L(lang, "Open all", "افتح الكل")}</button>
      <button class="btn ghost sm" type="button" data-mm-none>${L(lang, "Close all", "اقفل الكل")}</button>
      <button class="btn ghost sm" type="button" data-mm-svg>${L(lang, "Download SVG", "نزّل SVG")}</button>
      <button class="btn ghost sm" type="button" data-mm-png>${L(lang, "Download PNG", "نزّل PNG")}</button>
    </div>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap">
    <div class="mmtree" data-mmtree>
      <div class="mm-root"><b>Orca</b><small>${L(lang, "language map", "خريطة اللغة")}</small></div>
      <ul class="mm-axes">${tree}</ul>
    </div>
    <div class="mm-export-wrap" data-mm-export hidden>${svgExport}</div>
    <p class="mmhint">${L(lang, "The download is the same map as one file you can print or share.", "الملف اللي بيتنزّل هو نفس الخريطة في ملف واحد تقدر تطبعه أو تشاركه.")}</p>
    <p class="mmhint">${L(lang,
      'The same map is Appendix A of the book, on page 371 of the Arabic edition. <a href="/en/book/#ar">Open the book</a>.',
      'نفس الخريطة موجودة كملحق أ في الكتاب، صفحة ٣٧١ في النسخة العربية. <a href="/ar/book/#ar">افتح الكتاب</a>.'
    )}</p>
  </div>
</section>
<script>
(function(){
  var tree = document.querySelector("[data-mmtree]");
  if (!tree) return;
  function setOpen(li, open){
    li.classList.toggle("is-open", open);
    var b = li.querySelector(".mm-ax");
    if (b) b.setAttribute("aria-expanded", open ? "true" : "false");
  }
  tree.querySelectorAll(".mm-axis").forEach(function(li){
    var b = li.querySelector(".mm-ax");
    b.addEventListener("click", function(){ setOpen(li, !li.classList.contains("is-open")); });
  });
  function all(open){ tree.querySelectorAll(".mm-axis").forEach(function(li){ setOpen(li, open); }); }
  document.querySelectorAll("[data-mm-all]").forEach(function(b){ b.addEventListener("click", function(){ all(true); }); });
  document.querySelectorAll("[data-mm-none]").forEach(function(b){ b.addEventListener("click", function(){ all(false); }); });

  var exportSvg = document.querySelector("[data-mm-export] svg");
  function save(blob, name){
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }
  document.querySelectorAll("[data-mm-svg]").forEach(function(b){
    b.addEventListener("click", function(){
      save(new Blob([new XMLSerializer().serializeToString(exportSvg)], { type: "image/svg+xml" }), "orca-map.svg");
    });
  });
  document.querySelectorAll("[data-mm-png]").forEach(function(b){
    b.addEventListener("click", function(){
      var data = new XMLSerializer().serializeToString(exportSvg);
      var img = new Image();
      img.onload = function(){
        var vb = exportSvg.viewBox.baseVal;
        var scale = 2;
        var c = document.createElement("canvas");
        c.width = Math.round(vb.width * scale); c.height = Math.round(vb.height * scale);
        var ctx = c.getContext("2d");
        ctx.fillStyle = "#FAF7F2"; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function(blob){ save(blob, "orca-map.png"); }, "image/png");
      };
      img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(data)));
    });
  });
})();
</script>`;
}

export function axisPage(lang, axis, chapters, lessons) {
  const leaves = leavesOf(axis, chapters, lessons);
  const cards = leaves
    .map((lf) => {
      const title = String(lf.title[lang]).replace(/^Chapter \d+ — /, "").replace(/^الفصل [^-—]+— /, "");
      const items = lf.lessons
        .map((l) => `<li><a href="/${lang}/learn/${l.id}/"><b>${lang === "ar" ? String(l.no).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : l.no}</b> ${l.title[lang]}</a></li>`)
        .join("");
      return `<article class="card" id="ch${lf.no}">
        <h3 style="font-size:18px;margin-bottom:8px">${L(lang, "Chapter", "الفصل")} ${lang === "ar" ? String(lf.no).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : lf.no} · ${title}</h3>
        <ul class="mmlist">${items}</ul>
      </article>`;
    })
    .join("");

  const idx = AXES.findIndex((a) => a.id === axis.id);
  const prev = AXES[(idx - 1 + AXES.length) % AXES.length];
  const next = AXES[(idx + 1) % AXES.length];

  return `<section class="band" style="padding-bottom:12px">
  <div class="wrap">
    <p class="crumbs"><a href="/${lang}/map/">${L(lang, "The map", "الخريطة")}</a> · ${axis.no}</p>
    <span class="eyebrow">${axis.no} · ${L(lang, "axis", "محور")}</span>
    <h1 style="font-size:clamp(30px,4vw,50px)">${axis.title[lang]}</h1>
    <p class="lead" style="max-width:62ch;color:var(--ink-2)">${axis.summary[lang]}</p>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap">
    <div class="win" style="max-width:720px">
      <div class="win-bar"><i></i><i></i><i></i><b>${axis.id}.orca</b></div>
      <pre class="allow-select">${axis.example[lang].replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>
    </div>
    <p style="margin-top:14px"><a class="btn sm" href="/${lang}/playground/">${L(lang, "Run it in the playground", "شغّلها في الـplayground")}</a></p>
  </div>
</section>
<section class="band paper">
  <div class="wrap">
    <h2 style="font-size:clamp(22px,3vw,30px);margin-bottom:14px">${L(lang, "Where it is explained", "فين الشرح")}</h2>
    <div class="grid g2">${cards}</div>
  </div>
</section>
<section class="band">
  <div class="wrap mmnav">
    <a class="btn ghost sm" href="/${lang}/map/${prev.id}/">${L(lang, "Previous axis", "المحور السابق")}: ${prev.title[lang]}</a>
    <a class="btn sm" href="/${lang}/map/${next.id}/">${L(lang, "Next axis", "المحور التالي")}: ${next.title[lang]}</a>
  </div>
</section>`;
}
