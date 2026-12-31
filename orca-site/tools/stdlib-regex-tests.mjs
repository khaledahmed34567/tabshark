// std.regex: matching, searching, groups, splitting and replacing.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["regex: is_match", `say regex.is_match("hello", "ell")\nsay regex.is_match("Hello", "hello")\nsay regex.is_match("Hello", "hello", "i")`, ["true", "false", "true"]],
  ["regex: is_match anchors", `say regex.is_match("abc", "^abc$")\nsay regex.is_match("abcd", "^abc$")`, ["true", "false"]],
  ["regex: find", `say regex.find("abc123", "[0-9]+")\nsay regex.find("abc", "[0-9]+")`, ["123", "none"]],
  ["regex: find_all", `say regex.find_all("a1b22c333", "[0-9]+")\nsay regex.find_all("abc", "[0-9]+")`, ["[1, 22, 333]", "[]"]],
  ["regex: find_all skips an empty match", `say regex.find_all("", "x*")`, ["[]"]],
  ["regex: find_index", `say regex.find_index("abc123", "[0-9]")\nsay regex.find_index("abc", "[0-9]")`, ["3", "-1"]],
  ["regex: count", `say regex.count("a1b22c333", "[0-9]+")\nsay regex.count("aaaa", "a")\nsay regex.count("abc", "[0-9]")`, ["3", "4", "0"]],
  ["regex: groups", `say regex.groups("2026-12-31", "([0-9]{4})-([0-9]{2})-([0-9]{2})")\nsay regex.groups("abc", "([0-9]+)")`, ["[2026-12-31, 2026, 12, 31]", "none"]],
  ["regex: an optional group that did not match", `say regex.groups("ac", "a(b)?")`, ["[a, none]"]],
  ["regex: split", `say regex.split("a,b;c", "[,;]")\nsay regex.split("one two", "\\\\s+")`, ["[a, b, c]", "[one, two]"]],
  ["regex: replace the first match", `say regex.replace("a-b-c", "-", "+")`, ["a+b-c"]],
  ["regex: replace_all", `say regex.replace_all("a-b-c", "-", "+")\nsay regex.replace_all("a1b22", "[0-9]+", "#")`, ["a+b+c", "a#b#"]],
  ["regex: replacement groups", `say regex.replace("abc123", "([a-z]+)([0-9]+)", "$2-$1")`, ["123-abc"]],
  ["regex: escape", `say regex.escape("a.b*c")\nsay regex.is_match("a.b", regex.escape("a.b"))\nsay regex.is_match("axb", regex.escape("a.b"))`, ["a\\.b\\*c", "true", "false"]],
  ["regex: is_valid", `say regex.is_valid("[a-z]")\nsay regex.is_valid("[a-z")\nsay regex.is_valid("a", "i")`, ["true", "false", "true"]],
  ["regex: a class needs a doubled backslash", `say regex.is_match("a1", "\\\\d")\nsay regex.is_match("a1", "\\d")`, ["true", "false"]],
  ["regex: a raw string is a clean pattern", `say regex.find("a1b22", r"\\d+")\nsay regex.is_match("a1", r"^[a-z]\\d$")`, ["1", "true"]],
  ["regex: a bad pattern is a clear error", `let s = regex.find("x", "[") catch |e| "bad pattern"\nsay s`, ["bad pattern"]],
  ["regex: a bad flag is a clear error", `let s = regex.find("x", "x", "q") catch |e| "bad flags"\nsay s`, ["bad flags"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false;
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); }
}
console.log(`std.regex: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
