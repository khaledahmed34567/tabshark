// std.base64: text and raw bytes, the standard alphabet and the url one.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["base64: encode text", `say base64.encode("Orca")\nsay base64.encode("")\nsay base64.encode("a")\nsay base64.encode("ab")`, ["T3JjYQ==", "", "YQ==", "YWI="]],
  ["base64: decode text", `say base64.decode("T3JjYQ==")\nsay base64.decode("YQ==")`, ["ok(Orca)", "ok(a)"]],
  ["base64: round trip utf-8", `say base64.encode("سارة")\nsay base64.decode("2LPYp9ix2Kk=")`, ["2LPYp9ix2Kk=", "ok(سارة)"]],
  ["base64: encode raw bytes", `say base64.encode_bytes([0, 255, 16])\nsay base64.encode_bytes([])`, ["AP8Q", ""]],
  ["base64: decode raw bytes", `say base64.decode_bytes("AP8Q")\nsay base64.decode_bytes("T3JjYQ==")`, ["ok([0, 255, 16])", "ok([79, 114, 99, 97])"]],
  ["base64: decode rejects junk", `say base64.decode("!!!")\nsay base64.decode("A")\nsay base64.decode_bytes("T3Jj$Q==")`, ["err(invalid base64)", "err(invalid base64)", "err(invalid base64)"]],
  ["base64: url alphabet", `say base64.url_encode("??>>")\nsay base64.url_encode("Orca")\nsay base64.url_decode("Pz8-Pg")`, ["Pz8-Pg", "T3JjYQ", "ok(??>>)"]],
  ["base64: url decode takes standard text too", `say base64.url_decode("T3JjYQ==")`, ["ok(Orca)"]],
  ["base64: whitespace in a wrapped block", `say base64.decode("T3Jj\\nYQ==")`, ["ok(Orca)"]],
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
console.log(`std.base64: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
