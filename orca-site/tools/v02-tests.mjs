// What arrived with Orca 0.2, and the mistakes it put right.
import { run, format, lint, parse, VERSION } from "../site/assets/js/orca-lang.js";

let pass = 0, fail = 0;
const out = (src) => { const r = run(src); return r.ok ? r.out.join("\n") : `${r.error.code} ${r.error.message}`; };
const is = (name, src, want) => {
  const got = out(src);
  if (got === want) { pass++; return; }
  fail++;
  console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`);
};
const eq = (name, got, want) => { if (got === want) { pass++; return; } fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); };

eq("the version is exported", /^\d+\.\d+\.\d+$/.test(VERSION), true);

/* comprehensions */
is("a list comprehension", "say [x * x for x in 1..5]", "[1, 4, 9, 16, 25]");
is("with a condition", "say [x for x in 1..10 if x.is_even()]", "[2, 4, 6, 8, 10]");
is("over two lists", 'say ["${a}${b}" for a in ["x", "y"] for b in 1..2]', "[x1, x2, y1, y2]");
is("the second list may use the first name", "say [[a, b] for a in 1..3 for b in a..3 if a + b == 4]", "[[1, 3], [2, 2]]");
is("place and value", 'say ["${i}${c}" for i, c in "ab"]', "[0a, 1b]");
is("across lines", "let xs = [\n    x + 1\n    for x in [1, 2]\n    if x > 1\n]\nsay xs", "[3]");
is("a map comprehension", 'say {w: w.len() for w in ["to", "orca"]}', "{to: 2, orca: 4}");
is("a map from a map", 'let m = {"a": 1, "b": 2}\nsay {k: v * 10 for k, v in m if v > 1}', "{b: 20}");
is("a worked-out key", 'say {w.upper(): 1 for w in ["a"]}', "{A: 1}");
is("the loop name stays inside", "let xs = [q for q in 1..2]\nsay q", 'E1301 "q" is not defined');
is("[key] in a map", 'let k = "id"\nsay {[k]: 7}', "{id: 7}");
is("a bare key is still text", "let id = 5\nsay {id: 1}", "{id: 1}");

/* spread and destructuring */
is("spread in a list", "let a = [1, 2]\nsay [0, ...a, 3, ...a]", "[0, 1, 2, 3, 1, 2]");
is("spread in a map", 'let a = {"x": 1, "y": 2}\nsay {...a, "y": 9}', "{x: 1, y: 9}");
is("let takes a list apart", "let [a, b, ...rest] = [1, 2, 3, 4]\nsay a, b, rest", "12[3, 4]");
is("nested", "let [a, [b, c]] = [1, [2, 3]]\nsay a + b + c", "6");
is("too few values", "let [a, b] = [1]", "E1211 this let expects 2 items, the list has 1");
is("not a list", "let [a] = 5", "E1211 this let expects a list, found Int");
is("swap", "let a = 1\nlet b = 2\na, b = b, a\nsay a, b", "21");
is("swap inside a list", "let xs = [1, 2, 3]\nxs[0], xs[2] = xs[2], xs[0]\nsay xs", "[3, 2, 1]");
is("three names", "let a = 0\nlet b = 1\nlet c = 2\na, b, c = c, a, b\nsay a, b, c", "201");
is("fibonacci with a swap", "let a = 0\nlet b = 1\nrepeat 10\n    a, b = b, a + b\nsay a", "55");
is("a pair from a function", "fn f()\n    [7, 8]\nlet a = 0\nlet b = 0\na, b = f()\nsay a, b", "78");
is("counts must match", "let a = 0\nlet b = 0\na, b = [1, 2, 3]", "E1211 2 names on the left need 2 values on the right");

/* repeat and ranges */
is("repeat", 'repeat 3\n    say "hi"', "hi\nhi\nhi");
is("repeat with break", "let n = 0\nrepeat 9\n    n += 1\n    if n == 4\n        break\nsay n", "4");
is("repeat is still a name", 'fn repeat(n)\n    n * 2\nsay repeat(4)\nlet repeat = 3\nsay repeat', "8\n3");
is("by", "say 0..10 by 5", "[0, 5, 10]");
is("by, exclusive", "say 0..<10 by 5", "[0, 5]");
is("counting down", "for i in 3..1 by -1\n    say i", "3\n2\n1");
is("by a fraction", "say 0..1 by 0.25", "[0.0, 0.25, 0.5, 0.75, 1.0]");
is("a fraction does not drift", "say (0..1 by 0.1).last()", "1.0");
is("a zero step", "for i in 1..3 by 0\n    say i", "E9003 the step of a range cannot be 0");
is("a range that runs backwards is empty", "say 3..1", "[]");

/* indexes */
is("from the end", "let xs = [1, 2, 3]\nsay xs[-1], xs[-3]", "31");
is("a letter from the end", 'say "orca"[-1]', "a");
is("still an error past the end", "say [1, 2][-3]", "E1306 index -3 is outside the list (length 2)");
is("open slices", "let xs = [1, 2, 3, 4, 5]\nsay xs[2..], xs[..1], xs[..<2]", "[3, 4, 5][1, 2][1, 2]");
is("slices from the end", 'let xs = [1, 2, 3, 4]\nsay xs[-2..], xs[0..-2]\nsay "orca"[1..-2]', "[3, 4][1, 2, 3]\nrc");
is("a slice with a step", "say [1, 2, 3, 4, 5][0..4 by 2]", "[1, 3, 5]");
is("write from the end", "let xs = [1, 2]\nxs[-1] = 9\nsay xs", "[1, 9]");

/* with */
const P = "struct P\n    x: Int\n    y: Int = 0\nlet p = P(x = 1)\n";
is("with copies", `${P}let q = p with {x = 5}\nsay p.x, q.x, q.y`, "150");
is("with on a map", 'let m = {"a": 1}\nsay m with {a: 2, b: 3}, m', "{a: 2, b: 3}{a: 1}");
is("with knows its fields", `${P}say p with {z = 5}`, 'E1507 P has no field "z"');
is("with guards private fields", "struct A\n    private n: Int\nlet a = A(n = 1)\nlet b = a with {n = 2}", "E1206 n is private to A");

/* operators on your own types */
const V = "struct V\n    x: Int\n    y: Int\nimpl V\n    fn add(self, o: V) -> V = V(self.x + o.x, self.y + o.y)\n    fn mul(self, k: Int) -> V = V(self.x * k, self.y * k)\n    fn neg(self) -> V = V(-self.x, -self.y)\n    fn cmp(self, o: V) -> Int = self.x - o.x\n    fn to_string(self) -> String = \"<${self.x}, ${self.y}>\"\nlet a = V(1, 2)\nlet b = V(3, 4)\n";
is("add, mul, neg", `${V}say a + b\nsay a * 3\nsay -a`, "<4, 6>\n<3, 6>\n<-1, -2>");
is("cmp gives the four comparisons", `${V}say a < b, a >= b`, "truefalse");
is("to_string speaks in say, in text and in a list", `${V}say "v = \${a}"\nsay [a, b]`, "v = <1, 2>\n[<1, 2>, <3, 4>]");
is("+= uses add", `${V}a += b\nsay a`, "<4, 6>");
is("a missing operator says so", `${V}say a - b`, "E1304 V does not support -; write fn sub(self, other) in its impl");
is("equality needs nothing", `${P}say p == P(1, 0), p != P(2, 0)`, "truetrue");
is("eq can be yours", "struct N\n    s: String\nimpl N\n    fn eq(self, o: N) -> Bool = self.s.lower() == o.s.lower()\nsay N(\"A\") == N(\"a\")", "true");

/* functions */
is("composition", "fn f(x) = x + 1\nfn g(x) = x * 10\nlet h = f >> g\nsay h(1), (g >> f)(1)", "2011");
is(">> is still a shift", "say 64 >> 3, 1 << 5", "832");
is("a pipeline into a method", 'say [3, 1, 2] |> .sorted() |> .map(|x| x * 2) |> .join("-")', "2-4-6");
is("a pipeline by method name", "say [1, 2, 3] |> take(2)", "[1, 2]");
is("_ says where the value goes", "fn sub(a, b) = a - b\nsay 1 |> sub(10, _)\nsay 1 |> sub(10)", "9\n-9");

/* text */
is("a text block", 'let t = """\n    one\n      two\n    three\n    """\nsay t', "one\n  two\nthree");
is("quotes and values in a text block", 'let n = 3\nsay """\n    say "hi" ${n + 1}\n    """', 'say "hi" 4');
is("one line text block", 'say """a "b" c"""', 'a "b" c');
is("a line after a text block keeps its number", 'let t = """\n    a\n    b\n    """\nsay missing', 'E1301 "missing" is not defined');
eq("line number after a text block", run('let t = """\n    a\n    b\n    """\nsay missing').error.line, 5);
is("decimals", "let x = 3.14159\nsay \"${x:.2f} ${x:.0f} ${2:.1f}\"", "3.14 3 2.0");
is("width and sides", 'say "[${7:5}][${7:<5}][${7:^5}][${"ab":>5}][${"ab":*^6}]"', "[    7][7    ][  7  ][   ab][**ab**]");
is("zeros, signs, commas", 'say "${7:03} ${-7:04} ${5:+} ${1234567:,} ${1234.5:,.2f}"', "007 -007 +5 1,234,567 1,234.50");
is("bases and percent", 'say "${255:x} ${255:X} ${5:b} ${8:o} ${0.256:.1%}"', "ff FF 101 10 25.6%");
is("a map inside a text is not a format", 'say "${{"a": 1}} ${[1, 2][0..0]}"', "{a: 1} [1]");
is("text cut to a length", 'say "${"network":.3s}|"', "net|");
is("new text methods", 'say "the red sea".title(), "|", "ORCA".capitalize(), "|", "a b  c".words(), "|", "a-b-a".count("a"), "|", "x".center(5, "*")', "The Red Sea|Orca|[a, b, c]|2|**x**");
is("more text methods", 'say "Hello, World!".slug(), " ", "a long line".truncate(6), " ", "kitten".distance("sitting"), " ", "v1".remove_prefix("v"), " ", "42".is_digit()', "hello-world a lon… 3 1 true");
is("Arabic text", 'say "سلام عليكم".words().len(), "شبكة".is_alpha()', "2true");
is("text times a number", 'say "ab" * 3', "ababab");

/* numbers of any size */
is("a big power", "say 2 ** 100", "1267650600228229401496703205376");
is("a big factorial", "let f = 1\nfor i in 1..25\n    f *= i\nsay f", "15511210043330985984000000");
is("a big literal", "say 9007199254740993 + 1", "9007199254740994");
is("back to small", "say (2 ** 70) // (2 ** 68)", "4");
is("big remainders and comparisons", "say 2 ** 80 % 1000, 2 ** 80 > 2 ** 79, 2 ** 80 == 2 ** 80", "176truetrue");
is("big and Float", "say (2 ** 60) / 2 > 1.0", "true");
is("floor division keeps its sign", "say -7 // 2, -(10 ** 20) // 3", "-4-33333333333333333334");
is("a big sum", "say [2 ** 53, 1, 1].sum()", "9007199254740994");
is("a power nobody can print", "say 9 ** 99999999", "E9001 this power has too many digits to work out");

/* lists and maps */
is("group and tally", 'say ["ant", "bee", "ape"].group_by(|w| w[0])\nsay "banana".chars().tally()', "{a: [ant, ape], b: [bee]}\n{b: 1, a: 3, n: 2}");
is("window, pairs, partition", "say [1, 2, 3].window(2)\nsay [1, 2, 3].pairs()\nsay [1, 2, 3].partition(|x| x > 1)", "[[1, 2], [2, 3]]\n[[1, 2], [1, 3], [2, 3]]\n([2, 3], [1])");
is("take_while, drop_while, scan", "say [1, 2, 9, 1].take_while(|x| x < 5), [1, 2, 9, 1].drop_while(|x| x < 5)\nsay [1, 2, 3].scan(0, |a, x| a + x)", "[1, 2][9, 1]\n[1, 3, 6]");
is("min_by, max_by, average", 'say ["aaa", "b"].min_by(|w| w.len()), ["aaa", "b"].max_by(|w| w.len()), [1, 2].average()', "baaa1.5");
is("sort_by sorts text", 'say ["pear", "fig", "apple"].sort_by(|w| w)', "[apple, fig, pear]");
is("sort is stable", 'say [[1, "b"], [0, "x"], [1, "a"]].sort_by(|p| p[0])', "[[0, x], [1, b], [1, a]]");
is("rotate, transpose, without", "say [1, 2, 3].rotate(1), [[1, 2], [3, 4]].transpose(), [1, 2, 1].without(1)", "[2, 3, 1][[1, 3], [2, 4]][2]");
is("map methods", 'let m = {"a": 2, "b": 1}\nsay m.map_values(|v| v * 2), m.sort_by_value(), m.filter(|k, v| v > 1), m.invert()', "{a: 4, b: 2}{b: 1, a: 2}{a: 2}{2: a, 1: b}");
is("update counts", 'let m = {}\nfor c in "aab"\n    m.update(c, 0, |n| n + 1)\nsay m', "{a: 2, b: 1}");
is("Result methods", 'say "5".to_int().map(|n| n + 1), "x".to_int().or_else(|e| 0)', "ok(6)0");
is("a method you wrote comes first", 'fn title(t) = "mine"\nsay "x".title()', "mine");
is("lists add up", "say [1] + [2, 3]", "[1, 2, 3]");

/* modules */
is("the same seed, the same numbers", "use std.random\nrandom.seed(7)\nlet a = [random.int(1, 6) for _ in 1..5]\nrandom.seed(7)\nlet b = [random.int(1, 6) for _ in 1..5]\nsay a == b, a.all(|x| x >= 1 and x <= 6)", "truetrue");
is("shuffle keeps every item", "random.seed(1)\nsay random.shuffle([1, 2, 3, 4]).sorted(), random.sample([1, 2, 3], 2).len()", "[1, 2, 3, 4]2");
is("stats", "use std.stats\nlet xs = [2, 4, 4, 4, 5, 5, 7, 9]\nsay stats.mean(xs), \" \", stats.median(xs), \" \", stats.stdev(xs), \" \", stats.mode(xs)", "5.0 4.5 2.0 4");
is("percentile and histogram", "say stats.percentile([1, 2, 3, 4, 5], 50), stats.histogram([1, 2, 3, 4], 2)", "3.0[2, 2]");
is("stats on nothing", "say stats.mean([])", "E9003 stats.mean needs a list of numbers that is not empty");
is("a table", 'say table.show([["Omar", 90], ["Sara", 100]], ["name", "mark"])', "name  mark\n----  ----\nOmar    90\nSara   100");
is("a table from maps", 'say table.show([{"ip": "10.0.0.1", "n": 3}])', "ip        n\n--------  -\n10.0.0.1  3");

/* match, catch and decode, the way the book writes them */
is("a block under then", 'match 3\n    0 then say "zero"\n    n then\n        let d = n * 2\n        say d', "6");
is("a block gives a value", "let r = match 3\n    n then\n        let d = n * 2\n        d + 1\nsay r", "7");
is("ok and err in a match", 'fn f(t) \n    match t.to_int()\n        ok(n) then n + 1\n        err(e) then -1\nsay f("4"), f("x")', "5-1");
is("catch can return", 'fn f(t) -> Result<Int, String>\n    let n = t.to_int() catch |e| return err("no: ${t}")\n    ok(n * 2)\nsay f("4"), f("x")', "ok(8)err(no: x)");
is("catch can say", '"x".to_int() catch |e| say "bad"\nsay "on"', "bad\non");
is("catch can continue", 'for t in ["1", "x", "3"]\n    let n = t.to_int() catch |e| continue\n    say n', "1\n3");
is("return out of a match value", 'fn f(x)\n    let y = match x\n        0 then return "zero"\n        n then n\n    y + 1\nsay f(0), f(1)', "zero2");
is("assign after then", 'let n = 0\nmatch 1\n    1 then n += 5\n    _ then n = 9\nsay n', "5");
const U = "struct U\n    name: String\n    age: Int = 18\n    tags: List<String> = []\n";
is("decode into a struct", `${U}let u = json.decode<U>("{\\"name\\": \\"Sara\\"}")?\nsay u.name, u.age`, "Sara18");
is("decode checks types", `${U}say json.decode<U>("{\\"name\\": 5}")`, 'err(field "name" should be String, found Int)');
is("decode names what is missing", `${U}say json.decode<U>("{}")`, 'err(field "name" is missing)');
is("decode goes deep", `${U}struct T\n    lead: U\n    team: List<U>\nlet t = json.decode<T>("{\\"lead\\": {\\"name\\": \\"a\\"}, \\"team\\": [{\\"name\\": \\"b\\", \\"age\\": \\"x\\"}]}")\nsay t`, 'err(field "team[0].age" should be Int, found Str)');
is("a decoded struct is the same as any", `${U}say json.decode<U>("{\\"name\\": \\"a\\"}")? == U(name = "a")`, "true");

/* mistakes put right */
is("xs[i] += n", 'let a = [1, 2]\na[0] += 5\nlet m = {"k": 1}\nm["k"] += 5\nsay a, m', "[6, 2]{k: 6}");
is("a call on the right runs once", 'let n = 0\nfn f() -> Int\n    n += 1\n    n\nlet a = 0\na = f()\nsay a, n', "11");
is("an enum keeps its values", "enum C\n    Rgb(Int, Int)\nmatch C.Rgb(3, 4)\n    Rgb(a, b) then say a, b", "34");
is("place in a list with twins", 'for i, x in ["a", "a"]\n    say i', "0\n1");
is("not in looks at map keys", 'say "k" not in {"k": 1}', "false");
is("text is not a number", 'say 1 == "1", 1 == 1.0', "falsetrue");
is("no arithmetic with none", "say none + 1", "E1304 cannot use + between None and Int");
is("no arithmetic with text", 'say "a" - 1', "E1304 cannot use - between Str and Int");
is("no order between kinds", 'say 1 < "2"', "E1304 cannot use < between Int and Str");
is("a name that began as none", "let best = none\nbest = 5\nbest = 7\nsay best", "7");
is("?? after a lookup", 'let m = {"a": 5}\nlet v = m.get("a")\nsay v ?? 0', "5");

/* the tools know the new shapes */
const twice = (src) => { const a = format(src); parse(a); return format(a) === a ? a : "not stable"; };
eq("format a comprehension", twice("say [ x*2 for x in xs if x > 1 ]"), "say [x * 2 for x in xs if x > 1]\n");
eq("format a spread", twice("let a=[ 0,...xs , 1]"), "let a = [0, ...xs, 1]\n");
eq("format a pipe into a method", twice("say xs|>.sorted()"), "say xs |> .sorted()\n");
eq("format with", twice("let q=p with {x=5}"), "let q = p with {x = 5}\n");
eq("format a step down", twice("for i in 9..1 by -2\n  say i"), "for i in 9..1 by -2\n    say i\n");
eq("format a swap", twice("a,b=b,a"), "a, b = b, a\n");
eq("format let [ ]", twice("let [a,...rest]=xs"), "let [a, ...rest] = xs\n");
eq("a text block is left as it is", twice('let t = """\n    a  b\n    """'), 'let t = """\n    a  b\n    """\n');
eq("a comment stays with the declaration under it", twice("fn a() -> Int\n    1\n# about b\nfn b() -> Int\n    2\n    # inside b\n    3"), "fn a() -> Int\n    1\n\n# about b\nfn b() -> Int\n    2\n    # inside b\n    3\n");
const codes = (src) => lint(src).findings.map((f) => f.code).join(",");
eq("lint: a swap is a write", codes("let a = 1\nlet b = 2\na, b = b, a\nsay a, b\n"), "");
eq("lint: writing one place is a write", codes("let xs = [1]\nxs[0] = 2\nsay xs\n"), "");

console.log(`v0.2: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
