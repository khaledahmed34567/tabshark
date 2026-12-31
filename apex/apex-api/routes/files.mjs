/* Images: small, typed by their first bytes, and owned by one project. */
import { json, fail, rid, now, hmac, same, fromBase64, toBase64 } from "../lib.mjs";
import { storageUsed } from "../auth.mjs";
import { FILE_MAX_BYTES, FILE_LINK_SECONDS } from "../limits.mjs";

const CHUNK = 48 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const starts = (b, sig, at = 0) => sig.every((x, i) => b[at + i] === x);
const sniff = (b) => starts(b, [0x89, 0x50, 0x4e, 0x47]) ? TYPES[0] : starts(b, [0xff, 0xd8, 0xff]) ? TYPES[1] : starts(b, [0x47, 0x49, 0x46, 0x38]) ? TYPES[2]
  : starts(b, [0x52, 0x49, 0x46, 0x46]) && starts(b, [0x57, 0x45, 0x42, 0x50], 8) ? TYPES[3] : "";

export async function store({ db, L }, projectId, accountId, body) {
  const name = String(body.name || "").trim().slice(0, 80) || "image", mime = String(body.mime || "").trim().toLowerCase();
  if (!TYPES.includes(mime)) return fail(415, "bad_type", "Images can be png, jpeg, webp or gif.");
  let bytes;
  try { bytes = fromBase64(body.data); } catch { return fail(400, "bad_image", "That is not valid base64."); }
  if (!bytes.length) return fail(400, "bad_image", "The image is empty.");
  if (bytes.length > FILE_MAX_BYTES) return fail(413, "image_too_large", `One image can be ${FILE_MAX_BYTES} bytes (512 KB).`);
  if (sniff(bytes) !== mime) return fail(415, "bad_type", "Those bytes are not the image type you said.");
  if (await storageUsed(db, accountId) + bytes.length > L.storage_bytes_per_account) return fail(403, "storage_full", "Your storage is full. Delete something first.", { limit: { storage_bytes: L.storage_bytes_per_account } });
  const id = rid("file_"), chunks = Math.ceil(bytes.length / CHUNK), at = now();
  await db.prepare("INSERT INTO files (id, project_id, name, mime, bytes, chunks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, projectId, name, mime, bytes.length, chunks, at).run();
  for (let i = 0; i < chunks; i++) await db.prepare("INSERT INTO file_chunks (file_id, n, data) VALUES (?, ?, ?)").bind(id, i, toBase64(bytes.subarray(i * CHUNK, (i + 1) * CHUNK))).run();
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(bytes.length, projectId).run();
  return json({ ok: true, file: { id, name, mime, bytes: bytes.length, created_at: at } }, 201);
}
export async function listOf(db, projectId) {
  const r = await db.prepare("SELECT id, name, mime, bytes, created_at FROM files WHERE project_id = ? ORDER BY created_at DESC LIMIT 200").bind(projectId).all();
  return json({ ok: true, files: r.results, limit_bytes: FILE_MAX_BYTES });
}
const NONE = () => fail(404, "not_found", "No image with that id.");
const sign = (env, f, exp) => hmac(`file:${f.id}:${f.project_id}:${exp}`, env.ELEVATE_KEY);
export async function linkTo(env, req, f) {
  if (!f) return NONE();
  const exp = Math.floor(now() / 1000) + FILE_LINK_SECONDS;
  return json({ ok: true, url: `${new URL(req.url).origin}/v1/files/${f.id}/raw?exp=${exp}&sig=${await sign(env, f, exp)}`, expires_at: exp * 1000 });
}
export async function dropFile(db, f) {
  if (!f) return NONE();
  const gone = await db.prepare("DELETE FROM files WHERE id = ? RETURNING bytes").bind(f.id).first();
  await db.prepare("DELETE FROM file_chunks WHERE file_id = ?").bind(f.id).run();
  if (gone) await db.prepare("UPDATE projects SET storage_bytes = storage_bytes - ? WHERE id = ?").bind(Number(gone.bytes), f.project_id).run();
  return json({ ok: true, deleted: true });
}
const mine = (db, key, id) => db.prepare("SELECT id, project_id, name, mime, bytes, created_at FROM files WHERE id = ? AND project_id = ?").bind(id, key.project_id).first();

export const upload = (c) => store(c, c.key.project_id, c.key.account_id, c.body);
export const list = ({ db, key }) => listOf(db, key.project_id);
export async function get({ db, key, params }) { const f = await mine(db, key, params.id); if (!f) return NONE(); const { project_id, ...file } = f; return json({ ok: true, file }); }
export const link = async ({ env, req, db, key, params }) => linkTo(env, req, await mine(db, key, params.id));
export const remove = async ({ db, key, params }) => dropFile(db, await mine(db, key, params.id));

/* what an <img> opens: the link is signed and short, so no key is ever in an address */
export async function raw({ env, db, url, params }) {
  const plain = (s, t) => new Response(t, { status: s, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  const exp = Number(url.searchParams.get("exp") || 0);
  if (!(exp * 1000 > now())) return plain(403, "Link expired");
  const f = await db.prepare("SELECT id, project_id, name, mime, bytes, chunks FROM files WHERE id = ?").bind(params.id).first();
  if (!f) return plain(404, "Not found");
  if (!same(await sign(env, f, exp), url.searchParams.get("sig") || "")) return plain(403, "Bad link");
  const parts = (await db.prepare("SELECT data FROM file_chunks WHERE file_id = ? ORDER BY n").bind(f.id).all()).results.map((r) => fromBase64(r.data));
  const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0; for (const p of parts) { bytes.set(p, at); at += p.length; }
  return new Response(bytes, { headers: { "content-type": f.mime, "cache-control": "private, max-age=600", "content-disposition": `inline; filename="${String(f.name).replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 60)}"`, "x-content-type-options": "nosniff" } });
}
