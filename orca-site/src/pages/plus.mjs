/* The courses, the cheat sheet, the errors, the comparisons, the daily problem and the projects.
   Outputs are what the engine printed while the site was being built. */
import { run, explainError } from "../../engine/orca-lang.js";
import { PROJECTS, DAILY, SHEET, COMPARE } from "../content/plus.mjs";
import { ERRORS } from "../content/errors.mjs";

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tick = (t) => esc(t).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const N = (lang, n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(n));
const out = (src) => { const r = run(src, { lang: "en" }); if (r.error || !r.ok) throw new Error(`a program on the site does not run: ${r.error && r.error.message}\n${src}`); return r.out.join("\n"); };
const LEVEL = [["Easy", "سهل"], ["Medium", "متوسط"], ["Hard", "صعب"]];
const head = (lang, eye, h, p) => `<span class="eyebrow">${eye}</span><h1 class="ph">${h}</h1><p class="lead pl">${p}</p>`;
const play = (lang, code, label) => `<button class="btn sm ghost" type="button" data-open-play="${esc(code)}">${label || (lang === "ar" ? "افتحه في المحرر" : "Open in the editor")}</button>`;
const box = (name, code, o) => `<div class="win"><div class="win-bar"><i></i><i></i><i></i><b>${name}</b></div><pre data-hl>${esc(code)}</pre>${o === undefined ? "" : `<div class="out">${esc(o)}</div>`}</div>`;

export const COURSES = [
  { id: "orca", icon: "say", t: ["Orca from the first line", "أوركا من أول سطر"], d: ["Values, decisions, loops, functions and lists. You type, and the page runs it.", "القيم والقرارات واللف والدوال والقوايم. إنت بتكتب والصفحة بتشغّل."], who: ["For someone who never wrote a program", "لحد عمره ما كتب برنامج"] },
  { id: "ooporca", icon: "{ }", t: ["OOP in Orca", "البرمجة الكائنية بأوركا"], d: ["Structs, private fields, traits, enums and generics.", "الـ structs والـ fields الخاصة والـ traits والـ enums والـ generics."], who: ["After the first course", "بعد الكورس الأول"] },
  { id: "dsorca", icon: "O(n)", t: ["Data structures in Orca", "هياكل البيانات بأوركا"], d: ["Stack, queue, linked list, tree and graph: by hand first, then the ready ones.", "ستاك وطابور وقايمة مترابطة وشجرة وجراف: بإيدك الأول وبعدين الجاهز."], who: ["When functions and lists are easy for you", "لما الدوال والقوايم تبقى سهلة عليك"] },
];

