/* Builds the assistant's language fact sheet from the lessons themselves.
   Nothing here is hand-written language knowledge: every example is a code
   step lifted out of the lesson files, and the module list is the one the
   standard-library page already publishes. */
import fs from "node:fs";

const AR = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const EN = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));

const CONSTRUCTS = [
  ["print", /\bsay\b/],
  ["binding", /\b(let|const)\b/],
  ["function", /\bfn\s+\w+\s*\(/],
  ["struct", /\bstruct\s+\w+/],
  ["match", /\bmatch\b/],
  ["for", /\bfor\s+\w+\s+in\b/],
];

function codeSteps(doc) {
  const out = [];
  for (const ch of doc.chapters) {
    for (const ls of ch.lessons || []) {
      for (const st of ls.steps || []) {
        const t = st.text || st.code || "";
        if (st.kind === "code" && t.trim()) out.push({ ch: ch.number, title: ls.title, code: t });
      }
    }
  }
  return out;
}

const enSteps = codeSteps(EN);
const arSteps = codeSteps(AR);

function pick(steps, re, max) {
  for (const s of steps) {
    if (re.test(s.code) && s.code.length <= max) return s.code.trim().replace(/\n{3,}/g, "\n\n");
  }
  return "";
}

const MODULES = [
  ["text", "len split join trim upper lower contains replace chars graphemes"],
  ["list", "map filter fold sort reverse slice push pop find enumerate"],
  ["map", "get set has remove keys values entries len"],
  ["math", "abs floor ceil round min max pow sqrt PI E"],
  ["json", "parse build field array stringify"],
  ["time", "now sleep duration format parse"],
  ["fs", "read write append exists list remove (CLI only)"],
  ["http", "get post server request response"],
  ["test", "assert assert_eq test expect"],
  ["os", "args env cwd exit path"],
];

const SCRUB = [[/Khaled/g, "Sara"], [/خالد/g, "سارة"], [/Bilqas/gi, "Cairo"], [/بلقاس/g, "القاهرة"]];

function scrub(t) { return SCRUB.reduce((acc, [re, to]) => acc.replace(re, to), t); }

function sheet(lang, steps) {
  const ar = lang === "ar";
  const lines = [];
  lines.push(ar ? "أمثلة حقيقية من الدروس (استخدم الشكل ده بالظبط):" : "Real examples from the lessons (use exactly this shape):");
  for (const [name, re] of CONSTRUCTS) {
    const ex = pick(steps, re, 160);
    if (ex) lines.push(`\n[${name}]\n${ex}`);
  }
  lines.push(ar ? "\nالمكتبة: text list map math json time fs http test os" : "\nLibrary: text list map math json time fs http test os");
  return scrub(lines.join("\n"));
}

const factsEn = sheet("en", enSteps);
const factsAr = sheet("ar", arSteps);
fs.writeFileSync("/workspace/orca/src/content/assistant/facts.en.txt", factsEn);
fs.writeFileSync("/workspace/orca/src/content/assistant/facts.ar.txt", factsAr);
console.log("facts en", factsEn.length, "chars · ar", factsAr.length, "chars");
