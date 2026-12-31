/* npm run ship            builds, tests, and puts the API and the site live as one Worker
   npm run ship -- --dry   builds and tests only
   Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID in the environment. Secrets and bindings that stand on the Worker are
   kept as they are, and none is written here. The Worker that was live is saved in .worker.before first. */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url)), NAME = "orca-api", MAIN = "apex-api/worker.mjs";
const run = (...a) => execFileSync("node", ["--no-warnings", ...a], { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
run("tools/build.mjs"); run("tools/secrets.mjs"); run("tests/files.test.mjs"); run("tests/api.test.mjs");
const parts = [...readdirSync(root + "apex-api").filter((f) => f.endsWith(".mjs")).map((f) => "apex-api/" + f), ...readdirSync(root + "apex-api/routes").map((f) => "apex-api/routes/" + f), "dist/site.mjs"];
console.log(parts.length + " modules ready"); if (process.argv.includes("--dry")) process.exit(0);

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
if (!token || !account) { console.error("Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID first."); process.exit(1); }
const api = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${NAME}`, headers = { authorization: `Bearer ${token}` };
const standing = async () => { const j = await (await fetch(api + "/settings", { headers })).json(); if (!j.success) { console.error("Cannot read the Worker:", JSON.stringify(j.errors)); process.exit(1); } return { date: j.result.compatibility_date, flags: j.result.compatibility_flags || [], list: (j.result.bindings || []).map((b) => `${b.type}:${b.name}`).sort() }; };
const before = await standing(); console.log("kept:", before.list.join(" "));
const old = await fetch(api, { headers }); if (old.ok) writeFileSync(root + ".worker.before", Buffer.from(await old.arrayBuffer()));
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify({ main_module: MAIN, compatibility_date: before.date, compatibility_flags: before.flags, keep_bindings: [...new Set(before.list.map((x) => x.split(":")[0]))] })], { type: "application/json" }));
for (const p of parts) form.append(p, new Blob([readFileSync(root + p)], { type: "application/javascript+module" }), p);
const j = await (await fetch(api, { method: "PUT", headers, body: form })).json(); if (!j.success) { console.error(JSON.stringify(j.errors)); process.exit(1); }
const after = await standing(); if (after.list.join() !== before.list.join()) { console.error("THE BINDINGS CHANGED:", after.list.join(" ")); process.exit(1); }
console.log("live");
