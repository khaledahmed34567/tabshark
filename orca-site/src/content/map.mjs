import { readFileSync } from "node:fs";

/* The exported map has to look right outside this site, so the fonts travel
   inside the file as data URIs and the wordmark is inlined. */
const FONT_DIR = new URL("../../site/fonts/", import.meta.url);
const b64 = (f) => readFileSync(new URL(f, FONT_DIR)).toString("base64");
let FONT_CSS = null;
function fontCss() {
  if (FONT_CSS) return FONT_CSS;
  const k = b64("Khalaya.woff2");
  const rr = b64("RB-Regular.woff2");
  const rb = b64("RB-Bold.woff2");
  FONT_CSS = `@font-face{font-family:"MapKhalaya";src:url(data:font/woff2;base64,${k}) format("woff2");font-weight:400 900}
@font-face{font-family:"MapRB";src:url(data:font/woff2;base64,${rr}) format("woff2");font-weight:400 500}
@font-face{font-family:"MapRB";src:url(data:font/woff2;base64,${rb}) format("woff2");font-weight:600 900}`;
  return FONT_CSS;
}
let WORDMARK = null;
function wordmark() {
  if (WORDMARK) return WORDMARK;
  const raw = readFileSync(new URL("../../site/assets/img/wordmark.svg", import.meta.url), "utf8");
  WORDMARK = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "");
  return WORDMARK;
}
const lessonWordAr = (ar, n) => {
  if (!ar) return n === 1 ? "lesson" : "lessons";
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  return n >= 3 && n <= 10 ? "دروس" : "درسًا";
};
const MAP_FONT = (lang) => (lang === "ar" ? "'MapKhalaya','MapRB',sans-serif" : "'MapRB','MapKhalaya',sans-serif");
const MAP_MONO = (lang) => (lang === "ar" ? "'MapKhalaya','MapRB',monospace" : "'MapRB',monospace");

/* The language map: nine axes, each holding chapters, each holding lessons.
   Positions are computed here at build time so the page needs no library. */

