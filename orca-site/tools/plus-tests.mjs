/* Runs every program of src/content/plus.mjs: Orca on the engine, and the comparisons on python3, node and java. */
import { run } from "../engine/orca-lang.js"; import { PROJECTS, DAILY, SHEET, COMPARE } from "../src/content/plus.mjs"; import { ERRORS } from "../src/content/errors.mjs";
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
let bad = 0, n = 0; const go = (name, src, want) => { n++; const r = run(src, { lang: "en" }), out = (r.out || []).join("\n"); if (r.error || !r.ok || (want !== undefined && out !== want)) { bad++; console.log("FAIL", name, r.error ? `${r.error.code} ${r.error.message} (line ${r.error.line})` : `got ${JSON.stringify(out)} want ${JSON.stringify(want)}`); } return out; };
for (const p of PROJECTS) { const o = go("project " + p.id, p.code); if (process.argv.includes("--show")) console.log("== " + p.id + "\n" + o); }
export const daily = (d, body) => `${d.head}\n${body.split("\n").map((x) => "    " + x).join("\n")}\n`;
for (const d of DAILY) for (const [call, want] of d.want) go(`daily ${d.id} ${call}`, daily(d, d.sol) + `say ${call}`, want);
for (const s of SHEET) for (const [t, c] of s.items) { const o = go("sheet " + t[0], c); if (process.argv.includes("--show")) console.log("-- " + t[0] + "\n" + o); }
for (const e of ERRORS) { n++; const r = run(e.code, { lang: "en" }); if (!r.error || r.error.code !== e.id) { bad++; console.log("FAIL error", e.id, r.error ? r.error.code + " " + r.error.message : "no error"); } go("fixed " + e.id, e.fixed); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cmp"));
for (const c of COMPARE) {
  go("compare " + c.id, c.orca, c.out);
  for (const [l, cmd, f, src] of [["python", "python3", "a.py", c.python], ["js", "node", "a.mjs", c.js], ["java", "java", "A.java", `class A { public static void main(String[] x) {\n${c.java}\n} }`]]) { n++; const p = path.join(dir, f); fs.writeFileSync(p, src); let o; try { o = execFileSync(cmd, [p], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(); } catch (e) { o = String(e.stderr).slice(0, 200); } if (o !== c.out) { bad++; console.log("FAIL", l, c.id, o); } }
}
fs.rmSync(dir, { recursive: true }); console.log(n, "checks,", bad, "failed"); if (bad) process.exit(1);
