/* The folder itself: schema and migrations agree, docs match the code, pages are whole in both languages. */
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { statements } from "../tools/sql.mjs";
const root = fileURLToPath(new URL("../", import.meta.url)), read = (f) => readFileSync(root + f, "utf8"); let pass = 0; const bad = [], ok = (n, y, m) => { if (y) pass++; else { bad.push(n); console.log("  FAIL", n, m ?? ""); } };
const look = (sqls) => { const d = new DatabaseSync(":memory:"); for (const s of sqls) for (const x of statements(s)) d.exec(x); const names = d.prepare("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name").all(); return JSON.stringify(names.map((t) => [t.type, t.name, t.type === "table" ? d.prepare(`PRAGMA table_info(${t.name})`).all().map((c) => [c.name, c.type, c.notnull, c.dflt_value, c.pk]).sort() : 0])); };
const files = readdirSync(root + "migrations").sort(); ok("schema.sql is what the migrations make", look([read("schema.sql")]) === look(files.map((f) => read("migrations/" + f)))); ok("migrations are numbered in a row", files.every((f, i) => f.startsWith(String(i + 1).padStart(4, "0") + "_")));
let late = ""; try { execFileSync("node", ["tools/build.mjs", "--check"], { cwd: root }); } catch (e) { late = String(e.stdout); } ok("docs match the code", !late, late);
if (!existsSync(root + "dist/site.mjs")) execFileSync("node", ["tools/build.mjs"], { cwd: root });
const { PAGES, FILES } = await import("../dist/site.mjs"), known = (h) => { const p = h.split(/[#?]/)[0]; return p === "" || PAGES[p] || FILES[p] || p === "/cursor.js" || p.startsWith("/fonts/"); };
for (const [p, h] of Object.entries(PAGES)) {
  ok(p + " has its other language", PAGES[p.startsWith("/ar/") ? p.slice(3) : "/ar" + p]); ok(p + " says who powers it", h.includes("Powered by <b>TabShark</b>")); ok(p + " says it is for students only", /For students only|للطلاب والطالبات فقط/.test(h));
  for (const m of h.matchAll(/(?:href|src|srcset)="(\/[^"]*)"/g)) ok(`${p} links to ${m[1]}`, known(m[1])); for (const m of h.matchAll(/href="([^"#]*)#([\w-]+)"/g)) { const to = PAGES[m[1] || p]; if (to) ok(`${p} finds #${m[2]}`, m[1].endsWith("/console/") ? new RegExp(`VIEWS = \\{.*\\b${m[2]}: \\[`).test(FILES["/assets/console.js"].text) : to.includes(`id="${m[2]}"`)); }
  ok(p + " has no leftovers", !/%V%|undefined|\[object|NaN/.test(h.replace(/<pre[\s\S]*?<\/pre>/g, "")), (/.{30}(undefined|\[object|NaN).{30}/.exec(h) || [])[0]); ok(p + " has no emoji", !/\p{Extended_Pictographic}/u.test(h.replace(/[©®™]/g, "")));
}
const o = JSON.parse(FILES["/openapi.json"].text), ids = Object.values(o.paths).flatMap((x) => Object.values(x).map((y) => y.operationId)); ok("openapi ids are unique", new Set(ids).size === ids.length); ok("no licensed font is kept here", !JSON.stringify(readdirSync(root, { recursive: true })).match(/\.(ttf|otf)/));
console.log(`files: ${pass} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0);
