import { ICONS, SITE } from "../layout.mjs";

const C = {
  en: {
    title: "Orca — a programming language that is easy at first and powerful inside",
    desc: "Orca is a new programming language: easy at first, with structs, traits, generics, a standard library and errors that explain themselves in Arabic and English.",
    pill: `Orca ${SITE.version} · beta`,
    h1a: "Easy at first.",
    h1b: "Powerful inside.",
    lead: "A new programming language built for people who want to start today and still be here in five years. One line to install, three lines to your first program, and underneath it: types, structs, traits, generics, modules, a standard library that ships with it, and errors that tell you the line, the column and what to do next.",
    cta1: "Start with lesson 1",
    cta2: "Try it in the browser",
    install_label: "Install",
    install_note: "Beta: the toolchain opens in waves. Join the Discord and we send your invite.",
    note1: "Free while in beta",
    note2: "Windows · macOS · Linux",
    note3: "No account to read",
    stats: [
      ["1", "line to install", "One command, no setup, no dependencies to chase."],
      ["3", "lines to hello", "Open a file, write three lines, run it."],
      ["0", "surprises", "One obvious way to do the common thing, and errors that tell you what went wrong."],
      ["∞", "room to grow", "Structs, traits, generics and modules are in the language, not bolted on."],
    ],
    s_first: "The first ten minutes",
    s_first_sub: "Nothing to configure, nothing to download by hand. Install it, write it, run it.",
    steps: [
      ["Install", "One command in your terminal. The installer checks the file, puts `orca` on your path and stops there."],
      ["Write", "A file called <code>hello.orca</code>. Three lines: a function, a call, a string."],
      ["Run", "<code>orca run hello.orca</code>. The output is on the next line. No build step to learn first."],
    ],
    s_power: "Powerful inside",
    s_power_sub: "The easy part is the surface. Under it, the parts a serious program needs are part of the language, not a pile of add-ons.",
    features: [
      ["types", "Types that help, then get out of the way", "Types with inference, checked as the program runs: write like a scripting language and still get told when a value is the wrong shape. Structs, traits, generics and match when the shape matters."],
      ["speed", "Runs where you are", "The same engine runs in this page, in a Node process, and behind the CLI: no build step, no install, nothing to configure before the first line runs."],
      ["concurrency", "Tasks and channels in the language", "Start work, send values, wait for results, cancel it. They run on the engine scheduler, so the code reads the same as it will when they run in parallel."],
      ["stdlib", "A standard library worth the name", "Strings, collections, json, time, math, regex, crypto, base64, uuid, csv, env, path and http. One import path, documented in the book."],
      ["tools", "Tools that come with it", "A formatter, a linter, a REPL and a test runner that understands <code>test</code> blocks. Installed with the CLI, not assembled by hand."],
      ["interop", "Talks to the rest of your stack", "JavaScript and TypeScript bridges run for real today; the other languages on the interop page are shown as labelled simulations, so nothing is claimed that is not there."],
    ],
    s_lesson: "Learn it like a video",
    s_lesson_sub: "Every lesson plays: the code types itself, the output appears, and you can take the keyboard at any moment, edit the code and run it for real.",
    lesson_cta: "Open lesson 1",
    s_integ: "Speaks your other languages",
    s_integ_sub: "Two bridges run for real today, and the rest are marked as simulations until they do.",
    s_apps: "What people build with it",
    s_apps_sub: "Four shapes, one language. Each one has a full walkthrough with running code.",
    apps: [
      ["cli", "Command-line tools", "Write it in one file and run it with <code>orca run</code>. No build step in between."],
      ["http", "Services and APIs", "std.http for requests, std.json for the payloads, and Result for the parts that can fail."],
      ["data", "Data work", "Read, transform and write files, JSON and CSV, with types that catch a wrong column before it ships."],
      ["wasm", "In the browser", "The playground runs the real engine in a sandboxed worker, so the code you try here is the code that runs."],
    ],
    s_book: "The book",
    s_book_sub: "The whole language in one PDF, in Arabic and in English, free while in beta. The same content is on this site, lesson by lesson.",
    book_ar: "Orca — the book (Arabic)",
    book_en: "Orca — the book (English)",
    book_desc: "From the first line to modules and the standard library. Typeset in the TabShark fonts, with the Orca identity.",
    book_dl: "Download PDF",
    book_read: "Read it here",
    s_beta: "Beta",
    s_beta_sub: "Orca is in beta. The language, the toolchain and this site are all moving, and the beta is open in waves.",
    poster_kicker: "Beta programme",
    poster_h1: "Orca beta",
    poster_sub: "Try the language before it is finished, and shape what it becomes. Early access, direct line to the team, and your name in the credits of the first release.",
    poster_tags: ["Early access", "Beta builds", "Direct line to the team"],
    poster_cta: "Join on Discord",
    discord_h: "The Orca Discord",
    discord_p: "Beta invites, release notes, and a place to ask. Same server as TabShark, one channel for Orca.",
    final_h: "Start with three lines.",
    final_p: "You do not need to read a manual to write your first program. You need one lesson and a terminal.",
  },
  ar: {
    title: "أوركا — لغة برمجة سهلة في الأول، قوية من جوه",
    desc: "أوركا لغة برمجة جديدة: سهلة في الأول، وفيها ستراكتس وtraits وجنيريكس ومكتبة قياسية وأخطاء بتشرح نفسها بالعربي والإنجليزي.",
    pill: `أوركا ${SITE.version} · نسخة تجريبية`,
    h1a: "سهلة في الأول،",
    h1b: "قوية من جوه.",
    lead: "لغة برمجة جديدة لناس عايزين يبدأوا النهارده، وتفضل موجودة وشغالة بعد خمس سنين. أمر واحد للتثبيت، وتلات سطور لأول برنامج، وتحتها: أنواع وستراكتس وtraits وجنيريكس ووحدات، ومكتبة قياسية بتيجي معاها، وأخطاء بتقولك السطر والعمود وإيه اللي تعمله بعد كده.",
    cta1: "ابدأ بالدرس الأول",
    cta2: "جرّبها في المتصفح",
    install_label: "التثبيت",
    install_note: "نسخة تجريبية: الأدوات بتفتح على دفعات. ادخل ديسكورد تابشارك ونبعتلك الدعوة.",
    note1: "مجانًا طول فترة التجربة",
    note2: "ويندوز · ماك · لينكس",
    note3: "القراءة من غير حساب",
    stats: [
      ["١", "سطر للتثبيت", "أمر واحد، من غير إعداد ومن غير مكتبات تدور عليها."],
      ["٣", "سطور لأول برنامج", "افتح ملف، اكتب تلات سطور، شغّله."],
      ["٠", "مفاجآت", "طريقة واحدة واضحة للشيء المعتاد، وأخطاء بتقولك إيه اللي غلط."],
      ["∞", "مساحة للنمو", "الستراكتس والـtraits والجنيريكس والوحدات جوه اللغة، مش مركّبة عليها."],
    ],
    s_first: "أول عشر دقايق",
    s_first_sub: "مفيش إعداد، ومفيش حاجة تنزّلها بإيدك. ثبّت، اكتب، شغّل.",
    steps: [
      ["ثبّت", "أمر واحد في الترمنال. المثبّت بيتأكد من الملف، بيحط <code>orca</code> على المسار، ويقف عند كده."],
      ["اكتب", "ملف اسمه <code>hello.orca</code>. تلات سطور: دالة، نداء، نص."],
      ["شغّل", "<code>orca run hello.orca</code>. النتيجة في السطر اللي بعده. من غير خطوة بناء تتعلمها الأول."],
    ],
    s_power: "قوية من جوه",
    s_power_sub: "السهولة هي السطح. تحتها، الحاجات اللي البرنامج الجدي محتاجها جزء من اللغة نفسها، مش كومة إضافات.",
    features: [
      ["types", "أنواع تساعدك، وبعدين تسيبك في حالك", "أنواع مع استنتاج وفحص وانت بتشغّل: تكتب زي لغة سكربت وبرضه بيتقالك لما القيمة تبقى مش من الشكل الصح. ستراكتس وtraits وجنيريكس وmatch لما الشكل يفرق."],
      ["speed", "بيشتغل مكانك", "نفس المحرك بيشتغل في الصفحة دي، وفي عملية Node، ومن الـCLI: من غير خطوة بناء ومن غير تثبيت قبل أول سطر."],
      ["concurrency", "مهام وقنوات جوه اللغة", "ابدأ شغل، ابعت قيم، استنى نتايج، وألغي. بيشتغلوا على مجدول المحرك، فالكود بيتقرأ زي ما هيبقى لما يشتغلوا بالتوازي."],
      ["stdlib", "مكتبة قياسية تستاهل الاسم", "نصوص ومجموعات وjson وtime وmath وregex وcrypto وbase64 وuuid وcsv وenv وpath وhttp. مسار استيراد واحد، وموثّقة في الكتاب."],
      ["tools", "أدوات بتيجي معاها", "منسّق، ومدقّق، وREPL، ومشغّل اختبارات بيفهم بلوكات <code>test</code>. بتتثبت مع الـCLI، مش بتتجمّع بإيدك."],
      ["interop", "بتتكلم مع باقي الشغل بتاعك", "جافاسكريبت وTypeScript شغالين فعلًا النهاردة؛ باقي اللغات في صفحة التكامل معروضة كنماذج محاكاة مكتوب عليها كده، عشان مفيش ادعاء مش موجود."],
    ],
    s_lesson: "اتعلمها زي فيديو",
    s_lesson_sub: "كل درس بيتشغّل: الكود بيتكتب لوحده، النتيجة بتظهر، وإنت تقدر تاخد الكيبورد في أي لحظة، تعدّل الكود وتشغّله بجد.",
    lesson_cta: "افتح الدرس الأول",
    s_integ: "بتتكلم لغاتك التانية",
    s_integ_sub: "جسرين شغالين فعلًا النهاردة، والباقي معروض كمحاكاة لحد ما يشتغل.",
    s_apps: "الناس بتبني بيها إيه",
    s_apps_sub: "أربع أشكال، لغة واحدة. كل واحدة بشرح كامل وكود شغّال.",
    apps: [
      ["cli", "أدوات سطر الأوامر", "اكتبه في ملف واحد وشغّله بـ<code>orca run</code>. من غير خطوة بناء في النص."],
      ["http", "خدمات وواجهات API", "std.http للطلبات، وstd.json للبيانات، وResult للحاجات اللي ممكن تفشل."],
      ["data", "شغل البيانات", "اقرأ وعدّل واكتب ملفات وJSON وCSV، بأنواع بتلقط العمود الغلط قبل ما ينشر."],
      ["wasm", "في المتصفح", "الملعب بيشغّل المحرك الحقيقي في worker معزول، فالكود اللي بتجربه هنا هو الكود اللي بيشتغل."],
    ],
    s_book: "الكتاب",
    s_book_sub: "اللغة كلها في PDF واحد، بالعربي والإنجليزي، مجانًا في فترة التجربة. ونفس المحتوى موجود على الموقع درس ورا درس.",
    book_ar: "أوركا — الكتاب (عربي)",
    book_en: "Orca — the book (English)",
    book_desc: "من أول سطر لحد الوحدات والمكتبة القياسية. مكتوب بخطوط تابشارك وهوية أوركا.",
    book_dl: "نزّل الـPDF",
    book_read: "اقرأه هنا",
    s_beta: "نسخة تجريبية",
    s_beta_sub: "أوركا لسه في التجربة. اللغة والأدوات والموقع بيتحركوا، والتجربة بتفتح على دفعات.",
    poster_kicker: "برنامج النسخة التجريبية",
    poster_h1: "أوركا تجريبية",
    poster_sub: "جرّب اللغة قبل ما تخلص، وساهم في شكلها النهائي. وصول مبكر، وخط مباشر مع الفريق، واسمك في شكر أول إصدار.",
    poster_tags: ["وصول مبكر", "إصدارات تجريبية", "خط مباشر مع الفريق"],
    poster_cta: "انضم على ديسكورد",
    discord_h: "ديسكورد أوركا",
    discord_p: "دعوات التجربة، ملاحظات الإصدارات، ومكان تسأل فيه. نفس سيرفر تابشارك، وقناة مخصصة لأوركا.",
    final_h: "ابدأ بتلات سطور.",
    final_p: "مش محتاج تقرا دليل عشان تكتب أول برنامج. محتاج درس واحد وترمنال.",
  },
};

