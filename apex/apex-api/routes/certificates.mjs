/* The public certificate check, and the two admin calls behind it. */
import { json, fail, now, same } from "../lib.mjs";
import { bumpRate } from "../auth.mjs";

const PER_MINUTE = 30, ISSUER = "Orca — TabShark", LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const NONE = () => fail(404, "not_found", "No certificate with that id.");
/* a wrong secret looks exactly like a missing certificate */
const admin = (req, env) => !!env.CERT_ADMIN && same(req.headers.get("x-orca-cert-admin") || "", env.CERT_ADMIN);

export async function check({ req, db, params }) {
  if (await bumpRate(db, "cert:" + (req.headers.get("cf-connecting-ip") || "unknown")) > PER_MINUTE) return fail(429, "rate_limited", "Too many certificate checks. Wait a minute.", {}, { "retry-after": 60 });
  const c = await db.prepare("SELECT name, course, issued_on, status, issuer FROM certificates WHERE id = ?").bind(params.id.toUpperCase()).first();
  return c ? json({ ok: true, certificate: { name: c.name, course: c.course, issued_on: c.issued_on, status: c.status === "revoked" ? "revoked" : "valid", issuer: c.issuer || ISSUER } }) : NONE();
}
export async function add({ req, env, db, body }) {
  if (!admin(req, env)) return NONE();
  const text = (k, n) => String(body[k] || "").trim().slice(0, n);
  const name = text("name", 120), course = text("course", 120), issued = text("issued_on", 10), status = text("status", 10).toLowerCase() || "valid", wanted = text("id", 64).toUpperCase();
  if (!name || !course) return fail(400, "bad_request", "A certificate needs a name and a course.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(issued)) return fail(400, "bad_request", "issued_on must look like 2026-06-18.");
  if (status !== "valid" && status !== "revoked") return fail(400, "bad_request", "status is valid or revoked.");
  if (wanted && !/^[A-Z0-9-]{4,64}$/.test(wanted)) return fail(400, "bad_request", "That id shape is not allowed.");
  const id = wanted || `ORCA-${issued.slice(0, 4)}-${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => LETTERS[b % 32]).join("")}`;
  if (await db.prepare("SELECT id FROM certificates WHERE id = ?").bind(id).first()) return fail(409, "exists", "A certificate with that id already exists.");
  await db.prepare("INSERT INTO certificates (id, name, course, issued_on, status, issuer, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, name, course, issued, status, text("issuer", 80) || ISSUER, now()).run();
  return json({ ok: true, id }, 201);
}
export async function remove({ req, env, db, params }) {
  if (!admin(req, env)) return NONE();
  const gone = await db.prepare("DELETE FROM certificates WHERE id = ? RETURNING id").bind(params.id.toUpperCase()).first();
  return gone ? json({ ok: true, deleted: gone.id }) : NONE();
}
