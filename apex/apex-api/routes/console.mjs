/* The dashboard: a student looking at their own data. Every call finds the project by its owner first. */
import { json, fail, now, dayKey } from "../lib.mjs";
import { CONSOLE_ROWS_AT_ONCE, publicLimits, isStudent } from "../limits.mjs";
import { ownProject } from "./projects.mjs";
import * as R from "./rows.mjs";
import * as F from "./files.mjs";
import { counter, bumpCounter } from "../auth.mjs";

const DAYS = 14;
const NONE = () => fail(404, "not_found", "No project with that id on this account.");

export async function overview({ db, who, L }) {
  const from = dayKey(now() - (DAYS - 1) * 86400000);
  const q = (sql, ...a) => db.prepare(sql).bind(...a).all().then((r) => r.results);
  const [projects, tables, keys, files, days] = await Promise.all([
    q("SELECT id, name, storage_bytes, created_at FROM projects WHERE account_id = ? ORDER BY created_at", who.id),
    q("SELECT d.project_id, d.tbl AS name, COUNT(*) AS rows, SUM(d.bytes) AS bytes, MAX(d.updated_at) AS updated_at FROM data_rows d JOIN projects p ON p.id = d.project_id WHERE p.account_id = ? GROUP BY d.project_id, d.tbl ORDER BY d.tbl", who.id),
    q("SELECT project_id, COUNT(*) AS n, MAX(last_used_at) AS last_used_at FROM api_keys WHERE account_id = ? AND revoked_at IS NULL GROUP BY project_id", who.id),
    q("SELECT f.project_id, COUNT(*) AS n FROM files f JOIN projects p ON p.id = f.project_id WHERE p.account_id = ? GROUP BY f.project_id", who.id),
    q("SELECT c.scope, c.day, c.n FROM projects p JOIN counters c ON c.scope IN ('r:' || p.id, 'w:' || p.id) WHERE p.account_id = ? AND c.day >= ?", who.id, from),
  ]);
  const list = Array.from({ length: DAYS }, (_, i) => dayKey(now() - (DAYS - 1 - i) * 86400000));
  const on = (scope, day) => Number((days.find((d) => d.scope === scope && d.day === day) || {}).n || 0);
  return json({
    ok: true, email: who.email, student: isStudent(who.plan), limits: publicLimits(L), plan: L.plan, days: list,
    storage: { used: projects.reduce((n, p) => n + Number(p.storage_bytes), 0), limit: L.storage_bytes_per_account },
    projects: projects.map((p) => {
      const k = keys.find((x) => x.project_id === p.id) || {};
      return {
        ...p, keys: Number(k.n || 0), last_used_at: k.last_used_at || null, files: Number((files.find((x) => x.project_id === p.id) || {}).n || 0),
        tables: tables.filter((t) => t.project_id === p.id).map(({ project_id, ...t }) => t),
        reads: list.map((d) => on("r:" + p.id, d)), writes: list.map((d) => on("w:" + p.id, d)),
      };
    }),
  });
}

export async function rows({ db, who, url }) {
  const p = await ownProject(db, who, url.searchParams.get("project")); if (!p) return NONE();
  const table = url.searchParams.get("table"), bad = R.badTable(table); if (bad) return bad;
  const limit = Math.min(200, Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || 50))), offset = Math.max(0, Math.floor(Number(url.searchParams.get("offset")) || 0));
  const text = String(url.searchParams.get("q") || "").slice(0, 80), dir = url.searchParams.get("order") === "oldest" ? "ASC" : "DESC";
  const where = "project_id = ? AND tbl = ?" + (text ? " AND data LIKE ? ESCAPE '\\'" : ""), args = [p.id, table, ...(text ? ["%" + JSON.stringify(text).slice(1, -1).replace(/[\\%_]/g, "\\$&") + "%"] : [])];
  const [got, n] = await Promise.all([
    db.prepare(`SELECT id, data, created_at, updated_at FROM data_rows WHERE ${where} ORDER BY created_at ${dir}, id LIMIT ? OFFSET ?`).bind(...args, limit, offset).all(),
    db.prepare(`SELECT COUNT(*) AS n FROM data_rows WHERE ${where}`).bind(...args).first(),
  ]);
  return json({ ok: true, project: { id: p.id, name: p.name }, table, total: Number(n.n), limit, offset, rows: got.results.map(R.shape) });
}

