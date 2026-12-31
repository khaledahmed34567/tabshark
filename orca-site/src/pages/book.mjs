/* The updates of the language, and the mind maps of the chapters. */
import { ICONS } from "../layout.mjs";
import { run } from "../../engine/orca-lang.js";
import { V02, TOOLS02, FIXED02 } from "../content/updates.mjs";
import { shortTitle, chapterLessons } from "../content/chmap.mjs";
import { CHAPTERS, LESSONS } from "../content/lessons.mjs";
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tick = (t) => esc(t).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const N = (lang, n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(n));
const out = (src) => { const r = run(src, { lang: "en" }); if (r.error || !r.ok) throw new Error(`a program on the site does not run: ${r.error && r.error.message}\n${src}`); return r.out.join("\n"); };

export function updatesPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), i = lang === "ar" ? 1 : 0;
  return `<section class="band"><div class="wrap">
    <span class="eyebrow">${L("Language updates", "تحديثات اللغة")}</span><h1 class="ph">${L("Orca 0.2 is out", "أوركا 0.2 نزلت")}</h1>
    <p class="lead pl">${L("The language says more with less, counts without rounding, and explains its errors better. Every program here is real: open it in the editor and change it.", "اللغة بقت تقول أكتر بكلام أقل، وتحسب من غير تقريب، وتشرح أخطاءها أحسن. كل برنامج هنا حقيقي: افتحه في المحرر وغيّر فيه.")}</p>
    <p><a class="btn" href="/${lang}/playground/">${L("Try 0.2 now", "جرّب 0.2 دلوقتي")}${ICONS.arrow}</a> <a class="btn ghost" href="/${lang}/cheatsheet/">${L("Cheat sheet", "ورقة مرجعية")}</a></p>
    <nav class="up-nav" aria-label="${L("New in 0.2", "الجديد في 0.2")}">${V02.map((u) => `<a href="#${u.id}">${tick(u.t[i])}</a>`).join("")}<a href="#tools">${L("The command line", "سطر الأوامر")}</a><a href="#fixed">${L("Put right", "اتصلح")}</a></nav>
    <div class="up-list">${V02.map((u) => `<article class="up" id="${u.id}"><div><h2>${tick(u.t[i])}</h2><p>${tick(u.d[i])}</p><button class="btn sm ghost" type="button" data-open-play="${esc(u.code)}">${L("Open in the editor", "افتحه في المحرر")}</button></div><div class="win"><div class="win-bar"><i></i><i></i><i></i><b>${u.id}.orca</b></div><pre data-hl>${esc(u.code)}</pre><div class="out">${esc(out(u.code))}</div></div></article>`).join("")}</div>
  </div></section>
  <section class="band paper" id="tools"><div class="wrap"><h2>${L("New on the command line", "الجديد في سطر الأوامر")}</h2><dl class="up-tools">${TOOLS02.map((t) => `<div><dt dir="ltr"><code>${esc(t[0])}</code></dt><dd>${t[1 + i]}</dd></div>`).join("")}</dl></div></section>
  <section class="band" id="fixed"><div class="wrap two-col"><div><h2>${L("Put right in 0.2", "اللي اتصلح في 0.2")}</h2><ul class="up-fix">${FIXED02.map((f) => `<li>${tick(f[i])}</li>`).join("")}</ul></div>
  <div class="card"><h3>${L("Version 0.1", "الإصدار 0.1")}</h3><p>${L("The first public version: values, functions, structs, enums, match, Result, pipelines, the standard library, the lessons and the book.", "أول نسخة عامة: القيم والدوال والـ structs والـ enums و match و Result والأنابيب والمكتبة القياسية والدروس والكتاب.")}</p><p>${L("Every program in the lessons still runs on 0.2. The change to watch for: sums on none, or taking a number from text, used to give an odd answer, and are an error now.", "كل برامج الدروس لسه شغالة على 0.2. التغيير اللي تاخد بالك منه: الحساب على none، أو طرح رقم من نص، كان بيدّي إجابة غريبة، ودلوقتي بقى خطأ.")}</p></div></div></section>`;
}

export function mindmapsPage(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en);
  return `<section class="band"><div class="wrap">
    <span class="eyebrow">${L("Mind maps", "الخرايط الذهنية")}</span><h1 class="ph">${L("A chapter in one look", "الفصل في نظرة واحدة")}</h1>
    <p class="lead pl">${L("One map for each chapter of the book. A branch is a lesson: press it to read it. Under it stand the words of the language it teaches.", "خريطة لكل فصل من الكتاب. الفرع درس: اضغط عليه تقراه. وتحته كلمات اللغة اللي بيشرحها.")}</p>
    <div class="mm-pick"><button class="btn sm ghost" type="button" data-mm-step="-1" aria-label="${L("Previous chapter", "الفصل اللي قبله")}">${L("Previous", "السابق")}</button><label><span class="sr">${L("Chapter", "الفصل")}</span><select data-mm-sel>${CHAPTERS.map((c) => `<option value="${c.id}">${esc(c.title[lang].replace(/`/g, ""))}</option>`).join("")}</select></label><button class="btn sm ghost" type="button" data-mm-step="1" aria-label="${L("Next chapter", "الفصل اللي بعده")}">${L("Next", "التالي")}</button></div>
    <div class="mm-stage" data-mindmap data-lang="${lang}" aria-live="polite"></div>
    <div class="mm-take" data-mm-take></div>
    <script type="application/json" data-mm-data>${JSON.stringify(Object.fromEntries(CHAPTERS.map((c) => [c.id, { t: c.takeaways[lang] || [], m: c.mistake[lang] || "" }]))).replace(/</g, "\\u003c")}</script>
    <h2 style="margin-top:44px">${L("All the chapters", "كل الفصول")}</h2>
    <div class="mm-all">${CHAPTERS.map((c) => `<a href="#${c.id}" data-mm="${c.id}"><b>${N(lang, c.no)}</b><span>${esc(shortTitle(c.title[lang]))}</span><small>${N(lang, chapterLessons(c, LESSONS).length)} ${L("branches", "فرع")}</small></a>`).join("")}</div>
  </div></section>`;
}
