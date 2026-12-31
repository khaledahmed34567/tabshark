/* Fails if anything that looks like a secret sits in this folder. It names the file and the kind, never the value. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url)), SKIP = new Set(["dist", "node_modules", ".git"]), KINDS = [
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY/], ["token (jwt)", /\beyJ[\w-]{15,}\.eyJ[\w-]{15,}\.[\w-]{15,}/], ["Cloudflare token", /\bcfu?t?_[\w-]{30,}/], ["Google key", /\bAIza[\w-]{30,}/], ["GitHub token", /\b(gh[pousr]_\w{30,}|github_pat_\w{30,})/],
  ["payment key", /\b(sk|rk|creem)_(live_|test_)?\w{16,}/], ["Apex key", /\b(apex|orca)_live_[0-9a-z]{32}\b/], ["database address", /libsql:\/\/[\w-]+\.[\w.-]*turso\.io/], ["written-in secret", /\b(TURSO_TOKEN|TURSO_URL|ELEVATE_KEY|CERT_ADMIN|CLOUDFLARE_API_TOKEN)\s*[:=]\s*["'](?!test-)[^"'\s]{8,}["']/]];
let files = 0, bad = 0;
(function walk(dir) { for (const f of readdirSync(dir)) { if (SKIP.has(f)) continue; const p = dir + f; if (statSync(p).isDirectory()) { walk(p + "/"); continue; } files++; if (/^\.(env|dev\.vars)/.test(f)) { bad++; console.log("a file of secrets: " + p.slice(root.length)); continue; } if (/\.(webp|jpg|png)$/.test(f)) continue; const t = readFileSync(p, "utf8"); for (const [k, re] of KINDS) if (re.test(t)) { bad++; console.log(`${k}: ${p.slice(root.length)}`); } } })(root);
console.log(bad ? bad + " to remove" : `no secrets in ${files} files`); process.exit(bad ? 1 : 0);
