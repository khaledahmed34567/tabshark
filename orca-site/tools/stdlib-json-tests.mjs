// std.json: parse, stringify, pretty, validity, paths, deep merge and copy.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["json: parse an object", `say json.parse("{\\"a\\": 1}")`, ["ok({a: 1})"]],
  ["json: parse invalid text", `say json.parse("{nope")`, ["err(invalid JSON)"]],
  ["json: parse a list", `say json.parse("[1, 2, 3]")`, ["ok([1, 2, 3])"]],
  ["json: parse_or takes the fallback", `say json.parse_or("{nope", {"fallback": true})`, ["{fallback: true}"]],
  ["json: parse_or keeps valid text", `say json.parse_or("[1, 2]", [])`, ["[1, 2]"]],
  ["json: is_valid", `say json.is_valid("{\\"a\\":1}")\nsay json.is_valid("{")`, ["true", "false"]],
  ["json: type_of", `say json.type_of({"a": 1})\nsay json.type_of([1])\nsay json.type_of("s")\nsay json.type_of(1)\nsay json.type_of(1.5)\nsay json.type_of(true)`, ["object", "array", "string", "number", "number", "bool"]],
  ["json: type_of none", `say json.type_of(json.get({"a": 1}, "zz"))`, ["none"]],
  ["json: get by dotted path", `say json.get({"user": {"name": "Sara"}}, "user.name")`, ["Sara"]],
  ["json: get through a list index", `say json.get({"items": [{"id": 7}, {"id": 8}]}, "items.1.id")`, ["8"]],
  ["json: get a missing path", `say json.get({"a": 1}, "a.b")\nsay json.get({"a": 1}, "zz")`, ["none", "none"]],
  ["json: get the whole value", `say json.get([1, 2], "")`, ["[1, 2]"]],
  ["json: merge is deep", `say json.merge({"a": {"b": 1}, "c": 2}, {"a": {"d": 3}})`, ["{a: {b: 1, d: 3}, c: 2}"]],
  ["json: merge lets extra win", `say json.merge({"a": 1, "b": 2}, {"b": 9})`, ["{a: 1, b: 9}"]],
  ["json: clone copies the shape", `let a = {"x": [1, 2]}\nlet b = json.clone(a)\nsay b\nsay json.stringify(b)`, ["{x: [1, 2]}", "{\"x\":[1,2]}"]],
  ["json: pretty defaults to two spaces", `say json.pretty({"a": 1})`, ["{\n  \"a\": 1\n}"]],
  ["json: pretty takes an indent", `say json.pretty({"a": 1}, 4)`, ["{\n    \"a\": 1\n}"]],
  ["json: pretty of a list", `say json.pretty([1, 2])`, ["[\n  1,\n  2\n]"]],
  ["json: stringify stays compact", `say json.stringify({"a": 1, "b": [true, "x"]})`, ["{\"a\":1,\"b\":[true,\"x\"]}"]],
  ["json: stringify reads the result of parse", `say json.stringify(json.parse("{\\"a\\":1}"))\nsay json.encode(json.parse("[2]"))`, ['{"a":1}', '[2]']],
  ["json: pretty reads the result of parse", `say json.pretty(json.parse("[1]"))`, ["[\n  1\n]"]],
  ["json: merge reads the result of parse", `say json.merge(json.parse("{\\"a\\":1}"), {"b": 2})`, ["{a: 1, b: 2}"]],
  ["json: clone reads the result of parse", `say json.clone(json.parse("{\\"a\\":1}"))`, ["{a: 1}"]],
  ["json: stringify on an err says so", `let s = json.stringify(json.parse("{bad")) catch |e| "clear error"\nsay s`, ["clear error"]],
  ["json: get reads the result of parse", `say json.get(json.parse("{\\"a\\":{\\"b\\":7}}"), "a.b")`, ["7"]],
  ["json: get reads a parsed list index", `say json.get(json.parse("[{\\"id\\":5}]"), "0.id")`, ["5"]],
  ["json: type_of reads the result of parse", `say json.type_of(json.parse("[1]"))\nsay json.type_of(json.parse("{\\"a\\":1}"))`, ["array", "object"]],
  ["json: get reads a struct field", `struct P
    name: String

let p = P(name = "Sara")
say json.get(p, "name")
say json.get(p, "nope")`, ["Sara", "none"]],
  ["json: get on an err says so", `let s = json.get(json.parse("{bad"), "a") catch |e| "clear error"\nsay s`, ["clear error"]],
  ["json: round trip through text", `let text = json.stringify({"a": [1, {"b": 2}]})\nsay text\nsay json.parse(text)`, ["{\"a\":[1,{\"b\":2}]}", "ok({a: [1, {b: 2}]})"]],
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
console.log(`std.json: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
