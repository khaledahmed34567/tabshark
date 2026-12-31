/* The project page's program, run as a test: it must print every expected line
 * and finish quickly. A page that shows code nobody ran is the bug this stops. */
import fs from "node:fs";
import { run } from "../engine/orca-lang.js";

const src = fs.readFileSync(new URL("../examples/library.orca", import.meta.url), "utf8");
const want = [
  "City Library: 3 titles, 2 members, 0 events",
  "Sara borrowed Orca in Practice",
  "Omar borrowed Orca in Practice",
  "error: all copies of Orca in Practice are out",
  "Omar returned Orca in Practice",
  "Omar borrowed Orca in Practice",
  "error: no member Nour",
  "Sara borrowed Data Structures",
  "available 1: 0",
  "available 2: 0",
  "next hold: [Omar, 2]",
  "most borrowed: [[2, Orca in Practice], [1, Data Structures], [0, Async Patterns]]",
  "history: 5 events, last: Sara took Data Structures",
];
const t0 = Date.now();
const r = run(src);
const ms = Date.now() - t0;
const out = (r.out || []).map(String);
const ok = r.ok && out.length === want.length && want.every((w, i) => out[i] === w);
const fast = ms < 1000;
console.log(`${ok && fast ? "PASS" : "FAIL"}  library.orca  ${ms}ms  ${out.length} lines`);
if (!ok) {
  console.log("  want:", JSON.stringify(want, null, 0));
  console.log("  got :", JSON.stringify(out, null, 0), r.error ? r.error.code + " " + r.error.message : "");
}
if (!fast) console.log(`  too slow: ${ms}ms — the browser runner kills a program at 4000ms`);
process.exit(ok && fast ? 0 : 1);
