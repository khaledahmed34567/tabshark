/* Projects and keys. */
import { json, fail, rid, now } from "../lib.mjs";
import { storageUsed, newKey } from "../auth.mjs";

const isName = (s) => /^[A-Za-z][A-Za-z0-9_\- ]{0,39}$/.test(s);
export const ownProject = (db, who, id) => db.prepare("SELECT id, name, storage_bytes, created_at FROM projects WHERE id = ? AND account_id = ?").bind(String(id || ""), who.id).first();
const NOTE = "The key is shown once. Save it now; only its prefix is kept.";

export async function list({ db, who, L }) {
  const [p, d, k] = await Promise.all([
    db.prepare("SELECT id, name, created_at, storage_bytes FROM projects WHERE account_id = ? ORDER BY created_at").bind(who.id).all(),
    db.prepare("SELECT d.project_id AS id, COUNT(DISTINCT d.tbl) AS t, COUNT(*) AS n FROM data_rows d JOIN projects p ON p.id = d.project_id WHERE p.account_id = ? GROUP BY d.project_id").bind(who.id).all(),
    db.prepare("SELECT project_id AS id, COUNT(*) AS n FROM api_keys WHERE account_id = ? AND revoked_at IS NULL GROUP BY project_id").bind(who.id).all(),
  ]);
  const by = (rows, id) => rows.results.find((x) => x.id === id) || {};
  return json({
    ok: true,
    projects: p.results.map((x) => ({ ...x, keys: Number(by(k, x.id).n || 0), tables: Number(by(d, x.id).t || 0), rows: Number(by(d, x.id).n || 0) })),
    storage_used_bytes: await storageUsed(db, who.id), storage_limit_bytes: L.storage_bytes_per_account,
  });
}

export async function create({ db, who, L, body }) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!isName(name)) return fail(400, "bad_request", "name is required: start with a letter, then letters, digits, _ or -, up to 40 characters.");
  const n = Number((await db.prepare("SELECT COUNT(*) AS n FROM projects WHERE account_id = ?").bind(who.id).first()).n);
  if (n >= L.projects_per_account) return fail(403, "project_limit", `One account can hold ${L.projects_per_account} projects. Delete one first.`, { limit: { projects: L.projects_per_account } });
  const dupe = await db.prepare("SELECT id FROM projects WHERE account_id = ? AND name = ?").bind(who.id, name).first();
  if (dupe) return fail(409, "name_taken", "You already have a project with that name.", { project_id: dupe.id });
  const id = rid("prj_"), at = now();
  await db.prepare("INSERT INTO projects (id, account_id, name, created_at) VALUES (?, ?, ?, ?)").bind(id, who.id, name, at).run();
  const key = await newKey(db, id, who.id, "default");
  return json({ ok: true, project: { id, name, created_at: at, storage_bytes: 0 }, key, note: NOTE }, 201);
}

/* a project goes with everything it owns: rows, images and keys */
export async function remove({ db, who, params }) {
  const p = await ownProject(db, who, params.id);
  if (!p) return fail(404, "not_found", "No project with that id on this account.");
  for (const sql of [
    "DELETE FROM file_chunks WHERE file_id IN (SELECT id FROM files WHERE project_id = ?)",
    "DELETE FROM files WHERE project_id = ?",
    "DELETE FROM data_rows WHERE project_id = ?",
    "DELETE FROM api_keys WHERE project_id = ?",
    "DELETE FROM projects WHERE id = ?",
  ]) await db.prepare(sql).bind(p.id).run();
  return json({ ok: true, deleted: true, project: { id: p.id, name: p.name } });
}

export async function keys({ db, who, url }) {
  const project = url.searchParams.get("project") || "";
  const q = db.prepare("SELECT k.id, k.name, k.prefix, k.created_at, k.last_used_at, k.revoked_at, k.project_id, p.name AS project_name FROM api_keys k JOIN projects p ON p.id = k.project_id WHERE k.account_id = ?" + (project ? " AND k.project_id = ?" : "") + " ORDER BY k.created_at");
  return json({ ok: true, keys: (await (project ? q.bind(who.id, project) : q.bind(who.id)).all()).results });
}
export async function keyCreate({ db, who, L, body }) {
  const p = body.project ? await ownProject(db, who, body.project) : await db.prepare("SELECT id, name FROM projects WHERE account_id = ? ORDER BY created_at").bind(who.id).first();
  if (!p) return fail(404, body.project ? "not_found" : "no_project", body.project ? "No project with that id on this account." : "Make a project first.");
  const live = Number((await db.prepare("SELECT COUNT(*) AS n FROM api_keys WHERE project_id = ? AND revoked_at IS NULL").bind(p.id).first()).n);
  if (live >= L.keys_per_project) return fail(403, "key_limit", `One project can hold ${L.keys_per_project} live keys. Revoke one first.`, { limit: { keys: L.keys_per_project } });
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 40) : `key ${live + 1}`;
  return json({ ok: true, project: { id: p.id, name: p.name }, key: await newKey(db, p.id, who.id, name), note: NOTE }, 201);
}
export async function keyRevoke({ db, who, params }) {
  const k = await db.prepare("SELECT id, name, project_id, revoked_at FROM api_keys WHERE id = ? AND account_id = ?").bind(params.id, who.id).first();
  if (!k) return fail(404, "not_found", "No key with that id on this account.");
  if (!k.revoked_at) await db.prepare("UPDATE api_keys SET revoked_at = ? WHERE id = ?").bind(now(), k.id).run();
  return json({ ok: true, revoked: true, already: !!k.revoked_at, key: { id: k.id, name: k.name, project_id: k.project_id } });
}