export function coursesPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  const steps = [
    ["Watch it being typed", "شوفها وهي بتتكتب", "The code types itself line by line, with what each line does beside it. Stop, go back, or change it.", "الكود بيتكتب سطر سطر وجنبه كل سطر بيعمل إيه. وقّف، ارجع، أو غيّر فيه."],
    ["Write it yourself", "اكتبها بنفسك", "Each lesson stops and hands you the keyboard. Your program is run, and its output is what counts.", "كل درس بيقف ويسلّمك الكيبورد. برنامجك بيتشغّل، والمخرج هو اللي بيتحسب."],
    ["Sit the exam", "ادخل الامتحان", "The exam at the end of a course is watched by the camera, and your screen is part of it.", "امتحان آخر الكورس بمراقبة الكاميرا، وشاشتك جزء منها."],
    ["Take the certificate", "خد الشهادة", "A number anyone can check, a PDF, and a post ready for LinkedIn.", "رقم أي حد يقدر يتحقق منه، و PDF، وبوست جاهز للينكدإن."],
  ];
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Courses", "الكورسات"), L("Three Orca courses, each with a certificate", "تلات كورسات أوركا، وكل واحد بشهادة"), L("The lessons on this site are open to everyone. The courses run on TabShark, on the student plan: they open in order, and each ends with a watched exam.", "الدروس هنا مفتوحة للكل. الكورسات بتشتغل على تابشارك مع باقة الطلاب: بتفتح بالترتيب، وكل واحد بيخلص بامتحان مراقَب."))}
    <div class="grid g3 course-grid">${COURSES.map((c, n) => `<article class="card course-card"><span class="course-ic" dir="ltr">${esc(c.icon)}</span><span class="eyebrow">${L("Course", "الكورس")} ${N(lang, n + 1)}</span><h3>${c.t[i]}</h3><p>${c.d[i]}</p><p class="fine">${c.who[i]}</p><a class="btn" href="https://tabshark.cv/learn/${c.id}" rel="noopener">${L("Open the course", "افتح الكورس")}</a></article>`).join("")}</div>
  </div></section>
  <section class="band paper"><div class="wrap"><h2>${L("How a course goes", "الكورس بيمشي إزاي")}</h2><ol class="flow">${steps.map((s, n) => `<li><b class="flow-n">${N(lang, n + 1)}</b><h3>${s[i]}</h3><p>${s[2 + i]}</p></li>`).join("")}</ol></div></section>
  <section class="band"><div class="wrap two-col"><div><h2>${L("After Orca", "بعد أوركا")}</h2><p class="pl">${L("The same player teaches other languages, from the first line to data structures. What you learned here carries over: a loop is a loop.", "نفس المشغّل بيعلّم لغات تانية، من أول سطر لهياكل البيانات. واللي اتعلمته هنا بينفعك هناك: اللوب هو اللوب.")}</p><p class="acts"><a class="btn ghost" href="https://tabshark.cv/learn" rel="noopener">${L("All the programming courses", "كل كورسات البرمجة")}</a> <a class="btn ghost" href="/${lang}/compare/">${L("Orca next to other languages", "أوركا جنب لغات تانية")}</a></p></div>
  <div class="card"><h3>${L("Not a student?", "مش طالب؟")}</h3><p>${L("Everything on this site stays free: the lessons, the book, the exercises, the exams of the three levels and the editor.", "كل حاجة على الموقع ده هتفضل ببلاش: الدروس والكتاب والتمارين وامتحانات المستويات والمحرر.")}</p><p style="margin-top:14px"><a class="btn sm" href="/${lang}/learn/">${L("Start with the lessons", "ابدأ بالدروس")}</a></p></div></div></section>`;
}

export function projectsPlus(lang, library) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Projects", "المشاريع"), L("Nine programs, small to whole", "تسع برامج، من الصغير للكامل"), L("Each one runs as it is. Read it, change it, then do the two steps under it: that is where the learning is.", "كل واحد شغال زي ما هو. اقراه وغيّر فيه، وبعدين اعمل الخطوتين اللي تحته: التعلم هناك."))}
    <div class="pr-pick" role="group" aria-label="${L("Level", "المستوى")}"><button type="button" class="chip" data-lv="" aria-pressed="true">${L("All", "الكل")}</button>${LEVEL.map((x, n) => `<button type="button" class="chip" data-lv="${n + 1}" aria-pressed="false">${x[i]}</button>`).join("")}</div>
    <div class="pr-list">${PROJECTS.map((p) => `<article class="card pr" data-level="${p.level}" id="${p.id}"><div class="pr-t"><span class="lv lv${p.level}">${LEVEL[p.level - 1][i]}</span><h2>${p.t[i]}</h2><p>${p.d[i]}</p><p class="tags">${p.uses.map((u) => `<bdi class="tag" dir="ltr">${esc(u)}</bdi>`).join("")}</p><h3>${L("Take it further", "كمّل عليه")}</h3><ol>${p.steps.map((s) => `<li>${s[i]}</li>`).join("")}</ol>${play(lang, p.code)}</div>${box(p.id + ".orca", p.code, out(p.code))}</article>`).join("")}</div>
  </div></section>${library}`;
}

