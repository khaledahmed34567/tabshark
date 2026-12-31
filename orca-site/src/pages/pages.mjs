import { chapterMap } from "../content/chmap.mjs";
import fs from "node:fs";
import { ICONS, SITE } from "../layout.mjs";
import { LESSONS, CHAPTERS, COURSE } from "../content/lessons.mjs";
import { BOOKMETA } from "../content/books.mjs";

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

/* ------------------------------------------------------------------ learn */
export function learnIndex(lang) {
  const byId = new Map(LESSONS.map((l) => [l.id, l]));
  const kindOf = (l) => {
    const hasEx = l.steps.some((s) => s.kind === "exercise");
    const hasCode = l.steps.some((s) => s.kind === "code");
    return hasEx && hasCode ? "mix" : hasEx ? "exercise" : hasCode ? "code" : "prose";
  };
  const KIND = {
    prose: { en: "Read", ar: "شرح" },
    code: { en: "Code", ar: "كود" },
    exercise: { en: "Exercise", ar: "تمرين" },
    mix: { en: "Code + exercise", ar: "كود وتمرين" },
  };
  const ICON = {
    prose: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 5h16M4 10h16M4 15h10"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4"/></svg>',
    exercise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M5 12l4 4L19 6"/></svg>',
    mix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M9 8l-3 4 3 4M13 16h6"/></svg>',
  };

  const row = (l) => {
    const k = kindOf(l);
    return `<a class="lrow" href="/${lang}/learn/${l.id}/" data-lesson="${l.id}" data-kind="${k}" data-title="${l.title[lang].replace(/"/g, "&quot;")}">
          <span class="lic" aria-hidden="true">${ICON[k]}</span>
          <span class="lno">${l.no}</span>
          <span class="lt">${l.title[lang]}</span>
          <span class="lkind">${KIND[k][lang]}</span>
          <span class="lmin">${N(lang, l.minutes)} ${L(lang, "min", "د")}</span>
          <span class="lstate" data-state aria-hidden="true"></span>
        </a>`;
  };
  const courseLessons = COURSE.flatMap((c) => c.lessons).map((id) => byId.get(id)).filter(Boolean);
  const courseCard = courseLessons.length ? `<article class="chcard course" data-chapter="course">
      <header class="chhead">
        <span class="chno">★</span>
        <div class="chmeta">
          <h3>${L(lang, "Start here — learn programming with Orca", "ابدأ من هنا — اتعلم البرمجة بأوركا")}</h3>
          <p><span>${N(lang, courseLessons.length)} ${L(lang, "lessons", "درس")}</span><i>·</i><span>${N(lang, courseLessons.reduce((a, l) => a + l.steps.filter((s) => s.kind === "exercise").length, 0))} ${L(lang, "exercises", "تمرين")}</span><i>·</i><span>${N(lang, courseLessons.reduce((a, l) => a + l.minutes, 0))} ${L(lang, "min", "دقيقة")}</span></p>
        </div>
        <span class="chstate" data-chstate>${L(lang, "Open", "مفتوح")}</span>
      </header>
      <div class="chprog" role="progressbar" aria-valuemin="0" aria-valuemax="${courseLessons.length}" aria-valuenow="0"><i data-chbar></i></div>
      <div class="lrows">${courseLessons.map(row).join("")}</div>
    </article>` : "";

  const cards = CHAPTERS.map((c) => {
    const lessons = c.lessons.map((id) => byId.get(id)).filter(Boolean);
    const exCount = lessons.reduce((a, l) => a + l.steps.filter((s) => s.kind === "exercise").length, 0);
    const mins = lessons.reduce((a, l) => a + l.minutes, 0);
    const rows = lessons.map(row).join("");
    return `<article class="chcard" data-chapter="${c.id}">
      <header class="chhead">
        <span class="chno">${String(c.no).padStart(2, "0")}</span>
        <div class="chmeta">
          <h3>${c.title[lang]}</h3>
          <p><span>${N(lang, lessons.length)} ${L(lang, "lessons", "درس")}</span><i>·</i><span>${N(lang, exCount)} ${L(lang, "exercises", "تمرين")}</span><i>·</i><span>${N(lang, mins)} ${L(lang, "min", "دقيقة")}</span></p>
        </div>
        <span class="chstate" data-chstate>${L(lang, "Open", "مفتوح")}</span>
      </header>
      <div class="chprog" role="progressbar" aria-valuemin="0" aria-valuemax="${lessons.length}" aria-valuenow="0"><i data-chbar></i></div>
      <div class="lrows">${rows}</div>
    </article>`;
  }).join("");

  const chCount = CHAPTERS.length;
  const lCount = LESSONS.length;
  const exTotal = LESSONS.reduce((a, l) => a + l.steps.filter((s) => s.kind === "exercise").length, 0);

  return `<section class="band learnband">
  <div class="wrap">
    <div class="band-head">
      <div>
        <span class="eyebrow">${L(lang, "The course", "المنهج")}</span>
        <h2>${L(lang, "Learn Orca by running it", "اتعلم أوركا وهي بتشتغل")}</h2>
        <p>${L(
          lang,
          "Every lesson plays like a video: the code types itself, the output appears, and you can take the keyboard at any moment. Your progress is saved on this device.",
          "كل درس بيتشغّل زي الفيديو: الكود بيتكتب لوحده، النتيجة بتظهر، وإنت تقدر تاخد الكيبورد في أي لحظة. تقدمك محفوظ على الجهاز ده."
        )}</p>
      </div>
      <div class="coursestats">
        <div><b>${courseLessons.length}</b><span>${L(lang, "starter lessons", "درس بداية")}</span></div>
        <div><b>${chCount}</b><span>${L(lang, "chapters", "فصل")}</span></div>
        <div><b>${lCount}</b><span>${L(lang, "lessons", "درس")}</span></div>
        <div><b>${N(lang, exTotal)}</b><span>${L(lang, "exercises", "تمرين")}</span></div>
        <div><b data-done-count>0</b><span>${L(lang, "done", "خلصت")}</span></div>
      </div>
    </div>

    <div class="learnbar">
      <label class="searchbox">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input type="search" data-search placeholder="${L(lang, "Search a lesson", "دوّر على درس")}" aria-label="${L(lang, "Search a lesson", "دوّر على درس")}">
      </label>
      <div class="chips" role="tablist">
        <button class="chip on" type="button" data-filter="all">${L(lang, "All", "الكل")}</button>
        <button class="chip" type="button" data-filter="todo">${L(lang, "Not done", "اللي فاضل")}</button>
        <button class="chip" type="button" data-filter="done">${L(lang, "Done", "اللي خلصته")}</button>
      </div>
    </div>

    ${roadmapBlock(lang)}

    <div class="card" style="margin:22px 0 0">
      <div style="display:flex;gap:16px;justify-content:space-between;align-items:center;flex-wrap:wrap">
        <div style="flex:1 1 320px">
          <h3 style="margin:0 0 6px">${L(lang, "The certificate, and how to check one", "الشهادة والتحقق منها")}</h3>
          <p style="margin:0;color:var(--ink-2)">${L(
            lang,
            "When you finish a track you get a certificate with a number on it. Anyone can check that number here, with no account: the page says whether the certificate is valid, who it was issued to, and when.",
            "لما تخلص مسار بتاخد شهادة عليها رقم. أي حد يقدر يتحقق من الرقم من هنا، من غير حساب: الصفحة بتقول الشهادة صالحة ولا لأ، واسم مين، واتصدرت إمتى."
          )}</p>
        </div>
        <a class="btn" href="/${lang}/verify/">${L(lang, "Verify a certificate", "تحقّق من شهادة")}${ICONS.arrow}</a>
      </div>
    </div>

    <div class="trackhead"><h3>${L(lang, "Start here", "ابدأ من هنا")}</h3><p>${L(lang, "The beginner path: 26 short lessons that build one program at a time.", "مسار المبتدئ: ٢٦ درس قصير بيبني برنامج في كل خطوة.")}</p></div>
    <div class="chapters" data-chapters>${courseCard}</div>
    <div class="card refcard" style="margin-top:26px">
      <div>
        <h3 style="margin:0 0 6px">${L(lang, "The full reference is its own page", "المرجع الكامل في صفحة لوحده")}</h3>
        <p style="margin:0">${L(
          lang,
          `${CHAPTERS.length} chapters and ${LESSONS.length} lessons, in book order, with a search box and exercise counts. The same list never appears twice.`,
          `${N(lang, CHAPTERS.length)} فصل و${N(lang, LESSONS.length)} درس، بترتيب الكتاب، مع بحث وعدد تمارين كل درس. نفس القائمة مش بتتكرر في مكانين.`
        )}</p>
      </div>
      <a class="btn" href="/${lang}/contents/">${L(lang, "Open the reference", "افتح المرجع")}${ICONS.arrow}</a>
    </div>
    <p class="noresults" data-noresults hidden>${L(lang, "No lesson matches that.", "مفيش درس مطابق.")}</p>

    <div class="card" style="margin-top:26px">
      <h3>${L(lang, "What you need", "محتاج إيه")}</h3>
      <p>${L(
        lang,
        "Nothing but a browser. The lessons run the code in the page, in a sandbox with a time limit, so nothing you type can touch the site or your device.",
        "مفيش غير المتصفح. الدروس بتشغّل الكود في الصفحة، في صندوق معزول بحد زمني، فمفيش حاجة تكتبها تقدر تقلب على الموقع أو جهازك."
      )}</p>
    </div>
  </div>
</section>
<script src="/assets/js/learn-index.js" defer></script>`;
}

