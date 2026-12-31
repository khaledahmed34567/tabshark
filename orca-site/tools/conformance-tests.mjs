// Conformance cases from the two handoff documents, run against the interpreter.
//   interp: /downloads/conformance-interpolation-errors-97c09097.md  (17 + 1 extra)
//   oop:    /downloads/conformance-oop-4e254c20.md                   (15)
// Each case is a complete program plus what it must do: print exact lines, or raise a code.
import { run } from "../engine/orca-lang.js";

const T = (group, name, code, expect) => ({ group, name, code, expect });

const cases = [
  /* ---------- interpolation and error handling ---------- */
  T("interp", "1 interpolation", `let name = "Sara"\nsay "hello \${name}!"`, { out: ["hello Sara!"] }),
  T("interp", "2 expression in string", `say "1 + 1 = \${1 + 1}"`, { out: ["1 + 1 = 2"] }),
  T("interp", "3 call and method", `fn twice(n: Int) -> Int\n    n * 2\n\nlet w = "cairo"\nsay "twice: \${twice(4)}"\nsay "upper: \${w.upper()}"`, { out: ["twice: 8", "upper: CAIRO"] }),
  T("interp", "4 nested string", `let n = 3\nsay "tag \${\"<\" + n.to_string() + \">\"}"`, { out: ["tag <3>"] }),
  T("interp", "5 escaped dollar", `say "price: \\\${5}"\nsay "cost: $5 and $$"`, { out: ["price: ${5}", "cost: $5 and $$"] }),
  T("interp", "6 struct and result", `struct Point\n    x: Int\n\nlet p = Point(x = 1)\nsay "p = \${p}"\nsay "result \${ok(3)}"`, { out: ["p = Point(x = 1)", "result ok(3)"] }),
  T("interp", "7 ? inside interpolation", `fn value() -> Result<Int, String>\n    ok(4)\n\nfn report() -> Result<Int, String>\n    say "value \${value()?}"\n    ok(0)\n\nsay report()`, { out: ["value 4", "ok(0)"] }),
  T("interp", "8 empty interpolation", `say "x \${} y"`, { err: "E0012" }),
  T("interp", "9 unterminated interpolation", `say "oops \${1 + 1"`, { err: "E0010" }),
  T("interp", "10 ? outside a Result fn", `fn f() -> Result<Int, String>\n    err("boom")\n\nsay f()?`, { err: "E1401" }),
  T("interp", "11 Option operand in Result fn", `fn f() -> Result<Int, String>\n    err("boom")\n\nfn g() -> Int?\n    let v = f()?\n    none\n\nsay g()`, { err: "E1402" }),
  T("interp", "12 mismatched error type", `fn a() -> Result<Int, Int>\n    err(1)\n\nfn b() -> Result<Int, String>\n    let v = a()?\n    ok(v)\n\nsay b()`, { err: "E1405" }),
  T("interp", "13 ?? on non-option", `let n = 3\nsay n ?? 0`, { err: "E1403" }),
  T("interp", "14 catch on non-result", `let n = 3\nsay n catch |e| 0`, { err: "E1404" }),
  T("interp", "15 try without catch", `let r = try\n    1 + 1\nsay r`, { err: "E1406" }),
  T("interp", "16 panic", `panic("invariant broken")`, { err: "E9000" }), // the CLI turns this into stderr `panic: ...`, exit 101
  T("interp", "17 custom error variant", `error FileError\n    NotFound(path: String)\n\nfn open(path: String) -> Result<Int, FileError>\n    err(FileError.NotFound(path = "app.json"))\n\nsay open("app.json")`, { out: ["err(NotFound(app.json))"] }),
  T("interp", "18 Option ? travels as none", `fn find(items: List<Int>, want: Int) -> Int?\n    for x in items\n        if x == want\n            return some(x)\n    none\n\nfn first_of(items: List<Int>) -> Int?\n    let v = find(items, 7)?\n    some(v + 1)\n\nsay first_of([7, 9])\nsay first_of([1, 2])`, { out: ["8", "none"] }),

  /* ---------- OOP phase 1 ---------- */
  T("oop", "1 mut self updates the caller", `struct Counter\n    n: Int\n\nimpl Counter\n    fn bump(mut self)\n        self.n = self.n + 1\n\nlet c = Counter(n = 0)\nc.bump()\nc.bump()\nsay c.n`, { out: ["2"] }),
  T("oop", "2 write through read-only self", `struct Counter\n    n: Int\n\nimpl Counter\n    fn bump(self)\n        self.n = self.n + 1\n\nlet c = Counter(n = 0)\nc.bump()`, { err: "E1505" }),
  T("oop", "3 mut self on a temporary", `struct Counter\n    n: Int\n\nimpl Counter\n    fn bump(mut self)\n        self.n = self.n + 1\n\nCounter(n = 0).bump()`, { err: "E1510" }),
  T("oop", "4 associated function", `struct User\n    name: String\n    age: Int\n\nimpl User\n    fn guest(name: String) -> User\n        User(name = name, age = 0)\n\nsay User.guest(name = "Sara").age`, { out: ["0"] }),
  T("oop", "5 unknown associated function", `struct User\n    name: String\n\nimpl User\n    fn guest() -> Int = 0\n\nsay User.other()`, { err: "E1502" }),
  T("oop", "6 struct update", `struct User\n    name: String\n    active: Bool\n\nlet u = User(name = "Sara", active = true)\nlet v = User(..u, name = "Omar")\nsay v.name\nsay v.active\nsay u.name`, { out: ["Omar", "true", "Sara"] }),
  T("oop", "6b struct update names a missing field", `struct User\n    name: String\n\nlet u = User(name = "Sara")\nlet v = User(..u, nope = 1)`, { err: "E1507" }),
  T("oop", "8 trait default method", `trait Shape\n    fn area(self) -> Int\n    fn label(self) -> String = "shape"\n\nstruct Square\n    side: Int\n\nimpl Shape for Square\n    fn area(self) -> Int = self.side * self.side\n\nsay Square(side = 2).label()\nsay Square(side = 2).area()`, { out: ["shape", "4"] }),
  T("oop", "8b override with a different signature", `trait Shape\n    fn label(self) -> String = "shape"\n\nstruct Square\n    side: Int\n\nimpl Shape for Square\n    fn label(self) -> Int = 1\n\nsay Square(side = 2).label()`, { err: "E1504" }),
  T("oop", "9 missing trait method", `trait Shape\n    fn area(self) -> Int\n\nstruct Square\n    side: Int\n\nimpl Shape for Square\n    fn label(self) -> Int = 1`, { err: "E1503" }),
  T("oop", "9b duplicate impl", `trait Shape\n    fn area(self) -> Int\n\nstruct Square\n    side: Int\n\nimpl Shape for Square\n    fn area(self) -> Int = 1\n\nimpl Shape for Square\n    fn area(self) -> Int = 2`, { err: "E1501" }),
  T("oop", "7 private function across modules", `fs.write_text("./store.orca", "private fn rebalance() -> Int = 1\\npub fn count() -> Int = 2")
use ./store { rebalance }
say rebalance()`, { err: "E5102" }),
  T("oop", "10 orphan rule", `impl Shape for Square\n    fn area(self) -> Int = 1`, { err: "E1509" }),
  T("oop", "11 validating constructor", `struct Account\n    owner: String\n    balance: Int\n\nimpl Account\n    fn open(owner: String, first: Int) -> Result<Account, String>\n        if first < 0\n            return err("first deposit cannot be negative")\n        ok(Account(owner = owner, balance = first))\n\nsay Account.open(owner = "Omar", first = -5)`, { out: ["err(first deposit cannot be negative)"] }),

  /* ---------- OOP phase 2: bounds ---------- */
  T("oop", "12 single bound", `trait Named\n    fn name(self) -> String\n\nstruct Person\n    n: String\n\nimpl Named for Person\n    fn name(self) -> String = self.n\n\nfn show<T: Named>(x: T) -> String\n    x.name()\n\nsay show(Person(n = "Sara"))`, { out: ["Sara"] }),
  T("oop", "12b bound not satisfied", `trait Named\n    fn name(self) -> String\n\nstruct Rock\n    w: Int\n\nfn show<T: Named>(x: T) -> String\n    x.name()\n\nsay show(Rock(w = 1))`, { err: "E1508" }),

  /* ---------- OOP phase 3: dyn ---------- */
  T("oop", "14 dyn list", `trait Shape\n    fn area(self) -> Float\n\nstruct Square\n    side: Float\n\nstruct Circle\n    radius: Float\n\nimpl Shape for Square\n    fn area(self) -> Float = self.side * self.side\n\nimpl Shape for Circle\n    fn area(self) -> Float = 3.14159 * self.radius * self.radius\n\nfn total_area(shapes: List<dyn Shape>) -> Float\n    let sum = 0.0\n    for s in shapes\n        sum += s.area()\n    sum\n\nsay total_area([Square(side = 2.0), Circle(radius = 1.0)])`, { out: ["7.14159"] }),
  T("oop", "15 object safety", `trait Factory\n    fn make<T>(self) -> T\n\nstruct Thing\n    v: Int\n\nimpl Factory for Thing\n    fn make(self) -> Int = self.v\n\nfn use_it(f: dyn Factory) -> Int\n    f.make()\n\nsay use_it(Thing(v = 1))`, { err: "E1508" }),
];

