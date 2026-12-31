/* Language tests: OOP surface, interpolation, error handling.
   Run: node tools/lang-tests.mjs */
import { run } from "../engine/orca-lang.js";

const CASES = [
  ['struct with methods and self', `struct Counter
    value: Int

impl Counter
    fn bump(self) -> Counter
        Counter(value = self.value + 1)

let c = Counter(value = 0)
say c.bump().bump().value
`, '2'],
  ['constructor as a static method', `struct Point
    x: Int
    y: Int

impl Point
    fn new(x: Int, y: Int) -> Point = Point(x = x, y = y)

let p = Point.new(1, 2)
say p.x
say p.y
`, '1|2'],
  ['trait, impl for type, polymorphism', `trait Shape
    fn area(self) -> Float

struct Circle
    r: Float

struct Square
    side: Float

impl Shape for Circle
    fn area(self) -> Float = 3.14 * self.r * self.r

impl Shape for Square
    fn area(self) -> Float = self.side * self.side

fn show(s: dyn Shape) -> Float = s.area()

say show(Circle(r = 2.0))
say show(Square(side = 3.0))
`, '12.56|9.0'],
  ['encapsulation: private field with a getter', `struct Account
    private balance: Int

impl Account
    fn new() -> Account = Account(balance = 0)
    fn deposit(self, n: Int) -> Account = Account(balance = self.balance + n)
    fn get(self) -> Int = self.balance

let a = Account.new().deposit(30)
say a.get()
`, '30'],
  ['private field refused from outside', `struct Vault
    private code: Int

let v = Vault(code = 7)
say v.code
`, 'E1206'],
  ['interpolation with a call and a method', `fn double(n: Int) -> Int = n * 2
let name = "Sara"
say "\${name} -> \${double(3)} -> \${name.len()}"
`, 'Sara -> 6 -> 4'],
  ['interpolation escapes', `say "cost: $5 and \\\${x} and $$"
`, 'cost: $5 and ${x} and $$'],
  ['empty interpolation is E0012', `say "x \${} y"
`, 'E0012'],
  ['? propagates an error out of a function', `error MathError
    DivByZero

fn safe(a: Int, b: Int) -> Result<Int, MathError>
    if b == 0
        return err(MathError.DivByZero)
    ok(a // b)

fn half(a: Int) -> Result<Int, MathError>
    ok(safe(a, 0)?)

say half(8).is_err()
say half(0).is_err()
`, 'true|true'],
  ['try as an expression with a catch', `fn risky(n: Int) -> Result<Int, String>
    if n < 0
        return err("negative")
    ok(n * 2)

let a = try
    risky(5)?
catch e
    -1

let b = try
    risky(-1)?
catch e
    -1

say a
say b
`, '10|-1'],
  ['try without catch is refused', `let x = try
    ok(1)
`, 'E1406'],
];

CASES.push(
  ["generic function with a bound", `fn largest<T: Ord>(items: List<T>) -> T
    let best = items[0]
    for x in items
        if x > best
            best = x
    best

say largest([3, 9, 4])
say largest(["a", "z"])
`, "9|z"],
  ["generic struct", `struct Box<T>
    value: T

let b = Box(value = 3)
say b.value
`, "3"],
  ["mut self may change the receiver", `struct C
    v: Int

impl C
    fn bump(mut self)
        self.v += 1

let c = C(v = 0)
c.bump()
say c.v
`, "1"],
  ["self without mut may not change the receiver", `struct C
    v: Int

impl C
    fn bump(self)
        self.v += 1

let c = C(v = 0)
c.bump()
`, "E1505"],
);

CASES.push(
  ["nested generics close with >>", `let m: Map<String, List<Int>> = Map.new()
m.set("a", [1])
say m.get("a")
`, "[1]"],
  ["nested generics in a parameter", `fn f(m: Map<String, List<Int>>) -> Int
    m.len()
say f(Map.new())
`, "0"],
  ["nested generics in a return type", `fn g() -> Map<String, List<Int>>
    Map.new()
say g()
`, "{}"],
  ["impl Type and impl Type<T> both accepted", `struct S<T>
    v: T

impl S<T>
    fn size(self) -> Int = 0

impl S
    fn other(self) -> Int = 1

say S(v = 1).size()
say S(v = 1).other()
`, "0|1"],
  ["shift operators", `say 8 >> 1
say 1 << 4
`, "4|16"],
);

CASES.push(
  ["match on a struct pattern", `struct P
    x: Int
    y: Int

fn f(p: P) -> Int
    match p
        P(x = 1) then 10
        _ then 0

say f(P(x = 1, y = 2))
say f(P(x = 2, y = 2))
`, "10|0"],
  ["match on list patterns", `fn f(xs: List<Int>) -> String
    match xs
        [] then "empty"
        [a] then "one"
        _ then "many"

say f([])
say f([1])
say f([1, 2])
`, "empty|one|many"],
  ["match with a rest pattern", `fn f(xs: List<Int>) -> Int
    match xs
        [first, ...rest] then first + rest.len()
        _ then 0

say f([10, 1, 2])
`, "12"],
  ["match range and guard", `fn grade(score: Int) -> String
    match score
        90..100 then "A"
        80..89 then "B"
        _ then "F"

say grade(95)
say grade(84)
`, "A|B"],
);

CASES.push(
  ["use a module by name", `fs.write_text("./math2.orca", "fn double(n: Int) -> Int\\n    n * 2")
use ./math2 { double }
say double(21)
`, "42"],
  ["use a whole module", `fs.write_text("./m2.orca", "fn a() -> Int = 1\\nfn b() -> Int = 2")
use ./m2
say a() + b()
`, "3"],
  ["a private function stays private", `fs.write_text("./s.orca", "private fn hidden() -> Int = 1\\npub fn shown() -> Int = 2")
use ./s { hidden }
say hidden()
`, "E5102"],
  ["a module this runner cannot see is skipped", `use ./nope
say "still runs"
`, "still runs"],
  ["use std.env is accepted", `use std.env
say "ok"
`, "ok"],
  ["a module can export a struct", `fs.write_text("./acc.orca", "struct Account\\n    owner: String\\n\\nimpl Account\\n    fn hello(self) -> String = self.owner")
use ./acc { Account }
say Account(owner = "Sara").hello()
`, "Sara"],
);

CASES.push(
  ["test blocks stay quiet", `test "adds"
    assert_eq(1 + 1, 2)

say "tests ready"
`, "tests ready"],
  ["a failing test reports its name", `test "wrong"
    assert_eq(1 + 1, 3)
`, "E9000"],
);

CASES.push(
  ["compound assignment through self", `struct A
    b: Int

impl A
    fn add(mut self, n: Int)
        self.b += n

let a = A(b = 10)
a.add(5)
say a.b
`, "15"],
  ["panic inside a catch handler", `let x = err("boom") catch |e| panic(e)
say x
`, "E9000"],
);

CASES.push(
  ["raw string keeps every character", `say r"\\d+"\nsay r"a\\nb".len()\nsay r"\${1 + 1}"`, "\\d+|4|${1 + 1}"],
  ["a normal string still escapes", `say "a\\nb".len()`, "3"],
);

let pass = 0, fail = 0;
for (const [name, code, want] of CASES) {
  let got;
  try {
    const r = run(code);
    got = r.ok ? (r.out || []).join("|") : r.error.code;
  } catch (e) { got = "THROW " + e.message; }
  if (got === want) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name, "| want", JSON.stringify(want), "| got", JSON.stringify(got)); }
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
