// std.env: read-only access to the host environment. In a browser there is no
// environment at all, so every call here answers none / false.
import { run } from "../engine/orca-lang.js";

process.env.ORCA_TEST_VAR = "hello";
delete process.env.ORCA_MISSING_VAR;

const cases = [
  ["env: reads a variable", `say env.get("ORCA_TEST_VAR")\nsay env.var("ORCA_TEST_VAR")`, ['hello', 'hello']],
  ["env: a missing variable is none", `say env.get("ORCA_MISSING_VAR")\nsay env.var("ORCA_MISSING_VAR")\nsay env.get("")`, ['none', 'none', 'none']],
  ["env: get_or", `say env.get_or("ORCA_MISSING_VAR", "dflt")\nsay env.get_or("ORCA_TEST_VAR", "dflt")`, ['dflt', 'hello']],
  ["env: has", `say env.has("ORCA_TEST_VAR")\nsay env.has("ORCA_MISSING_VAR")\nsay env.has("")`, ['true', 'false', 'false']],
  ["env: args is a list", `say env.args().len() >= 0`, ['true']],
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
console.log(`std.env: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
