import { SITE } from "../layout.mjs";
import { readFileSync } from "node:fs";
import { mdToHtml } from "../content/md.mjs";

const GUIDE = {
  ar: readFileSync(new URL("../content/licence.ar.md", import.meta.url), "utf8"),
  en: readFileSync(new URL("../content/licence.en.md", import.meta.url), "utf8"),
};

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

const LICENCE_KINDS = (lang) => [
  ["commercial", L(lang, "Commercial (a product or service that earns)", "تجاري (منتج أو خدمة بتدر دخل)")],
  ["startup", L(lang, "Startup (under 10 people)", "شركة ناشئة (أقل من ١٠ أفراد)")],
  ["internal", L(lang, "Internal company use", "استخدام داخلي في شركة")],
  ["educational", L(lang, "Educational institution", "مؤسسة تعليمية")],
  ["training", L(lang, "Paid course or training", "كورس أو تدريب مدفوع")],
  ["translation", L(lang, "Translation", "ترجمة")],
  ["redistribution", L(lang, "Republishing the book", "إعادة نشر الكتاب")],
];

const FIELDS = (lang, kind) => `
  ${kind === "license" ? `<label class="fld"><span>${L(lang, "Which licence?", "أنهي رخصة؟")}</span>
    <select name="licence_kind" data-licence-kind>
      ${LICENCE_KINDS(lang).map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}
    </select></label>
  <label class="fld" data-devs hidden><span>${L(lang, "How many developers?", "عدد المطورين؟")}</span>
    <input type="number" name="developers" min="1" max="5000" value="1" dir="ltr"></label>` : ""}
  <label class="fld"><span>${L(lang, "Name", "الاسم")}</span>
    <input type="text" name="name" autocomplete="name" minlength="2" required></label>
  <label class="fld"><span>${L(lang, "Email", "الإيميل")}</span>
    <input type="email" name="email" autocomplete="email" dir="ltr" required placeholder="you@example.com"></label>
  <label class="fld"><span>${L(lang, "Subject", "الموضوع")}</span>
    <input type="text" name="subject" maxlength="120" required></label>
  <label class="fld"><span>${L(lang, kind === "license" ? "What do you want to do with Orca?" : "What do you want built?", kind === "license" ? "عايز تعمل إيه بأوركا؟" : "عايز نبني إيه؟")}</span>
    <textarea name="message" rows="5" minlength="5" required></textarea></label>
  <div class="auth-ts" data-ts>
    <div class="cf-turnstile" data-sitekey="__TURNSTILE_SITEKEY__" data-theme="light" data-size="flexible"></div>
  </div>
  <button class="btn" type="submit">${L(lang, "Send the request", "ابعت الطلب")}</button>
  <p class="auth-msg" data-msg role="status"></p>
  <p class="auth-note">${L(lang,
    "You get a confirmation email with a reference number, and a reply on that email when someone answers.",
    "هيوصلك إيميل استلام فيه رقم مرجعي، والرد هيوصلك على نفس الإيميل لما حد يرد.")}</p>`;


/* ---------------------------------------------------------------- the docs */
export const DOC_SECTIONS = [
  { slug: "start", ar: "ابدأ من هنا", en: "Start here", file: "start" },
  { slug: "reference", ar: "مرجع اللغة", en: "Language reference", file: "reference" },
  { slug: "cli", ar: "سطر الأوامر", en: "Command line", file: "cli" },
  { slug: "stdlib", ar: "المكتبة القياسية", en: "Standard library", file: "stdlib" },
  { slug: "guides", ar: "الأدلة", en: "Guides", file: "guides" },
  { slug: "faq", ar: "الأسئلة الشائعة", en: "FAQ", file: "faq" },
  { slug: "licence", ar: "الترخيص والطلبات", en: "Licence and requests" },
  { slug: "changelog", ar: "سجل التغييرات", en: "Changelog", file: "changelog" },
  { slug: "roadmap", ar: "خريطة الطريق", en: "Roadmap", file: "roadmap" },
  { slug: "privacy", ar: "الخصوصية", en: "Privacy", file: "privacy" },
  { slug: "terms", ar: "شروط الاستخدام", en: "Terms of use", file: "terms" },
  { slug: "support", ar: "الدعم", en: "Support", file: "support" },
  { slug: "security", ar: "الأمان", en: "Security", file: "security" },
];