/* ----------------------------------------------------------------- lesson */

/* Chapter-level teaching extras: the common mistake and the three takeaways. */
const chapterMistake = (lang, c) => {
  const raw = c && c.mistake ? (c.mistake[lang] || c.mistake.en || "") : "";
  const txt = typeof raw === "string" ? raw : "";
  if (!txt) return "";
  return `<div class="mistake"><b>${L(lang, "Common mistake", "خطأ شائع")}</b><p>${txt.replace(/`([^`]+)`/g, "<code>$1</code>")}</p></div>`;
};
const chapterTakeaways = (lang, c) => {
  const rawItems = c && c.takeaways ? (c.takeaways[lang] || c.takeaways.en || []) : [];
  const items = Array.isArray(rawItems) ? rawItems.filter((x) => typeof x === "string") : [];
  if (!items.length) return "";
  return `<div class="takeaways"><b>${L(lang, "Summary", "الخلاصة")}</b><ol>${items.map((t) => `<li>${String(t).replace(/`([^`]+)`/g, "<code>$1</code>")}</li>`).join("")}</ol></div>`;
};

export function lessonPage(lang, lesson) {
  const i = LESSONS.findIndex((x) => x.id === lesson.id);
  const prev = LESSONS[i - 1];
  const next = LESSONS[i + 1];
  return `<section class="band" style="padding-top:28px">
  <div class="wrap">
    <p class="crumb"><a href="/${lang}/learn/">${L(lang, "Lessons", "الدروس")}</a> · <a href="/${lang}/learn/#${lesson.chapter}">${lesson.level[lang]}</a> · <span>${N(lang, lesson.no)}</span></p>
    <div class="band-head" style="margin-bottom:22px">
      <div>
        <span class="eyebrow">${lesson.level[lang]} · ${N(lang, lesson.minutes)} ${L(lang, "min", "د")}</span>
        <h2 style="margin:0">${lesson.title[lang]}</h2>
        <p>${lesson.blurb[lang]}</p>
      </div>
    </div>
    <div data-gate="lesson" data-lesson-embed="${lesson.id}" data-lang="${lang}" data-chapter="${lesson.chapter}"${next ? ` data-next="${next.id}" data-next-title="${next.title[lang].replace(/"/g, "&quot;")}"` : ""}></div>
    ${(() => {
      const ch = CHAPTERS.find((c) => c.id === lesson.chapter) || COURSE.find((c) => c.id === lesson.chapter);
      if (!ch) return "";
      const m = chapterMistake(lang, ch), t = chapterTakeaways(lang, ch);
      return m || t ? `<div class="chaptercard"><p class="fine" style="margin:0 0 10px">${L(lang, `From ${ch.title[lang]}`, `من ${ch.title[lang]}`)}</p>${m}${t}</div>` : "";
    })()}
    <div class="bookstrip">
      <span>${L(lang, "The same lesson is in the book, with the full chapter around it.", "نفس الدرس موجود في الكتاب، ومعاه الفصل كامل.")}</span>
      <a class="btn ghost sm" href="/${lang}/book/download/orca-${lang}.pdf" download>${L(lang, "Continue in the book (PDF)", "كمّل في الكتاب (PDF)")}</a>
    </div>
    <div class="lnav">
      ${prev ? `<a class="btn ghost sm" href="/${lang}/learn/${prev.id}/">${ICONS.back}${prev.no} · ${prev.title[lang]}</a>` : "<span></span>"}
      ${next ? `<a class="btn sm" href="/${lang}/learn/${next.id}/">${next.no} · ${next.title[lang]}${ICONS.arrow}</a>` : `<a class="btn sm" href="/${lang}/playground/">${L(lang, "Try the playground", "جرّب الـplayground")}${ICONS.arrow}</a>`}
    </div>
  </div>
</section>`;
}

/* --------------------------------------------------------------- features */
const FEATURE_BLOCKS = [
  {
    key: "types",
    h: ["Types that help, then get out of the way", "أنواع تساعدك، وبعدين تسيبك في حالك"],
    p: [
      "Inference everywhere: a name takes its type from its value, and every use after that is checked as the program runs. Add annotations where the contract matters.",
      "Generics, sum types and pattern matching are part of the language, so a wrong case is a compile error rather than a test you forgot to write.",
    ],
    pAr: [
      "استنتاج في كل مكان: الاسم بياخد نوعه من قيمته، والمترجم بيفحص كل استخدام بعده. وبتضيف الأنواع صريحة لما العقد يفرق.",
      "الجنيريكس والأنواع المجموعية ومطابقة الأنماط جزء من اللغة، فالحالة الغلط بتبقى خطأ ترجمة مش اختبار نسيت تكتبه.",
    ],
    code: `fn total(items: List<Int>) -> Int
    let sum = 0
    for x in items
        sum = sum + x
    return sum

say total([1, 2, 3])
say total("not a list")   # compile error, before it runs`,
  },
  {
    key: "speed",
    h: ["The same engine everywhere", "نفس المحرك في كل مكان"],
    p: [
      "Orca compiles to machine code. No virtual machine, no interpreter loop, and no garbage collector pausing the work in the middle.",
      "The engine runs the same file in this page, in Node and from the CLI, with the same result and no build step in between.",
    ],
    pAr: [
      "أوركا بتتحول لكود آلة. من غير ماكينة افتراضية، ومن غير لوب مفسّر، ومن غير جامع قمامة يوقف الشغل في النص.",
      "الملكية بيتأكد منها المترجم، فتكلفة القيمة واضحة في الكود، ومفيش حاجة بتتحرر من وراك.",
    ],
    code: `let start = now()
let total = 0
for i in range(0, 10_000_000)
    total = total + i
say total
say "ms: \${now() - start}"`,
  },
  {
    key: "concurrency",
    h: ["Concurrency that reads like a sentence", "تزامن يتقرأ كجملة"],
    p: [
      "Start work with a task, pass values over a channel, wait for the result. The same words you would use to explain it.",
      "Tasks hand values over channels and locks are explicit, so shared state is something you write on purpose.",
    ],
    pAr: [
      "ابدأ شغل بـtask، ابعت قيم على قناة، استنى النتيجة. نفس الكلمات اللي هتشرح بيها.",
      "المترجم بيرفض مشاركة حالة قابلة للتغيير بين المهام، فتعارض البيانات بيبقى خطأ بناء.",
    ],
    code: `fn fetch(id: Int) -> Str
    return "page \${id}"

let jobs = task fetch(1)
let more = task fetch(2)
say await jobs
say await more`,
  },
  {
    key: "stdlib",
    h: ["A standard library worth the name", "مكتبة قياسية تستاهل الاسم"],
    p: [
      "Strings, lists, maps, json, time, math, regex, crypto, base64, uuid, csv, env, path and http ship with the CLI, documented in the book.",
      "One import path, no dependency tree to audit before your first line.",
    ],
    pAr: [
      "نصوص وقوائم وخرايط وملفات وHTTP وJSON ووقت واختبارات بتيجي مع المترجم، موثقة وبتتحدث معاه.",
      "مسار استيراد واحد، ومن غير شجرة اعتماديات تدقق فيها قبل أول سطر.",
    ],
    code: `import http
import json

let res = http.get("https://example.com/data.json")
let data = json.parse(res.body)
say data["name"]`,
  },
  {
    key: "tools",
    h: ["Tools that come with it", "أدوات بتيجي معاها"],
    p: [
      "Formatter, linter, REPL and test runner are installed with the CLI, and they agree with each other.",
      "One command starts a project; one command runs its tests; one command builds it for another machine.",
    ],
    pAr: [
      "منسّق ومدقّق ومشغّل اختبارات ومدير حزم وخادم لغة بيتثبتوا مع المترجم، ومتفقين مع بعض.",
      "أمر واحد يبدأ مشروع، وأمر يشغّل اختباراته، وأمر يبنيه لجهاز تاني.",
    ],
    code: `$ orca new myapp
$ cd myapp
$ orca test
$ orca build --release`,
  },
  {
    key: "interop",
    h: ["Talks to the rest of your stack", "بتتكلم مع باقي الشغل بتاعك"],
    p: [
      "Call C directly with no wrapper layer, expose Orca functions to Python and JavaScript, and compile the same source to WebAssembly.",
      "The boundary is small and explicit, so the parts you already trust keep working.",
    ],
    pAr: [
      "نادي C مباشرة من غير طبقة تغليف، وطلّع دوال أوركا لبايثون وجافاسكريبت، وحوّل نفس المصدر لويب أسمبلي.",
      "الحدود صغيرة وواضحة، فالجزء اللي واثق فيه بيفضل شغال.",
    ],
    code: `extern "C" fn strlen(s: Bytes) -> Int

let n = strlen("hello")
say n`,
  },
];

