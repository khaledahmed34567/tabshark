// orca fmt: the house style, idempotence, and no change in meaning.
import fs from "node:fs";
import { format, parse, run } from "../engine/orca-lang.js";

let pass = 0, fail = 0;
const check = (name, got, want) => {
  if (got === want) { pass++; return; }
  fail++;
  console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`);
};

/* the tree without the positions, so two parses can be compared for meaning */
const shape = (src) => JSON.stringify(parse(src), (k, v) => (k === "line" || k === "col" ? undefined : v));

// the two programs in the book are already in the house style
for (const file of ["../examples/hello.orca", "../examples/library.orca"]) {
  const src = fs.readFileSync(new URL(file, import.meta.url), "utf8");
  check(`${file} unchanged`, format(src), src);
  check(`${file} idempotent`, format(format(src)), format(src));
}

// the layout rules
check("indent is four spaces", format("fn f(a: Int) -> Int\n  a\n"), "fn f(a: Int) -> Int\n    a\n");
check("trailing spaces go", format("say 1   \nsay 2\t\n"), "say 1\nsay 2\n");
check("extra blank lines collapse", format("say 1\n\n\n\nsay 2\n"), "say 1\n\nsay 2\n");
check("leading and trailing blanks go", format("\n\nsay 1\n\n\n"), "say 1\n");
check("one blank line between declarations", format("fn a() -> Int\n    1\nfn b() -> Int\n    2\n"), "fn a() -> Int\n    1\n\nfn b() -> Int\n    2\n");
check("spacing around operators", format("let x=1+2*3\n"), "let x = 1 + 2 * 3\n");
check("no space inside brackets", format("let xs = [ 1 , 2 ]\n"), "let xs = [1, 2]\n");
check("no space before a call", format("say f (1)\n"), "say f(1)\n");
check("unary minus stays tight", format("let y = - 1\nsay 3 - - 2\n"), "let y = -1\nsay 3 - -2\n");
check("a string keeps its spaces", format('say "a  b   c"\n'), 'say "a  b   c"\n');
check("an interpolation keeps its spaces", format('say "${ 1 + 2 }"\n'), 'say "${ 1 + 2 }"\n');
check("a trailing comment keeps its place", format("say 1    # why\n"), "say 1 # why\n");
check("a comment line stays", format("# top\nsay 1\n"), "# top\nsay 1\n");
check("a block comment stays", format("## one\ntwo ##\nsay 1\n"), "## one\ntwo ##\nsay 1\n");
check("windows line endings become unix", format("say 1\r\nsay 2\r\n"), "say 1\nsay 2\n");
check("an empty program stays empty", format(""), "");
check("indent width is a choice", format("fn f() -> Int\n    1\n", { indent: 2 }), "fn f() -> Int\n  1\n");

// meaning is preserved, on the shapes that are easy to break
const snippets = [
  'let xs = [1, 2, 3]\nsay xs.map(|x| x * 2)\n',
  'let f = |a, b| a + b\nsay f(1, 2)\n',
  'match 3\n    0 then "zero"\n    1..9 then "digit"\n    _ then "many"\n',
  'struct P\n    x: Int\n\nimpl P\n    fn new(x: Int) -> P = P(x = x)\n\nlet p = P.new(x = 1)\nsay p.x\n',
  'trait S\n    fn area(self) -> Int\n\nstruct Q\n    side: Int\n\nimpl S for Q\n    fn area(self) -> Int = self.side * self.side\n\nfn total<T: S>(xs: List<T>) -> Int\n    let s = 0\n    for x in xs\n        s += x.area()\n    s\n\nsay total([Q(side = 2)])\n',
  'let m = {a: 1, b: 2}\nsay m.get("a")\n',
  'fn open(p: String) -> Result<Int, String>\n    if p == ""\n        return err("empty")\n    ok(1)\n\nlet n = open("a") catch |e| 0\nsay n\n',
  'let n = ok(2)?\nsay n\n',
  'for i in 1..<4\n    say i\n',
  'let t = (1, 2)\n',
  'say r"\\d+"\n',
  'let a = 1\nlet b = if a > 0 then "yes" else "no"\nsay b\n',
  'struct C\n    private n: Int\n\nimpl C\n    fn bump(mut self)\n        self.n += 1\n',
  'say "x" + "${1}"\n',
  'let big = f(\n    1,\n    2\n)\nfn f(a: Int, b: Int) -> Int = a + b\n',
];
for (const src of snippets) {
  const formatted = format(src);
  let same = false, note = "";
  try { same = shape(src) === shape(formatted); } catch (e) { note = " (parse threw: " + e.message + ")"; }
  check(`meaning kept: ${JSON.stringify(src.slice(0, 28))}${note}`, same, true);
  check(`idempotent: ${JSON.stringify(src.slice(0, 28))}`, format(formatted), formatted);
}

// a program still prints the same thing after formatting
const before = run(fs.readFileSync(new URL("../examples/library.orca", import.meta.url), "utf8"));
const after = run(format(fs.readFileSync(new URL("../examples/library.orca", import.meta.url), "utf8")));
check("output unchanged", (after.out || []).join("\n"), (before.out || []).join("\n"));

console.log(`fmt: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
