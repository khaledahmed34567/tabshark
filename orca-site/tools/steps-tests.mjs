// The program one line at a time: what a step holds, and that looking changes nothing.
import fs from "node:fs";
import { run, steps } from "../engine/orca-lang.js";

let pass = 0, fail = 0;
const eq = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; return; } fail++; console.log(`FAIL  ${name}\n      want ${b}\n      got  ${a}`); };
const names = (s) => Object.fromEntries(s.vars.map(([k, v]) => [k, v]));

let r = steps("let a = 1\nlet b = a + 1\na = 5\nsay a + b");
eq("one step a line, then the end", r.steps.map((s) => s.line), [1, 2, 3, 4, 0]);
eq("a step is before its line", r.steps.map(names), [{}, { a: "1" }, { a: "1", b: "2" }, { a: "5", b: "2" }, { a: "5", b: "2" }]);
eq("printed so far", r.steps.map((s) => s.out), [0, 0, 0, 0, 1]);
eq("the kind of a value", r.steps[1].vars, [["a", "1", "Int"]]);

r = steps("let n = 0\nfor i in 1..3\n    n += i\nsay n");
eq("a loop comes back", r.steps.map((s) => s.line), [1, 2, 3, 3, 3, 4, 0]);
eq("the loop's own name", r.steps.slice(2, 5).map((s) => names(s).i), ["1", "2", "3"]);
eq("and it is gone after", "i" in names(r.steps[5]), false);

r = steps("fn twice(x: Int) -> Int\n    let y = x * 2\n    return y\n\nsay twice(4)");
eq("inside a function", r.steps.map((s) => [s.line, s.in]), [[5, ""], [2, "twice"], [3, "twice"], [0, ""]]);
eq("its names", names(r.steps[2]), { x: "4", y: "8" });

r = steps('let a = [1]\nsay a[0]\nsay a[7]');
eq("a mistake ends it on its line", [r.ok, r.steps.at(-1).line, r.steps.at(-1).error, r.out], [false, 3, true, ["1"]]);
r = steps("let i = 0\nwhile true\n    i += 1", { max: 50, maxSteps: 5000 });
eq("a long program is cut", [r.cut, r.steps.length], [true, 50]);
eq("a program that does not parse", steps("let = 3").steps, []);

for (const file of ["hello", "library", "ports"]) {
  const src = fs.readFileSync(new URL(`../examples/${file}.orca`, import.meta.url), "utf8"), a = run(src), b = steps(src);
  eq(`${file} says the same`, [b.ok, b.out], [a.ok, a.out]);
}
console.log(`steps: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
