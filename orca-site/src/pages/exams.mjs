/* The three level exams. Questions are built from what the book already says:
   the takeaways of each chapter (multiple choice) and the steps whose output the
   reference engine prints (code). Nothing new is written here, and the same
   level always draws from the same pool, so a score means something. */

const L = (lang, en, ar) => (lang === "ar" ? ar : en);
const num = (lang, n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(n));

export const LEVELS = [
  { id: "beginner", no: 1, from: 1, to: 10, en: "Beginner", ar: "مبتدئ",
    noteEn: "Chapters 1 to 10: the surface, values, decisions, loops, lists and maps.",
    noteAr: "الفصول ١ إلى ١٠: السطح والقيم والقرارات واللف والقوايم والخرايط." },
  { id: "intermediate", no: 2, from: 11, to: 21, en: "Intermediate", ar: "متوسط",
    noteEn: "Chapters 11 to 21: functions, structs, traits, errors and the standard library.",
    noteAr: "الفصول ١١ إلى ٢١: الدوال والبنى والـtraits والأخطاء والمكتبة القياسية." },
  { id: "advanced", no: 3, from: 22, to: 32, en: "Advanced", ar: "متقدّم",
    noteEn: "Chapters 22 to 32: concurrency, memory, interop, files, the network and shipping a project.",
    noteAr: "الفصول ٢٢ إلى ٣٢: التزامن والذاكرة والربط والملفات والشبكة وتسليم مشروع." },
];

export const MCQ_COUNT = 25;
export const CODE_COUNT = 5;
export const PASS_RATIO = 0.75;

/* Multiple choice that asks what the language does, not which sentence came
   from which chapter. Every correct answer is the output the reference engine
   really prints for that program, checked here at build time, and every wrong
   answer is wrong: it is the same output with one thing changed. */
const normOut = (v) => String(v ?? "")
  .replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "").replace(/\n+$/, "").trim();

function wrongAnswers(want) {
  const lines = want.split("\n");
  const out = [];
  const add = (v) => { const t = normOut(v); if (t && t !== normOut(want) && !out.includes(t)) out.push(t); };
  /* the same lines in the wrong order */
  if (lines.length > 1) add([...lines].reverse().join("\n"));
  /* a number that is one off, the mistake people actually make */
  const shifted = want.replace(/-?\d+/g, (d) => String(Number(d) + 1));
  add(shifted);
  /* only the first line, or only the last: a loop that stops early or late */
  if (lines.length > 1) { add(lines[0]); add(lines[lines.length - 1]); }
  /* nothing at all, and the empty-ish variants */
  add("(nothing)");
  add(want.replace(/\n/g, " "));
  return out;
}

export function bankFor(level, chapters, lessons, engine) {
  const inLevel = chapters.filter((c) => c.no >= level.from && c.no <= level.to);
  const chIds = new Set(inLevel.map((c) => c.id));
  const mcq = [];
  const code = [];
  for (const l of lessons) {
    if (!chIds.has(l.chapter)) continue;
    (l.steps || []).forEach((s, i) => {
      if (s.kind !== "code") return;
      const expect = s.expect !== undefined ? s.expect : s.expected;
      const want = normOut(Array.isArray(expect) ? expect.join("\n") : expect);
      const src = String((s.code && (s.code.en || s.code.ar)) || (s.code && typeof s.code === "string" ? s.code : "") || "").trim();
      if (!want || !src) return;
      /* the question is only fair if the engine really prints this */
      let real = "";
      try {
        const r = engine ? engine(src, { lang: "en" }) : null;
        if (!r || r.error) return;
        real = normOut((r.out || []).join("\n"));
      } catch { return; }
      if (real !== want) return;
      const wrong = wrongAnswers(want).slice(0, 3);
      if (wrong.length < 3) return;
      mcq.push({
        lesson: l.id,
        code: src,
        options: [want, ...wrong].map((t) => t),
        answer: 0,
      });
      code.push({ lesson: l.id, step: i + 1, expect: want });
    });
  }
  return { mcq, code };
}