export function featuresPage(lang) {
  const blocks = FEATURE_BLOCKS.map(
    (b, i) => `<section class="feat">
      <div class="feat-copy">
        <span class="num">${String(i + 1).padStart(2, "0")}</span>
        <h2>${b.h[lang === "ar" ? 1 : 0]}</h2>
        ${(lang === "ar" ? b.pAr : b.p).map((p) => `<p>${p}</p>`).join("")}
      </div>
      <div class="win">
        <div class="win-bar"><i></i><i></i><i></i><b>${b.key}.orca</b></div>
        <pre class="allow-select">${b.code.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>
      </div>
    </section>`
  ).join("");

  return `<section class="band" style="padding-bottom:20px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "The language", "اللغة")}</span>
    <h1 style="font-size:clamp(34px,4.4vw,58px);max-width:18ch">${L(lang, "Easy at first. Powerful inside.", "سهلة في الأول، قوية من جوه.")}</h1>
    <p class="lead" style="max-width:60ch;color:var(--ink-2)">${L(
      lang,
      "The first hour of Orca is short on purpose. What comes after it is a full language: types you can lean on, native code, concurrency in the language, a standard library that ships with the compiler, and a boundary to your other languages that stays small.",
      "أول ساعة في أوركا قصيرة عن قصد. اللي بعدها لغة كاملة: أنواع تتسند عليها، كود أصلي، تزامن جوه اللغة، مكتبة قياسية بتيجي مع المترجم، وحدود صغيرة للغاتك التانية."
    )}</p>
  </div>
</section>
<div class="wrap">${blocks}</div>
<section class="band paper">
  <div class="wrap">
    <div class="band-head"><div><h2>${L(lang, "Where to go next", "تروح فين بعد كده")}</h2></div></div>
    <div class="grid g3">
      <a class="card" href="/${lang}/learn/"><h3>${L(lang, "Lessons", "الدروس")}</h3><p>${L(lang, "Run the language from the first minute.", "شغّل اللغة من أول دقيقة.")}</p></a>
      <a class="card" href="/${lang}/integrations/"><h3>${L(lang, "Integrations", "التكامل")}</h3><p>${L(lang, "How Orca talks to C, Python and JavaScript.", "أوركا بتتكلم مع C وبايثون وجافاسكريبت إزاي.")}</p></a>
      <a class="card" href="/${lang}/book/"><h3>${L(lang, "The book", "الكتاب")}</h3><p>${L(lang, "The whole language in one PDF.", "اللغة كلها في PDF واحد.")}</p></a>
    </div>
  </div>
</section>`;
}

/* ----------------------------------------------------------- integrations */
const INTEG = [
  {
    name: "C",
    tag: ["call and be called", "نادي واتنادى"],
    p: ["The C ABI is the floor Orca stands on. Declare an external function and call it; export one and C calls you.", "لا حاجة لطبقة وسيطة: تعلن الدالة الخارجية وتناديها، أو تصدّرها فيناديها C."],
    code: `extern "C" fn abs(x: Int) -> Int

say abs(-7)`,
  },
  {
    name: "C++",
    tag: ["objects across the line", "كائنات عبر الحدود"],
    p: ["C++ libraries come in through a thin extern block. Classes stay on the C++ side; Orca sees functions and handles.", "مكتبات C++ بتدخل من بلوك extern رفيع. الكلاسات بتفضل في ناحية C++، وأوركا بتشوف دوال ومقابض."],
    code: `extern "cpp" fn engine_new() -> Handle
extern "cpp" fn engine_step(h: Handle, dt: Float)`,
  },
  {
    name: "Rust",
    tag: ["through the C ABI", "عن طريق C ABI"],
    p: ["A Rust crate marked extern \"C\" is a normal library to Orca. No bindings generator to keep in sync.", "أي crate في Rust معمول extern \"C\" بيبقى مكتبة عادية لأوركا. من غير مولد ربط تفضل تحدّثه."],
    code: `extern "C" fn parse_pcap(path: Str) -> Int`,
  },
  {
    name: "Python",
    tag: ["import and extend", "استورد ووسّع"],
    p: ["Orca modules load in Python like any other module, and Orca can call into Python where a library has no equal.", "وحدات أوركا بتتحمل في بايثون زي أي وحدة، وأوركا تنادي بايثون لما مكتبة ملهاش بديل."],
    code: `import orca
mod = orca.load("mylib.orca")
print(mod.classify(4))`,
  },
  {
    name: "JavaScript",
    tag: ["in the browser and Node", "في المتصفح وNode"],
    p: ["The same source compiles to WebAssembly, with a small JavaScript shim for the calls you make across the line.", "نفس المصدر بيتحول لويب أسمبلي، مع طبقة جافاسكريبت صغيرة للنداءات عبر الحدود."],
    code: `import { init, classify } from "./orca.js";
await init();
console.log(classify(4));`,
  },
  {
    name: "Go",
    tag: ["services side by side", "خدمات جنب بعض"],
    p: ["A Go service can call an Orca binary over its own protocol, or link it as a C library. Both stay simple.", "خدمة Go تنادي برنامج أوركا بالبروتوكول بتاعها، أو تربطه كمكتبة C. الاتنين بيفضلوا بسيطين."],
    code: `// go
out, _ := exec.Command("orca", "run", "job.orca").Output()`,
  },
  {
    name: "SQL",
    tag: ["typed queries", "استعلامات بأنواع"],
    p: ["The standard library carries a typed query layer: a column that changes type is a compile error, not a surprise in production.", "المكتبة القياسية فيها طبقة استعلام بأنواع: العمود اللي بيتغير نوعه بيبقى خطأ ترجمة، مش مفاجأة في الإنتاج."],
    code: `let rows = db.query("select id, name from users")
for r in rows
    say "\${r.id}: \${r.name}"`,
  },
  {
    name: "WebAssembly",
    tag: ["the same source", "نفس المصدر"],
    p: ["One flag builds for wasm32. Same language, same standard library subset, no second codebase.", "فلاج واحد بيبني لـwasm32. نفس اللغة، نفس الجزء من المكتبة، من غير كودبيس تاني."],
    code: `$ orca build --target wasm32`,
  },
];

