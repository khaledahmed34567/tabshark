import { updatesPage, mindmapsPage } from "./pages/book.mjs";
import { chapterMap } from "./content/chmap.mjs";
import { coursesPage, projectsPlus, dailyPage, cheatPage, errorsPage, comparePage } from "./pages/plus.mjs";
import fs from "node:fs/promises";
import fsn from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { page, SITE } from "./layout.mjs";
import { home } from "./pages/home.mjs";
import { stdlibPage, packagesPage } from "./pages/library.mjs";
import { learnIndex, lessonPage, contentsPage, featuresPage, integrationsPage, examplesPage, playgroundPage, bookPage, posterPage, exercisesPage, projectsPage, dbPage, interopPage } from "./pages/pages.mjs";
import { authPage } from "./pages/auth.mjs";
import { keysPage } from "./pages/keys.mjs";
import { examsIndex, examPage, LEVELS, bankFor } from "./pages/exams.mjs";
import { run as runOrca } from "../engine/orca-lang.js";
import { licensePage } from "./pages/license.mjs";
import { securityPage } from "./pages/security.mjs";
import { verifyPage } from "./pages/verify.mjs";
import { sharePage } from "./pages/share.mjs";
import { docsPage, docsIndex, docsSection, DOC_SECTIONS } from "./pages/docs.mjs";
import { assistantPage } from "./pages/assistant.mjs";
import { LESSONS, CHAPTERS, COURSE } from "./content/lessons.mjs";
import { mapPage, axisPage } from "./pages/map.mjs";
import { AXES } from "./content/map.mjs";

/* One version for every asset import. A hardcoded ?v= in a module is how the
   playground ended up loading an old editor next to a new worker: the page and
   its imports drifted apart. The build stamps them all from the bytes. */
