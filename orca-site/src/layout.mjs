// Layout: the one shell every page shares (head, header, footer, script tags).
// Bilingual: every page is built twice, once per language, with its own dir/lang.

export const SITE = {
  domain: "orca.tabshark.cv",
  origin: "https://orca.tabshark.cv",
  tabshark: "https://tabshark.cv/",
  discord: "https://discord.gg/HuGbfFJ6km",
  api: "https://api.tabshark.cv",
  version: "0.2",
};

const ICONS = {
  arrow: '<svg class="arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5l9 7-9 7zM17 5h2v14h-2z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 5l-9 7 9 7zM5 5h2v14H5z"/></svg>',
  restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>',
  run: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.6-3.4 4.3-5 7.5-5s5.9 1.6 7.5 5"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/></svg>',
};

/* The header holds the reading order. What belongs to one step sits in a menu under it, so the bar stays one line. */
export const NAV = {
  en: [
    ["/en/learn/", "Learn", "learn"],
    ["/en/courses/", "Courses", "courses"],
    ["/en/exercises/", "Exercises", "exercises"],
    ["/en/exams/", "Exams", "exams"],
    ["/en/projects/", "Projects", "projects"],
    ["/en/playground/", "Playground", "playground"],
    ["/en/contents/", "Reference", "contents"],
  ],
  ar: [
    ["/ar/learn/", "اتعلم", "learn"],
    ["/ar/courses/", "الكورسات", "courses"],
    ["/ar/exercises/", "التمارين", "exercises"],
    ["/ar/exams/", "الامتحانات", "exams"],
    ["/ar/projects/", "المشاريع", "projects"],
    ["/ar/playground/", "جرّبها", "playground"],
    ["/ar/contents/", "المرجع", "contents"],
  ],
};
/* the second row: every other page of the group the reader is in */
const GROUPS = [
  { in: ["learn", "map", "mindmaps", "read", "book"], links: [["learn", "Lessons", "الدروس"], ["map", "Map", "الخريطة"], ["mindmaps", "Mind maps", "خرايط ذهنية"], ["read", "Read online", "اقرا أونلاين"], ["book", "The book", "الكتاب"]] },
  { in: ["exercises", "daily"], links: [["exercises", "All exercises", "كل التمارين"], ["daily", "Problem of the day", "مسألة اليوم"]] },
  { in: ["projects", "examples"], links: [["projects", "Projects", "المشاريع"], ["examples", "Applications", "تطبيقات"]] },
  { in: ["contents", "updates", "cheatsheet", "stdlib", "errors", "compare", "packages", "features", "integrations", "interop", "db"], links: [["contents", "Index", "الفهرس"], ["updates", "What's new", "الجديد"], ["cheatsheet", "Cheat sheet", "ورقة مرجعية"], ["stdlib", "Standard library", "المكتبة القياسية"], ["errors", "Errors", "الأخطاء"], ["compare", "Compare", "مقارنة"], ["packages", "Tools", "الأدوات"], ["features", "Features", "المميزات"], ["integrations", "Integrations", "التكامل"], ["interop", "Bridges", "الجسور"], ["db", "Database", "قاعدة البيانات"]] },
];
const groupOf = (key) => GROUPS.find((g) => g.in.includes(key));