export function integrationsPage(lang) {
  const cards = INTEG.map(
    (x) => `<article class="card">
      <div class="lang" style="border:0;padding:0;margin-bottom:12px"><span class="b">${x.name.slice(0, 2).toUpperCase()}</span><span>${x.name}<small>${x.tag[lang === "ar" ? 1 : 0]}</small></span></div>
      <p style="margin-bottom:14px">${x.p[lang === "ar" ? 1 : 0]}</p>
      <pre class="mini allow-select">${x.code.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>
    </article>`
  ).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Integrations", "التكامل")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px);max-width:20ch">${L(lang, "Speaks your other languages", "بتتكلم لغاتك التانية")}</h1>
    <p class="lead" style="max-width:62ch;color:var(--ink-2)">${L(
      lang,
      "A new language is only worth adopting if it fits the code you already run. Every bridge below is small, explicit and checked at compile time.",
      "اللغة الجديدة تستاهل تتبنى لو دخلت في الكود اللي شغال بالفعل. كل جسر هنا صغير وواضح ومتفّحص وقت الترجمة."
    )}</p>
    <div class="grid g3" style="margin-top:30px">${cards}</div>
  </div>
</section>`;
}

/* --------------------------------------------------------------- examples */
const EXAMPLES = [
  {
    id: "cli",
    h: ["A command-line tool", "أداة سطر أوامر"],
    p: [
      "Reads a file, counts something, prints a table. Starts in a few milliseconds and ships as one binary.",
      "بيقرا ملف، بيعد حاجة، بيطبع جدول. بيفتح في أجزاء من الثانية وبيطلع ملف واحد.",
    ],
    code: `import fs

let args = os.args()
let path = args[1]
let text = fs.read(path)
let lines = len(split(text, "\\n"))
say "\${path}: \${lines} lines"`,
  },
  {
    id: "http",
    h: ["A small HTTP service", "خدمة HTTP صغيرة"],
    p: [
      "A typed handler, a JSON response and structured logs, with the server in the standard library.",
      "معالج بأنواع، ورد JSON، وسجلات منظّمة، والسيرفر في المكتبة القياسية.",
    ],
    code: `import http
import json

fn health(req: http.Request) -> http.Response
    return http.json(200, {"ok": true})

let app = http.server()
app.get("/health", health)
app.listen(8080)`,
  },
  {
    id: "data",
    h: ["A data pipeline", "خط بيانات"],
    p: [
      "Read, filter, aggregate and write. The types catch a wrong column before the job runs.",
      "اقرا، فلتر، جمّع، واكتب. الأنواع بتلقط العمود الغلط قبل ما الشغل يشتغل.",
    ],
    code: `import csv
import json

let rows = csv.read("orders.csv")
let total = 0
for r in rows
    if r["status"] == "paid"
        total = total + int(r["amount"])
say json.stringify({"total": total})`,
  },
  {
    id: "wasm",
    h: ["In the browser", "في المتصفح"],
    p: [
      "The same function, compiled to WebAssembly, called from a page. No rewrite, no second implementation.",
      "نفس الدالة، متحولة لويب أسمبلي، بتتنادى من الصفحة. من غير إعادة كتابة ولا تنفيذ تاني.",
    ],
    code: `# orca
pub fn score(values: List<Int>) -> Int
    let s = 0
    for v in values
        s = s + v
    return s

# js
const { score } = await import("./app.js");
console.log(score([1, 2, 3]));`,
  },
];

export function examplesPage(lang) {
  const cards = EXAMPLES.map(
    (x) => `<article class="ex-card">
      <h2>${x.h[lang === "ar" ? 1 : 0]}</h2>
      <p>${x.p[lang === "ar" ? 1 : 0]}</p>
      <div class="win"><div class="win-bar"><i></i><i></i><i></i><b>${x.id}</b></div>
      <pre class="allow-select">${x.code.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre></div>
    </article>`
  ).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Examples", "تطبيقات")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "What people build with it", "الناس بتبني بيها إيه")}</h1>
    <p class="lead" style="max-width:60ch;color:var(--ink-2)">${L(
      lang,
      "Four shapes that cover most of the work: a tool, a service, a pipeline and a browser build. Each one starts from the standard library.",
      "أربع أشكال بتغطي معظم الشغل: أداة، خدمة، خط بيانات، وبناء للمتصفح. كلها بتبدأ من المكتبة القياسية."
    )}</p>
    <div class="ex-grid">${cards}</div>
    <div class="card" style="margin-top:26px">
      <h3>${L(lang, "Run them yourself", "شغّلها بنفسك")}</h3>
      <p>${L(lang, "Every example on this page also runs in the playground, in the browser, in the sandbox.", "كل مثال هنا بيشتغل كمان في الـplayground، في المتصفح، جوه الصندوق المعزول.")}</p>
      <p style="margin-top:12px"><a class="btn sm" href="/${lang}/playground/">${L(lang, "Open the playground", "افتح الـplayground")}${ICONS.arrow}</a></p>
    </div>
  </div>
</section>`;
}

/* ------------------------------------------------------------- playground */
export function playgroundPage(lang) {
  return `<section class="band" style="padding-bottom:12px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Playground", "جرّبها")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "Write it. Run it. See the real output.", "اكتبها. شغّلها. شوف النتيجة الحقيقية.")}</h1>
    <p class="lead" style="max-width:62ch;color:var(--ink-2)">${L(
      lang,
      "This is the same engine the lessons use. Your code runs in a sandbox in the page, with a time limit, and the output you see is the output the program produced.",
      "ده نفس المحرك اللي الدروس بتستخدمه. كودك بيشتغل في صندوق معزول جوه الصفحة، بحد زمني، والمخرجات اللي بتشوفها هي اللي البرنامج طلعها."
    )}</p>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap"><div data-playground></div></div>
</section>
<section class="band paper">
  <div class="wrap">
    <div class="grid g3">
      <div class="card"><h3>${L(lang, "Sandboxed", "معزول")}</h3><p>${L(lang, "The code runs in a worker with no page access, no storage and no network, and it is stopped after four seconds.", "الكود بيشتغل في worker من غير وصول للصفحة ولا تخزين ولا شبكة، وبيتوقف بعد أربع ثواني.")}</p></div>
      <div class="card"><h3>${L(lang, "Arabic in, Arabic out", "عربي داخل وعربي خارج")}</h3><p>${L(lang, "Strings print in the direction they should, and numbers stay Latin, the way a terminal prints them.", "النصوص بتطبع في الاتجاه الصح، والأرقام تفضل لاتينية زي الترمنال.")}</p></div>
      <div class="card"><h3>${L(lang, "Real errors", "أخطاء حقيقية")}</h3><p>${L(lang, "A mistake shows the line and what the compiler expected, instead of a blank page.", "الغلط بيبان مع رقم السطر والمترجم كان متوقع إيه، بدل صفحة فاضية.")}</p></div>
    </div>
  </div>
</section>`;
}


/* The four stages of the path. Chapters are grouped by position, so the stage
   names stay honest even when the book grows a chapter. */
export function roadmapBlock(lang) {
  const stages = [
    { key: "s1", title: { en: "Basics", ar: "الأساسيات" }, note: { en: "Print, values, decisions, loops", ar: "الطباعة والقيم والقرارات واللف" } },
    { key: "s2", title: { en: "Data and functions", ar: "بيانات ودوال" }, note: { en: "Lists, maps, functions, errors", ar: "القوائم والخرايط والدوال والأخطاء" } },
    { key: "s3", title: { en: "Files and network", ar: "ملفات وشبكة" }, note: { en: "Files, HTTP, concurrency, interop", ar: "الملفات وHTTP والتزامن والربط" } },
    { key: "s4", title: { en: "Projects", ar: "مشاريع" }, note: { en: "Build something end to end", ar: "ابنِ حاجة كاملة من الأول للآخر" } },
  ];
  const n = CHAPTERS.length;
  const bounds = [0, Math.round(n * 0.3), Math.round(n * 0.6), Math.round(n * 0.85), n];
  return `<div class="roadmap" id="roadmap">
    ${stages.map((st, i) => {
      const chs = CHAPTERS.slice(bounds[i], bounds[i + 1]);
      const first = chs[0]?.lessons?.[0];
      return `<article class="rm-stage">
        <header><span class="rm-no">${i + 1}</span><h3>${st.title[lang]}</h3></header>
        <p class="fine">${st.note[lang]}</p>
        <ul class="rm-chs">${chs.map((c) => `<li><a href="/${lang}/contents/#ch-${c.id}"><b>${N(lang, c.no)}</b> ${c.title[lang]}</a></li>`).join("")}</ul>
        ${first ? `<a class="btn sm" href="/${lang}/learn/${first}/">${L(lang, "Start this stage", "ابدأ المرحلة")}${ICONS.arrow}</a>` : ""}
      </article>`;
    }).join("")}
  </div>`;
}

export function exercisesPage(lang) {
  const courseIds = COURSE.flatMap((c) => c.lessons);
  const byChapter = [{ id: "course", no: "★", title: { en: "Start here — the course", ar: "ابدأ من هنا — المنهج" }, lessons: courseIds }, ...CHAPTERS].map((c) => {
    const rows = [];
    for (const id of c.lessons) {
      const l = LESSONS.find((x) => x.id === id);
      if (!l) continue;
      l.steps.forEach((st, i) => {
        if (st.kind !== "exercise") return;
        const kind = st.ex && st.ex.kind ? st.ex.kind : "code";
        const task = String((st.say && (st.say[lang] || st.say.en)) || "").replace(/<[^>]+>/g, "").slice(0, 110);
        rows.push(`<li class="exrow"><a href="/${lang}/learn/${l.id}/?step=${i + 1}">
          <span class="exk exk-${kind}">${kind === "written" ? L(lang, "written", "مكتوب") : kind === "project" ? L(lang, "project", "مشروع") : kind === "any" ? L(lang, "your own output", "مخرجك") : L(lang, "code", "كود")}</span>
          <span class="ext">${task}</span>
          <span class="exl">${l.title[lang]}</span></a></li>`);
      });
    }
    if (!rows.length) return "";
    return `<details class="toc-ch" ${c.id === "course" ? "open" : ""}>
      <summary><span class="toc-no">${N(lang, c.no)}</span><b>${c.title[lang]}</b><span class="fine">${N(lang, rows.length)}</span></summary>
      <ul class="exlist">${rows.join("")}</ul>
    </details>`;
  }).join("");
  const total = LESSONS.reduce((a, l) => a + l.steps.filter((st) => st.kind === "exercise").length, 0);
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Exercises", "التمارين")}</span>
    <h1>${L(lang, "Every exercise, in one list", "كل التمارين في قائمة واحدة")}</h1>
    <p class="lead" style="max-width:62ch;color:var(--ink-2)">${L(
      lang,
      `${total} exercises across the whole book. Each one opens the lesson on that exact step, with the editor ready.`,
      `${total} تمرين على مستوى الكتاب. كل واحد بيفتح الدرس على نفس الخطوة والمحرر جاهز.`
    )}</p>
    <div class="card" style="margin-top:22px">${byChapter}</div>
  </div>
</section>`;
}

/* ------------------------------------------------------------------- book */
const AR_DIGITS = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
/* a count inside an Arabic sentence is written in Arabic digits, like the rest of the site */
const N = (lang, n) => (lang === "ar" ? AR_DIGITS(n) : String(n));
const bookLine = (lang, ed) => {
  const m = BOOKMETA[ed] || { pages: 0, mb: "0" };
  return lang === "ar"
    ? `${AR_DIGITS(m.pages)} صفحة · ${AR_DIGITS(m.mb).replace(".", "٫")} ميجا · ${ed === "ar" ? "عربي" : "إنجليزي"}`
    : `${m.pages} pages · ${m.mb} MB · ${ed === "ar" ? "Arabic" : "English"}`;
};

export function bookPage(lang) {
  const ex = LESSONS.reduce((a, l) => a + l.steps.filter((st) => st.kind === "exercise").length, 0);
  const chapters = CHAPTERS.map((c) => {
    const ls = c.lessons.map((id) => LESSONS.find((l) => l.id === id)).filter(Boolean);
    return `<details class="toc-ch">
      <summary><span class="toc-no">${N(lang, c.no)}</span><b>${c.title[lang].replace(/`/g, "")}</b><span class="fine">${N(lang, ls.length)}</span></summary>
      <p class="toc-map"><a href="/${lang}/mindmaps/#${c.id}">${L(lang, "The chapter's mind map", "الخريطة الذهنية للفصل")}</a></p>
      <ul class="toc-list">${ls.map((l) => `<li><a href="/${lang}/read/#${l.id}">${l.title[lang] || l.no}</a></li>`).join("")}</ul>
    </details>`;
  }).join("");
  const cover = (ed) => `<span class="bk" dir="ltr"><img src="/assets/img/book-${ed}.webp" width="620" height="880" alt="${ed === "ar" ? L(lang, "Cover of the Arabic edition: a boat on a still sea, and under it an orca with a program wound round it", "غلاف النسخة العربية: مركب على بحر هادي، وتحته حوت أوركا ملفوف حواليه برنامج") : L(lang, "Cover of the English edition", "غلاف النسخة الإنجليزية")}"></span>`;
  const edition = (ed, h, p) => `<article class="book" id="${ed}">${cover(ed)}<div><h3>${h}</h3><p>${p}</p>
          <p class="bk-go"><a class="btn" href="/${ed}/book/download/orca-${ed}.pdf?v=${(BOOKMETA[ed] || {}).bytes || 0}" download>${L(lang, "Download the PDF", "نزّل الـPDF")}${ICONS.arrow}</a>
             <a class="btn ghost" href="/${ed}/read/">${L(lang, "Read in the browser", "اقرا في المتصفح")}</a></p>
          <p class="fine">${bookLine(lang, ed)}</p></div></article>`;
  return `<section class="bk-hero"><div class="wrap">
    <div>
      <span class="eyebrow">${L(lang, "The book", "الكتاب")}</span>
      <h1>${L(lang, "Calm surface. Deep power.", "سطح هادئ، قوة عميقة")}</h1>
      <p class="lead">${L(
        lang,
        "Orca, from the first line to building your own compiler. Two editions with the same content as the lessons here, and every printed output checked against the reference implementation.",
        "أوركا من أول سطر لحد ما تبني كومبايلر بنفسك. نسختين بنفس محتوى الدروس اللي هنا، وكل مخرج مطبوع فيها متأكد من التنفيذ المرجعي."
      )}</p>
      <div class="bk-facts">${[[CHAPTERS.length, "chapters", "فصل"], [LESSONS.length, "lessons", "درس"], [ex, "exercises", "تمرين"], [CHAPTERS.length, "mind maps", "خريطة ذهنية"]].map(([n, en, ar]) => `<span><b>${N(lang, n)}</b> ${L(lang, en, ar)}</span>`).join("")}</div>
    </div>
    <a class="bk-big" href="/${lang}/read/" aria-label="${L(lang, "Read the book", "اقرا الكتاب")}">${cover(lang)}</a>
  </div></section>
<section class="band">
  <div class="wrap">
    <div class="grid g2" data-gate="book">
      ${edition("ar", "أوركا — الكتاب الكامل", L(lang, "The Arabic edition: every example, every exercise, the full index, and a mind map for each chapter at the end.", "النسخة العربية: كل مثال وكل تمرين والفهرس كامل، وخريطة ذهنية لكل فصل في الآخر."))}
      ${edition("en", "Orca — The Complete Guide", L(lang, "The English edition, for everyone else on the team. The same chapters and the same maps.", "النسخة الإنجليزية لباقي الفريق. نفس الفصول ونفس الخرايط."))}
    </div>
    <div class="bk-maps"><div><h2>${L(lang, "A mind map for every chapter", "خريطة ذهنية لكل فصل")}</h2><p>${L(lang, "The lessons are the branches, and the words each one teaches stand under it. Look at it before you read, and again to go over it.", "الدروس هي الفروع، وتحت كل فرع الكلمات اللي بيشرحها. بص عليها قبل ما تقرا، وتاني وانت بتراجع.")}</p><a class="btn" href="/${lang}/mindmaps/">${L(lang, "Open the maps", "افتح الخرايط")}${ICONS.arrow}</a> <a class="btn ghost" href="/${lang}/map/">${L(lang, "The language map", "خريطة اللغة كلها")}</a></div><a class="mm-stage" href="/${lang}/mindmaps/#ch08">${chapterMap(lang, CHAPTERS[7], LESSONS, { link: false })}</a></div>
    <div class="card" style="margin-top:30px" id="contents">
      <h3 style="margin-top:0">${L(lang, "What is inside", "اللي جوه الكتاب")}</h3>
      <p class="fine" style="margin:0 0 14px">${L(lang, `${LESSONS.length} lessons in ${CHAPTERS.length} chapters — open a chapter to see its lessons. The printed PDF has its own longer index.`, `${N(lang, LESSONS.length)} درس في ${N(lang, CHAPTERS.length)} فصل — افتح فصل تشوف دروسه. الفهرس المطبوع في الـPDF أطول من ده.`)}</p>
      ${chapters}
    </div>
  </div>
</section>`;
}

/* ----------------------------------------------------------------- poster */
export function posterPage(lang) {
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Beta programme", "برنامج النسخة التجريبية")}</span>
    <h1 style="font-size:clamp(30px,3.8vw,48px)">${L(lang, "The beta poster", "بوستر النسخة التجريبية")}</h1>
  </div>
  <div class="wrap" style="margin-top:24px">
    <div class="bigposter" id="poster">
      <div class="bp-grid">
        <div class="bp-side">
          <img class="bp-logo" src="/assets/img/logo-lockup.svg" alt="Orca — Programming Language">
          <p class="bp-ar" lang="ar" dir="rtl">لغة برمجة جديدة<br>سهلة في الأول، قوية من جوه</p>
          <p class="bp-en" lang="en" dir="ltr">A new programming language.<br>Easy at first. Powerful inside.</p>
          <div class="bp-tags">
            <span lang="ar" dir="rtl">نسخة تجريبية</span><span lang="en" dir="ltr">Beta</span>
            <span lang="ar" dir="rtl">وصول مبكر</span><span lang="en" dir="ltr">Early access</span>
            <span lang="ar" dir="rtl">تابشارك</span><span lang="en" dir="ltr">TabShark</span>
          </div>
        </div>
        <div class="bp-main">
          <div class="bp-code" dir="ltr">
            <div class="bp-code-bar"><i></i><i></i><i></i><b>hello.orca</b></div>
            <pre>let who = "world"
say "hello, \${who}"
say 2 + 3 * 4</pre>
            <div class="bp-out"><span>$</span> orca run hello.orca
<div>hello, world</div><div>14</div></div>
          </div>
          <div class="bp-cta">
            <span class="bp-qr" aria-hidden="true"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff"/><g fill="#262335"><rect x="8" y="8" width="24" height="24"/><rect x="68" y="8" width="24" height="24"/><rect x="8" y="68" width="24" height="24"/><rect x="16" y="16" width="8" height="8" fill="#fff"/><rect x="76" y="16" width="8" height="8" fill="#fff"/><rect x="16" y="76" width="8" height="8" fill="#fff"/><rect x="44" y="12" width="6" height="6"/><rect x="56" y="20" width="6" height="6"/><rect x="44" y="32" width="6" height="6"/><rect x="12" y="44" width="6" height="6"/><rect x="24" y="52" width="6" height="6"/><rect x="40" y="44" width="6" height="6"/><rect x="52" y="52" width="6" height="6"/><rect x="64" y="44" width="6" height="6"/><rect x="76" y="52" width="6" height="6"/><rect x="44" y="64" width="6" height="6"/><rect x="56" y="72" width="6" height="6"/><rect x="68" y="64" width="6" height="6"/><rect x="80" y="76" width="6" height="6"/></g></svg></span>
            <div>
              <b lang="ar" dir="rtl">انضم للتجربة على ديسكورد</b>
              <b lang="en" dir="ltr">Join the beta on Discord</b>
              <small>discord.gg/HuGbfFJ6km</small>
            </div>
          </div>
          <div class="bp-foot">
            <span>orca.tabshark.cv</span>
            <span class="bp-powered"><img src="/assets/img/wordmark.svg" alt="TabShark"> Powered by TabShark</span>
          </div>
        </div>
      </div>
    </div>
    <div class="poster-actions">
      <button class="btn" type="button" onclick="window.print()">${L(lang, "Print / save as PDF", "اطبع / احفظ PDF")}</button>
      <a class="btn ghost" href="${SITE.discord}" rel="noopener">${L(lang, "Join the beta", "انضم للتجربة")}${ICONS.arrow}</a>
    </div>
    <p class="install-note">${L(lang, "The poster is bilingual on purpose: the Arabic and the English sit on the same card, so one print works for both audiences.", "البوستر باللغتين عن قصد: العربي والإنجليزي على نفس الكارت، فطبعة واحدة تكفي الاتنين.")}</p>
  </div>
</section>`;
}

/* ------------------------------------------------------------------- auth */
export function authPage(lang) {
  const providers = [
    ["google", "Google", "Google"],
    ["discord", "Discord", "Discord"],
    ["github", "GitHub", "GitHub"],
    ["linkedin", "LinkedIn", "LinkedIn"],
  ]
    .map(
      ([k, en]) => `<a class="btn ghost prov" href="${SITE.api}/auth/${k}/start">
        <span class="pdot p-${k}"></span>${L(lang, "Continue with " + en, "كمّل بحساب " + en)}</a>`
    )
    .join("");

  return `<section class="band">
  <div class="wrap auth-wrap">
    <div class="auth-copy">
      <span class="eyebrow">${L(lang, "Account", "الحساب")}</span>
      <h1 style="font-size:clamp(30px,3.8vw,46px)">${L(lang, "Sign in with your TabShark account", "ادخل بحساب تابشارك")}</h1>
      <p class="lead" style="color:var(--ink-2)">${L(
        lang,
        "One account for TabShark and Orca: the same email, the same sign-in, no second password to keep. Your lesson progress and your book downloads follow the account.",
        "حساب واحد لتابشارك وأوركا: نفس الإيميل، نفس الدخول، من غير باسورد تاني تحفظه. تقدمك في الدروس وتحميلات الكتاب بيمشوا مع الحساب."
      )}</p>
      <ul class="ticks">
        <li>${L(lang, "Your progress in every lesson, saved on the account", "تقدمك في كل درس، محفوظ على الحساب")}</li>
        <li>${L(lang, "The two book PDFs", "نسختي الكتاب PDF")}</li>
        <li>${L(lang, "The playground, with your saved programs", "الـplayground، وبرامجك المحفوظة")}</li>
      </ul>
    </div>
    <div class="auth-card">
      <h3 style="margin-bottom:6px">${L(lang, "Continue with", "كمّل بـ")}</h3>
      <p style="color:var(--muted);font-size:14px;margin-bottom:16px">${L(lang, "TabShark signs you in. Orca never sees your password.", "تابشارك هو اللي بيدخلك. أوركا مش بتشوف الباسورد بتاعك.")}</p>
      <div class="provs">${providers}</div>
      <p class="auth-note">${L(
        lang,
        "Already signed in on tabshark.cv in this browser? The session is picked up when the two share it. If it is not picked up yet, sign in again here.",
        "مسجل دخول على tabshark.cv في المتصفح ده؟ السيشن بتتقرا لما الاتنين يشاركوها. لو لسه مش متقراية، سجّل الدخول هنا تاني."
      )}</p>
    </div>
  </div>
</section>`;
}


/* ------------------------------------------------------------------ index */
export function contentsPage(lang) {
  const L2 = (en, ar) => (lang === "ar" ? ar : en);
  const byId = new Map(LESSONS.map((l) => [l.id, l]));
  const course = COURSE.flatMap((c) => c.lessons).map((id) => byId.get(id)).filter(Boolean);
  const ref = CHAPTERS.map((c) => ({
    no: c.no,
    title: c.title[lang],
    glossary: (c.summary && c.summary[lang]) || "",
    mistake: c.mistake,
    takeaways: c.takeaways,
    lessons: c.lessons.map((id) => byId.get(id)).filter(Boolean),
  }));
  const exCount = (l) => l.steps.filter((s) => s.kind === "exercise").length;
  const item = (l, n) => `<a class="ix-row" href="/${lang}/learn/${l.id}/" data-q="${(l.title[lang] + " " + l.no).toLowerCase()}">
      <span class="ix-n">${N(lang, n)}</span><span class="ix-t">${l.title[lang]}</span><span class="ix-x"><bdi>${N(lang, exCount(l))} ${L2("exercises", "تمرين")}</bdi></span><span class="ix-m"><bdi>${N(lang, l.minutes)} ${L2("min", "د")}</bdi></span></a>`;
  const courseRows = course.map((l, i) => item(l, String(i + 1))).join("");
  const refBlocks = ref.map((c) => `<div class="ix-ch" id="ch-${c.no}">
      <h4><span class="ix-chno">${N(lang, String(c.no).padStart(2, "0"))}</span> ${c.title}</h4>
      ${c.glossary ? `<p class="ix-gloss">${c.glossary.replace(/\*\*/g, "")}</p>` : ""}
      <div class="ix-rows">${c.lessons.map((l, i) => item(l, c.no + "." + (i + 1))).join("")}</div>
      ${chapterMistake(lang, c)}${chapterTakeaways(lang, c)}
    </div>`).join("");
  const totalLessons = LESSONS.length;
  const totalSteps = LESSONS.reduce((a, l) => a + l.steps.length, 0);

  return `<section class="band ixband"><div class="wrap ixwrap">
  <div class="wrap">
    <div class="ixhead">
      <span class="eyebrow">${L2("Contents", "الفهرس")}</span>
      <h2>${L2("Everything on Orca, on one page", "كل حاجة في أوركا، في صفحة واحدة")}</h2>
      <p>${L2(`${totalLessons} lessons · ${totalSteps} steps · the full book`, `${N("ar", totalLessons)} درس · ${N("ar", totalSteps)} خطوة · والكتاب كامل`)}</p>
      <label class="searchbox ixsearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input type="search" data-ix-search placeholder="${L2("Find a lesson, a chapter, a page", "دوّر على درس أو فصل أو صفحة")}" aria-label="${L2("Search", "بحث")}"></label>
    </div>

    <nav class="ixnav" aria-label="${L2("Sections", "الأقسام")}">
      <a href="#course">${L2("Start here", "ابدأ من هنا")}</a>
      <a href="#reference">${L2("Reference", "المرجع")}</a>
      <a href="#more">${L2("More", "كمان")}</a>
    </nav>

    <section id="course" class="ixsec">
      <h3>${L2("Start here — the beginner course", "ابدأ من هنا — مسار المبتدئ")}</h3>
      <p class="ixsub">${L2(`${course.length} lessons, one program at a time`, `${N("ar", course.length)} درس، برنامج في كل خطوة`)}</p>
      <div class="ix-rows">${courseRows}</div>
    </section>

    <section id="reference" class="ixsec">
      <h3>${L2("Reference — chapter by chapter", "المرجع — فصل ورا فصل")}</h3>
      <p class="ixsub">${L2(`${ref.length} chapters, the same order as the book`, `${N("ar", ref.length)} فصل، بنفس ترتيب الكتاب`)}</p>
      ${refBlocks}
    </section>

    <section id="more" class="ixsec">
      <h3>${L2("More", "كمان")}</h3>
      <div class="ix-links">
        <a href="/${lang}/book/"><b>${L2("The book", "الكتاب")}</b><span>${L2("PDF, Arabic and English", "PDF، عربي وإنجليزي")}</span></a>
        <a href="/${lang}/playground/"><b>${L2("Playground", "الـplayground")}</b><span>${L2("Run code in the page", "شغّل كود في الصفحة")}</span></a>
        <a href="/${lang}/features/"><b>${L2("Features", "المميزات")}</b><span>${L2("What the language gives you", "اللغة بتقدم إيه")}</span></a>
        <a href="/${lang}/integrations/"><b>${L2("Integrations", "التكامل")}</b><span>${L2("C, Python, JS, SQL", "C وبايثون وجافاسكريبت وSQL")}</span></a>
        <a href="/${lang}/examples/"><b>${L2("Examples", "تطبيقات")}</b><span>${L2("CLI, service, pipeline", "أداة، خدمة، خط بيانات")}</span></a>
        <a href="/${lang}/stdlib/"><b>${L2("Library", "المكتبة")}</b><span>${L2("The standard library", "المكتبة القياسية")}</span></a>
      </div>
    </section>
  </div></div>
</section>
<script src="/assets/js/contents.js" defer></script>`;
}

const LIBRARY_CODE = fs.readFileSync(new URL("../../site/assets/data/library.orca", import.meta.url), "utf8");

export function projectsPage(lang) {
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const code = esc(LIBRARY_CODE);
  const concepts = [
    ["Structs as records", "بُنى كبيانات",
      "Book, Member and Library hold fields; Library holds the whole system in one value.",
      "Book وMember وLibrary بيحفظوا حقول، وLibrary بيحتفظ بالنظام كله في قيمة واحدة."],
    ["Traits and impl", "traits وimpl",
      "Summary is a trait with one method; Library implements it, so any code that asks for Summary can take a Library.",
      "Summary هو trait بميثود واحدة، وLibrary بينفّذها، فأي كود بيطلب Summary يقدر ياخد Library."],
    ["Result and catch", "Result وcatch",
      "Every operation that can fail returns Result, and the caller handles the error with catch.",
      "أي عملية ممكن تفشل بترجّع Result، واللي بينادي بيتعامل مع الخطأ بـcatch."],
    ["Map for lookups", "Map للبحث",
      "books, members and loans are Maps keyed by id or name, so a lookup does not scan a list.",
      "books وmembers وloans كلهم Map بمفتاح id أو اسم، فالبحث مش بيمشي على القايمة كلها."],
    ["Queue for holds", "Queue للطلبات",
      "Reservations are first come, first served: enqueue on the way in, dequeue on the way out.",
      "الحجوزات بالدور: enqueue عند الدخول وdequeue عند الخروج."],
    ["Stack for history", "Stack للسجل",
      "The audit trail is a stack: the last thing that happened is the first thing you read.",
      "سجل التغييرات ستاك: آخر حاجة حصلت هي أول حاجة تقراها."],
    ["Set for tags", "Set للوسوم",
      "Tags cannot repeat, so a Set is the honest type for them.",
      "الوسوم مش بتتكرر، فـSet هو النوع الصح ليها."],
    ["List and sort_by", "List وsort_by",
      "The popularity report builds a list and sorts it by loans, highest first.",
      "تقرير الأكثر استعارة بيبني قايمة ويرتّبها بعدد الإعارات، الأعلى الأول."],
  ];
  const conceptRows = concepts.map(([en, ar, bodyEn, bodyAr]) => `<li><b>${L(lang, en, ar)}</b><span>${L(lang, bodyEn, bodyAr)}</span></li>`).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Project", "مشروع")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "A library system, end to end", "نظام مكتبة، من أوله لآخره")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "One program, 105 lines, no libraries beyond the standard one: books and members, loans that can fail, reservations in a queue, an audit trail in a stack and a popularity report. Press run and it prints real output.",
      "برنامج واحد، ١٠٥ سطر، من غير أي مكتبة بره المكتبة القياسية: كتب وأعضاء، إعارات ممكن تفشل، حجوزات في طابور، سجل في ستاك، وتقرير بالأكثر استعارة. دوس شغّل وشوف مخرجات حقيقية."
    )}</p>
    <p><a class="btn" href="/${lang}/playground/?sample=library">${L(lang, "Run it", "شغّله")}</a> <a class="btn ghost" href="/${lang}/license/">${L(lang, "Licence: Apache 2.0", "الترخيص: Apache 2.0")}</a></p>
    <div class="win" style="margin-top:22px"><div class="win-bar"><i></i><i></i><i></i><b>library.orca</b></div>
      <pre class="allow-select" style="max-height:520px;overflow:auto">${code}</pre></div>
    <h2 style="margin-top:34px">${L(lang, "What it uses", "بيستخدم إيه")}</h2>
    <ul class="concept-list">${conceptRows}</ul>
    <div class="card" style="margin-top:22px">
      <h3>${L(lang, "Expected output", "المخرجات المتوقعة")}</h3>
      <pre class="allow-select">City Library: 3 titles, 2 members, 0 events
Sara borrowed Orca in Practice
Omar borrowed Orca in Practice
error: all copies of Orca in Practice are out
Omar returned Orca in Practice
Omar borrowed Orca in Practice
error: no member Nour
Sara borrowed Data Structures
available 1: 0
available 2: 0
next hold: [Omar, 2]
most borrowed: [[2, Orca in Practice], [1, Data Structures], [0, Async Patterns]]
history: 5 events, last: Sara took Data Structures</pre>
    </div>
  </div>
</section>`;
}

export function dbPage(lang) {
  const rows = [
    ["apex.open(name)", "افتح مشروع باسم", "Opens a project by name and returns a handle."],
    ["d.insert(table, row)", "ضيف صف", "Inserts a row (a map) and returns its id."],
    ["d.get(table, id)", "هات صف", "Returns one row by id, or none."],
    ["d.all(table)", "هات الجدول", "Returns every row in the table."],
    ["d.where(table, match)", "هات المطابق", "Returns the rows whose fields match the map you pass."],
    ["d.update(table, id, patch)", "عدّل صف", "Changes the fields in the patch and keeps the id."],
    ["d.delete(table, id)", "امسح صف", "Removes the row."],
    ["d.count(table)", "عدّ", "How many rows the table holds."],
  ];
  const trs = rows.map(([sig, ar, en]) => `<tr><td><code>${sig}</code></td><td>${L(lang, en, ar)}</td></tr>`).join("");
  const oldName = L(
    lang,
    "`db` is the old name of the same object: code written before the rename still runs, and new code should say `apex`.",
    "`db` هو الاسم القديم لنفس الكائن: أي كود اتكتب قبل التغيير لسه شغال، والكود الجديد يقول `apex`."
  );
  const limits = [
    ["2,000 writes / day / project", "٢٠٠٠ كتابة في اليوم لكل مشروع"],
    ["10,000 reads / day / project", "١٠٠٠٠ قراءة في اليوم لكل مشروع"],
    ["4 KB per row", "٤ كيلوبايت للصف"],
    ["5,000 rows per table", "٥٠٠٠ صف للجدول"],
  ].map(([en, ar]) => `<li>${L(lang, en, ar)}</li>`).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Database", "قاعدة بيانات")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "Tables that outlive the program", "جداول بتعيش بعد ما البرنامج يخلص")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "Apex gives a program tables on the server: the code runs in your browser, the rows stay when you close the tab and come back on another device. You open a project, get a key, and every call returns a Result.",
      "مكتبة Apex بتدّي البرنامج جداول على السيرفر: الكود بيشتغل في متصفحك، والصفوف بتفضل موجودة لما تقفل التاب وترجع من جهاز تاني. بتفتح مشروع، بتاخد مفتاح، وكل نداء بيرجع Result."
    )}</p>
    <div class="card" style="border-color:#F59E0B;background:#FFF8E7">
      <h3>${L(lang, "Before you put anything in it", "قبل ما تحط أي حاجة")}</h3>
      <p>${L(
        lang,
        "These rows live on our server, not on your device. They are not private: do not store passwords, keys, phone numbers, addresses or anything personal. Treat every table as public notes for a lesson.",
        "الصفوف دي محفوظة على السيرفر بتاعنا، مش على جهازك. وهي مش خاصة: متحطش فيها باسوردات ولا مفاتيح ولا أرقام تليفونات ولا عناوين ولا أي بيانات شخصية. اعتبر كل جدول ملاحظات عامة لدرس."
      )}</p>
    </div>
    <h2 style="margin-top:28px">${L(lang, "The calls", "النداءات")}</h2>
    <table class="api-table"><thead><tr><th>${L(lang, "Call", "النداء")}</th><th>${L(lang, "What it does", "بيعمل إيه")}</th></tr></thead><tbody>${trs}</tbody></table>
    <p class="fine" style="margin-top:10px">${oldName}</p>
    <h2 style="margin-top:28px">${L(lang, "Limits", "الحدود")}</h2>
    <ul>${limits}</ul>
    <h2 style="margin-top:28px">${L(lang, "Try it", "جرّبها")}</h2>
    <p><a class="btn" href="/${lang}/playground/?sample=db">${L(lang, "Open the example", "افتح المثال")}</a></p>
  </div>
