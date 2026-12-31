/* Rows, with a key. The dashboard reuses the same functions, so both follow the same limits. */
import { json, fail, rid, now, byteLen, dayKey } from "../lib.mjs";
import { storageUsed, counter } from "../auth.mjs";
import { publicLimits } from "../limits.mjs";

const TABLE = /^[a-z][a-z0-9_]{0,39}$/;
export const badTable = (t) => typeof t === "string" && TABLE.test(t) ? null : fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
export const isRow = (x) => !!x && typeof x === "object" && !Array.isArray(x);
/* the three underscored fields belong to the server */
const clean = (row) => { const { _id, _created, _updated, ...rest } = row; return rest; };
export const shape = (r) => ({ ...JSON.parse(r.data), _id: r.id, _created: r.created_at, _updated: r.updated_at });
const count = async (db, sql, ...a) => Number((await db.prepare(sql).bind(...a).first()).n);

export const me = ({ key, L }) => json({ ok: true, project: { id: key.project_id, name: key.project_name }, key: { id: key.id, name: key.name, prefix: key.prefix }, plan: L.plan, tier: L.tier, limits: publicLimits(L) });

export async function usage({ db, key, L, reads, writes, storage }) {
  return json({
    ok: true, day: dayKey(), reads_today: reads, writes_today: writes, reads_limit: L.reads_per_day, writes_limit: L.writes_per_day,
    storage_used_bytes: storage, storage_limit_bytes: L.storage_bytes_per_account, plan: L.plan, tier: L.tier,
    tables: await count(db, "SELECT COUNT(DISTINCT tbl) AS n FROM data_rows WHERE project_id = ?", key.project_id),
    rows: await count(db, "SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ?", key.project_id),
  });
}

/* one row or many: the limits are checked once, for all of them, before anything is written */
export async function insertMany({ db, L }, projectId, accountId, table, rows) {
  const bad = badTable(table); if (bad) return { error: bad };
  if (!rows.length || !rows.every(isRow)) return { error: fail(400, "bad_request", "row must be an object, for example {\"name\": \"Ali\", \"score\": 10}.") };
  const made = rows.map((r) => { const d = JSON.stringify(clean(r)); return { i: rid("row_", 9), d, b: byteLen(d) }; });
  const big = made.find((m) => m.b > L.row_bytes);
  if (big) return { error: fail(413, "row_too_large", `One row can hold ${L.row_bytes} bytes. This one is ${big.b}.`, { limit: { row_bytes: L.row_bytes } }) };
  const have = await count(db, "SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ? AND tbl = ?", projectId, table);
  if (!have && await count(db, "SELECT COUNT(DISTINCT tbl) AS n FROM data_rows WHERE project_id = ?", projectId) >= L.tables_per_project) return { error: fail(403, "table_limit", `One project can hold ${L.tables_per_project} tables.`, { limit: { tables: L.tables_per_project } }) };
  if (have + made.length > L.rows_per_table) return { error: fail(403, "table_full", `One table can hold ${L.rows_per_table} rows.`, { limit: { rows_per_table: L.rows_per_table } }) };
  const total = made.reduce((n, m) => n + m.b, 0), used = await storageUsed(db, accountId);
  if (used + total > L.storage_bytes_per_account) return { error: fail(403, "storage_full", "This account is at its storage limit. Delete something first.", { limit: { storage_bytes: L.storage_bytes_per_account, used_bytes: used } }) };
  const at = now();
  await db.prepare("INSERT INTO data_rows (project_id, tbl, id, data, bytes, created_at, updated_at) SELECT ?, ?, json_extract(value, '$.i'), json_extract(value, '$.d'), json_extract(value, '$.b'), ?, ? FROM json_each(?)").bind(projectId, table, at, at, JSON.stringify(made)).run();
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(total, projectId).run();
  return { ids: made.map((m) => m.i), at };
}

export async function insert(c) {
  const r = await insertMany(c, c.key.project_id, c.key.account_id, c.body.table, [c.body.row]);
  return r.error || json({ ok: true, id: r.ids[0], row: { ...clean(c.body.row), _id: r.ids[0], _created: r.at, _updated: r.at } }, 201);
}