export const T = {
  en: {
    skip: "Skip to content",
    signin: "Sign in",
    signin_short: "Sign in",
    theme: "Theme",
    lang_other: "العربية",
    lang_other_href: "ar",
    powered: "Powered by TabShark",
    back_tabshark: "TabShark",
    footer_site: "Orca",
    footer_learn: "Learn",
    footer_more: "More",
    f_home: "Home",
    f_learn: "Lessons",
    f_play: "Playground",
    f_feat: "Features",
    f_integ: "Integrations",
    f_ex: "Examples",
    f_book: "The book",
    f_poster: "Beta poster",
    f_community: "Community",
    f_status: "Status",
    f_auth: "TabShark account",
    rights: "A TabShark project.",
    beta_note: "Beta — the language and this site are both moving.",
    copied: "Copied",
    copy: "Copy",
  },
  ar: {
    skip: "روح للمحتوى",
    signin: "تسجيل الدخول",
    signin_short: "دخول",
    theme: "الثيم",
    lang_other: "English",
    lang_other_href: "en",
    powered: "Powered by TabShark",
    back_tabshark: "تابشارك",
    footer_site: "أوركا",
    footer_learn: "اتعلم",
    footer_more: "كمان",
    f_home: "الرئيسية",
    f_learn: "الدروس",
    f_play: "جرّبها",
    f_feat: "المميزات",
    f_integ: "التكامل",
    f_ex: "تطبيقات",
    f_book: "الكتاب",
    f_poster: "بوستر النسخة التجريبية",
    f_community: "المجتمع",
    f_status: "الحالة",
    f_auth: "حساب تابشارك",
    rights: "مشروع تابع لتابشارك.",
    beta_note: "نسخة تجريبية — اللغة والموقع الاتنين بيتحركوا.",
    copied: "اتنسخ",
    copy: "انسخ",
  },
};