function STAMP_ASSETS() {
  /* the stylesheet gets the same stamp as the scripts: a CSS fix that keeps an
     old ?v= is a fix nobody sees */
  const cssFile = path.join(ROOT, "site/assets/css/orca.css");
  let cssV = "73";
  try { cssV = crypto.createHash("sha256").update(fsn.readFileSync(cssFile)).digest("hex").slice(0, 8); } catch {}
  const dir = path.join(ROOT, "site/assets/js");
  const files = fsn.readdirSync(dir).filter((f) => f.endsWith(".js")).sort();
  const hash = crypto.createHash("sha256");
  for (const f of files) hash.update(fsn.readFileSync(path.join(dir, f)));
  const v = hash.digest("hex").slice(0, 8);
  let touched = 0;
  for (const f of files) {
    const p = path.join(dir, f);
    const src = fsn.readFileSync(p, "utf8");
    const next = src.replace(/(["'/]\/assets\/js\/[a-zA-Z0-9._-]+\.js)\?v=[0-9a-zA-Z]+/g, `$1?v=${v}`);
    if (next !== src) { fsn.writeFileSync(p, next); touched++; }
  }
  /* the same version on every page's <script> and <link> for those files */
  const walkHtml = (dir) => {
    for (const e of fsn.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walkHtml(p); continue; }
      if (!e.name.endsWith(".html")) continue;
      const src = fsn.readFileSync(p, "utf8");
      let next = src.replace(/(\/assets\/js\/[a-zA-Z0-9._-]+\.js)\?v=[0-9a-zA-Z]+/g, `$1?v=${v}`);
      /* a script tag with no ?v= at all would never refresh: stamp it too */
      next = next.replace(/(\/assets\/js\/[a-zA-Z0-9._-]+\.js)(")/g, `$1?v=${v}$2`);
      if (next !== src) { fsn.writeFileSync(p, next); touched++; }
    }
  };
  walkHtml(path.join(ROOT, "site"));
  /* stamp the stylesheet link on every page */
  const walkCss = (dir) => {
    for (const e of fsn.readdirSync(dir, { withFileTypes: true })) {
      const p2 = path.join(dir, e.name);
      if (e.isDirectory()) { walkCss(p2); continue; }
      if (!e.name.endsWith(".html")) continue;
      const src = fsn.readFileSync(p2, "utf8");
      const next = src.replace(/(\/assets\/css\/orca\.css)(\?v=[0-9a-zA-Z]+)?/g, `$1?v=${cssV}`);
      if (next !== src) { fsn.writeFileSync(p2, next); touched++; }
    }
  };
  walkCss(path.join(ROOT, "site"));
  return { v, touched, cssV };
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "site");
const LANGS = ["en", "ar"];

const written = [];


/* Latin words inside Arabic display headings fall back to a Latin face that is
   thinner than the Arabic display font, so they read as broken. Wrap every
   Latin run in <span class="lat"> and let the identity's Latin display font
   take it at matching weight. */
const LATRUN = /([A-Za-z][A-Za-z0-9]*(?:[ .+#\/-][A-Za-z0-9][A-Za-z0-9]*)*)/g;
function wrapLatinHeadings(html) {
  return html.replace(/<(h[1-4])([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, inner) => {
    if (/data-nolat/.test(attrs)) return m;
    const out = inner
      .split(/(<[^>]+>)/)
      .map((seg) => (seg.startsWith("<") ? seg : seg.replace(LATRUN, '<span class="lat">$1</span>')))
      .join("");
    return `<${tag}${attrs}>${out}</${tag}>`;
  });
}

async function write(rel, content) {
  const full = path.join(OUT, rel);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, rel.endsWith(".html") && rel.startsWith("ar/") ? wrapLatinHeadings(content) : content);
  written.push(rel);
}

function lessonDataScript(ids) {
  const data = {};
  for (const id of ids) {
    const l = LESSONS.find((x) => x.id === id);
    if (l) data[id] = l;
  }
  return `<script>window.ORCA_LESSONS=${JSON.stringify(data)}</script>`;
}

async function buildHome(lang) {
  const body = home(lang) + lessonDataScript(["01-hello"]);
  const html = page({
    lang,
    path: `/${lang}/`,
    title: lang === "ar" ? "أوركا — لغة برمجة سهلة في الأول، قوية من جوه" : "Orca — easy at first, powerful inside",
    desc:
      lang === "ar"
        ? "أوركا لغة برمجة جديدة من تابشارك: سطر واحد للتثبيت، تلات سطور لأول برنامج، وأنواع وتزامن ومكتبة قياسية تحتها."
        : "Orca is a new programming language by TabShark: one line to install, three lines to your first program, and types, structs, traits and a standard library underneath.",
    body,
    active: "",
  });
  await write(`${lang}/index.html`, html);
}

async function buildRoot() {
  await write(
    "index.html",
    `<!doctype html><html translate="no" lang="en"><head><meta charset="utf-8"><meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Orca — Programming Language</title>
<meta name="description" content="Orca, a programming language by TabShark. Easy at first, powerful inside.">
<link rel="canonical" href="${SITE.origin}/en/">
<link rel="alternate" hreflang="en" href="${SITE.origin}/en/">
<link rel="alternate" hreflang="ar" href="${SITE.origin}/ar/">
<link rel="alternate" hreflang="x-default" href="${SITE.origin}/en/">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<style>html,body{margin:0;height:100%;background:#FAF7F2;color:#262335;font:16px/1.6 "Azer","Khalaya","RB",sans-serif;display:grid;place-items:center}a{color:#2563EB}</style>
<link rel="stylesheet" href="/assets/css/orca.css">
<script>
  var saved = null;
  try { saved = localStorage.getItem("orca.lang"); } catch (e) {}
  var lang = saved || ((navigator.language || "en").toLowerCase().indexOf("ar") === 0 ? "ar" : "en");
  /* carry the query and the hash: a provider sign-in comes back to the bare
     domain with the ticket in them, and dropping it is how the session used to
     vanish on the way in */
  location.replace("/" + lang + "/" + location.search + location.hash);
</script>
</head><body><p>Orca — <a href="/en/">English</a> · <a href="/ar/">العربية</a></p></body></html>`
  );
}

/* Every top-level path the site links to without a language prefix has to land
   somewhere: /learn, /book, /verify and the rest. One tiny redirect page per
   path, in the visitor's language, carrying the rest of the path untouched. */
async function buildRootRoutes() {
  const top = (await fs.readdir(path.join(ROOT, "site/en"), { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((name) => name !== "assets");
  for (const name of top) {
    const page = `<!doctype html><html translate="no" lang="en"><head><meta charset="utf-8"><meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Orca</title>
<link rel="canonical" href="${SITE.origin}/en/${name}/">
<style>html,body{margin:0;height:100%;background:#FAF7F2;color:#262335;font:16px/1.6 "Azer","Khalaya","RB",sans-serif;display:grid;place-items:center}a{color:#2563EB}</style>
<script>
  var saved = null;
  try { saved = localStorage.getItem("orca.lang"); } catch (e) {}
  var lang = saved || ((navigator.language || "en").toLowerCase().indexOf("ar") === 0 ? "ar" : "en");
  var rest = location.pathname.replace(new RegExp("^/" + "${name}" + "/?"), "").replace(new RegExp("^${name}\\.html$"), "");
  location.replace("/" + lang + "/${name}/" + rest + location.search + location.hash);
</script>
</head><body><p>Orca — <a href="/en/${name}/">English</a> · <a href="/ar/${name}/">العربية</a></p></body></html>`;
    await write(`${name}/index.html`, page);
    await write(`${name}.html`, page);
  }
}

async function buildMeta() {
  const urls = [];
  for (const lang of LANGS) {
    urls.push(`/${lang}/updates/`, `/${lang}/mindmaps/`, `/${lang}/courses/`, `/${lang}/daily/`, `/${lang}/cheatsheet/`, `/${lang}/errors/`, `/${lang}/compare/`, `/${lang}/exams/`, `/${lang}/map/`, `/${lang}/`, `/${lang}/learn/`, `/${lang}/features/`, `/${lang}/integrations/`, `/${lang}/examples/`, `/${lang}/projects/`, `/${lang}/db/`, `/${lang}/interop/`, `/${lang}/account/`, `/${lang}/account/keys/`, `/${lang}/playground/`, `/${lang}/book/`, `/${lang}/stdlib/`, `/${lang}/packages/`, `/${lang}/poster/`, `/${lang}/auth/`, `/${lang}/docs/`, `/${lang}/assistant/`, `/${lang}/license/`, `/${lang}/security/`, ...DOC_SECTIONS.map((x) => `/${lang}/docs/${x.slug}/`));
    for (const l of LESSONS) urls.push(`/${lang}/learn/${l.id}/`);
  }
  await write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE.origin}/sitemap.xml\n`);
  await write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE.origin}${u}</loc></url>`).join("\n")}
</urlset>`
  );
  await write(
    "install.sh",
    `#!/bin/sh
# Orca — the installer. The toolchain is in a closed beta, so this script tells
# you where the beta stands and how to get in; it never installs something it
# cannot verify.
set -e
cat <<'MSG'
  Orca is in beta.

  The toolchain opens in waves. To join the beta:
    1. Join the TabShark Discord: ${SITE.discord}
    2. Ask for an Orca beta invite in #orca
    3. You get a build and the one-line command for your system.

  Docs and lessons (no account needed to read): ${SITE.origin}
MSG
`
  );
  await write(
    "404.html",
    `<!doctype html><html translate="no" lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="google" content="notranslate"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>مش موجودة · Orca</title><link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/orca.css"></head>
<body><header class="top"><div class="wrap"><a class="brand" href="/ar/"><img src="/assets/img/wordmark.svg" alt="Orca" width="126" height="40"></a>
<div class="hdr-tools"><a class="chip" href="/en/" hreflang="en">English</a><a class="btn sm" href="/ar/learn/">الدروس</a></div></div></header>
<section class="band" style="padding-top:40px"><div class="wrap" style="max-width:640px">
<span class="eyebrow">404</span>
<h2 style="margin:8px 0 6px">الصفحة دي مش هنا</h2>
<p style="color:var(--muted);margin:0 0 18px">يمكن اللينك قديم أو مكتوب غلط. دوّر على درس، أو ابدأ من مكان معروف.</p>
<label class="searchbox" style="display:flex;margin-bottom:18px"><input type="search" id="q" placeholder="دوّر على درس" aria-label="دوّر على درس"></label>
<div style="display:flex;gap:10px;flex-wrap:wrap">
<a class="btn" href="/ar/learn/">كل الدروس</a>
<a class="btn ghost" href="/ar/book/">الكتاب</a>
<a class="btn ghost" href="/ar/">الرئيسية</a>
<a class="btn ghost" href="/ar/playground/">جرّب في المتصفح</a>
</div></div></section>
<script>document.getElementById('q').addEventListener('keydown',function(e){if(e.key==='Enter'){location.href='/ar/learn/?q='+encodeURIComponent(this.value);}});</script>
</body></html>`
  );
}

async function buildInner(lang) {
  const P = (en, ar) => (lang === "ar" ? ar : en);
  const common = { lang };
  await write(`${lang}/learn/index.html`, page({ ...common, path: `/${lang}/learn/`, active: "learn",
    title: P("Lessons · Orca", "الدروس · أوركا"),
    desc: P("Learn Orca by running it: every lesson plays like a video and runs real code.", "اتعلم أوركا وهي بتشتغل: كل درس بيتشغّل زي الفيديو وبشغّل كود حقيقي."),
    body: learnIndex(lang) }));
  await write(`assets/data/book.${lang}.json`, JSON.stringify({ chapters: CHAPTERS, course: COURSE, lessons: LESSONS }));
  for (const c of CHAPTERS) await write(`assets/mindmap/${lang}/${c.id}.svg`, chapterMap(lang, c, LESSONS));
  await write(`${lang}/updates/index.html`, page({ ...common, path: `/${lang}/updates/`, active: "updates",
    title: P("What's new in Orca 0.2 · Orca", "الجديد في أوركا 0.2 · أوركا"),
    desc: P("What Orca 0.2 brought: lists in one line, operators for your types, text blocks, big numbers, typed JSON. Every example runs.", "اللي جابته أوركا 0.2: قوايم في سطر، وعمليات على أنواعك، ونصوص طويلة، وأرقام كبيرة، و JSON بأنواع. وكل مثال شغال."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: updatesPage(lang) }));
  await write(`${lang}/mindmaps/index.html`, page({ ...common, path: `/${lang}/mindmaps/`, active: "mindmaps",
    title: P("Mind maps · Orca", "الخرايط الذهنية · أوركا"),
    desc: P("A mind map for each of the 32 chapters of the Orca book: the lessons, and the words each one teaches.", "خريطة ذهنية لكل فصل من الـ٣٢ في كتاب أوركا: الدروس، وكلمات اللغة اللي كل درس بيشرحها."),
    scripts: ["/assets/js/mindmap.js"],
    body: mindmapsPage(lang) }));
  await write(`${lang}/read/index.html`, page({ ...common, path: `/${lang}/read/`, active: "read",
    title: P("Read the book · Orca", "اقرا الكتاب · أوركا"),
    desc: P("The whole book in the browser: chapters, lessons, exercises you can run.", "الكتاب كامل في المتصفح: فصول ودروس وتمارين بتشتغل."),
    body: `<section class="band readband"><div class="wrap readwrap">
      <aside class="readside" data-readside aria-label="${P("Contents", "الفهرس")}">
        <label class="searchbox"><input type="search" data-read-search placeholder="${P("Search the book", "دوّر في الكتاب")}" aria-label="${P("Search", "بحث")}"></label>
        <div class="readtree" data-readtree></div>
      </aside>
      <main class="readmain" data-readmain><p class="readhint">${P("Pick a lesson from the list.", "اختار درس من القايمة.")}</p></main>
    </div></section>
    <script src="/assets/js/read.js?v=57" defer></script>` }));
  await write(`${lang}/exercises/index.html`, page({ ...common, path: `/${lang}/exercises/`, active: "exercises",
    title: lang === "ar" ? "كل تمارين أوركا في مكان واحد" : "Every Orca exercise in one list",
    desc: lang === "ar" ? "كل تمارين الكتاب والمنهج في قائمة واحدة، كل تمرين بيفتح الدرس على نفس الخطوة." : "Every exercise in the book and the course, each one opening the lesson on that exact step.",
    scripts: ["/assets/js/assistant.js?v=73"],
    body: exercisesPage(lang) }));

  // one search index for the header box on every page
  await write(`assets/data/search.${lang}.json`, JSON.stringify({
    chapters: CHAPTERS.map((c) => ({ id: c.id, no: c.no, t: c.title[lang], href: `/${lang}/contents/#ch-${c.id}` })),
    lessons: LESSONS.map((l) => {
      const ch = CHAPTERS.find((c) => c.lessons.includes(l.id));
      return { id: l.id, no: l.no, t: l.title[lang], c: ch ? ch.title[lang] : "", href: `/${lang}/learn/${l.id}/` };
    }),
  }));

  await write(`${lang}/map/index.html`, page({ ...common, path: `/${lang}/map/`, active: "map",
    title: P("The language map · Orca", "خريطة اللغة · أوركا"),
    desc: P("Nine axes, nineteen chapters and every lesson on one map you can open, follow and download.", "تسع محاور وتسعتاشر فصل وكل درس على خريطة واحدة تفتحها وتتبعها وتنزّلها."),
    body: mapPage(lang, CHAPTERS, LESSONS) }));
  for (const ax of AXES) {
    await write(`${lang}/map/${ax.id}/index.html`, page({ ...common, path: `/${lang}/map/${ax.id}/`, active: "map",
      title: `${ax.title[lang]} · Orca`,
      desc: ax.short[lang],
      body: axisPage(lang, ax, CHAPTERS, LESSONS) }));
  }
  await write(`${lang}/contents/index.html`, page({ ...common, path: `/${lang}/contents/`, active: "contents",
    title: P("Contents · Orca", "الفهرس · أوركا"),
    desc: P("Every lesson, chapter and page on Orca, in one index.", "كل درس وفصل وصفحة في أوركا، في فهرس واحد."),
    body: contentsPage(lang) }));
  for (const l of LESSONS) {
    await write(`${lang}/learn/${l.id}/index.html`, page({ ...common, path: `/${lang}/learn/${l.id}/`, active: "learn",
      title: `${l.no} ${l.title[lang]} · Orca`,
      desc: l.blurb[lang],
      scripts: [`/assets/js/assistant.js?v=73`],
      body: lessonPage(lang, l) + lessonDataScript([l.id]) }));
  }
  await write(`${lang}/features/index.html`, page({ ...common, path: `/${lang}/features/`, active: "features",
    title: P("Features · Orca", "المميزات · أوركا"),
    desc: P("Types, structs, traits, generics, a standard library and tools: the language under the easy start.", "أنواع وستراكتس وtraits وجنيريكس ومكتبة قياسية وأدوات: اللغة اللي تحت البداية السهلة."),
    body: featuresPage(lang) }));
  await write(`${lang}/integrations/index.html`, page({ ...common, path: `/${lang}/integrations/`, active: "integrations",
    title: P("Integrations · Orca", "التكامل · أوركا"),
    desc: P("JavaScript and TypeScript bridges run for real; the other languages are shown as labelled simulations.", "جسور جافاسكريبت وTypeScript شغالة فعلًا؛ باقي اللغات معروضة كمحاكاة مكتوب عليها كده."),
    body: integrationsPage(lang) }));
  await write(`${lang}/examples/index.html`, page({ ...common, path: `/${lang}/examples/`, active: "examples",
    title: P("Examples · Orca", "تطبيقات · أوركا"),
    desc: P("A CLI tool, an HTTP service, a data pipeline and a browser build, in Orca.", "أداة سطر أوامر، خدمة HTTP، خط بيانات، وبناء للمتصفح، بأوركا."),
    body: examplesPage(lang) }));
  await write(`${lang}/projects/index.html`, page({ ...common, path: `/${lang}/projects/`, active: "projects",
    title: P("Projects · Orca", "مشاريع · أوركا"),
    desc: P("Nine Orca programs you can run and change: a bank, a maze, a server log, a subnet calculator and a whole library system.", "تسع برامج أوركا تشغّلها وتغيّر فيها: بنك ومتاهة وسجل سيرفر وحاسبة شبكات ونظام مكتبة كامل."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: projectsPlus(lang, projectsPage(lang)) }));
  await write(`${lang}/courses/index.html`, page({ ...common, path: `/${lang}/courses/`, active: "courses",
    title: P("Courses · Orca", "الكورسات · أوركا"),
    desc: P("Three Orca courses with a watched exam and a certificate: the language, OOP and data structures.", "تلات كورسات أوركا بامتحان مراقَب وشهادة: اللغة، والبرمجة الكائنية، وهياكل البيانات."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: coursesPage(lang) }));
  await write(`${lang}/daily/index.html`, page({ ...common, path: `/${lang}/daily/`, active: "daily",
    title: P("Problem of the day · Orca", "مسألة اليوم · أوركا"),
    desc: P("A small Orca problem every day, tested in the page.", "مسألة أوركا صغيرة كل يوم، بتتجرب في الصفحة."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: dailyPage(lang) }));
  await write(`${lang}/cheatsheet/index.html`, page({ ...common, path: `/${lang}/cheatsheet/`, active: "cheatsheet",
    title: P("Cheat sheet · Orca", "ورقة مرجعية · أوركا"),
    desc: P("Orca on one page: values, loops, functions, collections and errors, with what each one prints.", "أوركا في صفحة: القيم واللف والدوال والمجموعات والأخطاء، ومع كل حاجة اللي بتطبعه."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: cheatPage(lang) }));
  await write(`${lang}/errors/index.html`, page({ ...common, path: `/${lang}/errors/`, active: "errors",
    title: P("Errors explained · Orca", "شرح الأخطاء · أوركا"),
    desc: P("The errors a beginner meets in Orca: why each one happens, and the program put right.", "الأخطاء اللي بتقابل المبتدئ في أوركا: ليه بتحصل، والبرنامج بعد التصليح."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: errorsPage(lang) }));
  await write(`${lang}/compare/index.html`, page({ ...common, path: `/${lang}/compare/`, active: "compare",
    title: P("Orca, Python, JavaScript and Java · Orca", "أوركا وبايثون وجافاسكريبت وجافا · أوركا"),
    desc: P("The same five tasks in Orca, Python, JavaScript and Java, side by side.", "نفس الخمس مهام بأوركا وبايثون وجافاسكريبت وجافا، جنب بعض."),
    scripts: ["/assets/js/plus.js?v=73"],
    body: comparePage(lang) }));
  await write(`${lang}/interop/index.html`, page({ ...common, path: `/${lang}/interop/`, active: "interop",
    title: P("Interop · Orca", "التكامل · أوركا"),
    desc: P("Call JavaScript, TypeScript, Python, Go, Rust, C, C++, C#, Java, Ruby, PHP, Swift, Kotlin, Lua, Dart, Elixir, R, Julia, Zig and Bash from Orca.", "نادي جافاسكريبت وتايبسكريبت وبايثون وGo وRust وC وC++ وC# وJava وRuby وPHP وSwift وKotlin وLua وDart وElixir وR وJulia وZig وBash من أوركا."),
    body: interopPage(lang) }));
  await write(`${lang}/db/index.html`, page({ ...common, path: `/${lang}/db/`, active: "db",
    title: P("Database · Orca", "قاعدة بيانات · أوركا"),
    desc: P("Tables on the server for a program: insert, get, where, update, delete, with a project key.", "جداول على السيرفر للبرنامج: إضافة وقراءة وتعديل وحذف، بمفتاح مشروع."),
    body: dbPage(lang) }));
  await write(`${lang}/playground/index.html`, page({ ...common, path: `/${lang}/playground/`, active: "playground",
    title: P("Playground · Orca", "جرّبها · أوركا"),
    desc: P("Write Orca in the browser and see the real output, sandboxed with a time limit.", "اكتب أوركا في المتصفح وشوف المخرجات الحقيقية، في صندوق معزول بحد زمني."),
    body: playgroundPage(lang) }));
  await write(`${lang}/book/index.html`, page({ ...common, path: `/${lang}/book/`, active: "book",
    title: P("The book · Orca", "الكتاب · أوركا"),
    desc: P("The Orca book in Arabic and English, as a PDF and as lessons on the site.", "كتاب أوركا بالعربي والإنجليزي، PDF ودروس على الموقع."),
    body: bookPage(lang) }));
  await write(`${lang}/poster/index.html`, page({ ...common, path: `/${lang}/poster/`, active: "",
    title: P("Beta poster · Orca", "بوستر النسخة التجريبية · أوركا"),
    desc: P("The Orca beta poster, bilingual, with the Discord invite.", "بوستر أوركا التجريبي، باللغتين، مع دعوة ديسكورد."),
    body: posterPage(lang) }));
  await write(`${lang}/stdlib/index.html`, page({ ...common, path: `/${lang}/stdlib/`, active: "stdlib",
    title: P("Standard library · Orca", "المكتبة القياسية · أوركا"),
    desc: P("The Orca standard library: text, list, map, math, json, time, fs, http, test, os.", "المكتبة القياسية لأوركا: نصوص وقوائم وخرايط ورياضة وJSON ووقت وملفات وHTTP واختبارات والنظام."),
    body: stdlibPage(lang) }));
  await write(`${lang}/packages/index.html`, page({ ...common, path: `/${lang}/packages/`, active: "packages",
    title: P("Packages · Orca", "الحزم · أوركا"),
    desc: P("The formatter, the linter, the REPL and the test runner that ship with the CLI.", "المنسّق والمدقّق والـREPL ومشغّل الاختبارات اللي بييجوا مع الـCLI."),
    body: packagesPage(lang) }));
  await write(`${lang}/account/index.html`, page({ ...common, path: `/${lang}/account/`, active: "",
    title: P("Your account · Orca", "حسابك · أوركا"),
    desc: P("Your profile, your progress in the lessons and your books.", "بياناتك وتقدمك في الدروس وكتبك."),
    body: authPage(lang, { account: true }) }));
  await write(`${lang}/account/keys/index.html`, page({ ...common, path: `/${lang}/account/keys/`, active: "",
    title: P("API keys · Orca", "مفاتيح الـAPI · أوركا"),
    desc: P("Projects and keys are on the Apex dashboard.", "المشاريع والمفاتيح على داش بورد Apex."),
    body: keysPage(lang) }));
  await write(`${lang}/auth/index.html`, page({ ...common, path: `/${lang}/auth/`, active: "",
    title: P("Sign in · Orca", "تسجيل الدخول · أوركا"),
    desc: P("Sign in to Orca with your TabShark account.", "ادخل أوركا بحساب تابشارك."),
    body: authPage(lang) }));
  await write(`${lang}/exams/index.html`, page({ ...common, path: `/${lang}/exams/`, active: "exams",
    title: P("Exams · Orca", "الامتحانات · أوركا"),
    desc: P("Three levels, questions from the lessons, checked against the reference output.", "تلات مستويات، أسئلة من الدروس، بتتحقق من المخرج المرجعي."),
    body: examsIndex(lang, CHAPTERS, LESSONS, runOrca) }));
  for (const lv of LEVELS) {
    await write(`${lang}/exams/${lv.id}/index.html`, page({ ...common, path: `/${lang}/exams/${lv.id}/`, active: "exams",
      title: P(`${lv.en} exam · Orca`, `امتحان ${lv.ar} · أوركا`),
      desc: P(lv.noteEn, lv.noteAr),
      body: examPage(lang, lv, bankFor(lv, CHAPTERS, LESSONS, runOrca)), scripts: ["/assets/js/exam.js"] }));
  }
  await write(`${lang}/docs/index.html`, page({ ...common, path: `/${lang}/docs/`, active: "",
    title: P("Licences and requests · Orca", "التراخيص والطلبات · أوركا"),
    desc: P("Ask for a licence to use Orca, or ask us to build with it.", "اطلب ترخيص لاستخدام أوركا، أو اطلب تطوير."),
    body: docsIndex(lang) }));

  for (const sec of DOC_SECTIONS) {
    if (sec.slug === "licence") continue;
    await write(`${lang}/docs/${sec.slug}/index.html`, page({ ...common, path: `/${lang}/docs/${sec.slug}/`, active: "",
      title: `${sec[lang]} · Orca`,
      desc: sec[lang] + " — Orca",
      body: docsSection(lang, sec.slug) }));
  }
  await write(`${lang}/docs/licence/index.html`, page({ ...common, path: `/${lang}/docs/licence/`, active: "",
    title: P("Licence and requests · Orca", "الترخيص والطلبات · أوركا"),
    desc: P("Licence types, prices and the request form.", "أنواع الترخيص والأسعار وفورم الطلب."),
    body: docsSection(lang, "licence") }));

  await write(`${lang}/share/index.html`, page({ ...common, path: `/${lang}/share/`, active: "",
    title: P("Shared project · Orca", "مشروع مشترك · أوركا"),
    desc: P("A read-only snapshot of an Orca project shared by a link.", "صورة للقراءة فقط من مشروع أوركا اتشارك بلينك."),
    extraHead: `<meta name="robots" content="noindex,nofollow">`,
    body: sharePage(lang) }));

  await write(`${lang}/verify/index.html`, page({ ...common, path: `/${lang}/verify/`, active: "",
    title: P("Verify a certificate · Orca", "تحقّق من شهادة · أوركا"),
    desc: P("Check an Orca certificate number: who it was issued to, the course, the date and whether it is still valid.", "اتحقق من رقم شهادة أوركا: لمين، والكورس، والتاريخ، وهل لسه صالحة."),
    extraHead: `<meta name="robots" content="noindex,nofollow">`,
    body: verifyPage(lang) }));

  await write(`${lang}/security/index.html`, page({ ...common, path: `/${lang}/security/`, active: "",
    title: P("Security · Orca", "الأمان · أوركا"),
    desc: P("Report a security problem in Orca or its site. Responsible disclosure, and what we accept.", "بلّغ عن ثغرة في أوركا أو الموقع. إفصاح مسؤول، وإيه اللي بنقبله."),
    body: securityPage(lang) }));

  await write(`${lang}/license/index.html`, page({ ...common, path: `/${lang}/license/`, active: "",
    title: P("Licence · Orca", "الترخيص · أوركا"),
    desc: P("Orca is licensed under the Apache License 2.0 - the full text, the NOTICE file and what it means.", "أوركا مرخّصة تحت Apache License 2.0 — النص الكامل وملف NOTICE ومعناه بالسهل."),
    body: licensePage(lang) }));

  await write(`${lang}/assistant/index.html`, page({ ...common, path: `/${lang}/assistant/`, active: "",
    title: P("The Orca assistant · Orca", "مساعد أوركا · أوركا"),
    desc: P("Ask about the lesson you are on. A beta assistant that stays with what the lessons say.", "اسأل عن الدرس اللي إنت فيه. مساعد بيتا بيلتزم باللي الدروس بتقوله."),
    scripts: [`/assets/js/assistant.js?v=73`],
    body: assistantPage(lang) }));
}

/* Lesson content can link to the book without a filename; the PDF lives at
   /<lang>/book/download/orca-<lang>.pdf, so point the bare link there. */
for (const lang of LANGS) {
  const dir = `site/${lang}/learn`;
  if (!fsn.existsSync(dir)) continue;
  for (const d of fsn.readdirSync(dir)) {
    const f = `${dir}/${d}/index.html`;
    if (!fsn.existsSync(f)) continue;
    const src = fsn.readFileSync(f, "utf8");
    const next = src.replace(new RegExp(`href="/${lang}/book/download"`, "g"), `href="/${lang}/book/download/orca-${lang}.pdf"`);
    if (next !== src) fsn.writeFileSync(f, next);
  }
}

await Promise.all(LANGS.map(buildHome));
await Promise.all(LANGS.map(buildInner));
await buildRoot();
await buildRootRoutes();
await buildMeta();
console.log(`built ${written.length} files`);
console.log(written.sort().join("\n"));

console.log("assets stamped:", JSON.stringify(STAMP_ASSETS()));
