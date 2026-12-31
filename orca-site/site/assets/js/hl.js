/* Orca — syntax highlighting for the site's code panes.
   One tokenizer, used by the hero demo, the lesson player and the playground. */

const KEYWORDS = new Set([
  "say", "قول", "let", "const", "fn", "if", "then", "else", "match", "for", "in", "while",
  "return", "break", "continue", "defer", "struct", "enum", "error", "impl", "trait", "use",
  "import", "pub", "private", "some", "none", "true", "false", "and", "or", "not", "is",
  "try", "catch", "panic", "spawn", "await", "task", "async", "type", "mod", "extern",
  "unsafe", "test", "pass", "with", "as", "shared", "static", "self",
]);
const TYPES = new Set(["Int", "Float", "Str", "Bool", "List", "Map", "Any", "Unit", "Bytes"]);
const BUILTINS = new Set(["print", "println", "ok", "err", "some", "panic", "assert", "assert_eq", "len", "str", "int", "float", "range"]);

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function highlight(src) {
  let out = "";
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    // comment
    if (ch === "/" && src[i + 1] === "/") {
      const j = src.indexOf("\n", i);
      const end = j === -1 ? n : j;
      out += `<span class="tk-com">${esc(src.slice(i, end))}</span>`;
      i = end;
      continue;
    }
    // string
    if (ch === '"' || ch === "'") {
      const q = ch;
      let j = i + 1;
      while (j < n && src[j] !== q) {
        if (src[j] === "\\") j++;
        j++;
      }
      out += `<span class="tk-str">${esc(src.slice(i, Math.min(j + 1, n)))}</span>`;
      i = j + 1;
      continue;
    }
    // number
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < n && /[0-9._]/.test(src[j])) j++;
      out += `<span class="tk-num">${esc(src.slice(i, j))}</span>`;
      i = j;
      continue;
    }
    // identifier
    if (/[A-Za-z_\u0600-\u06FF]/.test(ch)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_\u0600-\u06FF]/.test(src[j])) j++;
      const word = src.slice(i, j);
      const next = src.slice(j).match(/^\s*\(/);
      let cls = "tk-var";
      if (KEYWORDS.has(word)) cls = "tk-kw";
      else if (TYPES.has(word)) cls = "tk-type";
      else if (BUILTINS.has(word)) cls = "tk-fn";
      else if (next) cls = "tk-fn";
      out += `<span class="${cls}">${esc(word)}</span>`;
      i = j;
      continue;
    }
    if ("+-*/%=<>!&|".includes(ch)) {
      out += `<span class="tk-op">${esc(ch)}</span>`;
      i++;
      continue;
    }
    out += esc(ch);
    i++;
  }
  return out;
}

if (typeof window !== "undefined") window.OrcaHL = { highlight };
