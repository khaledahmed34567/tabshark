/* npm test: every *-tests.mjs beside this file, a few at a time, and one line for each. */
import { readdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url)), left = readdirSync(here).filter((f) => f.endsWith("-tests.mjs") || f === "check-engine.mjs"), bad = [];
const one = (f) => new Promise((done) => {
  let text = ""; const p = spawn(process.execPath, [here + f], { cwd: here + ".." });
  p.stdout.on("data", (d) => (text += d)); p.stderr.on("data", (d) => (text += d));
  p.on("close", (code) => { console.log(`${code ? "FAIL" : "ok  "}  ${f.replace(".mjs", "").padEnd(22)} ${text.trim().split("\n").at(-1)}`); if (code) { bad.push(f); console.log(text); } done(); });
});
await Promise.all(Array.from({ length: 4 }, async () => { while (left.length) await one(left.shift()); }));
console.log(bad.length ? `${bad.length} failed: ${bad.join(", ")}` : "everything passed");
process.exit(bad.length ? 1 : 0);
