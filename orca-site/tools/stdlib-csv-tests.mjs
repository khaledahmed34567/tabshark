// std.csv: RFC 4180 rows, quoted fields, records with a header row.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["csv: parse plain rows", `say csv.parse("a,b\\n1,2")`, ['[[a, b], [1, 2]]']],
  ["csv: parse a trailing newline", `say csv.parse("a,b\\n")\nsay csv.parse("")`, ['[[a, b]]', '[]']],
  ["csv: a quoted comma stays inside the field", `say csv.parse("a,\\"b,c\\"\\n1,2")`, ['[[a, b,c], [1, 2]]']],
  ["csv: a doubled quote is one quote", `say csv.parse("\\"a\\"\\"b\\",c")`, ['[[a"b, c]]']],
  ["csv: crlf between rows", `say csv.parse("a,b\\r\\nc,d")`, ['[[a, b], [c, d]]']],
  ["csv: parse_line", `say csv.parse_line("a,\\"b,c\\"")\nsay csv.parse_line("x")`, ['[a, b,c]', '[x]']],
  ["csv: records use the first row as keys", `say csv.records("name,age\\nSara,20")\nsay csv.records("name,age")`, ['[{name: Sara, age: 20}]', '[]']],
  ["csv: a short row fills the missing field", `say csv.records("a,b\\n1")`, ['[{a: 1, b: }]']],
  ["csv: stringify", `say csv.stringify([["a", "b"], ["1", "2"]])`, ['a,b\n1,2\n']],
  ["csv: stringify quotes what needs it", `say csv.stringify_line(["a", "b,c"])\nsay csv.stringify_line(["a", "say \\"hi\\""])`, ['a,"b,c"', 'a,"say ""hi"""']],
  ["csv: round trip", `say csv.parse(csv.stringify([["a,b", "c"], ["x", "y"]]))`, ['[[a,b, c], [x, y]]']],
  ["csv: stringify_records", `say csv.stringify_records([{name: "Sara", age: "20"}])`, ['name,age\nSara,20\n']],
  ["csv: stringify_records round trip", `say csv.records(csv.stringify_records([{a: "1", b: "2"}]))`, ['[{a: 1, b: 2}]']],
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
console.log(`std.csv: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