export const AXES = [
  {
    id: "basics",
    label: { en: "Basics", ar: "الأساسيات" },
    no: "01",
    title: { en: "The basics", ar: "الأساسيات" },
    short: { en: "Values, types, expressions, control flow", ar: "قيم وأنواع وتعبيرات وتحكم في المسار" },
    summary: {
      en: "Start here. A program is lines that run in order: a value, a name for it, a decision, a loop. Nothing needs a project, a manifest or a build step before the first line.",
      ar: "ابدأ من هنا. البرنامج سطور بتشتغل بالترتيب: قيمة، واسم ليها، وقرار، ولفة. مش محتاج مشروع ولا manifest ولا خطوة بناء قبل أول سطر.",
    },
    example: {
      en: `let count = 3\nconst name = "Orca"\n\nif count > 2\n    say "\${name}: \${count} items"\nelse\n    say "too few"`,
      ar: `let count = 3\nconst name = "أوركا"\n\nif count > 2\n    say "\${name}: \${count} عنصر"\nelse\n    say "قليل"`,
    },
    chapters: [1, 2, 3, 4, 5],
  },
  {
    id: "data",
    label: { en: "Data & errors", ar: "البيانات والأخطاء" },
    no: "02",
    title: { en: "Data and errors", ar: "البيانات والأخطاء" },
    short: { en: "Structs, enums, results, memory", ar: "structs وenums ونتائج وذاكرة" },
    summary: {
      en: "A struct groups named fields; an enum says a value is one of a few shapes. Errors are values too, so a failure is a type the compiler makes you handle rather than an exception that appears at run time.",
      ar: "الـstruct بيجمّع حقول باسمها، والـenum بيقول إن القيمة واحدة من أشكال محدودة. والأخطاء قيم برضه، فالفشل بيبقى نوع المترجم بيجبرك تتعامل معاه، مش استثناء يظهر وقت التشغيل.",
    },
    example: {
      en: `struct Point\n    x: Int\n    y: Int\n\nenum Shape\n    Circle(radius: Float)\n    Square(side: Float)\n\nlet p = Point(x = 1, y = 2)\nsay p.x`,
      ar: `struct Point\n    x: Int\n    y: Int\n\nenum Shape\n    Circle(radius: Float)\n    Square(side: Float)\n\nlet p = Point(x = 1, y = 2)\nsay p.x`,
    },
    chapters: [7, 8, 13],
  },
  {
    id: "functions",
    label: { en: "Functions", ar: "الدوال" },
    no: "03",
    title: { en: "Functions and objects", ar: "الدوال والكائنات" },
    short: { en: "Parameters, methods, traits, composition", ar: "باراميترز وميثودز وtraits وتكوين" },
    summary: {
      en: "A function is a name, parameters and a body; the last expression is the value, so one-line functions stay one line. Methods hang off a type with impl, and traits describe what a type can do without an inheritance tree.",
      ar: "الدالة اسم وباراميترز وجسم؛ آخر تعبير هو القيمة، فالدالة القصيرة تفضل سطر واحد. الميثودز بتتعلّق بالنوع بـimpl، والـtraits بتوصف النوع بيعمل إيه من غير شجرة وراثة.",
    },
    example: {
      en: `fn area(width: Int, height: Int) -> Int\n    width * height\n\nstruct Box\n    side: Int\n\nimpl Box\n    fn volume(self) -> Int\n        self.side * self.side * self.side\n\nsay area(3, 4)\nsay Box(side = 2).volume()`,
      ar: `fn area(width: Int, height: Int) -> Int\n    width * height\n\nstruct Box\n    side: Int\n\nimpl Box\n    fn volume(self) -> Int\n        self.side * self.side * self.side\n\nsay area(3, 4)\nsay Box(side = 2).volume()`,
    },
    chapters: [6, 18, 20],
  },
  {
    id: "collections",
    label: { en: "Collections", ar: "المجموعات" },
    no: "04",
    title: { en: "Collections", ar: "المجموعات" },
    short: { en: "Lists, maps, sets, slicing, fold", ar: "قوائم وخرايط ومجموعات وتقطيع وطي" },
    summary: {
      en: "A list keeps order, a map keeps keys, a set keeps one of each. One pipeline replaces a hand-written loop: filter, map, sorted, fold, and a slice takes a piece without copying the loop.",
      ar: "القائمة بتحافظ على الترتيب، والخريطة على المفاتيح، والمجموعة على نسخة واحدة من كل قيمة. خط واحد بيغني عن لفة مكتوبة بإيدك: filter وmap وsorted وfold، والتقطيع بياخد جزء من غير لفة.",
    },
    example: {
      en: `let scores = [55, 91, 73, 88]\nlet passed = scores\n    |> filter(|s| s >= 60)\n    |> sorted()\n\nsay passed\nsay passed[0..1]\nsay passed.fold(0, |acc, x| acc + x)`,
      ar: `let scores = [55, 91, 73, 88]\nlet passed = scores\n    |> filter(|s| s >= 60)\n    |> sorted()\n\nsay passed\nsay passed[0..1]\nsay passed.fold(0, |acc, x| acc + x)`,
    },
    chapters: [9, 21],
  },
  {
    id: "files",
    label: { en: "Files & stdlib", ar: "الملفات والمكتبة" },
    no: "05",
    title: { en: "Files and the standard library", ar: "الملفات والمكتبة القياسية" },
    short: { en: "Modules, packages, fs, json, time", ar: "وحدات وحزم وfs وjson ووقت" },
    summary: {
      en: "A file is a module and a folder of files is a package. The standard library ships with the compiler: files, JSON, time, text and math, imported by name with no dependency tree to audit.",
      ar: "الملف وحدة، ومجلد الملفات حزمة. المكتبة القياسية بتيجي مع المترجم: ملفات وJSON ووقت ونصوص ورياضيات، بتتستورد بالاسم من غير شجرة اعتماديات.",
    },
    example: {
      en: `use std.fs\nuse std.json\n\nfs.write_text("notes.txt", "first note")\nlet text = fs.read_text("notes.txt")\nsay text`,
      ar: `use std.fs\nuse std.json\n\nfs.write_text("notes.txt", "أول ملاحظة")\nlet text = fs.read_text("notes.txt")\nsay text`,
    },
    chapters: [10, 11],
  },
  {
    id: "network",
    label: { en: "Outside world", ar: "العالم بره" },
    no: "06",
    title: { en: "The outside world", ar: "العالم بره" },
    short: { en: "HTTP, C, Python, JavaScript", ar: "HTTP وC وبايثون وجافاسكريبت" },
    summary: {
      en: "Orca calls out to the code you already have: an HTTP handler in the standard library, C through the C ABI, Python and JavaScript across a small boundary. The boundary stays explicit, so what you already trust keeps working.",
      ar: "أوركا بتنادي الكود اللي عندك أصلاً: معالج HTTP في المكتبة القياسية، وC عن طريق C ABI، وبايثون وجافاسكريبت عبر حدود صغيرة. الحدود بتفضل واضحة، فاللي واثق فيه بيفضل شغال.",
    },
    example: {
      en: `extern "C" fn strlen(s: Bytes) -> Int\n\nsay strlen("hello")`,
      ar: `extern "C" fn strlen(s: Bytes) -> Int\n\nsay strlen("hello")`,
    },
    chapters: [15],
  },
  {
    id: "concurrency",
    label: { en: "Concurrency", ar: "التزامن" },
    no: "07",
    title: { en: "Concurrency", ar: "التزامن" },
    short: { en: "Tasks, channels, cancellation", ar: "مهام وقنوات وإلغاء" },
    summary: {
      en: "Start work with a task, pass values over a channel, wait for the result. Sharing mutable state between tasks is a build error, so a data race never reaches run time.",
      ar: "ابدأ شغل بـtask، ابعت قيم على قناة، استنى النتيجة. مشاركة حالة قابلة للتغيير بين المهام خطأ بناء، فتعارض البيانات مابيوصلش لوقت التشغيل.",
    },
    example: {
      en: `async fn work(n: Int) -> Int\n    n * 10\n\nasync fn main()\n    let a = spawn work(1)\n    let b = spawn work(2)\n    say (await a) + (await b)`,
      ar: `async fn work(n: Int) -> Int\n    n * 10\n\nasync fn main()\n    let a = spawn work(1)\n    let b = spawn work(2)\n    say (await a) + (await b)`,
    },
    chapters: [14],
  },
  {
    id: "tools",
    label: { en: "Tools & tests", ar: "الأدوات" },
    no: "08",
    title: { en: "Tools and tests", ar: "الأدوات والاختبارات" },
    short: { en: "Tests, formatter, linter, compiler stages", ar: "اختبارات ومنسّق ومدقّق ومراحل المترجم" },
    summary: {
      en: "Formatter, linter, test runner and language server install with the compiler and agree with each other. A test is a block of assertions; a failure names the line, not a stack.",
      ar: "المنسّق والمدقّق ومشغّل الاختبارات وخادم اللغة بيتثبتوا مع المترجم ومتفقين مع بعض. الاختبار بلوك تأكيدات، والفشل بيسمّي السطر مش stack.",
    },
    example: {
      en: `test "adding"\n    assert_eq(2 + 2, 4)\n    assert(3 > 2)\n    say "all assertions passed"`,
      ar: `test "الجمع"\n    assert_eq(2 + 2, 4)\n    assert(3 > 2)\n    say "كل التأكيدات عدّت"`,
    },
    chapters: [12, 16, 23, 24],
  },
  {
    id: "projects",
    label: { en: "Projects", ar: "المشاريع" },
    no: "09",
    title: { en: "Projects", ar: "المشاريع" },
    short: { en: "A service, a CLI, a pipeline", ar: "خدمة وأداة سطر أوامر وخط بيانات" },
    summary: {
      en: "The chapters come together in whole programs: an HTTP service with routes and JSON, a command-line tool that reads a file, a pipeline that filters and totals. Read the problem before the code.",
      ar: "الفصول بتتجمع في برامج كاملة: خدمة HTTP بمسارات وJSON، وأداة سطر أوامر بتقرا ملف، وخط بيانات بيفلتر ويجمع. افهم المشكلة قبل الكود.",
    },
    example: {
      en: `use std.fs\n\nlet args = ["notes", "add", "buy coffee"]\nif args.len() < 3\n    say "usage: notes add <text>"\nelse\n    say "added: \${args[2]}"`,
      ar: `use std.fs\n\nlet args = ["notes", "add", "اشتري قهوة"]\nif args.len() < 3\n    say "usage: notes add <text>"\nelse\n    say "added: \${args[2]}"`,
    },
    chapters: [17, 19, 22],
  },
];

