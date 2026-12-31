/* The parts of the exam that do not touch the page: the paper and the score.
   Kept apart so they can be tested without a browser. */

export const norm = (s) => String(s ?? "")
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
  .replace(/[\u2018\u2019\u201B]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
  .replace(/\u00A0/g, " ")
  .replace(/\r\n/g, "\n")
  .replace(/[ \t]+$/gm, "")
  .replace(/\n+$/, "")
  .trim();

export const rng = (seed) => {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
};

export const pick = (arr, k, rand) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, k);
};

/* The paper: the requested number of choice questions and programs, drawn from
   the level's bank with the seed, so a new attempt is a different paper and the
   same attempt number always gives the same one. */
export function buildPaper(data, seed) {
  const rand = rng(seed);
  const mcqBank = data.mcqBank || [];
  const codeBank = data.code || [];
  const mcq = pick(mcqBank, Math.min(data.mcq || 25, mcqBank.length), rand).map((q) => {
    const correct = q.options[q.answer || 0];
    const options = pick(q.options, q.options.length, rand);
    return { kind: "mcq", code: q.code, options, answer: options.indexOf(correct), lesson: q.lesson };
  });
  const code = pick(codeBank, Math.min(data.codeCount || 5, codeBank.length), rand)
    .map((c) => ({ kind: "code", expect: c.expect, lesson: c.lesson }));
  const paper = mcq.slice();
  code.forEach((c, i) => paper.splice(Math.min(paper.length, Math.round(((i + 1) * paper.length) / (code.length + 1))), 0, c));
  return paper;
}

export function scorePaper(answered) {
  return (answered || []).filter(Boolean).length;
}