/* the dashboard's writes use the same daily count as the project's keys */
async function writes({ db, L }, projectId, n) {
  if (await counter(db, `w:${projectId}`) + n <= L.writes_per_day) return null;
  return fail(429, "quota_reached", `This would pass today's writes (${L.writes_per_day}). They start again at midnight UTC.`, { limit: { writes_per_day: L.writes_per_day } });
}
const wrote = async (c, projectId, n, res) => { if (res.status < 300) await bumpCounter(c.db, `w:${projectId}`, n); return res; };

export async function rowsAdd(c) {
  const p = await ownProject(c.db, c.who, c.body.project); if (!p) return NONE();
  const list = Array.isArray(c.body.rows) ? c.body.rows : [];
  if (!list.length || list.length > CONSOLE_ROWS_AT_ONCE) return fail(400, "bad_request", `rows is a list of 1 to ${CONSOLE_ROWS_AT_ONCE} objects.`);
  const no = await writes(c, p.id, list.length); if (no) return no;
  const r = await R.insertMany(c, p.id, c.who.id, c.body.table, list);
  return r.error || wrote(c, p.id, list.length, json({ ok: true, added: r.ids.length, ids: r.ids }, 201));
}
export async function rowChange(c) {
  const p = await ownProject(c.db, c.who, c.body.project); if (!p) return NONE();
  return await writes(c, p.id, 1) || wrote(c, p.id, 1, await R.change(c, p.id, c.who.id, c.body.table, c.params.id, c.body.patch));
}
export async function rowDrop(c) {
  const p = await ownProject(c.db, c.who, c.url.searchParams.get("project")); if (!p) return NONE();
  return await writes(c, p.id, 1) || wrote(c, p.id, 1, await R.drop(c, p.id, c.url.searchParams.get("table"), c.params.id));
}

/* what a table looks like, read from its newest rows: the fields, their types, and which field points at another table */
const ROW_ID = /^row_[0-9a-f]{18}$/;
const kind = (v) => v === null ? "empty" : Array.isArray(v) ? "list" : typeof v === "object" ? "object" : typeof v === "string" ? (ROW_ID.test(v) ? "link" : /^\d{4}-\d{2}-\d{2}([T ]|$)/.test(v) ? "date" : "text") : typeof v;
export async function columns({ db, who, url }) {
  const p = await ownProject(db, who, url.searchParams.get("project")); if (!p) return NONE();
  const got = (await db.prepare("SELECT tbl, data FROM (SELECT tbl, data, ROW_NUMBER() OVER (PARTITION BY tbl ORDER BY created_at DESC) AS n FROM data_rows WHERE project_id = ?) WHERE n <= 40").bind(p.id).all()).results;
  const tables = {}, links = new Map();
  for (const r of got) {
    const t = tables[r.tbl] = tables[r.tbl] || { name: r.tbl, sampled: 0, columns: {} }; t.sampled++;
    for (const [k, v] of Object.entries(JSON.parse(r.data))) {
      const c = t.columns[k] = t.columns[k] || { name: k, types: [], filled: 0, example: null }, ty = kind(v);
      if (ty !== "empty") { c.filled++; if (!c.types.includes(ty)) c.types.push(ty); if (c.example === null) c.example = typeof v === "object" ? JSON.stringify(v).slice(0, 60) : typeof v === "string" ? v.slice(0, 60) : v; }
      if (ty === "link" && !links.has(v) && links.size < 100) links.set(v, c);
    }
  }
  if (links.size) for (const r of (await db.prepare("SELECT id, tbl FROM data_rows WHERE project_id = ? AND id IN (SELECT value FROM json_each(?))").bind(p.id, JSON.stringify([...links.keys()])).all()).results) links.get(r.id).links_to = r.tbl;
  return json({ ok: true, project: { id: p.id, name: p.name }, tables: Object.values(tables).map((t) => ({ ...t, columns: Object.values(t.columns) })) });
}

export async function files({ db, who, url }) {
  const p = await ownProject(db, who, url.searchParams.get("project"));
  return p ? F.listOf(db, p.id) : NONE();
}
export async function fileAdd(c) {
  const p = await ownProject(c.db, c.who, c.body.project); if (!p) return NONE();
  return await writes(c, p.id, 1) || wrote(c, p.id, 1, await F.store(c, p.id, c.who.id, c.body));
}
const mine = (db, who, id) => db.prepare("SELECT f.id, f.project_id FROM files f JOIN projects p ON p.id = f.project_id WHERE f.id = ? AND p.account_id = ?").bind(id, who.id).first();
export const fileLink = async ({ env, req, db, who, params }) => F.linkTo(env, req, await mine(db, who, params.id));
export const fileDrop = async ({ db, who, params }) => F.dropFile(db, await mine(db, who, params.id));