const DOC_TEXT = {};
function docText(lang, file) {
  const key = lang + "/" + file;
  if (!DOC_TEXT[key]) {
    DOC_TEXT[key] = readFileSync(new URL(`../content/docs/${file}.${lang}.md`, import.meta.url), "utf8");
  }
  return DOC_TEXT[key];
}

const DOC_BLURB = {
  ar: {
    start: "أول ساعة في أوركا: من أول سطر لحد الكتاب.",
    reference: "ملخّص اللغة: القيم والأنواع والأخطاء والمزامنة والأدوات.",
    cli: "أوامر orca اللي الدروس بتشرحها.",
    stdlib: "عشر موديولات في اللغة نفسها.",
    guides: "خطوات عملية على الموقع: أول برنامج، تمرين صعب، حساب، ترخيص.",
    faq: "١٥ سؤال في اللغة والموقع والمساعد والترخيص.",
    licence: "أنواع الترخيص والأسعار وفورم الطلب.",
    changelog: "اللي اتغير، شهر بشهر.",
    roadmap: "الاتجاه اللي ماشي فيه اللغة والموقع.",
    privacy: "إيه اللي بيتخزن على جهازك وعلى السيرفر، ومين بيشارك في التشغيل.",
    terms: "شروط استخدام الموقع والكتاب واللغة.",
    support: "إزاي توصلنا، وإيه اللي بيحصل بعدها.",
    security: "إزاي بنبني الحاجات الحسّاسة، وحدود معروفة.",
  },
  en: {
    start: "The first hour of Orca: from the first line to the book.",
    reference: "The language in brief: values, types, errors, concurrency and tools.",
    cli: "The orca commands the lessons teach.",
    stdlib: "Ten modules inside the language itself.",
    guides: "Practical steps on the site: a first program, a hard exercise, your account, a licence.",
    faq: "15 questions on the language, the site, the assistant and licensing.",
    licence: "Licence types, prices and the request form.",
    changelog: "What changed, month by month.",
    roadmap: "Where the language and the site are heading.",
    privacy: "What is stored on your device and on the server, and who runs it.",
    terms: "The terms for using the site, the book and the language.",
    support: "How to reach us, and what happens next.",
    security: "How the sensitive parts are built, and the known limits.",
  },
};

function docsSidebar(lang, current) {
  return `<nav class="docnav" aria-label="${L(lang, "Docs", "التوثيق")}">
    <a class="docnav-home${current ? "" : " is-on"}" href="/${lang}/docs/">${L(lang, "Docs index", "فهرس التوثيق")}</a>
    <ol>${DOC_SECTIONS.map((s) => `<li><a${s.slug === current ? ' class="is-on"' : ""} href="/${lang}/docs/${s.slug}/">${s[lang]}</a></li>`).join("")}</ol>
  </nav>`;
}

export function docsIndex(lang) {
  return `<section class="band" style="padding-bottom:18px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Docs", "التوثيق")}</span>
    <h1 style="font-size:clamp(30px,3.8vw,46px);margin:8px 0 10px">${L(lang, "Everything about Orca, in one place.", "كل حاجة عن أوركا، في مكان واحد.")}</h1>
    <p class="lead" style="max-width:66ch;color:var(--ink-2);margin:0 0 24px">${L(
      lang,
      "Start with the language, or jump to the command line, the standard library, the guides, or the terms. The licence and its prices are here too.",
      "ابدأ باللغة، أو اقفز على سطر الأوامر أو المكتبة القياسية أو الأدلة أو الشروط. الترخيص وأسعاره هنا كمان."
    )}</p>
    <p class="auth-note" style="margin:-10px 0 18px"><a href="/${lang}/license/"><b>${L(lang, "Orca is licensed under the Apache License 2.0", "أوركا مرخّصة تحت Apache License 2.0")}</b></a> — ${L(lang, "the full text, the NOTICE file and what it means in plain words.", "النص الكامل وملف NOTICE ومعناه بالسهل.")}</p>
    <div class="docgrid">
      ${DOC_SECTIONS.map((s) => `<a class="card doccard" href="/${lang}/docs/${s.slug}/">
        <strong>${s[lang]}</strong>
        <span class="fine">${DOC_BLURB[lang][s.slug]}</span>
      </a>`).join("")}
    </div>
  </div>
</section>`;
}

