// std.uuid: v4, v7, the nil uuid and reading a uuid back.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["uuid: v4 shape", `say uuid.v4().len()\nsay regex.count(uuid.v4(), "-")\nsay uuid.version(uuid.v4())`, ["36", "4", "4"]],
  ["uuid: v4 is valid and different each time", `say uuid.is_valid(uuid.v4())\nsay uuid.v4() == uuid.v4()`, ["true", "false"]],
  ["uuid: v7 shape", `say uuid.version(uuid.v7())\nsay uuid.is_valid(uuid.v7())\nsay uuid.v7().len()`, ["7", "true", "36"]],
  ["uuid: nil", `say uuid.nil()\nsay uuid.is_valid(uuid.nil())\nsay uuid.version(uuid.nil())`, ["00000000-0000-0000-0000-000000000000", "true", "0"]],
  ["uuid: a fixed v4 in upper case", `say uuid.is_valid("A0EBCA1F-4C6D-4E4E-9C1F-8D1C3B2A1F0E")\nsay uuid.version("A0EBCA1F-4C6D-4E4E-9C1F-8D1C3B2A1F0E")`, ["true", "4"]],
  ["uuid: version reads any uuid", `say uuid.version("2EB8AA08-AA98-11EA-84AA-73B441D16380")`, ["1"]],
  ["uuid: text that is not a uuid", `say uuid.is_valid("nope")\nsay uuid.is_valid("")\nsay uuid.is_valid("2EB8AA08-AA98-11EA-C4AA-73B441D16380")\nsay uuid.version("nope")`, ["false", "false", "false", "-1"]],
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
console.log(`std.uuid: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