async function page({ db, key, L, url, params }, match) {
  const bad = badTable(params.table); if (bad) return bad;
  const limit = Math.min(Math.max(1, Math.floor(Number(url.searchParams.get("limit")) || L.page_default)), L.page_max);
  const where = ["project_id = ?", "tbl = ?"], args = [key.project_id, params.table];
  const after = url.searchParams.get("after");
  if (after) { where.push("id > ?"); args.push(after); }
  for (const [k, v] of Object.entries(match || {})) {
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k)) return fail(400, "bad_field", "Field names must be letters, digits or _, not starting with a digit.");
    if (v !== null && typeof v === "object") return fail(400, "bad_field", "A match value is a text, a number, true, false or null.");
    where.push("json_extract(data, ?) IS ?"); args.push(`$.${k}`, typeof v === "boolean" ? Number(v) : v);
  }
  const got = (await db.prepare(`SELECT id, data, created_at, updated_at FROM data_rows WHERE ${where.join(" AND ")} ORDER BY id LIMIT ${limit + 1}`).bind(...args).all()).results;
  return json({ ok: true, rows: got.slice(0, limit).map(shape), next: got.length > limit ? got[limit - 1].id : null });
}
export const list = (c) => page(c, null);
export const where = (c) => isRow(c.body.match || c.body) ? page(c, c.body.match || c.body) : fail(400, "bad_request", "match must be an object of field and value.");
export async function countRows({ db, key, params }) {
  return badTable(params.table) || json({ ok: true, table: params.table, count: await count(db, "SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ? AND tbl = ?", key.project_id, params.table) });
}

/* the whole table as a spreadsheet file. A text that a spreadsheet would run as a formula gets a quote in front of it. */
export async function csv({ db, key, L, params }) {
  const bad = badTable(params.table); if (bad) return bad;
  const rows = (await db.prepare("SELECT id, data, created_at, updated_at FROM data_rows WHERE project_id = ? AND tbl = ? ORDER BY created_at, id LIMIT ?").bind(key.project_id, params.table, L.rows_per_table).all()).results.map(shape);
  const iso = (t) => new Date(Number(t)).toISOString(), own = ["_id", "_created", "_updated"], cols = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !own.includes(k)).concat(own);
  const cell = (v) => { let s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = [cols, ...rows.map((r) => cols.map((k) => k === "_created" || k === "_updated" ? iso(r[k]) : r[k]))].map((l) => l.map(cell).join(",")).join("\r\n");
  return new Response("\ufeff" + text + "\r\n", { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${params.table}.csv"`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

const one = (db, project, table, id) => db.prepare("SELECT id, data, bytes, created_at, updated_at FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?").bind(project, table, id).first();
const GONE = () => fail(404, "not_found", "No row with that id. It may have been deleted.");

export async function get({ db, key, params }) {
  const bad = badTable(params.table); if (bad) return bad;
  const r = await one(db, key.project_id, params.table, params.id);
  return r ? json({ ok: true, row: shape(r) }) : GONE();
}
export async function change({ db, L }, projectId, accountId, table, id, patch) {
  const bad = badTable(table); if (bad) return bad;
  if (!isRow(patch)) return fail(400, "bad_request", "patch must be an object of the fields to change.");
  const r = await one(db, projectId, table, id); if (!r) return GONE();
  const merged = { ...JSON.parse(r.data), ...clean(patch) }, data = JSON.stringify(merged), bytes = byteLen(data), more = bytes - Number(r.bytes);
  if (bytes > L.row_bytes) return fail(413, "row_too_large", `One row can hold ${L.row_bytes} bytes. This one would be ${bytes}.`, { limit: { row_bytes: L.row_bytes } });
  if (more > 0) {
    const used = await storageUsed(db, accountId);
    if (used + more > L.storage_bytes_per_account) return fail(403, "storage_full", "This account is at its storage limit.", { limit: { storage_bytes: L.storage_bytes_per_account, used_bytes: used } });
  }
  const at = now();
  await db.prepare("UPDATE data_rows SET data = ?, bytes = ?, updated_at = ? WHERE project_id = ? AND tbl = ? AND id = ?").bind(data, bytes, at, projectId, table, id).run();
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(more, projectId).run();
  return json({ ok: true, row: { ...merged, _id: r.id, _created: r.created_at, _updated: at } });
}
export const patch = (c) => change(c, c.key.project_id, c.key.account_id, c.params.table, c.params.id, c.body.patch === undefined ? c.body : c.body.patch);
export async function drop({ db }, projectId, table, id) {
  const bad = badTable(table); if (bad) return bad;
  const r = await db.prepare("DELETE FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ? RETURNING bytes").bind(projectId, table, id).first();
  if (!r) return GONE();
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes - ? WHERE id = ?").bind(Number(r.bytes), projectId).run();
  return json({ ok: true, deleted: true });
}
export const remove = (c) => drop(c, c.key.project_id, c.params.table, c.params.id);
export { counter };
