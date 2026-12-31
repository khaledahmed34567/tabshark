/* The exam paper and its score, tested without a browser. */
import { LEVELS, bankFor } from "../src/pages/exams.mjs";
import { CHAPTERS, LESSONS } from "../src/content/lessons.mjs";
import { run } from "../engine/orca-lang.js";
import { buildPaper, scorePaper, norm } from "../site/assets/js/exam-lib.js";

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log("FAIL:", name); } };

for (const lv of LEVELS) {
  const bank = bankFor(lv, CHAPTERS, LESSONS, run);
  ok(bank.mcq.length >= 25, `${lv.id}: at least 25 verified questions (${bank.mcq.length})`);
  ok(bank.code.length >= 5, `${lv.id}: at least 5 code questions (${bank.code.length})`);

  /* every question: four distinct options, the right one really printed */
  let bad = 0;
  for (const q of bank.mcq) {
    if (q.options.length !== 4) { bad++; continue; }
    if (new Set(q.options.map(norm)).size !== 4) { bad++; continue; }
    const r = run(q.code, { lang: "en" });
    if (r.error || norm((r.out || []).join("\n")) !== norm(q.options[q.answer])) bad++;
  }
  ok(bad === 0, `${lv.id}: every question has 4 distinct options and a true answer (${bad} bad)`);

  /* the paper: 30 questions, 25 choice + 5 programs, and a different paper per seed */
  const data = { mcqBank: bank.mcq, code: bank.code, mcq: 25, codeCount: 5 };
  const p1 = buildPaper(data, 1001);
  const p2 = buildPaper(data, 2002);
  ok(p1.length === 30, `${lv.id}: paper is 30 questions (${p1.length})`);
  ok(p1.filter((q) => q.kind === "mcq").length === 25, `${lv.id}: 25 choice`);
  ok(p1.filter((q) => q.kind === "code").length === 5, `${lv.id}: 5 programs`);
  ok(JSON.stringify(p1.map((q) => q.lesson + q.kind)) !== JSON.stringify(p2.map((q) => q.lesson + q.kind)), `${lv.id}: a new attempt draws a different paper`);
  ok(p1.every((q) => q.kind !== "mcq" || (q.options.length === 4 && q.answer >= 0)), `${lv.id}: every choice question keeps its answer`);
}

/* the score the result screen shows */
ok(scorePaper([true, false, true, true]) === 3, "scorePaper counts the right answers");
ok(scorePaper([]) === 0, "scorePaper on an empty paper is 0");
ok(scorePaper(new Array(30).fill(false)) === 0, "scorePaper of a 30-question paper with nothing right is 0");

console.log(`exam tests: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
