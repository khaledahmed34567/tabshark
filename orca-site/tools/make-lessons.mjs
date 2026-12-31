/* Build src/content/lessons.mjs from the book's lesson files.
 * The book is the source of truth: lessons.<lang>.json -> one LESSONS array
 * with the shape the player expects. Run: node tools/make-lessons.mjs */
import fs from "node:fs";
import fs2 from "node:fs";
const FAILING = (() => {
  try { return new Set(JSON.parse(fs2.readFileSync("/workspace/orca/tools/failing-steps.json", "utf8")).map(([id, i]) => id + "#" + i)); }
  catch { return new Set(); }
})();


const AR = JSON.parse(fs.readFileSync("/downloads/lessons.ar-8e6baa00.json", "utf8"));
const EN = JSON.parse(fs.readFileSync("/downloads/lessons.en-6131f05e.json", "utf8"));

const splitTop = (str) => {
  const out = []; let depth = 0, cur = "";
  for (const ch of str) {
    if ("[{(".includes(ch)) depth++;
    else if ("]})".includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) =>
  esc(s)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\n+/g, " ");
/* The drop marks asides as GitHub callouts: "> [!pitfall] text". */
const CALLOUT = {
  pitfall: { en: "Pitfall", ar: "مطب" },
  tip: { en: "Tip", ar: "نصيحة" },
  warn: { en: "Watch out", ar: "انتبه" },
  note: { en: "Note", ar: "ملاحظة" },
};
const md = (s, lang = "en") =>
  String(s ?? "")
    .split(/\n{2,}/)
    .map((block) => {
      const m = /^>\s*\[!(\w+)\]\s*([\s\S]*)$/.exec(block.trim());
      if (!m) return inline(block.trim());
      const kind = CALLOUT[m[1].toLowerCase()] ? m[1].toLowerCase() : "note";
      const label = CALLOUT[kind][lang === "ar" ? "ar" : "en"];
      return `<span class="cal cal-${kind}"><b class="cal-t">${esc(label)}</b>${inline(m[2].trim())}</span>`;
    })
    .filter(Boolean)
    .join(" ");

const strip = (t) => String(t).replace(/^[\d٠-٩]+\s*[.٫][\d٠-٩]+\s*/, "").replace(/`/g, "").trim();

const slug = (id, ci, li) => {
  const clean = String(id).replace(/[^a-zA-Z0-9-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return clean && /[a-z]/.test(clean) ? clean : `ch${ci}-${li}`;
};

const LESSONS = [];
const CHAPTERS = [];
const COURSE = [];

AR.chapters.forEach((ca, ci) => {
  const ce = EN.chapters[ci];
  if (!ce || ce.lessons.length !== ca.lessons.length) throw new Error(`chapter ${ci + 1} does not line up`);
  const chapter = {
    id: ce.id,
    no: ce.number,
    // lesson titles in the book carry inline code marks; the site shows plain text
    title: { en: String(ce.title).replace(/`/g, ""), ar: String(ca.title).replace(/`/g, "") },
    summary: { en: ce.summary || "", ar: ca.summary || "" },
    // chapter-level teaching extras, when the content drop carries them
    mistake: ca.mistake || ce.mistake ? { en: (ce.mistake && ce.mistake.en) || (ca.mistake && ca.mistake.en) || "", ar: (ca.mistake && ca.mistake.ar) || (ce.mistake && ce.mistake.ar) || "" } : null,
    takeaways: ca.takeaways || ce.takeaways ? { en: (ce.takeaways && ce.takeaways.en) || [], ar: (ca.takeaways && ca.takeaways.ar) || [] } : null,
    lessons: [],
  };
  chapter.track = ca.track || "reference";
  ca.lessons.forEach((la, li) => {
    const le = ce.lessons[li];
    const id = slug(le.id, ci + 1, li + 1);
    const steps = [];
    let lastCode = "";
    const n = la.steps.length;
    la.steps.forEach((sa, si) => {
      const se = le.steps[si];
      if (sa.kind === "code") {
        lastCode = se.code;
        steps.push({
          kind: "code",
          title: { en: `Line ${si + 1}`, ar: `خطوة ${si + 1}` },
          say: { en: "", ar: "" },
          code: se.code,
          // The engine cannot run this step yet; the player shows the code and
          // its expected output without a Run button rather than failing live.
          noRun: FAILING.has(id + "#" + steps.length),
          expect: (() => {
            const raw = se.expected;
            // The drop ships expected output as an array of lines; keep it verbatim.
            // Only the older comma-joined single string gets split on top-level commas.
            if (Array.isArray(raw)) return raw.flatMap((x) => String(x).split("\n"));
            const one = String(raw ?? "");
            if (one.includes("\n")) return one.split("\n");
            const parts = splitTop(one);
            return parts.length > 1 ? parts : [one];
          })(),
        });
      } else if (sa.kind === "prose") {
        steps.push({
          kind: "prose",
          noRun: true,
          title: { en: "", ar: "" },
          say: { en: md(se.text, "en"), ar: md(sa.text, "ar") },
          code: lastCode,
          expect: [],
        });
      } else {
        const plain = String(se.text || sa.text || "").replace(/\*\*/g, "").trim();
        if (!plain) return;
        const mode = se.mode || sa.mode || "code";
        // The content drop now ships expected output as one comma-joined string.
        // Split on top-level commas only, so "[Orca, لغة برمجة]" and "(1, one)" stay whole.
        const splitTopUnused = (str) => {
          const out = []; let depth = 0, cur = "";
          for (const ch of str) {
            if ("[{(".includes(ch)) depth++;
            else if ("]})".includes(ch)) depth = Math.max(0, depth - 1);
            if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
          }
          out.push(cur);
          return out.map((x) => x.trim());
        };
        const line = (v) => {
          const str = Array.isArray(v) ? v.join("\n") : String(v ?? "");
          if (!str.includes("\n")) { const parts = splitTop(str); if (parts.length > 1) return parts.join("\n"); }
          return str;
        };
        const want = { en: line(se.expected), ar: line(sa.expected) };
        const starter = { en: se.starter ?? "", ar: sa.starter ?? "" };
        const solution = { en: se.solution ?? "", ar: sa.solution ?? "" };
        const explain = { en: md(String(se.explain ?? ""), "en"), ar: md(String(sa.explain ?? ""), "ar") };
        // mode "any": the output is personal (a name, a country), so the check is a line count.
        const check = String(se.check ?? sa.check ?? "");
        const lm = /lines:\s*(\d+)/.exec(check);
        const lineCount = lm ? Number(lm[1]) : 0;
        steps.push({
          kind: "exercise",
          noRun: true,
          mode,
          title: { en: "", ar: "" },
          say: { en: md(se.text, "en"), ar: md(sa.text, "ar") },
          code: starter,
          expect: [],
          ex: {
            kind: mode,
            want,
            lines: want,
            starter,
            solution,
            explain,
            check,
            lineCount,
          },
        });
      }
    });
    const lesson = {
      id,
      no: chapter.track === "course"
        ? String(chapter.no)
        : (le.title.match(/^[\d.]+/) || [`${chapter.no}.${li + 1}`])[0],
      chapter: chapter.id,
      chapterNo: chapter.no,
      file: id.replace(/-/g, "_") + ".orca",
      minutes: Math.max(3, Math.round(n * 1.2)),
      level: { en: `Chapter ${chapter.no}`, ar: `الفصل ${chapter.no}` },
      title: { en: strip(le.title), ar: strip(la.title) },
      blurb: {
        en: (steps.find((s) => s.kind === "prose" && s.say.en)?.say.en || le.title).replace(/<[^>]+>/g, "").slice(0, 130),
        ar: (steps.find((s) => s.kind === "prose" && s.say.ar)?.say.ar || la.title).replace(/<[^>]+>/g, "").slice(0, 130),
      },
      steps,
    };
    chapter.lessons.push(id);
    LESSONS.push(lesson);
  });
  if (chapter.track === "course") COURSE.push(chapter); else CHAPTERS.push(chapter);
});

const out = `// Generated by tools/make-lessons.mjs from the book's lessons.ar.json /
// lessons.en.json (18 chapters, ${LESSONS.length} lessons). Do not hand-edit:
// rerun the script when the book changes.

export const CHAPTERS = ${JSON.stringify(CHAPTERS)};

export const COURSE = ${JSON.stringify(COURSE)};

export const LESSONS = ${JSON.stringify(LESSONS)};

export function lessonById(id) {
  return LESSONS.find((l) => l.id === id);
}
`;
fs.writeFileSync("/workspace/orca/src/content/lessons.mjs", out);
const steps = LESSONS.reduce((a, l) => a + l.steps.length, 0);
const ex = LESSONS.reduce((a, l) => a + l.steps.filter((s) => s.kind === "exercise").length, 0);
console.log(`reference chapters ${CHAPTERS.length} course lessons ${COURSE.length} lessons ${LESSONS.length} steps ${steps} exercises ${ex} code ${LESSONS.reduce((a,l)=>a+l.steps.filter(s=>s.kind==="code").length,0)} bytes ${out.length}`);
