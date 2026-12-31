/* Who is asking: a signed-in student, or a key. */
import { fail, now, sha256hex, hmac, same, minuteKey, dayKey } from "./lib.mjs";
import { isStudent, tierOf, FULL_SECONDS, VIEW_SECONDS } from "./limits.mjs";

export const TERMS_VERSION = "2027-01-01";
export const KEY_PREFIX = "apex_live_";
const LEGACY_KEY_PREFIX = "orca_live_"; /* keys minted before the rename */
const accountsBase = (env) => (env.ACCOUNTS_URL || "https://api.tabshark.cv").replace(/\/+$/, "");

export async function accountsCall(env, path, body, agent) {
  const r = await fetch(accountsBase(env) + path, { method: "POST", headers: { "content-type": "application/json", ...(agent ? { "user-agent": agent } : {}) }, body: JSON.stringify(body || {}) });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => null) };
}

/* ---- the session: a TabShark sign-in, checked with the account service ---- */
const sessions = new Map(); /* hash of the token -> {who, exp}, one minute */

export async function accountOf(env, idToken) {
  const h = await sha256hex(idToken);
  const hit = sessions.get(h);
  if (hit && hit.exp > now()) return { who: { ...hit.who }, idToken };
  let r;
  try { r = await accountsCall(env, "/v1/accounts:lookup", { idToken }); }
  catch { return { error: fail(503, "accounts_unavailable", "The account service did not answer. Try again in a moment.") }; }
  const u = r.ok && r.data && Array.isArray(r.data.users) ? r.data.users[0] : null;
  if (!u || !u.localId) return { error: fail(401, "unauthorized", "That session is not valid any more. Sign in again.") };
  const who = { id: String(u.localId), email: u.email ? String(u.email) : null };
  if (sessions.size > 500) sessions.clear();
  sessions.set(h, { who, exp: now() + 60_000 });
  return { who: { ...who }, idToken };
}

export async function sessionOf(req, env) {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") || "");
  if (!m || !m[1].trim()) return { error: fail(401, "unauthorized", "Send the signed-in session: Authorization: Bearer <idToken>.") };
  const s = await accountOf(env, m[1].trim()); if (s.who) s.who.device = deviceOf(req.headers.get("x-ts-device-id"), req.headers.get("x-ts-device-token"));
  return s;
}
/* the browser's own name with the account service; it vouches for an account whose email is not confirmed yet */
export const deviceId = (v) => (/^[A-Za-z0-9_-]{16,64}$/.test(String(v || "")) ? String(v) : "");
const deviceOf = (id, token) => (deviceId(id) && /^[A-Za-z0-9_-]{16,200}$/.test(token || "") ? { "x-ts-device-id": id, "x-ts-device-token": token } : {});

export async function ensureAccount(db, who) {
  const row = await db.prepare("SELECT id, email, plan, plan_checked_at, plan_error FROM accounts WHERE id = ?").bind(who.id).first();
  if (row) return { id: row.id, device: who.device, email: who.email || row.email, plan: row.plan || "free", plan_checked_at: Number(row.plan_checked_at || 0), plan_error: row.plan_error || null };
  await db.prepare("INSERT INTO accounts (id, email, created_at, plan, plan_checked_at) VALUES (?, ?, ?, ?, ?)").bind(who.id, who.email, now(), "free", 0).run();
  return { id: who.id, device: who.device, email: who.email, plan: "free", plan_checked_at: 0, plan_error: null };
}

/* The plan is read from TabShark with the person's own session and kept for five minutes, so nothing a client sends
   can raise it. A read that fails is never a reason to open anything: it counts as no plan and is tried again soon. */
export async function refreshPlan(env, db, who, idToken, force) {
  if (!force && now() - who.plan_checked_at < 300_000) return who;
  let plan = "free", problem = null, until = null;
  try {
    const r = await fetch("https://api-v1.tabshark.cv/v1/entitlements", { headers: { ...who.device, authorization: `Bearer ${idToken}`, accept: "application/json" } });
    const j = r.ok ? await r.json().catch(() => null) : null;
    if (!r.ok) problem = `http_${r.status}`;
    else if (!j || !j.ok || !j.plan) problem = "no_plan_in_answer";
    else {
      plan = String(j.plan).toLowerCase();
      const pass = j.student_pass && j.student_pass.active === true;
      if (pass && !isStudent(plan)) plan = "student:" + plan;
      until = (pass && j.student_pass.expires) || null;
    }
  } catch (e) { problem = String((e && e.message) || e).slice(0, 120); }
  if (problem) console.error("apex_plan_read_failed", problem);
  const at = problem ? now() - 270_000 : now();
  await db.prepare("UPDATE accounts SET plan = ?, plan_checked_at = ?, plan_error = ? WHERE id = ?").bind(plan, at, problem, who.id).run();
  Object.assign(who, { plan, plan_checked_at: at, plan_error: problem, until });
  return who;
}

/* Apex is for students. Anything that makes or changes something asks this first; unknown is no. */
export function studentOnly(who) {
  if (isStudent(who.plan)) return null;
  if (who.plan_error) return fail(503, "plan_unavailable", "We could not read your TabShark plan just now. Try again in a minute.");
  return fail(403, "student_only", "Apex is for students with the TabShark student pass.", { url: "https://tabshark.cv/students" });
}

/* ---- the short-lived tokens that open the dashboard and the keys ----
   signin: a provider sign-in that has just happened; it may only pair the authenticator app.
   view:   the dashboard, twelve hours. full: keys and deletes, ten minutes. */
