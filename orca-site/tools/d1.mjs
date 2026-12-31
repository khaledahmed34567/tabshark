/* D1 for the shared database module: create the database, apply the schema,
 * print the id so the worker can bind it.
 * Usage: node tools/d1.mjs [--schema] [--info] */
import fs from "node:fs";

const ACCOUNT = "__CF_ZONE_ID__";
const NAME = "orca-db";
const vault = fs.readdirSync("/home/sandbox/.vault").find((d) => d.startsWith("cloudflare-api-token") && fs.existsSync(`/home/sandbox/.vault/${d}/password`));
const token = fs.readFileSync(`/home/sandbox/.vault/${vault}/password`, "utf8").trim();
const api = (path, init = {}) => fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}${path}`, {
  ...init, headers: { Authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers || {}) },
}).then((r) => r.json());

const list = await api("/d1/database");
if (!list.success) { console.error("list failed", JSON.stringify(list.errors)); process.exit(1); }
let db = (list.result || []).find((d) => d.name === NAME);
if (!db) {
  const made = await api("/d1/database", { method: "POST", body: JSON.stringify({ name: NAME }) });
  if (!made.success) { console.error("create failed", JSON.stringify(made.errors)); process.exit(1); }
  db = made.result;
  console.log("created", db.uuid);
} else console.log("exists", db.uuid);
fs.writeFileSync("/workspace/orca/tools/d1-id.txt", db.uuid + "\n");

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS projects (
     id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, key_hash TEXT NOT NULL,
     created_at INTEGER NOT NULL, writes_today INTEGER DEFAULT 0, day TEXT,
     rows_total INTEGER DEFAULT 0, kind TEXT DEFAULT 'owned')`,
  `CREATE TABLE IF NOT EXISTS records (
     project_id TEXT NOT NULL, tbl TEXT NOT NULL, id INTEGER NOT NULL,
     data TEXT NOT NULL, created_at INTEGER, updated_at INTEGER,
     PRIMARY KEY (project_id, tbl, id))`,
  `CREATE INDEX IF NOT EXISTS records_lookup ON records (project_id, tbl, id)`,
  `CREATE TABLE IF NOT EXISTS usage (
     project_id TEXT NOT NULL, day TEXT NOT NULL, reads INTEGER DEFAULT 0, writes INTEGER DEFAULT 0,
     PRIMARY KEY (project_id, day))`,
];

if (process.argv.includes("--schema")) {
  for (const sql of SCHEMA) {
    const r = await api(`/d1/database/${db.uuid}/query`, { method: "POST", body: JSON.stringify({ sql }) });
    console.log(r.success ? "ok" : "ERR " + JSON.stringify(r.errors), sql.split("\n")[0].slice(0, 60));
  }
}
if (process.argv.includes("--info")) {
  const r = await api(`/d1/database/${db.uuid}`);
  console.log(JSON.stringify(r.result, null, 2).slice(0, 400));
}