</section>`;
}

export function interopPage(lang) {
  const LANGS = [
    ["js", "JavaScript", "حقيقي في المتصفح", true, `extern fn json_parse(s: String) -> String from "js"`],
    ["typescript", "TypeScript", "حقيقي في المتصفح", true, `extern fn slug(s: String) -> String from "typescript"`],
    ["python", "Python", "محاكاة في المتصفح", false, `extern fn parse(s: String) -> String from "python"`],
    ["go", "Go", "محاكاة في المتصفح", false, `extern fn greet(name: String) -> String from "go"`],
    ["rust", "Rust", "محاكاة في المتصفح", false, `extern fn hash(s: String) -> Int from "rust"`],
    ["c", "C", "محاكاة في المتصفح", false, `extern fn strlen(s: String) -> Int from "c"`],
    ["cpp", "C++", "محاكاة في المتصفح", false, `extern fn sort(xs: List) -> List from "cpp"`],
    ["csharp", "C#", "محاكاة في المتصفح", false, `extern fn upper(s: String) -> String from "csharp"`],
    ["java", "Java", "محاكاة في المتصفح", false, `extern fn uuid() -> String from "java"`],
    ["ruby", "Ruby", "محاكاة في المتصفح", false, `extern fn titleize(s: String) -> String from "ruby"`],
    ["php", "PHP", "محاكاة في المتصفح", false, `extern fn strip_tags(s: String) -> String from "php"`],
    ["swift", "Swift", "محاكاة في المتصفح", false, `extern fn format(n: Int) -> String from "swift"`],
    ["kotlin", "Kotlin", "محاكاة في المتصفح", false, `extern fn join(xs: List, sep: String) -> String from "kotlin"`],
    ["lua", "Lua", "محاكاة في المتصفح", false, `extern fn eval_expr(s: String) -> Int from "lua"`],
    ["dart", "Dart", "محاكاة في المتصفح", false, `extern fn clamp(n: Int, lo: Int, hi: Int) -> Int from "dart"`],
    ["elixir", "Elixir", "محاكاة في المتصفح", false, `extern fn reverse(s: String) -> String from "elixir"`],
    ["r", "R", "محاكاة في المتصفح", false, `extern fn mean(xs: List) -> Float from "r"`],
    ["julia", "Julia", "محاكاة في المتصفح", false, `extern fn fib(n: Int) -> Int from "julia"`],
    ["zig", "Zig", "محاكاة في المتصفح", false, `extern fn checksum(s: String) -> Int from "zig"`],
    ["bash", "Bash", "محاكاة في المتصفح", false, `extern fn run(cmd: String) -> String from "bash"`],
  ];
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const rows = LANGS.map(([id, name, ar, real, sample]) => `<tr>
      <td><b>${name}</b><br><code>${id}</code></td>
      <td><code>${esc(sample)}</code></td>
      <td>${real ? `<span class="pill ok">${L(lang, "real in the browser", "حقيقي في المتصفح")}</span>` : `<span class="pill sim">${L(lang, "simulated here", "محاكاة هنا")}</span>`}</td>
    </tr>`).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Interop", "التكامل")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "Call another language with one line", "نادي لغة تانية بسطر واحد")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "Orca talks to other languages through extern functions. The signature is Orca; the body belongs to the other language.",
      "أوركا بتكلّم اللغات التانية بدوال extern. التوقيع بأوركا، والجسم بتاع اللغة التانية."
    )}</p>
    <pre class="allow-select">extern fn json_parse(s: String) -> String from "js"

say json_parse("{\"a\": 1}")</pre>
    <div class="card" style="border-color:#F59E0B;background:#FFF8E7;margin-top:18px">
      <h3>${L(lang, "What actually runs in the browser", "إيه اللي بيشتغل فعلًا في المتصفح")}</h3>
      <p>${L(
        lang,
        "JavaScript and TypeScript run for real: the Orca engine is JavaScript, so those calls execute. Every other language is a simulation in the playground: the call returns a value labelled simulated, and the docs say so. Nothing here pretends Python or Go is running in your browser.",
        "جافاسكريبت وتايبسكريبت بيشتغلوا فعلًا: محرك أوركا نفسه جافاسكريبت، فالنداءات دي بتنفّذ. أي لغة تانية في الملعب محاكاة: النداء بيرجع قيمة متعلمة simulated، والتوثيق بيقول كده. مفيش حاجة هنا بتدّعي إن بايثون أو Go بيشتغلوا في متصفحك."
      )}</p>
    </div>
    <h2 style="margin-top:26px">${L(lang, "The twenty", "العشرين لغة")}</h2>
    <table class="api-table"><thead><tr>
      <th>${L(lang, "Language", "اللغة")}</th><th>${L(lang, "From Orca", "من أوركا")}</th><th>${L(lang, "In the playground", "في الملعب")}</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <p style="margin-top:18px"><a class="btn" href="/${lang}/playground/?sample=interop">${L(lang, "Try the JS bridge", "جرّب جسر JS")}</a></p>
  </div>
</section>`;
}