export function dailyPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  const data = DAILY.map((d) => ({ id: d.id, level: d.level, t: d.t[i], d: tick(d.d[i]), head: d.head, sol: d.sol, want: d.want }));
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Problem of the day", "مسألة اليوم"), L("One small problem, every day", "مسألة صغيرة كل يوم"), L("Everyone gets the same one, and it changes at midnight where you are. It is tested on cases you can see. Your days in a row are kept in this browser.", "كله بياخد نفس المسألة، وبتتغير نص الليل عندك. بتتجرب على حالات إنت شايفها. وأيامك ورا بعض محفوظة في المتصفح ده."))}
    <div class="daily" data-daily data-lang="${lang}"><p class="fine">${L("Loading the problem…", "بنجهز المسألة…")}</p></div>
    <h2 style="margin-top:44px">${L("All of them", "كلهم")}</h2><div class="dl-all">${data.map((d, n) => `<button type="button" class="dl-one" data-n="${n}"><b>${N(lang, n + 1)}</b><span>${d.t}</span><small class="lv lv${d.level}">${LEVEL[d.level - 1][i]}</small></button>`).join("")}</div>
    <script type="application/json" data-daily-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
  </div></section>`;
}

export function cheatPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Cheat sheet", "ورقة مرجعية"), L("Orca on one page", "أوركا في صفحة واحدة"), L("Every box ran when this page was built, and what is under the line is what it printed. Print it, or keep it open while you write.", "كل مربع اتشغّل وقت بناء الصفحة، واللي تحت الخط هو اللي طبعه. اطبعها أو سيبها مفتوحة وإنت بتكتب."))}
    <p class="noprint"><button type="button" class="btn sm" data-print>${L("Print or save as PDF", "اطبع أو احفظ PDF")}</button></p>
    ${SHEET.map((s) => `<h2 class="ch-h">${s.t[i]}</h2><div class="cheat">${s.items.map(([t, code]) => `<div class="ch"><h3>${t[i]}</h3>${box("", code, out(code))}</div>`).join("")}</div>`).join("")}
  </div></section>`;
}

export function errorsPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en);
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Errors", "الأخطاء"), L("What the error is telling you", "الخطأ بيقولك إيه"), L("Orca names the code, the line and the place. Here is each error a beginner meets, the program that raises it, and the same program put right.", "أوركا بتقول الكود والسطر والمكان. دي الأخطاء اللي بتقابل المبتدئ، والبرنامج اللي بيطلّعها، ونفس البرنامج بعد ما اتصلّح."))}
    <label class="searchbox err-s"><input type="search" data-err-search placeholder="${L("Type a code, such as E1301", "اكتب كود زي E1301")}" aria-label="${L("Search the errors", "دوّر في الأخطاء")}"></label>
    <div class="errs">${ERRORS.map((e) => {
      const r = run(e.code, { lang: "en" }), x = explainError(r.error, lang);
      if (!r.error || r.error.code !== e.id) throw new Error("wrong error example " + e.id);
      return `<article class="card err" id="${e.id}"><h2 dir="ltr">${e.id}</h2><p><b>${esc(x.what)}</b></p><p>${esc(x.fix)}</p><div class="grid g2">${box(L("raises it", "بيطلّع الخطأ"), e.code, `${e.id}: ${r.error.message}`)}${box(L("put right", "بعد التصليح"), e.fixed, out(e.fixed) || L("(it runs, and prints nothing)", "(بيشتغل ومبيطبعش حاجة)"))}</div></article>`;
    }).join("")}</div></div></section>`;
}

export function comparePage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  const names = [["orca", "Orca"], ["python", "Python"], ["js", "JavaScript"], ["java", "Java"]];
  return `<section class="band"><div class="wrap">
    ${head(lang, L("Compare", "مقارنة"), L("The same task in four languages", "نفس المهمة بأربع لغات"), L("Coming from another language, or going to one after Orca? Pick the one you know. All four print the same thing: each was run.", "جاي من لغة تانية، أو رايح للغة بعد أوركا؟ اختار اللي تعرفها. الأربعة بيطبعوا نفس الحاجة: كل واحد اتشغّل."))}
    <div class="pr-pick" role="group" aria-label="${L("Compare Orca with", "قارن أوركا مع")}">${names.slice(1).map(([k, n], x) => `<button type="button" class="chip" data-cmp="${k}" aria-pressed="${x === 0}">${n}</button>`).join("")}</div>
    ${COMPARE.map((c) => `<section class="lcmp"><h2>${c.t[i]}</h2><div class="grid g2">${box("Orca", c.orca, c.out)}${names.slice(1).map(([k, n], x) => `<div data-lang-code="${k}"${x ? " hidden" : ""}>${box(n, c[k], c.out)}</div>`).join("")}</div></section>`).join("")}
  </div></section>`;
}