export function examsIndex(lang, chapters, lessons, engine) {
  const cards = LEVELS.map((lv) => {
    const b = bankFor(lv, chapters, lessons, engine);
    return `<article class="card exam-card">
      <span class="eyebrow">${L(lang, `Level ${lv.no}`, `المستوى ${num(lang, lv.no)}`)}</span>
      <h3 style="margin:6px 0 8px">${L(lang, lv.en, lv.ar)}</h3>
      <p style="color:var(--ink-2);margin:0 0 10px">${L(lang, lv.noteEn, lv.noteAr)}</p>
      <p class="fine" style="margin:0 0 14px">${L(
        lang,
        `${MCQ_COUNT} multiple choice and ${CODE_COUNT} programs. ${Math.round(PASS_RATIO * 100)}% passes. One attempt every 72 hours.`,
        `${num(lang, MCQ_COUNT)} سؤال اختيار من متعدد و${num(lang, CODE_COUNT)} برامج تكتبها. النجاح ${num(lang, Math.round(PASS_RATIO * 100))}٪. محاولة واحدة كل ٧٢ ساعة.`
      )}</p>
      <a class="btn" href="/${lang}/exams/${lv.id}/" data-exam-link="${lv.id}">${L(lang, "Open the exam", "افتح الامتحان")}</a>
    </article>`;
  }).join("");
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Exams", "الامتحانات")}</span>
    <h1 style="font-size:clamp(30px,4vw,50px)">${L(lang, "Three levels, one honest score", "تلات مستويات، ونتيجة واحدة صادقة")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "Each exam asks about the chapters of its level and nothing else: multiple choice on what the chapters say, then programs you write and run. Your code is graded by running it, not by comparing text.",
      "كل امتحان بيسأل عن فصول مستواه وبس: اختيار من متعدد على اللي الفصول بتقوله، وبعده برامج بتكتبها وتشغّلها. كودك بيتصحح بالتشغيل، مش بمقارنة نص."
    )}</p>
    <div data-badges data-lang="${lang}" style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap"></div>
    <div class="grid g3" style="margin-top:18px">${cards}</div>
    <p class="fine" style="margin-top:22px">${L(
      lang,
      "A level opens when the one before it is passed, and the badge comes with the pass. These exams are for you to see where you stand: nobody watches them, so they give a badge and not a certificate.",
      "المستوى بيفتح لما اللي قبله ينجح، والشارة بتيجي مع النجاح. الامتحانات دي عشان تعرف مستواك: محدش بيراقبها، فبتدّي شارة مش شهادة."
    )}</p>
    <div class="card cert-way"><div><span class="eyebrow">${L(lang, "The certificate", "الشهادة")}</span><h2>${L(lang, "Want one that others can trust?", "عايز شهادة الناس تثق فيها؟")}</h2><p>${L(lang, "The certificate comes from the Orca courses on TabShark. Their exams are watched: the camera, the screen and leaving the page are all looked at, and a person decides on any doubt.", "الشهادة بتيجي من كورسات أوركا على تابشارك. امتحاناتها مراقَبة: الكاميرا والشاشة والخروج من الصفحة، ولو فيه شك بني آدم هو اللي بيقرر.")}</p></div><a class="btn" href="/${lang}/courses/">${L(lang, "See the courses", "شوف الكورسات")}</a></div>
  </div>
</section>
<script type="module" src="/assets/js/badges.js"></script>`;
}

export function examPage(lang, level, bank) {
  const payload = JSON.stringify({ level: level.id, no: level.no, mcqBank: bank.mcq, code: bank.code,
    mcq: MCQ_COUNT, codeCount: CODE_COUNT, pass: PASS_RATIO });
  return `<section class="band" style="padding-bottom:10px">
  <div class="wrap">
    <p class="crumb"><a href="/${lang}/exams/">${L(lang, "Exams", "الامتحانات")}</a> · <span>${L(lang, level.en, level.ar)}</span></p>
    <h1 style="font-size:clamp(26px,3.4vw,40px)">${L(lang, `${level.en} exam`, `امتحان المستوى ${level.ar}`)}</h1>
    <p style="max-width:64ch;color:var(--ink-2)">${L(lang, level.noteEn, level.noteAr)}</p>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap">
    <div class="exam" data-exam data-lang="${lang}" data-level="${level.id}" data-no="${level.no}">
      <div class="exam-gate" data-exam-gate>
        <p class="exam-note" data-exam-gate-note></p>
        <button class="btn" type="button" data-exam-start hidden>${L(lang, "Start the exam", "ابدأ الامتحان")}</button>
      </div>
      <div class="exam-run" data-exam-run hidden>
        <div class="exam-head">
          <span class="exam-no" data-exam-no></span>
          <span class="exam-score" data-exam-score></span>
        </div>
        <div class="exam-body" data-exam-body></div>
        <div class="exam-actions">
          <button class="btn" type="button" data-exam-check>${L(lang, "Check and continue", "تحقّق وكمّل")}</button>
          <button class="btn ghost" type="button" data-exam-skip>${L(lang, "Skip", "تخطّي")}</button>
        </div>
        <div class="exam-out" data-exam-out></div>
      </div>
      <div class="exam-result" data-exam-result hidden></div>
    </div>
    <script type="application/json" data-exam-data>${payload}</script>
  </div>
</section>`;
}