/* A leaf is a chapter; its children are the lessons inside it. */
export const leavesOf = (axis, chapters, lessons) =>
  axis.chapters
    .map((no) => chapters.find((c) => c.no === no))
    .filter(Boolean)
    .map((c) => ({
      no: c.no,
      title: c.title,
      id: c.id,
      lessons: c.lessons
        .map((id) => lessons.find((l) => l.id === id))
        .filter(Boolean)
        .map((l) => ({ id: l.id, no: l.no, title: l.title })),
    }));

/* ---- the drawing ------------------------------------------------------- */

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const stripNo = (t) => String(t).replace(/^Chapter \d+ — /, "").replace(/^الفصل [^-—]+— /, "");

/* The page draws the tree with CSS (it reflows on a phone, so nothing can
   overlap). This SVG is the downloadable copy, laid out in one column. */

/* Arabic-Indic digits and counting for the Arabic map (HTML and SVG). */
const AR_D = ["\u0660","\u0661","\u0662","\u0663","\u0664","\u0665","\u0666","\u0667","\u0668","\u0669"];
const mmNum = (lang, n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => AR_D[+d]) : String(n));
function mmCount(lang, n, enOne, enMany, arOne, arTwo, arFew, arMany) {
  if (lang === "en") return `${n} ${n === 1 ? enOne : enMany}`;
  if (n === 1) return arOne;
  if (n === 2) return arTwo;
  return `${mmNum(lang, n)} ${n >= 3 && n <= 10 ? arFew : arMany}`;
}

