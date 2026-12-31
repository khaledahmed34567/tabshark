/* One SQLite dialect, two homes: Turso/libSQL when its address is set, otherwise a D1 binding named DB. */
import { now } from "./lib.mjs";

class Statement {
  constructor(db, sql, args) { this.db = db; this.sql = sql; this.args = args; }
  bind(...args) { return new Statement(this.db, this.sql, args); }
  async all() { return { results: (await this.db.exec(this.sql, this.args)).rows }; }
  async first() { return (await this.db.exec(this.sql, this.args)).rows[0] || null; }
  async run() { const r = await this.db.exec(this.sql, this.args); return { success: true, results: r.rows, meta: { changes: r.changes } }; }
}

const arg = (v) => v === null || v === undefined ? { type: "null" }
  : typeof v === "number" ? (Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v })
  : typeof v === "boolean" ? { type: "integer", value: v ? "1" : "0" }
  : { type: "text", value: String(v) };
const cell = (c) => !c || c.type === "null" ? null : c.type === "integer" || c.type === "float" ? Number(c.value) : c.value;

export class Turso {
  constructor(url, token) { this.url = url.replace(/^libsql:/, "https:").replace(/\/+$/, ""); this.token = token; }
  prepare(sql) { return new Statement(this, sql, []); }
  async exec(sql, args) {
    const r = await fetch(`${this.url}/v2/pipeline`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.token}` },
      body: JSON.stringify({ requests: [{ type: "execute", stmt: { sql, args: (args || []).map(arg) } }, { type: "close" }] }),
    });
    if (!r.ok) throw new Error(`turso_http_${r.status}`);
    const first = ((await r.json()).results || [])[0];
    if (!first || first.type !== "ok") throw new Error("turso_statement_failed: " + String(first?.error?.message || "").slice(0, 160));
    const res = first.response?.result || {};
    return {
      rows: (res.rows || []).map((row) => Object.fromEntries((res.cols || []).map((c, i) => [c.name, cell(row[i])]))),
      changes: Number(res.affected_row_count || 0),
    };
  }
}

/* The address comes from the Worker's secrets. The CONFIG key is where it was kept before; it still works. */
let cache = { at: 0, value: null };
async function address(env) {
  if (env.TURSO_URL && env.TURSO_TOKEN) return { url: env.TURSO_URL, token: env.TURSO_TOKEN };
  if (!env.CONFIG) return null;
  if (cache.value && now() - cache.at < 60_000) return cache.value;
  try {
    const v = JSON.parse(await env.CONFIG.get("config:turso") || "null");
    if (!v || !v.url || !v.token) return null;
    cache = { at: now(), value: v };
    return v;
  } catch { return null; }
}

export async function store(env) {
  const t = await address(env);
  if (t) return new Turso(t.url, t.token);
  if (env.DB) return env.DB;
  throw new Error("no_storage");
}
