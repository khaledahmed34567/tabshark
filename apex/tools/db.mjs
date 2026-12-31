/* npm run db -- new              makes every table in an empty database, from schema.sql
   npm run db -- check            compares the live tables and columns with schema.sql; changes nothing
   npm run db -- apply <file>     runs one file from migrations/, after you have read it
   Needs TURSO_URL and TURSO_TOKEN in the environment. */
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Turso } from "../apex-api/store.mjs";
import { statements } from "./sql.mjs";
const [cmd, file] = process.argv.slice(2), at = (p) => new URL("../" + p, import.meta.url), stop = (m) => { console.error(m); process.exit(1); };
if (!["new", "check", "apply"].includes(cmd)) stop("Use: new, check, or apply migrations/<file>.sql");
const { TURSO_URL, TURSO_TOKEN } = process.env; if (!TURSO_URL || !TURSO_TOKEN) stop("Set TURSO_URL and TURSO_TOKEN first.");
const db = new Turso(TURSO_URL, TURSO_TOKEN), schema = readFileSync(at("schema.sql"), "utf8");
const TABLES = "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY name";
const live = (await db.exec(TABLES)).rows.map((r) => r.name);
const runAll = async (text) => { for (const s of statements(text)) { await db.exec(s); console.log("ok  " + s.replace(/\s+/g, " ").slice(0, 90)); } };
if (cmd === "new") { if (live.length) stop("This database already has tables (" + live.join(", ") + "). Nothing was done."); await runAll(schema); console.log("The database is ready."); }
if (cmd === "apply") { if (!/^migrations\/\d{4}_\w+\.sql$/.test(file || "")) stop("Name one file, like migrations/0003_something.sql"); await runAll(readFileSync(at(file), "utf8")); console.log("Applied. Run npm run db -- check now."); }
if (cmd === "check") {
  const mem = new DatabaseSync(":memory:"); mem.exec(schema); let bad = 0;
  for (const { name } of mem.prepare(TABLES).all()) {
    const want = mem.prepare(`PRAGMA table_info(${name})`).all().map((c) => c.name), have = live.includes(name) ? (await db.exec(`PRAGMA table_info(${name})`)).rows.map((c) => c.name) : null, gone = have && want.filter((c) => !have.includes(c));
    if (!have) { bad++; console.log("missing table  " + name); } else if (gone.length) { bad++; console.log(`missing in ${name}: ${gone.join(", ")}`); } else console.log("same  " + name);
  }
  process.exit(bad ? 1 : 0);
}
