// std.math: the constants, the integer helpers, and the float functions.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["math: constants", `say math.PI > 3.14\nsay math.PI < 3.15\nsay math.E > 2.71\nsay math.E < 2.72`, ["true", "true", "true", "true"]],
  ["math: trunc toward zero", `say math.trunc(3.9)\nsay math.trunc(-3.9)\nsay math.trunc(7)`, ["3", "-3", "7"]],
  ["math: sign", `say math.sign(-5)\nsay math.sign(0)\nsay math.sign(2.5)`, ["-1", "0", "1"]],
  ["math: fract keeps the sign", `say math.fract(3.25)\nsay math.fract(-1.5)`, ["0.25", "-0.5"]],
  ["math: clamp", `say math.clamp(15, 0, 10)\nsay math.clamp(-2, 0, 10)\nsay math.clamp(4, 0, 10)`, ["10", "0", "4"]],
  ["math: mod follows the divisor", `say math.mod(-1, 3)\nsay math.mod(7, 3)\nsay math.mod(9, 3)`, ["2", "1", "0"]],
  ["math: gcd and lcm", `say math.gcd(12, 18)\nsay math.gcd(-12, 18)\nsay math.lcm(4, 6)\nsay math.lcm(0, 5)`, ["6", "6", "12", "0"]],
  ["math: factorial", `say math.factorial(0)\nsay math.factorial(5)\nsay math.factorial(10)`, ["1", "120", "3628800"]],
  ["math: is_prime", `say math.is_prime(2)\nsay math.is_prime(97)\nsay math.is_prime(91)\nsay math.is_prime(1)\nsay math.is_prime(-7)`, ["true", "true", "false", "false", "false"]],
  ["math: logs", `say math.log(math.E)\nsay math.log2(8)\nsay math.log10(1000)\nsay math.exp(0)`, ["1.0", "3.0", "3.0", "1.0"]],
  ["math: trigonometry", `say math.sin(0)\nsay math.cos(0)\nsay math.tan(0)`, ["0.0", "1.0", "0.0"]],
  ["math: inverse trigonometry", `say math.asin(0)\nsay math.acos(1)\nsay math.atan(0)`, ["0.0", "0.0", "0.0"]],
  ["math: atan2", `say math.atan2(0, 1)\nsay math.atan2(1, 1) > 0.78`, ["0.0", "true"]],
  ["math: degrees and radians", `say math.to_degrees(math.PI)\nsay math.to_radians(180)\nsay math.to_radians(0)`, ["180.0", "3.141592653589793", "0.0"]],
  ["math: hypot", `say math.hypot(3, 4)\nsay math.hypot(0, 0)`, ["5.0", "0.0"]],
  ["math: round_to", `say math.round_to(2.456, 2)\nsay math.round_to(1234.5678, 0)\nsay math.round_to(1.5, 0)`, ["2.46", "1235.0", "2.0"]],
  ["math: the old functions are unchanged", `say math.abs(-4)\nsay math.min(2, 7)\nsay math.max(2, 7)\nsay math.round(2.6)\nsay math.floor(2.6)\nsay math.ceil(2.1)\nsay math.pow(2, 10)\nsay math.sqrt(81)`, ["4", "2", "7", "3", "2", "3", "1024.0", "9.0"]],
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
console.log(`std.math: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
