// std.path: joining, normalising and taking a path apart.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["path: join", `say path.join(["a", "b", "c"])\nsay path.join(["a/", "/b"])\nsay path.join(["a", "..", "b"])\nsay path.join([])`, ['a/b/c', 'a/b', 'b', '.']],
  ["path: normalize", `say path.normalize("a//b/../c")\nsay path.normalize("/a/./b/")\nsay path.normalize("")\nsay path.normalize("../a")`, ['a/c', '/a/b', '.', '../a']],
  ["path: basename", `say path.basename("/a/b/c.txt")\nsay path.basename("c.txt")\nsay path.basename("/")`, ['c.txt', 'c.txt', '']],
  ["path: dirname", `say path.dirname("/a/b/c.txt")\nsay path.dirname("c.txt")\nsay path.dirname("/a")\nsay path.dirname("/")`, ['/a/b', '.', '/', '/']],
  ["path: extname", `say path.extname("c.txt")\nsay path.extname("c")\nsay path.extname(".gitignore")\nsay path.extname("a.tar.gz")`, ['.txt', '', '', '.gz']],
  ["path: stem", `say path.stem("/a/b/c.txt")\nsay path.stem("c")\nsay path.stem(".gitignore")`, ['c', 'c', '.gitignore']],
  ["path: is_absolute", `say path.is_absolute("/a")\nsay path.is_absolute("a/b")\nsay path.is_absolute("")`, ['true', 'false', 'false']],
  ["path: split", `say path.split("/a/b/c")\nsay path.split("a")\nsay path.split("/")`, ['[a, b, c]', '[a]', '[]']],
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
console.log(`std.path: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