const LIFE = { signin: FULL_SECONDS, view: VIEW_SECONDS, full: FULL_SECONDS };

export async function mint(env, accountId, scope) {
  const exp = Math.floor(now() / 1000) + LIFE[scope];
  const payload = `${accountId}.${exp}.${scope}`;
  return { token: `${payload}.${await hmac(payload, env.ELEVATE_KEY)}`, scope, expires_in: LIFE[scope], expires_at: exp * 1000 };
}

export async function scopeOf(env, accountId, header) {
  const parts = String(header || "").split(".");
  if (!env.ELEVATE_KEY || parts.length !== 4) return null;
  const [id, exp, scope, sig] = parts;
  if (id !== accountId || !LIFE[scope] || !(Number(exp) * 1000 > now())) return null;
  return same(await hmac(`${id}.${exp}.${scope}`, env.ELEVATE_KEY), sig) ? scope : null;
}

export async function termsAccepted(db, accountId) {
  const c = await db.prepare("SELECT terms_version, accepted_at FROM consents WHERE account_id = ?").bind(accountId).first();
  return c && c.terms_version === TERMS_VERSION ? Number(c.accepted_at) : 0;
}

export const termsFail = () => fail(403, "terms_required", "Accept the Apex terms first.", { terms_version: TERMS_VERSION, url: "https://apex.tabshark.cv/terms/" });

export async function gate(req, env, db, who, need) {
  if (!(await termsAccepted(db, who.id))) return termsFail();
  const scope = await scopeOf(env, who.id, req.headers.get("x-orca-elevated"));
  if (scope === "full" || (need === "view" && scope === "view")) return null;
  return fail(403, "totp_required", need === "full" ? "This step needs a fresh code from your authenticator app." : "Enter the code from your authenticator app.");
}

/* ---- the key ---- */
export async function keyOf(req, db) {
  const bearer = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") || "");
  const raw = (req.headers.get("x-api-key") || (bearer ? bearer[1] : "")).trim();
  if (!raw) return { error: fail(401, "unauthorized", "Send your key: X-API-Key: apex_live_...") };
  if (!raw.startsWith(KEY_PREFIX) && !raw.startsWith(LEGACY_KEY_PREFIX)) return { error: fail(401, "unauthorized", "That does not look like an Apex key. Keys start with apex_live_.") };
  const row = await db.prepare("SELECT k.id, k.project_id, k.account_id, k.name, k.prefix, k.revoked_at, p.name AS project_name, a.plan AS account_plan FROM api_keys k JOIN projects p ON p.id = k.project_id JOIN accounts a ON a.id = k.account_id WHERE k.hash = ?").bind(await sha256hex(raw)).first();
  if (!row) return { error: fail(401, "unauthorized", "This key is not known. It may have been deleted.") };
  if (row.revoked_at) return { error: fail(401, "unauthorized", "This key was revoked. Make a new one in the dashboard.") };
  return { key: row };
}

export async function newKey(db, projectId, accountId, name) {
  const raw = KEY_PREFIX + [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(36).padStart(2, "0")).join("");
  const id = "key_" + [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const prefix = raw.slice(0, KEY_PREFIX.length + 6), at = now();
  await db.prepare("INSERT INTO api_keys (id, project_id, account_id, name, hash, prefix, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, projectId, accountId, name, await sha256hex(raw), prefix, at).run();
  return { id, key: raw, prefix, name, created_at: at };
}

/* ---- counting ---- */
export async function bumpRate(db, id) {
  const row = await db.prepare("INSERT INTO rate (key_id, minute, n) VALUES (?, ?, 1) ON CONFLICT(key_id, minute) DO UPDATE SET n = n + 1 RETURNING n").bind(id, minuteKey()).first();
  return row && row.n ? Number(row.n) : 1;
}
export async function counter(db, scope) {
  const row = await db.prepare("SELECT n FROM counters WHERE scope = ? AND day = ?").bind(scope, dayKey()).first();
  return row ? Number(row.n) : 0;
}
export async function bumpCounter(db, scope, by = 1) {
  await db.prepare("INSERT INTO counters (scope, day, n) VALUES (?, ?, ?) ON CONFLICT(scope, day) DO UPDATE SET n = n + ? RETURNING n").bind(scope, dayKey(), by, by).first();
}
export async function storageUsed(db, accountId) {
  const row = await db.prepare("SELECT COALESCE(SUM(storage_bytes), 0) AS total FROM projects WHERE account_id = ?").bind(accountId).first();
  return row ? Number(row.total) : 0;
}

/* tries on a code: five in ten minutes */
const TRIES = 5, WINDOW = 600_000;
const windowKey = () => String(Math.floor(now() / WINDOW));
export async function tooManyTries(db, accountId) {
  const row = await db.prepare("INSERT INTO otp_attempts (account_id, window, n) VALUES (?, ?, 1) ON CONFLICT(account_id, window) DO UPDATE SET n = n + 1 RETURNING n").bind(`totp:${accountId}`, windowKey()).first();
  return Number(row && row.n || 1) > TRIES ? fail(429, "otp_locked", "Too many tries. Wait a few minutes and try again.") : null;
}
export async function clearTries(db, accountId) {
  try { await db.prepare("DELETE FROM otp_attempts WHERE account_id = ? AND window = ?").bind(`totp:${accountId}`, windowKey()).run(); } catch { /* nothing to clear */ }
}
export { tierOf };