const ICONS_FEATURE = {
  types: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5h16v2"/><path d="M9 19h6"/><path d="M12 5v14"/></svg>',
  speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  concurrency: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.6"/><circle cx="18" cy="6" r="2.6"/><circle cx="12" cy="18" r="2.6"/><path d="M8.3 7.6 11 15.6M15.7 7.6 13 15.6M8.6 6h6.8"/></svg>',
  stdlib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h7v14H4zM13 5h7v14h-7z"/><path d="M6.5 9h2M6.5 12h2M15.5 9h2M15.5 12h2"/></svg>',
  tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0 5 5L21 21H3l9.5-9.5"/><path d="M3 8.5 8.5 3"/></svg>',
  interop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H5a1 1 0 0 0-1 1v5M15 20h4a1 1 0 0 0 1-1v-5"/><path d="m4 20 7-7M20 4l-7 7"/></svg>',
  cli: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 10 3 2-3 2M13 14h4"/></svg>',
  http: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/></svg>',
  data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  wasm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-4 6 4 6M16 6l4 6-4 6M13.5 4l-3 16"/></svg>',
};

const INTEG = {
  en: [["C", "call and be called"], ["C++", "headers and objects"], ["Rust", "through the C ABI"], ["Python", "import and extend"], ["JavaScript", "in Node and the browser"], ["WebAssembly", "the same source"], ["Go", "services side by side"], ["SQL", "typed queries"]],
  ar: [["C", "نادي واتنادى"], ["C++", "هيدرات وكائنات"], ["Rust", "عن طريق C ABI"], ["Python", "استورد ووسّع"], ["JavaScript", "في Node والمتصفح"], ["WebAssembly", "نفس المصدر"], ["Go", "خدمات جنب بعض"], ["SQL", "استعلامات بأنواع"]],
};