export function docsSection(lang, slug) {
  const sec = DOC_SECTIONS.find((s) => s.slug === slug);
  if (!sec) return docsIndex(lang);
  if (slug === "licence") {
    return `<section class="band" style="padding-bottom:14px">
  <div class="wrap docs-shell">
    ${docsSidebar(lang, slug)}
    <div class="docs-main">
      ${licencePage(lang)}
    </div>
  </div>
</section>`;
  }
  return `<section class="band" style="padding-bottom:14px">
  <div class="wrap docs-shell">
    ${docsSidebar(lang, slug)}
    <div class="docs-main">
      <article class="card lic-guide"><div class="lic-body">${mdToHtml(docText(lang, sec.file))}</div></article>
      <p class="fine" style="margin:16px 0 0"><a href="/${lang}/docs/">${L(lang, "← All docs", "← كل التوثيق")}</a></p>
    </div>
  </div>
</section>`;
}

export function docsPage(lang) {
  return licencePage(lang);
}

function licencePage(lang) {
  return `<section class="band" style="padding-bottom:14px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Licences", "التراخيص")}</span>
    <h1 style="font-size:clamp(30px,3.8vw,46px)">${L(lang, "What you can use, and how to ask", "اللي تقدر تستخدمه، وإزاي تطلب")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "Orca is a TabShark language. This page is where you ask for a licence to use it in your product, your course or your company, and where you ask us to build something with it.",
      "أوركا لغة من تابشارك. الصفحة دي بتطلب منها ترخيص تستخدمها في منتجك أو كورسك أو شركتك، وبتطلب منها كمان إننا نبني حاجة بيها."
    )}</p>

    <div class="grid g3" style="margin-top:26px">
      <article class="card">
        <h3 style="margin:0 0 6px">${L(lang, "The language", "اللغة")}</h3>
        <p class="fine" style="margin:0">${L(lang,
          "The Orca syntax, the reference implementation and the tooling. The formal terms come with the licence we send you.",
          "صيغة أوركا والتنفيذ المرجعي والأدوات. الشروط الرسمية بتيجي مع الترخيص اللي بنبعته.")}</p>
      </article>
      <article class="card">
        <h3 style="margin:0 0 6px">${L(lang, "The book", "الكتاب")}</h3>
        <p class="fine" style="margin:0">${L(lang,
          "The two PDF editions and the lesson text on this site. Ask below if you want to print, translate or teach from them.",
          "نسختي الـPDF ونصوص الدروس على الموقع. اطلب تحت لو عايز تطبع أو تترجم أو تدرّس منها.")}</p>
      </article>
      <article class="card">
        <h3 style="margin:0 0 6px">${L(lang, "The code you write", "الكود اللي بتكتبه")}</h3>
        <p class="fine" style="margin:0">${L(lang,
          "Programs you write in Orca are yours. The examples in the lessons you can copy and change.",
          "البرامج اللي بتكتبها بأوركا بتاعتك. الأمثلة في الدروس تقدر تنسخها وتعدّلها.")}</p>
      </article>
    </div>


    <article class="card lic-guide" style="margin-top:26px">
      <p class="fine" style="margin:0 0 6px">${L(lang, "Prices are subject to change.", "الأسعار قابلة للتغيير.")}</p>
      <div class="lic-body">${mdToHtml(GUIDE[lang])}</div>
    </article>

    <div class="grid g2" style="margin-top:26px">
      <form class="auth-card" data-docs data-kind="license" data-api="${SITE.api}" data-lang="${lang}" novalidate>
        <h2 style="margin:0 0 4px;font-size:24px">${L(lang, "Licence request", "طلب ترخيص")}</h2>
        <p class="fine" style="margin:0 0 14px">${L(lang, "For a product, a course, a company or anything commercial.", "لمنتج أو كورس أو شركة أو أي استخدام تجاري.")}</p>
        ${FIELDS(lang, "license")}
      </form>
      <form class="auth-card" data-docs data-kind="development" data-api="${SITE.api}" data-lang="${lang}" novalidate>
        <h2 style="margin:0 0 4px;font-size:24px">${L(lang, "Development request", "طلب تطوير")}</h2>
        <p class="fine" style="margin:0 0 14px">${L(lang, "For work on Orca itself, or something built with it.", "لشغل على أوركا نفسها، أو حاجة تتبني بيها.")}</p>
        ${FIELDS(lang, "development")}
      </form>
    </div>

    <p class="fine" style="margin:18px 0 0">${L(lang,
      "Requests are reviewed by a person, not a queue. You get a reference number the moment the request lands.",
      "الطلبات بيراجعها بني آدم، مش طابور. وبيوصلك رقم مرجعي لحظة ما الطلب يوصل.")}</p>
  </div>
</section>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
<script type="module" src="/assets/js/docs.js?v=56"></script>`;
}