const results = [];
for (const c of cases) {
  let got = null, ok = false, detail = "";
  try {
    const r = run(c.code);
    if (!r.ok) {
      got = r.error && r.error.code ? r.error.code : "ERR";
      detail = (r.error && r.error.message) || "";
      ok = got === c.expect.err;
    } else {
      const out = (r.out || []).map((x) => String(x));
      got = out.join(" / ");
      ok = Array.isArray(c.expect.out) && out.length === c.expect.out.length && c.expect.out.every((x, i) => out[i] === x);
    }
  } catch (e) {
    got = "THROW";
    detail = e && e.message ? e.message : String(e);
  }
  results.push({ ...c, got, ok, detail });
}

const line = (r) => `${r.ok ? "PASS" : "FAIL"}  ${r.group}#${r.name}  ${r.ok ? "" : `| want ${JSON.stringify(r.expect)} | got ${JSON.stringify(r.got)} ${r.detail}`}`;
for (const g of ["interp", "oop"]) {
  const rs = results.filter((r) => r.group === g);
  const bad = rs.filter((r) => !r.ok);
  console.log(`\n== ${g}: ${rs.length - bad.length}/${rs.length} pass`);
  for (const r of rs) console.log("  " + line(r));
}
const passed = results.filter((r) => r.ok).length;
console.log(`\nTOTAL conformance: ${passed}/${results.length}`);
if (process.argv.includes("--json")) {
  const { writeFileSync } = await import("node:fs");
  writeFileSync(new URL("./conformance-results.json", import.meta.url), JSON.stringify(results.map(({ code, ...r }) => r), null, 2));
}