const HELLO = `let who = "world"
say "hello, \${who}"`;

export function home(lang) {
  const c = C[lang];
  const t = lang === "ar";
  const L = (en, ar) => (t ? ar : en);

  const stats = c.stats
    .map(([n, k, d]) => `<div class="stat"><b>${n}</b><span><strong>${k}</strong>${d}</span></div>`)
    .join("");

  const steps = c.steps
    .map(([h, p], i) => `<div class="step"><div class="n">${t ? ["١", "٢", "٣"][i] : i + 1}</div><h3>${h}</h3><p>${p}</p></div>`)
    .join("");

  const features = c.features
    .map(([k, h, p], i) => `<article class="card${i === 0 ? " accent" : i === 3 ? " accent2" : ""}">
      <span class="ico">${ICONS_FEATURE[k]}</span>
      <h3>${h}</h3><p>${p}</p></article>`)
    .join("");

  const apps = c.apps
    .map(([k, h, p]) => `<article class="card"><span class="ico">${ICONS_FEATURE[k]}</span><h3>${h}</h3><p>${p}</p></article>`)
    .join("");

  const langs = INTEG[lang]
    .map(([n, s]) => `<div class="lang"><span class="b">${n.slice(0, 2).toUpperCase()}</span><span>${n}<small>${s}</small></span></div>`)
    .join("");

  return `<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <span class="hero-pill"><i class="dot"></i>${c.pill}</span>
      <h1>${c.h1a}<br><span class="swash">${c.h1b}</span></h1>
      <p class="lead">${c.lead}</p>
      <div class="hero-cta">
        <a class="btn" href="/${lang}/learn/1-1-one-language-two-surfaces/">${ICONS.play}${c.cta1}</a>
        <a class="btn ghost" href="/${lang}/playground/">${c.cta2}</a>
      </div>
      <div class="install" style="margin-top:26px">
        <code id="install-cmd">curl -fsSL https://orca.tabshark.cv/install.sh | sh</code>
        <button type="button" data-copy="#install-cmd" aria-label="${L("Copy the install command", "انسخ أمر التثبيت")}">${ICONS.copy}<span>${L("Copy", "انسخ")}</span></button>
      </div>
      <p class="install-note">${c.install_note}</p>
      <div class="hero-note">
        <span>${ICONS.check}${c.note1}</span>
        <span>${ICONS.check}${c.note2}</span>
        <span>${ICONS.check}${c.note3}</span>
      </div>
    </div>
    <div class="win" data-hero-demo>
      <div class="win-bar"><i></i><i></i><i></i><b>hello.orca</b></div>
      <pre id="hero-code" aria-label="${L("Example program", "برنامج مثال")}"></pre>
      <div class="out"><span class="prompt">$</span> orca run hello.orca
<div id="hero-out"></div></div>
    </div>
  </div>
</section>


<section class="band soon-band">
  <div class="wrap">
    <div class="soon">
      <div>
        <span class="soon-tag">${L("Open now", "مفتوح دلوقتي")}</span>
        <h2>${L("The Orca code editor", "محرر أكواد أوركا")}</h2>
        <p>${L("Write, run and see the output in one screen. Projects of several files stay in your browser, find works inside a file, and a project becomes a link you can send.", "اكتب وشغّل وشوف المخرجات في شاشة واحدة. مشاريع بكذا ملف بتفضل في متصفحك، وبحث جوه الملف، ومشروعك يبقى لينك تبعته.")}</p>
        <a class="btn" href="/${lang}/playground/">${L("Open the editor", "افتح المحرر")}</a>
      </div>
      <div class="soon-win" dir="ltr"><div class="soon-bar"><i></i><i></i><i></i><b>ports.orca</b></div><pre>let ports = [22, 80, 443]
for p in ports
    if p &lt; 100
        say "low: \${p}"

low: 22
low: 80</pre></div>
    </div>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <div class="stats">${stats}</div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">01</span><h2>${c.s_first}</h2><p>${c.s_first_sub}</p></div>
    </div>
    <div class="steps">${steps}</div>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">02</span><h2>${c.s_power}</h2><p>${c.s_power_sub}</p></div>
    </div>
    <div class="grid g3">${features}</div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">03</span><h2>${c.s_lesson}</h2><p>${c.s_lesson_sub}</p></div>
      <a class="btn ghost" href="/${lang}/learn/1-1-one-language-two-surfaces/">${c.lesson_cta}${ICONS.arrow}</a>
    </div>
    <div data-lesson-embed="01-hello" data-lang="${lang}"></div>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">04</span><h2>${c.s_integ}</h2><p>${c.s_integ_sub}</p></div>
      <a class="btn ghost" href="/${lang}/integrations/">${L("All integrations", "كل التكاملات")}${ICONS.arrow}</a>
    </div>
    <div class="langs">${langs}</div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">05</span><h2>${c.s_apps}</h2><p>${c.s_apps_sub}</p></div>
      <a class="btn ghost" href="/${lang}/examples/">${L("All examples", "كل الأمثلة")}${ICONS.arrow}</a>
    </div>
    <div class="grid g4">${apps}</div>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <div class="band-head">
      <div><span class="eyebrow">06</span><h2>${c.s_book}</h2><p>${c.s_book_sub}</p></div>
      <a class="btn ghost" href="/${lang}/book/">${c.book_read}${ICONS.arrow}</a>
    </div>
    <div class="grid g2">
      <article class="book">
        <div class="cover"><img src="/assets/img/wordmark.svg" alt="Orca"><b>${L("Arabic", "عربي")}</b></div>
        <div><h3>${c.book_ar}</h3><p>${c.book_desc}</p>
          <a class="btn sm" href="/${lang}/book/#ar" data-book="ar">${c.book_dl}</a></div>
      </article>
      <article class="book">
        <div class="cover"><img src="/assets/img/wordmark.svg" alt="Orca"><b>English</b></div>
        <div><h3>${c.book_en}</h3><p>${c.book_desc}</p>
          <a class="btn sm" href="/${lang}/book/#en" data-book="en">${c.book_dl}</a></div>
      </article>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="grid g2" style="align-items:stretch">
      <div class="poster">
        <span class="stamp">${L("beta", "تجريبي")}</span>
        <img class="logo" src="/assets/img/logo-lockup.svg" alt="Orca">
        <span class="eyebrow">${c.poster_kicker}</span>
        <h2>${c.poster_h1}</h2>
        <p class="sub">${c.poster_sub}</p>
        <div class="meta">${c.poster_tags.map((x) => `<span class="tag">${x}</span>`).join("")}</div>
        <p style="margin-top:22px"><a class="btn" href="${SITE.discord}" rel="noopener">${c.poster_cta}${ICONS.arrow}</a></p>
      </div>
      <div style="display:grid;gap:20px;align-content:start">
        <div class="discord">
          <div>
            <h3><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4a19.8 19.8 0 0 0-4.9-1.5l-.6 1.2a18 18 0 0 0-5.5 0L8.7 2.9a19.7 19.7 0 0 0-4.9 1.5C.5 9 0 13.6.4 18a19.9 19.9 0 0 0 6 3l1.2-2a12 12 0 0 1-1.9-.9l.4-.3a14 14 0 0 0 12.1 0l.4.3a12 12 0 0 1-1.9.9l1.2 2a19.9 19.9 0 0 0 6-3c.5-5.2-.8-9.8-3.6-13.6zM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.4 8 10.4s2.2 1.1 2.2 2.5S9.2 15.3 8 15.3zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.5 2.2-2.5 2.2 1.1 2.2 2.5-1 2.4-2.2 2.4z"/></svg>${c.discord_h}</h3>
            <p>${c.discord_p}</p>
          </div>
          <a class="btn" href="${SITE.discord}" rel="noopener">${L("Join", "انضم")}${ICONS.arrow}</a>
        </div>
        <div class="card" style="box-shadow:6px 6px 0 var(--shadow)">
          <h3>${c.final_h}</h3>
          <p style="margin-bottom:16px">${c.final_p}</p>
          <a class="btn sm" href="/${lang}/learn/1-1-one-language-two-surfaces/">${c.cta1}${ICONS.arrow}</a>
        </div>
      </div>
    </div>
  </div>

<section class="band paper">
  <div class="wrap">
    <div class="band-head"><div><span class="eyebrow">07</span><h2>${L("Pick your next step", "اختار خطوتك الجاية")}</h2><p>${L("Learn it, practise it, look it up, and leave with a certificate.", "اتعلمها، واتمرن عليها، وارجع للمرجع، واخرج بشهادة.")}</p></div></div>
    <div class="next-grid">${[
      ["courses/", "Three courses with a certificate", "تلات كورسات بشهادة", "The code types itself, then you write. A watched exam at the end.", "الكود بيتكتب قدامك وبعدين إنت بتكتب. وفي الآخر امتحان مراقَب."],
      ["daily/", "Problem of the day", "مسألة اليوم", "Ten minutes a day, and a count of your days in a row.", "عشر دقايق في اليوم، وعدّاد لأيامك ورا بعض."],
      ["projects/", "Nine projects", "تسع مشاريع", "From a to-do list to a subnet calculator.", "من قايمة مهام لحاسبة شبكات."],
      ["cheatsheet/", "Cheat sheet", "ورقة مرجعية", "The whole language on one page you can print.", "اللغة كلها في صفحة تتطبع."],
      ["errors/", "Errors explained", "شرح الأخطاء", "Why it happened, and the program put right.", "ليه حصل، والبرنامج بعد التصليح."],
      ["compare/", "Next to Python, JavaScript and Java", "جنب بايثون وجافاسكريبت وجافا", "The same task, side by side.", "نفس المهمة جنب بعض."],
    ].map(([u, en, ar, den, dar], n) => `<a class="next n${n}" href="/${lang}/${u}"><b>${L(en, ar)}</b><span>${L(den, dar)}</span></a>`).join("")}</div>
  </div>
</section>

<section class="band" id="release">
  <div class="wrap">
    <div class="release">
      <div class="row">
        <span class="ver" dir="ltr">${L("v0.1", "الإصدار 0.1")}</span>
        <h2 style="margin:0;font-size:24px">${L("What this build is", "النسخة دي إيه")}</h2>
        <span class="fine rel-date">${L("31 December 2026 · beta", "٣١ ديسمبر ٢٠٢٦ · تجريبي")}</span>
      </div>
      <p>${L(
        "Orca is a working language and this site is its home while it is being built. The engine runs in your browser, the course is written, and the book is out. Everything here can still change.",
        "أوركا لغة شغالة، والموقع ده بيتها وهي بتتبني. المحرك بيشتغل في المتصفح، والمنهج مكتوب، والكتاب نزل. وكل حاجة هنا لسه قابلة للتغيير.")}</p>
      <ul>
        <li><b>${L("New today:", "جديد النهاردة:")}</b> ${L("courses with a certificate, the problem of the day, nine projects, a cheat sheet, the errors explained, and Orca next to three other languages.", "كورسات بشهادة، ومسألة اليوم، وتسع مشاريع، وورقة مرجعية، وشرح الأخطاء، وأوركا جنب تلات لغات تانية.")}</li>
        <li><b>${L("Fixed in the engine:", "اتصلح في المحرك:")}</b> ${L("and / or stop as soon as the answer is known, const really holds, and int() and float() read a Float (int(3.9) is 3).", "‏and و or بيقفوا أول ما الإجابة تتعرف، و const بقى ثابت فعلًا، و int() و float() بيقروا الـ Float (يعني int(3.9) بـ 3).")}</li>
        <li><b>${L("Certificates:", "الشهادات:")}</b> ${L("they come from the watched exams of the courses from now on. The level exams here give badges. Certificates already issued stay valid.", "من دلوقتي بتيجي من امتحانات الكورسات المراقَبة. وامتحانات المستويات هنا بتدّي شارات. والشهادات اللي طلعت قبل كده سارية.")}</li>
        <li>${L("The in-page engine runs the lessons: say, let, fn, if/else, match, for, pipelines, Result.", "محرك الصفحة بيشغّل الدروس: say وlet وfn وif/else وmatch وfor والـpipelines والـResult.")}</li>
        <li>${L("166 lessons in two tracks: a 26-lesson starter course and the 18-chapter reference.", "١٦٦ درس في مسارين: مسار بداية ٢٦ درس، ومرجع ١٨ فصل.")}</li>
        <li>${L("The complete book as a PDF, in Arabic and English.", "الكتاب الكامل PDF، عربي وإنجليزي.")}</li>
        <li>${L("Still to come: the full standard library, packages, and the object model chapter.", "لسه جاي: المكتبة القياسية كاملة، الحزم، وفصل نموذج الكائنات.")}</li>
      </ul>
    </div>
  </div>
</section>
</section>`;
}

export const HOME_DATA = { HELLO };
