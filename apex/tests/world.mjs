/* A whole Apex in memory: SQLite made from schema.sql, a stand-in for the TabShark account service, an authenticator app. */
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
/* ---- D1-shaped SQLite ---- */
export const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
const wrap = (q, a) => ({ bind: (...b) => wrap(q, b), all: async () => ({ results: sql.prepare(q).all(...a) }), first: async () => sql.prepare(q).get(...a) ?? null, run: async () => ({ success: true, meta: sql.prepare(q).run(...a) }) });
const DB = { prepare: (q) => wrap(q, []) };
export const env = { DB, ELEVATE_KEY: "test-elevate-key", PAID_PLANS: "on", CERT_ADMIN: "test-admin" };

/* ---- the account service ---- */
export const PEOPLE = {
  sara: { plan: "student5", pass: true }, omar: { plan: "student15", pass: true }, prostu: { plan: "pro", pass: true },
  pro: { plan: "pro", pass: false }, free: { plan: "free", pass: false }, ended: { plan: "student5", pass: true }, down: null,
};
const real = globalThis.fetch;
globalThis.fetch = async (u, init) => {
  u = String(u); if (u.startsWith("http://127.")) return real(u, init); const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  if (u.endsWith("/v1/entitlements")) {
    const p = PEOPLE[init.headers.authorization.slice(10)];
    return p ? J({ ok: true, plan: p.plan, student_pass: { active: p.pass, expires: p.pass ? "2027-05-01T00:00:00.000Z" : null } }) : J({ error: "down" }, 500);
  }
  const b = JSON.parse(init.body || "{}");
  if (u.endsWith("/v1/accounts:lookup")) { const n = String(b.idToken).slice(3); return n in PEOPLE ? J({ users: [{ localId: "u-" + n, email: n + "@example.com" }] }) : J({ error: {} }, 401); }
  if (u.endsWith("/auth/github/ticket")) { const n = String(b.ticket).split("-")[1]; return n in PEOPLE ? J({ ok: true, auth: { kind: "identitytoolkit#VerifyPasswordResponse", localId: "u-" + n, email: n + "@example.com", displayName: n, idToken: "tk-" + n, refreshToken: "rt", expiresIn: "3600", registered: true, emailVerified: true, deviceToken: b.deviceId ? "d".repeat(64) : "" } }) : J({ ok: false, error: "expired" }, 410); }
  throw new Error("unexpected " + u);
};

/* ---- the authenticator app ---- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function totp(secret, step = 0) {
  let bits = 0, v = 0; const out = [];
  for (const c of secret) { v = (v << 5) | B32.indexOf(c); bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } }
  const m = Buffer.alloc(8); m.writeUInt32BE(Math.floor(Date.now() / 30000) + step, 4);
  const h = createHmac("sha1", Buffer.from(out)).update(m).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}

