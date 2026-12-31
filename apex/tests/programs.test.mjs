/* Runs the programs the connect guide hands out, as a student would, against an Apex in memory. A language that is not installed is skipped and said so. */
import { spawn, spawnSync } from "node:child_process"; import { mkdtempSync, writeFileSync, rmSync } from "node:fs"; import { join } from "node:path"; import { tmpdir } from "node:os"; import { createServer } from "node:http";
import { PROGRAMS, WEBAPP } from "../apex-site/src/programs.mjs"; import { env, sql, totp } from "./world.mjs"; import { api } from "../apex-api/router.mjs";
let pass = 0, bad = 0; const ok = (n, y, more) => { if (y) pass++; else { bad++; console.log("  FAIL", n, String(more ?? "").slice(0, 600)); } };
const ask = async (m, p, b, h = {}) => { const u = new URL("https://apex.tabshark.cv" + p); return (await api(new Request(u, { method: m, headers: { "cf-connecting-ip": "10.0.0.1", ...h }, body: b && JSON.stringify(b) }), env, u)).json(); };
const who = { authorization: "Bearer tk-sara" }, up = (await ask("POST", "/v1/signin", { ticket: "ticket-sara-0123456789" })).elevated; await ask("POST", "/v1/terms", { accept: true }, who);
const s = await ask("POST", "/v1/totp:start", {}, { ...who, "x-orca-elevated": up }), c = await ask("POST", "/v1/totp:confirm", { code: totp(s.secret, -1) }, { ...who, "x-orca-elevated": up });
const KEY = (await ask("POST", "/v1/projects", { name: "programs" }, { ...who, "x-orca-elevated": c.elevated })).key.key;
const srv = createServer(async (q, r) => { const parts = []; for await (const x of q) parts.push(x); const u = new URL("https://apex.tabshark.cv" + q.url), a = await api(new Request(u, { method: q.method, headers: q.headers, body: parts.length && q.method !== "GET" ? Buffer.concat(parts) : undefined }), env, u); r.writeHead(a.status, Object.fromEntries(a.headers)).end(Buffer.from(await a.arrayBuffer())); });
await new Promise((y) => srv.listen(0, "127.0.0.1", y)); const APEX_URL = "http://127.0.0.1:" + srv.address().port, dir = mkdtempSync(join(tmpdir(), "apex-programs-")), E = { ...process.env, APEX_KEY: KEY, APEX_URL, DOTNET_CLI_TELEMETRY_OPTOUT: "1", DOTNET_NOLOGO: "1", NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1" };
const run = (line, e = E) => new Promise((y) => { const p = spawn(line, { shell: true, cwd: dir, env: e }); let out = ""; p.stdout.on("data", (x) => (out += x)); p.stderr.on("data", (x) => (out += x)); p.on("close", (code) => y({ code, out })); });
const ROW = { title: 'He said "مرحبا" \\ it\'s fine', n: 3, done: false, gone: null };
await Promise.all(Object.entries(PROGRAMS).map(async ([lang, P], i) => {
  const t = "t" + i; if (spawnSync(P.check.nix, { shell: true }).status) return console.log("  skipped, not installed: " + lang);
  if (P.before) { const m = await run(P.before); if (m.code) return ok(lang + ": the folder is made", false, m.out); }
  writeFileSync(join(dir, P.folder || ".", P.file), P.code(t, ROW)); const r = await run(P.run.nix); ok(lang + " runs", r.code === 0 && /Rows in the table: .*1/.test(r.out), r.out);
  const kept = sql.prepare("SELECT data FROM data_rows WHERE tbl = ?").get(t); ok(lang + " saved the row as it is", kept && JSON.stringify(JSON.parse(kept.data)) === JSON.stringify(ROW), kept && kept.data);
  const w = await run(P.run.nix, { ...E, APEX_KEY: "apex_live_wrong" }); ok(lang + " says why when the key is wrong", w.code !== 0 && /Apex said no/.test(w.out), w.out);
}));
{
  writeFileSync(join(dir, WEBAPP.file), WEBAPP.code("films", [["title", "text"], ["year", "number"], ["seen", "boolean"]], true)); const p = spawn("node", [WEBAPP.file], { cwd: dir, env: { ...E, PORT: "8799" } }); await new Promise((y) => { p.stdout.once("data", y); p.once("close", y); }); const U = "http://127.0.0.1:8799", form = (path, b) => fetch(U + path, { method: "POST", body: new URLSearchParams(b) }).then((r) => r.text());
  let h = await form("/add", { title: "<b>x</b>", year: "1999", seen: "true" }); ok("the small site adds", h.includes("&lt;b&gt;x&lt;/b&gt;") && !h.includes("<b>x</b>"), h); ok("with real types", JSON.stringify(JSON.parse(sql.prepare("SELECT data FROM data_rows WHERE tbl = 'films'").get().data)) === '{"title":"<b>x</b>","year":1999,"seen":true}'); ok("and keeps the key", !h.includes(KEY));
  h = await form("/delete", { id: /value="(row_\w+)"/.exec(h)[1] }); ok("and deletes", !/row_/.test(h), h); p.kill();
}
srv.close(); rmSync(dir, { recursive: true, force: true }); console.log(`programs: ${pass} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
