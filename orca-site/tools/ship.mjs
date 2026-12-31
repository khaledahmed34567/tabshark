/* Build, bundle and upload the site worker, and nothing else: node tools/ship.mjs [--dry]
   Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. The bindings that stand on the worker are kept as they are
   (keep_bindings), so no id, address or secret is written here. The worker that was live is saved beside the bundle first. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
const BASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), NAME = "orca-preview", OUT = path.join(BASE, ".worker.mjs");
const run = (f) => execFileSync("node", [path.join(BASE, f)], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, ORCA_OUT: OUT } });
if (!fs.existsSync(path.join(BASE, "site/fonts/RB-Bold.woff2"))) { console.error("site/fonts is empty: copy the font files there first"); process.exit(1); }
run("tools/plus-tests.mjs"); run("src/build.mjs"); run("tools/bundle.mjs"); execFileSync("node", ["--check", OUT]);
console.log("bundle", (fs.statSync(OUT).size / 1048576).toFixed(1), "MB"); if (process.argv.includes("--dry")) process.exit(0);
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env; if (!token || !account) { console.error("set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID"); process.exit(1); }
const api = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${NAME}`, headers = { authorization: `Bearer ${token}` };
const names = async () => { const j = await (await fetch(api + "/settings", { headers })).json(); if (!j.success) { console.error("cannot read the worker:", JSON.stringify(j.errors)); process.exit(1); } return { date: j.result.compatibility_date, list: (j.result.bindings || []).map((b) => `${b.type}:${b.name}`).sort() }; };
const before = await names(); console.log("bindings", before.list.join(" "));
const old = await fetch(api, { headers }); if (old.ok) fs.writeFileSync(path.join(BASE, ".worker.before"), Buffer.from(await old.arrayBuffer()));
const fd = new FormData();
fd.append("metadata", new Blob([JSON.stringify({ main_module: "worker.mjs", compatibility_date: before.date, keep_bindings: [...new Set(before.list.map((x) => x.split(":")[0]))] })], { type: "application/json" }));
fd.append("worker.mjs", new Blob([fs.readFileSync(OUT)], { type: "application/javascript+module" }), "worker.mjs");
const j = await (await fetch(api, { method: "PUT", headers, body: fd })).json(); if (!j.success) { console.error(JSON.stringify(j.errors)); process.exit(1); }
const after = await names(); console.log("live", j.result.etag || ""); if (after.list.join() !== before.list.join()) { console.error("BINDINGS CHANGED", after.list.join(" ")); process.exit(1); }