export function header(lang, active, path = `/${lang}/`) {
  const t = T[lang];
  const nav = NAV[lang]
    .map(([href, label, key]) => `<a href="${href}"${key === active || (groupOf(active) && groupOf(active).in.includes(key)) ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("");
  const g = groupOf(active);
  const sub = g ? `<nav class="subnav" aria-label="${lang === "ar" ? "صفحات القسم" : "In this section"}"><div class="wrap">${g.links.map(([k, en, ar]) => `<a href="/${lang}/${k}/"${k === active ? ' aria-current="page"' : ""}>${lang === "ar" ? ar : en}</a>`).join("")}</div></nav>` : "";
  const other = lang === "en" ? "ar" : "en";
  return `<header class="top">
  <div class="wrap">
    <a class="brand" href="/${lang}/" aria-label="Orca">
      <img class="lg-ink" src="/assets/img/wordmark.svg" alt="Orca" width="126" height="40">
      <img class="lg-white" src="/assets/img/wordmark-white.svg" alt="" aria-hidden="true" width="119" height="40">
      <span class="beta-tag" title="${lang === "ar" ? "نسخة تجريبية" : "beta build"}">BETA</span>
    </a>
    <nav class="nav" aria-label="${lang === "ar" ? "التنقل" : "Main"}">${nav}</nav>
    <div class="hdr-tools">
      <form class="hsearch" role="search" data-search data-lang="${lang}" action="/${lang}/contents/">
        <input type="search" name="q" autocomplete="off" placeholder="${lang === "ar" ? "دوّر على درس" : "Search lessons"}" aria-label="${lang === "ar" ? "ابحث في الدروس" : "Search lessons"}">
        <div class="hs-res" data-hs-res hidden></div>
      </form>
      <a class="chip" data-lang href="${path.replace(/^\/(ar|en)\//, `/${other}/`)}" hreflang="${other}" lang="${other}" aria-label="${t.lang_other}">${ICONS.globe}<span>${t.lang_other}</span></a>
      <a class="chip" data-account-chip data-label="${lang === "ar" ? "حسابي" : "My account"}" href="/${lang}/auth/">${ICONS.user}<span>${lang === "ar" ? "حسابي" : "My account"}</span></a>
    </div>
  </div>
  ${sub}
</header>
<div class="beta-bar" data-beta>
  <div class="wrap">
    <span class="bb-dot" aria-hidden="true"></span>
    <p>${lang === "ar"
      ? "<b>نسخة تجريبية.</b> الموقع واللغة في تطوير مستمر — حاجات بتتغير وحاجات لسه ناقصة."
      : "<b>Beta.</b> The site and the language are under active development — things change, some parts are still missing."}</p>
    <a class="bb-link" href="/${lang}/updates/">${lang === "ar" ? "إيه الجديد؟" : "What changed?"}</a>
    <button class="bb-x" type="button" data-beta-close aria-label="${lang === "ar" ? "اقفل الشريط" : "Dismiss"}">×</button>
  </div>
</div>`;
}

/* Every page of the site has its place here. */
const FOOT = [
  ["Learn", "اتعلم", [["learn/", "Lessons", "الدروس"], ["courses/", "Courses with a certificate", "كورسات بشهادة"], ["mindmaps/", "Mind maps", "الخرايط الذهنية"], ["map/", "The language map", "خريطة اللغة"], ["read/", "Read the book online", "اقرا الكتاب أونلاين"], ["book/", "The book (PDF)", "الكتاب (PDF)"], ["contents/", "Index", "الفهرس"]]],
  ["Practise", "اتمرن", [["playground/", "Playground", "جرّبها"], ["exercises/", "Exercises", "التمارين"], ["daily/", "Problem of the day", "مسألة اليوم"], ["exams/", "Level exams", "امتحانات المستويات"], ["projects/", "Projects", "المشاريع"], ["examples/", "Applications", "تطبيقات"], ["assistant/", "Assistant (beta)", "المساعد (بيتا)"]]],
  ["Reference", "المرجع", [["updates/", "Language updates", "تحديثات اللغة"], ["cheatsheet/", "Cheat sheet", "ورقة مرجعية"], ["stdlib/", "Standard library", "المكتبة القياسية"], ["errors/", "Errors explained", "شرح الأخطاء"], ["compare/", "Next to other languages", "جنب لغات تانية"], ["features/", "Features", "المميزات"], ["packages/", "Tools", "الأدوات"], ["integrations/", "Integrations", "التكامل"], ["interop/", "Bridges", "الجسور"], ["db/", "Database", "قاعدة البيانات"]]],
  ["Orca and TabShark", "أوركا وتابشارك", [[SITE.tabshark, "TabShark", "تابشارك"], ["https://tabshark.cv/learn", "All programming courses", "كل كورسات البرمجة"], ["account/", "My account", "حسابي"], ["account/keys/", "API keys", "مفاتيح الـ API"], ["verify/", "Check a certificate", "تحقّق من شهادة"], [SITE.discord, "Community", "المجتمع"], ["https://github.com/khaledahmed34567/orca", "Source code", "كود اللغة"], ["poster/", "Beta poster", "بوستر النسخة التجريبية"]]],
  ["Legal and help", "القانوني والمساعدة", [["license/", "Licence (Apache 2.0)", "الترخيص (Apache 2.0)"], ["docs/", "Licences and requests", "التراخيص والطلبات"], ["security/", "Report a security problem", "بلّغ عن ثغرة"], ["https://support.tabshark.cv/", "Support", "الدعم"], ["https://status.tabshark.cv/", "Service status", "حالة الخدمة"]]],
];

export function footer(lang) {
  const t = T[lang];
  return `<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div>
        <img class="foot-logo" src="/assets/img/wordmark.svg" alt="Orca — Programming Language" width="177" height="56" style="height:56px;width:auto;margin-bottom:12px">
        <p style="color:var(--muted);font-size:14.5px;max-width:34ch">${lang === "ar" ? "لغة برمجة جديدة من تابشارك. سهلة في الأول، قوية من جوه." : "A new programming language by TabShark. Easy at first, powerful inside."}</p>
        <a class="powered" href="${SITE.tabshark}" rel="noopener">${t.powered}</a>
      </div>
${FOOT.map(([en, ar, links]) => `      <div>
        <h4>${lang === "ar" ? ar : en}</h4>
        <ul>${links.map(([href, e, a]) => `<li><a href="${/^http/.test(href) ? href : `/${lang}/${href}`}"${/^http/.test(href) ? ' rel="noopener"' : ""}>${lang === "ar" ? a : e}</a></li>`).join("")}</ul>
      </div>`).join("\n")}
    </div>
    <div class="foot-lic" style="display:flex;align-items:center;gap:8px;padding:14px 0 4px;border-top:1px solid rgba(38,35,53,.14);margin-top:6px">
      <img src="/assets/img/apache-feather.svg" alt="Apache" width="18" height="18" style="height:18px;width:18px;flex:0 0 auto">
      <a href="/${lang}/license/" style="font-size:13.5px;color:var(--ink)">Apache 2.0</a>
    </div>
    <div class="foot-bottom">
      <span>© ${new Date().getFullYear()} Orca · ${t.rights}</span>
      <span>${t.beta_note}</span>
    </div>
  </div>
</footer>`;
}


/* One reading order across the site: the nav is the sequence, so every
   top-level page carries the previous and next step of that same sequence. */
function pager(lang, active, path) {
  const items = NAV[lang];
  const i = items.findIndex(([, , key]) => key === active);
  if (i < 0) return "";
  if (/^\/(ar|en)\/learn\/[^/]+\/$/.test(path)) return ""; // lessons have their own prev/next
  const prev = items[i - 1];
  const next = items[i + 1];
  const L2 = (en, ar) => (lang === "ar" ? ar : en);
  return `<nav class="pager" aria-label="${L2("Page navigation", "تنقل بين الصفحات")}">
  <div class="wrap">
    ${prev ? `<a class="pg-prev" href="${prev[0]}"><span>${L2("Previous", "السابق")}</span><b>${prev[1]}</b></a>` : `<span class="pg-prev is-empty"></span>`}
    ${next ? `<a class="pg-next" href="${next[0]}"><span>${L2("Next", "التالي")}</span><b>${next[1]}</b></a>` : `<span class="pg-next is-empty"></span>`}
  </div>
</nav>`;
}

export function page({ lang, path, title, desc, body, active = "", cls = "", scripts = [], bodyAttr = "", extraHead = "" }) {
  const other = lang === "en" ? "ar" : "en";
  const otherPath = path.replace(new RegExp(`^/${lang}/`), `/${other}/`);
  return `<!doctype html>
<html translate="no" lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8"><meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
${extraHead}
<link rel="canonical" href="${SITE.origin}${path}">
<link rel="alternate" hreflang="en" href="${SITE.origin}${lang === "en" ? path : otherPath}">
<link rel="alternate" hreflang="ar" href="${SITE.origin}${lang === "ar" ? path : otherPath}">
<link rel="alternate" hreflang="x-default" href="${SITE.origin}${lang === "en" ? path : otherPath}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Orca">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${SITE.origin}${path}">
<meta property="og:image" content="${SITE.origin}/assets/img/og.png">
<meta property="og:locale" content="${lang === "ar" ? "ar_AR" : "en_US"}">
<meta property="og:locale:alternate" content="${lang === "ar" ? "en_US" : "ar_AR"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${lang === "ar" ? "#FAF7F2" : "#FAF7F2"}">
<link rel="icon" href="/assets/img/favicon.ico" sizes="any">
<link rel="icon" href="/assets/img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/Azer-Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/RB-Bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/Khalaya.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/orca.css?v=76">
<script src="/assets/js/boot.js?v=73"></script>
<script type="module" src="/assets/js/ticket.js?v=73"></script>
<script src="/assets/js/cursor.js?v=73" defer></script><script src="/assets/js/wide.js?v=73" defer></script>
</head>
<body class="${cls}" ${bodyAttr}>
<a class="skip" href="#main">${T[lang].skip}</a>
${header(lang, active, path)}
<main id="main">
${body}
</main>
${pager(lang, active, path)}
${footer(lang)}
<div id="toast" role="status" aria-live="polite"><b></b></div>
<script type="module" src="/assets/js/site.js?v=73"></script>
${scripts.map((s) => `<script type="module" src="${s}"></script>`).join("\n")}
</body>
</html>`;
}

export { ICONS };