export function mapSvg(lang, chapters, lessons) {
  const axisW = 250, leafW = 300, gap = 26, rowH = 58, top = 150;
  const W = axisW + leafW + gap * 3;
  const rows = [];
  let y = top;
  AXES.forEach((ax) => {
    const leaves = leavesOf(ax, chapters, lessons);
    rows.push({ kind: "axis", ax, leaves, y });
    y += rowH + 10;
    leaves.forEach((lf) => { rows.push({ kind: "leaf", ax, lf, y }); y += rowH; });
    y += gap;
  });
  const H = y + 40;
  const ar = lang === "ar";
  /* Arabic runs right-to-left, so the anchor is the right edge and the text
     grows leftwards; English keeps text-anchor=end. */
  const anchor = ar ? "start" : "end";
  const dir = ar ? ' direction="rtl" unicode-bidi="isolate"' : "";
  /* Numbers inside an RTL run get wrapped in LRE/PDF so "١ · ٧" does not
     come out reversed. */
  const pair = (a, b) => (ar ? `\u202A${a} · ${b}\u202C` : `${a} · ${b}`);
  const text = (x, yy, css, content, middle) =>
    `<text x="${x}" y="${yy}" text-anchor="${anchor}"${dir}${middle ? ' dominant-baseline="middle"' : ""} style="${css}">${esc(content)}</text>`;
  const parts = [];
  parts.push(`<defs><style type="text/css"><![CDATA[${fontCss()}]]></style></defs>`);
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#FAF7F2"/>`);
  /* header: the wordmark, then the blue disc from the page, then the title */
  parts.push(`<g transform="translate(20,16) scale(0.34)"><g fill="#262335">${wordmark()}</g></g>`);
  parts.push(`<circle cx="${W / 2}" cy="58" r="34" fill="#2563EB" stroke="#262335" stroke-width="3"/>`);
  parts.push(`<text x="${W / 2}" y="56" text-anchor="middle" style="font:700 17px ${MAP_FONT(lang)};fill:#FFFFFF">Orca</text>`);
  parts.push(`<text x="${W / 2}" y="74" text-anchor="middle"${dir} style="font:500 ${ar ? "10.5px" : "8.6px"} ${MAP_MONO(lang)};fill:#FFFFFF;opacity:.92">${ar ? "خريطة اللغة" : "the language map"}</text>`);
  parts.push(`<text x="${W / 2}" y="130" text-anchor="middle"${dir} style="font:700 20px ${MAP_FONT(lang)};fill:#262335">${ar ? "خريطة لغة أوركا — تسع محاور وتسعتاشر فصل" : "The Orca language map — nine axes, nineteen chapters"}</text>`);
  rows.forEach((r) => {
    if (r.kind === "axis") {
      parts.push(`<rect x="20" y="${r.y}" width="${axisW}" height="46" fill="#F59E0B" stroke="#262335" stroke-width="2.5"/>`);
      parts.push(`<rect x="${20 + axisW - 3}" y="${r.y + 6}" width="6" height="34" fill="#262335" opacity=".12"/>`);
      parts.push(text(20 + axisW - 14, r.y + 17, `font:700 17px ${MAP_FONT(lang)};fill:#262335`, r.ax.label[lang], true));
      parts.push(text(20 + axisW - 14, r.y + 34, `font:500 11px ${MAP_MONO(lang)};fill:#3F3B4E`, `${ar ? "\u202A" : ""}${mmNum(lang, r.ax.no)} · ${mmCount(lang, r.leaves.length, "chapter", "chapters", "فصل واحد", "فصلان", "فصول", "فصلًا")}${ar ? "\u202C" : ""}`, true));
      return;
    }
    const x = 20 + axisW + gap;
    parts.push(`<path d="M ${20 + axisW} ${r.y - 4} H ${x - 14} V ${r.y + 20} H ${x}" fill="none" stroke="#6B6880" stroke-width="1.5"/>`);
    parts.push(`<rect x="${x}" y="${r.y}" width="${leafW}" height="40" fill="#FFFDF8" stroke="#262335" stroke-width="1.6"/>`);
    parts.push(`<rect x="${x + leafW - 5}" y="${r.y + 1.6}" width="3.4" height="36.8" fill="#F59E0B" opacity=".55"/>`);
    parts.push(text(x + leafW - 14, r.y + 15, `font:600 14px ${MAP_FONT(lang)};fill:#262335`, stripNo(r.lf.title[lang]), true));
    parts.push(text(x + leafW - 14, r.y + 29, `font:500 10.5px ${MAP_MONO(lang)};fill:#5A5668`, `${ar ? "\u202A" : ""}${mmNum(lang, r.lf.no)} · ${mmNum(lang, r.lf.lessons.length)} ${lessonWordAr(ar, r.lf.lessons.length)}${ar ? "\u202C" : ""}`, true));
  });
  parts.push(`<text x="20" y="${H - 14}" text-anchor="start"${dir} style="font:500 11px ${MAP_MONO(lang)};fill:#5A5668">${ar ? "orca.tabshark.cv — ملحق أ في الكتاب، صفحة ٣٧١" : "orca.tabshark.cv — Appendix A of the book, page 371"}</text>`);
  return `<svg class="mm-export" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join("\n")}</svg>`;
}
