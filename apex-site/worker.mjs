/* Apex API — the student database API for the Orca language.
   Same shape as the TabShark API: /v1 paths, X-API-Key, JSON errors {ok,error,detail},
   x-ratelimit-* headers. Storage is one SQLite dialect: Cloudflare D1 or Turso/libSQL,
   chosen by configuration only (see store()). */

const VERSION = "1.0.0";
const ACCOUNTS_DEFAULT = "https://api.tabshark.cv";
const ORIGINS = new Set([
  "https://orca.tabshark.cv",
  "https://www.orca.tabshark.cv",
  "http://localhost:8788",
  "http://127.0.0.1:8788",
]);
const KEY_PREFIX = "apex_live_";
const LEGACY_KEY_PREFIX = "orca_live_"; /* keys minted before the rename */
const TERMS_VERSION = "2026-12-31";
const ELEVATED_SECONDS = 600;
const OTP_TRIES = 5;
const OTP_WINDOW_MINUTES = 10;

/* certificate checks: public, so keep the answer narrow and the door narrow too */
const CERT_PER_MINUTE = 30;
const CERT_ISSUER = "Orca — TabShark";
const CERT_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; /* Crockford: no I, L, O, U */

function newCertificateId(year) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += CERT_ALPHABET[b % 32];
  return `ORCA-${year}-${out}`;
}

/* ---------- images: small, typed, and owned by one project ---------- */

function sniffImage(bytes) {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return "image/gif";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return "";
}

function fromBase64(text) {
  const clean = String(text || "").replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toBase64(bytes) {
  let out = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) out += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(out);
}

function fileLinkSig(env, fileId, projectId, exp) {
  return hmac(`file:${fileId}:${projectId}:${exp}`, env.ELEVATE_KEY || "");
}

async function uploadFile(ctx, key, body, L, writes) {
  const { db } = ctx;
  if (writes >= L.writes_per_day) {
    return fail(429, "quota_reached", `Writes are used up for today (${L.writes_per_day}). It starts again at midnight UTC.`);
  }
  const name = String(body.name || "").trim().slice(0, 80) || "image";
  const declared = String(body.mime || "").trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(FILE_TYPES, declared)) {
    return fail(415, "bad_type", "Images can be png, jpeg, webp or gif.");
  }
  let bytes;
  try { bytes = fromBase64(body.data); } catch { return fail(400, "bad_image", "That is not valid base64."); }
  if (!bytes.length) return fail(400, "bad_image", "The image is empty.");
  if (bytes.length > FILE_MAX_BYTES) return fail(413, "image_too_large", `One image can be ${FILE_MAX_BYTES} bytes (512 KB).`);
  const sniffed = sniffImage(bytes);
  if (sniffed !== declared) return fail(415, "bad_type", "Those bytes are not the image type you said.");
  const used = await storageUsed(db, key.account_id);
  if (used + bytes.length > L.storage_bytes_per_account) {
    return fail(413, "storage_full", "Your storage is full. Delete something first.", { storage_bytes_per_account: L.storage_bytes_per_account });
  }
  const id = rid("file_");
  const chunks = Math.ceil(bytes.length / FILE_CHUNK);
  await db.prepare("INSERT INTO files (id, project_id, name, mime, bytes, chunks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, key.project_id, name, declared, bytes.length, chunks, now()).run();
  for (let i = 0; i < chunks; i++) {
    const slice = bytes.subarray(i * FILE_CHUNK, (i + 1) * FILE_CHUNK);
    await db.prepare("INSERT INTO file_chunks (file_id, n, data) VALUES (?, ?, ?)").bind(id, i, toBase64(slice)).run();
  }
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(bytes.length, key.project_id).run();
  await bumpCounter(db, `w:${key.project_id}`);
  return json({ ok: true, file: { id, name, mime: declared, bytes: bytes.length, created_at: now() } }, 201);
}

/* ---------- two-factor: TOTP (RFC 6238) and recovery codes ---------- */

const TOTP_STEP = 30;
const TOTP_DIGITS = 6;
const TOTP_SKEW = 1;
const TOTP_ISSUER = "Apex";
const RECOVERY_COUNT = 10;

/* images: kept small on purpose, and never anything that can carry a script */
const FILE_MAX_BYTES = 512 * 1024;
const FILE_CHUNK = 48 * 1024;
const FILE_LINK_SECONDS = 900;
const FILE_TYPES = {
  "image/png": [0x89, 0x50, 0x4e, 0x47],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/gif": [0x47, 0x49, 0x46, 0x38],
  "image/webp": null, /* checked as RIFF....WEBP below */
};
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function b32encode(bytes) {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function b32decode(text) {
  const clean = String(text).toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) continue;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}

function unb64url(s) {
  const b = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = b.length % 4 ? "=".repeat(4 - (b.length % 4)) : "";
  const bin = atob(b + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function totpAt(secretB32, counter) {
  const key = await crypto.subtle.importKey("raw", b32decode(secretB32), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const buf = new ArrayBuffer(8);
  const dv = new DataView(buf);
  dv.setUint32(0, Math.floor(counter / 4294967296));
  dv.setUint32(4, counter >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  const off = sig[sig.length - 1] & 15;
  const bin = ((sig[off] & 127) << 24) | (sig[off + 1] << 16) | (sig[off + 2] << 8) | sig[off + 3];
  return String(bin % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

async function totpCounter(secretB32, code, lastCounter) {
  const digits = String(code || "").replace(/\D/g, "");
  if (digits.length !== TOTP_DIGITS) return null;
  const now = Math.floor(Date.now() / (TOTP_STEP * 1000));
  for (let d = -TOTP_SKEW; d <= TOTP_SKEW; d++) {
    const counter = now + d;
    if (lastCounter && counter <= Number(lastCounter)) continue;
    if ((await totpAt(secretB32, counter)) === digits) return counter;
  }
  return null;
}

async function secretKey(env) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("apex-totp:" + String(env.ELEVATE_KEY || "")));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function sealSecret(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await secretKey(env), enc.encode(text));
  return b64url(iv) + "." + b64url(ct);
}

async function openSecret(env, blob) {
  const [ivb, ctb] = String(blob || "").split(".");
  if (!ivb || !ctb) return "";
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64url(ivb) }, await secretKey(env), unb64url(ctb));
    return new TextDecoder().decode(plain);
  } catch {
    return "";
  }
}

const newTotpSecret = () => b32encode(crypto.getRandomValues(new Uint8Array(20)));

function newRecoveryCode() {
  const raw = b32encode(crypto.getRandomValues(new Uint8Array(5))).slice(0, 8);
  return raw.slice(0, 4) + "-" + raw.slice(4, 8);
}

async function clearTries(db, accountId, kind) {
  const window = String(Math.floor(Date.now() / (OTP_WINDOW_MINUTES * 60000)));
  try { await db.prepare("DELETE FROM otp_attempts WHERE account_id = ? AND window = ?").bind(`${kind}:${accountId}`, window).run(); } catch { /* nothing to clear */ }
}

async function bumpTries(db, accountId, kind) {
  const window = String(Math.floor(Date.now() / (OTP_WINDOW_MINUTES * 60000)));
  const row = await db.prepare(
    "INSERT INTO otp_attempts (account_id, window, n) VALUES (?, ?, 1) ON CONFLICT(account_id, window) DO UPDATE SET n = n + 1 RETURNING n"
  ).bind(`${kind}:${accountId}`, window).first();
  return row && row.n ? Number(row.n) : 1;
}

/* The TabShark plan on the account decides the limits. Free is the default and the floor;
   a paid plan raises the numbers. PAID_PLANS must be "on" for the paid tiers to take effect. */
const PLAN_LIMITS = {
  free: null, /* = LIMITS below */
  plus:     { per_minute: 300, reads_per_day: 50000, writes_per_day: 10000, row_bytes: 8192,  rows_per_table: 20000, tables_per_project: 50,  projects_per_account: 10, keys_per_project: 10, storage_bytes_per_account: 50 * 1024 * 1024 },
  pro:      { per_minute: 600, reads_per_day: 200000, writes_per_day: 40000, row_bytes: 16384, rows_per_table: 50000, tables_per_project: 100, projects_per_account: 20, keys_per_project: 20, storage_bytes_per_account: 200 * 1024 * 1024 },
  company:  { per_minute: 600, reads_per_day: 200000, writes_per_day: 40000, row_bytes: 16384, rows_per_table: 50000, tables_per_project: 100, projects_per_account: 20, keys_per_project: 20, storage_bytes_per_account: 200 * 1024 * 1024 },
  teacher:  { per_minute: 300, reads_per_day: 50000, writes_per_day: 10000, row_bytes: 8192,  rows_per_table: 20000, tables_per_project: 50,  projects_per_account: 10, keys_per_project: 10, storage_bytes_per_account: 50 * 1024 * 1024 },
  student:  { per_minute: 300, reads_per_day: 50000, writes_per_day: 10000, row_bytes: 8192,  rows_per_table: 20000, tables_per_project: 50,  projects_per_account: 10, keys_per_project: 10, storage_bytes_per_account: 50 * 1024 * 1024 },
};

const LIMITS = {
  plan: "free",
  per_minute: 120,          // requests a minute, per key
  reads_per_day: 10000,     // per project
  writes_per_day: 2000,     // per project
  row_bytes: 4096,          // one row, as JSON
  rows_per_table: 5000,
  tables_per_project: 20,
  projects_per_account: 5,
  keys_per_project: 5,
  storage_bytes_per_account: 5 * 1024 * 1024,
  body_bytes: 64 * 1024,
  name_max: 40,
  table_name_max: 40,
  page_max: 1000,
  page_default: 200,
};

const SCHEMA = `-- Apex API schema. SQLite dialect, identical for D1 and Turso libSQL.
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  email TEXT,
  created_at INTEGER NOT NULL,
  plan TEXT DEFAULT 'free',
  plan_checked_at INTEGER DEFAULT 0,
  plan_error TEXT
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  storage_bytes INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS projects_account_name ON projects(account_id, name);

CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  account_id TEXT NOT NULL,
  name TEXT NOT NULL,
  hash TEXT NOT NULL UNIQUE,
  prefix TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS api_keys_project ON api_keys(project_id);

CREATE TABLE IF NOT EXISTS data_rows (
  project_id TEXT NOT NULL,
  tbl TEXT NOT NULL,
  id TEXT NOT NULL,
  data TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (project_id, tbl, id)
);
CREATE INDEX IF NOT EXISTS data_rows_tbl ON data_rows(project_id, tbl, created_at);

CREATE TABLE IF NOT EXISTS counters (
  scope TEXT NOT NULL,
  day TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (scope, day)
);

CREATE TABLE IF NOT EXISTS rate (
  key_id TEXT NOT NULL,
  minute TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (key_id, minute)
);

CREATE TABLE IF NOT EXISTS consents (
  account_id TEXT PRIMARY KEY,
  terms_version TEXT NOT NULL,
  accepted_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_attempts (
  account_id TEXT NOT NULL,
  window TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (account_id, window)
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  chunks INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS files_project ON files(project_id);

CREATE TABLE IF NOT EXISTS file_chunks (
  file_id TEXT NOT NULL,
  n INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (file_id, n)
);

CREATE TABLE IF NOT EXISTS totp (
  account_id TEXT PRIMARY KEY,
  secret TEXT NOT NULL,
  confirmed_at INTEGER,
  last_counter INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS recovery_codes (
  account_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  used_at INTEGER,
  PRIMARY KEY (account_id, hash)
);

CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  course TEXT NOT NULL,
  issued_on TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'valid',
  issuer TEXT NOT NULL DEFAULT 'Orca — TabShark',
  created_at INTEGER NOT NULL
);
`;

/* ---------- small helpers ---------- */

const enc = new TextEncoder();

function rid(prefix, bytes = 12) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  let s = "";
  for (const x of b) s += x.toString(16).padStart(2, "0");
  return prefix + s;
}

async function sha256hex(text) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const now = () => Date.now();
const minuteKey = () => String(Math.floor(Date.now() / 60000));
const dayKey = () => new Date().toISOString().slice(0, 10);
const byteLen = (s) => enc.encode(s).length;

function cors(origin) {
  const h = new Headers({
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-api-key,x-orca-lang",
    "access-control-max-age": "86400",
    vary: "origin",
  });
  if (origin && ORIGINS.has(origin)) h.set("access-control-allow-origin", origin);
  return h;
}

function bootCors(origin) {
  const h = cors(origin);
  if (origin) h.set("access-control-allow-origin", origin);
  h.set("access-control-allow-headers", "content-type,authorization,x-api-key,x-orca-bootstrap");
  return h;
}

function json(obj, status = 200, extra = {}) {
  const h = new Headers({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  for (const [k, v] of Object.entries(extra)) h.set(k, String(v));
  return new Response(JSON.stringify(obj), { status, headers: h });
}

function fail(status, error, detail, more = {}) {
  return json({ ok: false, error, detail, ...more }, status);
}

async function readJson(req, limit = LIMITS.body_bytes) {
  const len = Number(req.headers.get("content-length") || 0);
  if (len > limit) return { error: "too_large" };
  const text = await req.text();
  if (byteLen(text) > limit) return { error: "too_large" };
  if (!text.trim()) return { body: {} };
  try {
    const body = JSON.parse(text);
    if (body === null || typeof body !== "object" || Array.isArray(body)) return { error: "bad_json" };
    return { body };
  } catch {
    return { error: "bad_json" };
  }
}

const isName = (s) => typeof s === "string" && /^[A-Za-z][A-Za-z0-9_\- ]{0,39}$/.test(s.trim());

function tierOf(plan) {
  const p = String(plan || "").toLowerCase().trim();
  if (!p || p === "free") return "free";
  /* TabShark plan ids: basic = Plus ($5), pro = Pro ($15); the rest follow the same ladder. */
  if (p === "basic" || p === "plus" || p === "app2" || p === "teacher" || p.startsWith("student")) return "plus";
  if (p === "pro" || p === "app4" || p.startsWith("company")) return "pro";
  return "free"; /* an unknown or expired plan is the free plan, never a guess upwards */
}

function limitsFor(plan, env) {
  const tier = tierOf(plan);
  if (tier === "free" || !PLAN_LIMITS[tier]) return { ...LIMITS, plan: "free", tier: "free" };
  if (String(env.PAID_PLANS || "").toLowerCase() !== "on") {
    return { ...LIMITS, plan: tier, tier: "free", paid_pending: true };
  }
  return { ...LIMITS, ...PLAN_LIMITS[tier], plan: tier, tier };
}

/* ---------- the 10-minute elevated session ---------- */

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(data, secret) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

async function mintElevated(env, accountId, scope) {
  const exp = Math.floor(Date.now() / 1000) + ELEVATED_SECONDS;
  const payload = `${accountId}.${exp}.${scope}`;
  const sig = await hmac(payload, env.ELEVATE_KEY || "");
  return { token: `${payload}.${sig}`, scope, expires_in: ELEVATED_SECONDS, expires_at: exp * 1000 };
}

/* returns the scope of a valid token ("full" or "email"), or null */
async function elevatedScope(env, accountId, header) {
  if (!env.ELEVATE_KEY) return null;
  const parts = String(header || "").split(".");
  if (parts.length !== 4) return null;
  const [id, exp, scope, sig] = parts;
  if (id !== accountId) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  const want = await hmac(`${id}.${exp}.${scope}`, env.ELEVATE_KEY);
  if (want.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? scope : null;
}

async function checkElevated(env, accountId, header, need) {
  const scope = await elevatedScope(env, accountId, header);
  if (!scope) return false;
  if (!need || need === scope || scope === "full") return true;
  return false;
}

/* ---------- storage: one SQLite dialect, D1 or Turso ---------- */

class TursoStatement {
  constructor(store, sql, args) { this.store = store; this.sql = sql; this.args = args; }
  bind(...args) { return new TursoStatement(this.store, this.sql, args); }
  async all() { const rows = await this.store.exec(this.sql, this.args); return { results: rows }; }
  async first() { const rows = await this.store.exec(this.sql, this.args); return rows.length ? rows[0] : null; }
  async run() { const rows = await this.store.exec(this.sql, this.args); return { success: true, results: rows, meta: {} }; }
}

function tursoArg(v) {
  if (v === null || v === undefined) return { type: "null" };
  if (typeof v === "number") return Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v };
  if (typeof v === "boolean") return { type: "integer", value: v ? "1" : "0" };
  return { type: "text", value: String(v) };
}

function tursoCell(c) {
  if (!c || c.type === "null") return null;
  if (c.type === "integer") return Number(c.value);
  if (c.type === "float") return Number(c.value);
  return c.value;
}

class TursoStore {
  constructor(url, token) { this.url = url.replace(/\/+$/, ""); this.token = token; }
  prepare(sql) { return new TursoStatement(this, sql, []); }
  async exec(sql, args) {
    const body = {
      requests: [
        { type: "execute", stmt: { sql, args: (args || []).map(tursoArg) } },
        { type: "close" },
      ],
    };
    const r = await fetch(`${this.url}/v2/pipeline`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.token}` },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(`turso_http_${r.status}`);
    const data = await r.json();
    const first = (data.results || [])[0];
    if (!first || first.type !== "ok") throw new Error("turso_statement_failed");
    const res = first.response?.result;
    if (!res) return [];
    return (res.rows || []).map((row) => {
      const o = {};
      (res.cols || []).forEach((col, i) => { o[col.name] = tursoCell(row[i]); });
      return o;
    });
  }
}

/* store(env): the one line that chooses the backend.
   Turso wins when TURSO_URL + TURSO_TOKEN are set (secrets), otherwise the same pair read from
   the config binding (KV key config:turso, written once through /_bootstrap), otherwise the D1 binding. */
let cfgCache = { at: 0, value: null };

async function tursoConfig(env) {
  if (env.TURSO_URL && env.TURSO_TOKEN) return { url: env.TURSO_URL, token: env.TURSO_TOKEN };
  if (!env.CONFIG) return null;
  if (cfgCache.value && now() - cfgCache.at < 60_000) return cfgCache.value;
  let raw = null;
  try { raw = await env.CONFIG.get("config:turso"); } catch { return null; }
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v.url || !v.token) return null;
    cfgCache = { at: now(), value: v };
    return v;
  } catch { return null; }
}

async function store(env) {
  const t = await tursoConfig(env);
  if (t) return new TursoStore(t.url, t.token);
  if (env.DB) return env.DB;
  throw new Error("no_storage");
}

/* ---------- the TabShark account behind every student ---------- */

const sessionCache = new Map(); // idToken hash -> {who, exp}

async function accountFromSession(req, env) {
  const auth = req.headers.get("authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) return { error: fail(401, "unauthorized", "Send the signed-in session token: Authorization: Bearer <idToken>.") };
  const idToken = m[1].trim();
  if (!idToken) return { error: fail(401, "unauthorized", "The session token is empty.") };
  const h = await sha256hex(idToken);
  const hit = sessionCache.get(h);
  if (hit && hit.exp > now()) return { who: hit.who, idToken };
  const base = (env.ACCOUNTS_URL || ACCOUNTS_DEFAULT).replace(/\/+$/, "");
  let data = null;
  try {
    const r = await fetch(`${base}/v1/accounts:lookup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!r.ok) return { error: fail(401, "unauthorized", "That session is not valid any more. Sign in again on the Orca site.") };
    data = await r.json().catch(() => null);
  } catch {
    return { error: fail(503, "accounts_unavailable", "The Orca account service did not answer. Try again in a moment.") };
  }
  const user = data && Array.isArray(data.users) ? data.users[0] : null;
  if (!user || !user.localId) {
    return { error: fail(401, "unauthorized", "That session is not valid any more. Sign in again on the Orca site.") };
  }
  const who = { id: String(user.localId), email: user.email ? String(user.email) : null };
  if (sessionCache.size > 500) sessionCache.clear();
  sessionCache.set(h, { who, exp: now() + 60_000 });
  return { who, idToken };
}

async function ensureAccount(db, who) {
  const row = await db.prepare("SELECT id, email, plan, plan_checked_at FROM accounts WHERE id = ?").bind(who.id).first();
  if (!row) {
    await db.prepare("INSERT INTO accounts (id, email, created_at, plan, plan_checked_at) VALUES (?, ?, ?, ?, ?)")
      .bind(who.id, who.email, now(), "free", 0).run();
    return { id: who.id, email: who.email, created: true, plan: "free", plan_checked_at: 0 };
  }
  return { id: row.id, email: row.email, created: false, plan: row.plan || "free", plan_checked_at: Number(row.plan_checked_at || 0) };
}

/* The plan is the account's TabShark plan, read from the account service with the student's own
   session and kept on the account row, so key calls never trust a value sent by a client. */
async function refreshPlan(env, db, who, idToken) {
  const stale = now() - Number(who.plan_checked_at || 0) > 300_000;
  if (!stale) return who.plan || "free";
  let plan = "free";
  let problem = null;
  if (!idToken) {
    problem = "no_session_token";
  } else {
    try {
      const r = await fetch("https://tabshark.cv/v1/entitlements", {
        headers: { authorization: `Bearer ${idToken}`, accept: "application/json" },
      });
      if (!r.ok) problem = `http_${r.status}`;
      else {
        const j = await r.json().catch(() => null);
        if (j && j.ok && j.plan) plan = String(j.plan);
        else problem = "no_plan_in_answer";
      }
    } catch (e) {
      problem = String((e && e.message) || e).slice(0, 120);
    }
  }
  if (problem) {
    /* a failed read is never a reason to open higher limits: fall back to free and record it */
    plan = "free";
    console.error("orca_plan_read_failed", JSON.stringify({ account: who.id, problem }));
  }
  await db.prepare("UPDATE accounts SET plan = ?, plan_checked_at = ?, plan_error = ?")
    .bind(plan, now(), problem).run();
  who.plan = plan;
  who.plan_checked_at = now();
  who.plan_error = problem;
  return plan;
}

/* ---------- API key auth ---------- */

async function keyFromRequest(req, env) {
  const db = await store(env);
  const h = req.headers.get("x-api-key") || "";
  const auth = req.headers.get("authorization") || "";
  const bearer = /^Bearer\s+(.+)$/i.exec(auth);
  const raw = (h || (bearer ? bearer[1] : "")).trim();
  if (!raw) return { error: fail(401, "unauthorized", "Send your key: X-API-Key: apex_live_... or Authorization: Bearer apex_live_...") };
  if (!raw.startsWith(KEY_PREFIX) && !raw.startsWith(LEGACY_KEY_PREFIX)) {
    return { error: fail(401, "unauthorized", "That does not look like an Apex key. Keys start with apex_live_.") };
  }
  const hash = await sha256hex(raw);
  const row = await db.prepare(
    "SELECT k.id, k.project_id, k.account_id, k.name, k.prefix, k.revoked_at, p.name AS project_name, a.plan AS account_plan FROM api_keys k JOIN projects p ON p.id = k.project_id JOIN accounts a ON a.id = k.account_id WHERE k.hash = ?"
  ).bind(hash).first();
  if (!row) return { error: fail(401, "unauthorized", "This key is not known. It may belong to another site, or it was deleted.") };
  if (row.revoked_at) return { error: fail(401, "unauthorized", "This key was revoked. Make a new one on the API keys page.") };
  return { key: row, db };
}

async function bumpRate(db, keyId) {
  const row = await db.prepare(
    "INSERT INTO rate (key_id, minute, n) VALUES (?, ?, 1) ON CONFLICT(key_id, minute) DO UPDATE SET n = n + 1 RETURNING n"
  ).bind(keyId, minuteKey()).first();
  const n = row && row.n ? Number(row.n) : 1;
  return n;
}

function rateHeaders(n, L) {
  const reset = (Math.floor(Date.now() / 60000) + 1) * 60;
  return {
    "x-ratelimit-limit": L.per_minute,
    "x-ratelimit-per-minute": L.per_minute,
    "x-ratelimit-remaining": Math.max(0, L.per_minute - n),
    "x-ratelimit-reset": reset,
    "x-orca-version": VERSION,
  };
}

async function counter(db, scope) {
  const row = await db.prepare("SELECT n FROM counters WHERE scope = ? AND day = ?").bind(scope, dayKey()).first();
  return row ? Number(row.n) : 0;
}

async function bumpCounter(db, scope, delta = 1) {
  const row = await db.prepare(
    "INSERT INTO counters (scope, day, n) VALUES (?, ?, ?) ON CONFLICT(scope, day) DO UPDATE SET n = n + ? RETURNING n"
  ).bind(scope, dayKey(), delta, delta).first();
  return row ? Number(row.n) : 0;
}

async function storageUsed(db, accountId) {
  const row = await db.prepare("SELECT COALESCE(SUM(storage_bytes), 0) AS total FROM projects WHERE account_id = ?")
    .bind(accountId).first();
  return row ? Number(row.total) : 0;
}

/* ---------- projects and keys (signed-in student) ---------- */

function newKeyMaterial() {
  const raw = KEY_PREFIX + [...crypto.getRandomValues(new Uint8Array(24))]
    .map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 32);
  return raw;
}

async function createKey(db, projectId, accountId, name) {
  const raw = newKeyMaterial();
  const id = rid("key_");
  const hash = await sha256hex(raw);
  const prefix = raw.slice(0, KEY_PREFIX.length + 6);
  await db.prepare(
    "INSERT INTO api_keys (id, project_id, account_id, name, hash, prefix, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(id, projectId, accountId, name, hash, prefix, now()).run();
  return { id, key: raw, prefix, name, created_at: now() };
}

async function createProject(ctx, who, body) {
  const { db } = ctx;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!isName(name)) {
    return fail(400, "bad_request", "name is required: start with a letter, then letters, digits, _ or -, up to 40 characters.");
  }
  const count = await db.prepare("SELECT COUNT(*) AS n FROM projects WHERE account_id = ?").bind(who.id).first();
  if (Number(count.n) >= ctx.L.projects_per_account) {
    return fail(403, "project_limit", `One account can hold ${ctx.L.projects_per_account} projects. Delete one first.`, { limit: { projects: ctx.L.projects_per_account } });
  }
  const dupe = await db.prepare("SELECT id FROM projects WHERE account_id = ? AND name = ?").bind(who.id, name).first();
  if (dupe) return fail(409, "name_taken", "You already have a project with that name.", { project_id: dupe.id });
  const id = rid("prj_");
  await db.prepare("INSERT INTO projects (id, account_id, name, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, who.id, name, now()).run();
  const key = await createKey(db, id, who.id, "default");
  return json({
    ok: true,
    project: { id, name, created_at: now(), storage_bytes: 0 },
    key: { id: key.id, key: key.key, prefix: key.prefix, name: key.name },
    note: "The key is shown once. Save it now; only its prefix is kept.",
  }, 201);
}

async function listProjects(ctx, who) {
  const { db } = ctx;
  const rows = await db.prepare(
    "SELECT id, name, created_at, storage_bytes FROM projects WHERE account_id = ? ORDER BY created_at"
  ).bind(who.id).all();
  const projects = [];
  for (const p of rows.results) {
    const keys = await db.prepare("SELECT COUNT(*) AS n FROM api_keys WHERE project_id = ? AND revoked_at IS NULL").bind(p.id).first();
    const tables = await db.prepare("SELECT COUNT(DISTINCT tbl) AS n FROM data_rows WHERE project_id = ?").bind(p.id).first();
    const rowsN = await db.prepare("SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ?").bind(p.id).first();
    projects.push({
      id: p.id, name: p.name, created_at: p.created_at, storage_bytes: p.storage_bytes,
      keys: Number(keys.n), tables: Number(tables.n), rows: Number(rowsN.n),
    });
  }
  return json({ ok: true, projects, storage_used_bytes: await storageUsed(db, who.id), storage_limit_bytes: ctx.L.storage_bytes_per_account });
}

async function deleteProject(ctx, who, projectId) {
  const { db } = ctx;
  const p = await db.prepare("SELECT id, name FROM projects WHERE id = ? AND account_id = ?").bind(projectId, who.id).first();
  if (!p) return fail(404, "not_found", "No project with that id on this account.");
  await db.prepare("DELETE FROM data_rows WHERE project_id = ?").bind(projectId).run();
  await db.prepare("DELETE FROM api_keys WHERE project_id = ?").bind(projectId).run();
  await db.prepare("DELETE FROM projects WHERE id = ?").bind(projectId).run();
  return json({ ok: true, deleted: true, project: { id: p.id, name: p.name } });
}

async function createKeyRoute(ctx, who, body) {
  const { db } = ctx;
  let projectId = typeof body.project === "string" ? body.project.trim() : "";
  if (!projectId) {
    const first = await db.prepare("SELECT id FROM projects WHERE account_id = ? ORDER BY created_at").bind(who.id).first();
    if (!first) return fail(404, "no_project", "Make a project first: POST /v1/projects with a name.");
    projectId = first.id;
  }
  const p = await db.prepare("SELECT id, name FROM projects WHERE id = ? AND account_id = ?").bind(projectId, who.id).first();
  if (!p) return fail(404, "not_found", "No project with that id on this account.");
  const live = await db.prepare("SELECT COUNT(*) AS n FROM api_keys WHERE project_id = ? AND revoked_at IS NULL").bind(projectId).first();
  if (Number(live.n) >= ctx.L.keys_per_project) {
    return fail(403, "key_limit", `One project can hold ${ctx.L.keys_per_project} live keys. Revoke one first.`, { limit: { keys: ctx.L.keys_per_project } });
  }
  const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 40) : `key ${Number(live.n) + 1}`;
  const key = await createKey(db, projectId, who.id, name);
  return json({
    ok: true,
    project: { id: p.id, name: p.name },
    key: { id: key.id, key: key.key, prefix: key.prefix, name: key.name, created_at: key.created_at },
    note: "The key is shown once. Save it now; only its prefix is kept.",
  }, 201);
}

async function listKeys(ctx, who, url) {
  const { db } = ctx;
  const projectId = url.searchParams.get("project") || "";
  const sql = projectId
    ? "SELECT k.id, k.name, k.prefix, k.created_at, k.last_used_at, k.revoked_at, k.project_id, p.name AS project_name FROM api_keys k JOIN projects p ON p.id = k.project_id WHERE k.account_id = ? AND k.project_id = ? ORDER BY k.created_at"
    : "SELECT k.id, k.name, k.prefix, k.created_at, k.last_used_at, k.revoked_at, k.project_id, p.name AS project_name FROM api_keys k JOIN projects p ON p.id = k.project_id WHERE k.account_id = ? ORDER BY k.created_at";
  const stmt = projectId ? db.prepare(sql).bind(who.id, projectId) : db.prepare(sql).bind(who.id);
  const rows = await stmt.all();
  return json({ ok: true, keys: rows.results });
}

async function revokeKey(ctx, who, keyId) {
  const { db } = ctx;
  const row = await db.prepare("SELECT id, name, project_id, revoked_at FROM api_keys WHERE id = ? AND account_id = ?").bind(keyId, who.id).first();
  if (!row) return fail(404, "not_found", "No key with that id on this account.");
  if (row.revoked_at) return json({ ok: true, revoked: true, already: true, key: { id: row.id, name: row.name } });
  await db.prepare("UPDATE api_keys SET revoked_at = ? WHERE id = ?").bind(now(), keyId).run();
  return json({ ok: true, revoked: true, key: { id: row.id, name: row.name, project_id: row.project_id } });
}

/* ---------- the data API (a key) ---------- */

function tableNameOk(t) { return typeof t === "string" && /^[a-z][a-z0-9_]{0,39}$/.test(t); }

function rowId() { return rid("row_", 9); }

async function tableInfo(db, projectId, tbl) {
  const n = await db.prepare("SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ? AND tbl = ?").bind(projectId, tbl).first();
  return { rows: Number(n.n) };
}

async function tableCount(db, projectId) {
  const n = await db.prepare("SELECT COUNT(DISTINCT tbl) AS n FROM data_rows WHERE project_id = ?").bind(projectId).first();
  return Number(n.n);
}

async function insertRow(ctx, key, body) {
  const { db } = ctx;
  const tbl = body.table;
  if (!tableNameOk(tbl)) return fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
  if (!body.row || typeof body.row !== "object" || Array.isArray(body.row)) {
    return fail(400, "bad_request", "row must be an object, for example {\"name\": \"Ali\", \"score\": 10}.");
  }
  const data = JSON.stringify(body.row);
  const bytes = byteLen(data);
  if (bytes > ctx.L.row_bytes) {
    return fail(413, "row_too_large", `One row can hold ${ctx.L.row_bytes} bytes. This one is ${bytes}.`, { limit: { row_bytes: ctx.L.row_bytes } });
  }
  const info = await tableInfo(db, key.project_id, tbl);
  if (info.rows === 0) {
    const tables = await tableCount(db, key.project_id);
    if (tables >= ctx.L.tables_per_project) {
      return fail(403, "table_limit", `One project can hold ${ctx.L.tables_per_project} tables.`, { limit: { tables: ctx.L.tables_per_project } });
    }
  }
  if (info.rows >= ctx.L.rows_per_table) {
    return fail(403, "table_full", `One table can hold ${ctx.L.rows_per_table} rows.`, { limit: { rows_per_table: ctx.L.rows_per_table } });
  }
  const used = await storageUsed(db, key.account_id);
  if (used + bytes > ctx.L.storage_bytes_per_account) {
    return fail(403, "storage_full", "This account is at its storage limit. Delete some rows first.",
      { limit: { storage_bytes: ctx.L.storage_bytes_per_account, used_bytes: used } });
  }
  const id = rowId();
  const t = now();
  await db.prepare("INSERT INTO data_rows (project_id, tbl, id, data, bytes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(key.project_id, tbl, id, data, bytes, t, t).run();
  await db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(bytes, key.project_id).run();
  return json({ ok: true, id, row: { ...body.row, _id: id } }, 201);
}

async function getRow(ctx, key, tbl, id) {
  if (!tableNameOk(tbl)) return fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
  const row = await ctx.db.prepare("SELECT id, data, created_at, updated_at FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?")
    .bind(key.project_id, tbl, id).first();
  if (!row) return fail(404, "not_found", "No row with that id. It may have been deleted.");
  return json({ ok: true, row: { ...JSON.parse(row.data), _id: row.id, _created: row.created_at, _updated: row.updated_at } });
}

async function listRows(ctx, key, tbl, url, match) {
  if (!tableNameOk(tbl)) return fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
  const limitRaw = Number(url.searchParams.get("limit") || 0);
  const limit = Math.min(Math.max(1, limitRaw || ctx.L.page_default), ctx.L.page_max);
  const after = url.searchParams.get("after") || "";
  const where = ["project_id = ?", "tbl = ?"];
  const args = [key.project_id, tbl];
  if (after) { where.push("id > ?"); args.push(after); }
  if (match && typeof match === "object" && !Array.isArray(match)) {
    for (const [k, v] of Object.entries(match)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k)) return fail(400, "bad_field", "Field names must be letters, digits or _, not starting with a digit.");
      where.push("json_extract(data, ?) = ?");
      args.push(`$.${k}`, v === null ? null : v);
    }
  }
  const sql = `SELECT id, data, created_at, updated_at FROM data_rows WHERE ${where.join(" AND ")} ORDER BY id LIMIT ${limit + 1}`;
  const rows = await ctx.db.prepare(sql).bind(...args).all();
  const list = rows.results.slice(0, limit).map((r) => ({ ...JSON.parse(r.data), _id: r.id, _created: r.created_at, _updated: r.updated_at }));
  const next = rows.results.length > limit ? rows.results[limit - 1].id : null;
  return json({ ok: true, rows: list, next });
}

async function updateRow(ctx, key, tbl, id, patch) {
  if (!tableNameOk(tbl)) return fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return fail(400, "bad_request", "patch must be an object of the fields to change.");
  const row = await ctx.db.prepare("SELECT data, bytes FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?")
    .bind(key.project_id, tbl, id).first();
  if (!row) return fail(404, "not_found", "No row with that id in this table.");
  const merged = { ...JSON.parse(row.data), ...patch };
  const data = JSON.stringify(merged);
  const bytes = byteLen(data);
  if (bytes > ctx.L.row_bytes) {
    return fail(413, "row_too_large", `One row can hold ${ctx.L.row_bytes} bytes. This one would be ${bytes}.`, { limit: { row_bytes: ctx.L.row_bytes } });
  }
  const delta = bytes - Number(row.bytes);
  if (delta > 0) {
    const used = await storageUsed(ctx.db, key.account_id);
    if (used + delta > ctx.L.storage_bytes_per_account) {
      return fail(403, "storage_full", "This account is at its storage limit.", { limit: { storage_bytes: ctx.L.storage_bytes_per_account, used_bytes: used } });
    }
  }
  await ctx.db.prepare("UPDATE data_rows SET data = ?, bytes = ?, updated_at = ? WHERE project_id = ? AND tbl = ? AND id = ?")
    .bind(data, bytes, now(), key.project_id, tbl, id).run();
  await ctx.db.prepare("UPDATE projects SET storage_bytes = storage_bytes + ? WHERE id = ?").bind(delta, key.project_id).run();
  return json({ ok: true, row: { ...merged, _id: id } });
}

async function deleteRow(ctx, key, tbl, id) {
  if (!tableNameOk(tbl)) return fail(400, "bad_table", "table must be lowercase: a letter, then letters, digits or _, up to 40.");
  const row = await ctx.db.prepare("SELECT bytes FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?")
    .bind(key.project_id, tbl, id).first();
  if (!row) return fail(404, "not_found", "No row with that id. It may have been deleted.");
  await ctx.db.prepare("DELETE FROM data_rows WHERE project_id = ? AND tbl = ? AND id = ?").bind(key.project_id, tbl, id).run();
  await ctx.db.prepare("UPDATE projects SET storage_bytes = storage_bytes - ? WHERE id = ?").bind(Number(row.bytes), key.project_id).run();
  return json({ ok: true, deleted: true });
}


/* ---------- the gate: terms, then a code, then keys ---------- */

async function consentRow(db, accountId) {
  return db.prepare("SELECT terms_version, accepted_at FROM consents WHERE account_id = ?").bind(accountId).first();
}

async function requireGate(request, env, db, who) {
  const c = await consentRow(db, who.id);
  if (!c || c.terms_version !== TERMS_VERSION) {
    return { error: fail(403, "terms_required", "Accept the API terms before making a key.",
      { terms_version: TERMS_VERSION, url: "https://orca.tabshark.cv/en/docs/api/keys/" }) };
  }
  const scope = await elevatedScope(env, who.id, request.headers.get("x-orca-elevated"));
  if (scope === "full") return { ok: true };
  if (scope === "email") {
    return { error: fail(403, "totp_required", "Enter the code from your authenticator app.",
      { enrolled: true, expires_in: ELEVATED_SECONDS }) };
  }
  return { error: fail(403, "otp_required", "Confirm the code we emailed you before making a key.",
    { expires_in: ELEVATED_SECONDS }) };
}

async function accountsCall(env, path, body) {
  const base = (env.ACCOUNTS_URL || ACCOUNTS_DEFAULT).replace(/\/+$/, "");
  const r = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body || {}),
  });
  const data = await r.json().catch(() => null);
  return { status: r.status, ok: r.ok, data };
}

const maskEmail = (email) => {
  if (!email || !email.includes("@")) return "your email";
  const [u, d] = email.split("@");
  return `${u.slice(0, 2)}${"*".repeat(Math.max(2, Math.min(6, u.length - 2)))}@${d}`;
};

/* ---------- router ---------- */

import { DOCS } from "./docs.mjs";
import { ASSETS } from "./assets.mjs";
import { APEX_PAGES } from "./apex-pages.mjs";

const PLANS = () => ({
  plans: [
    { id: "free", name: "Free", price: "free", limits: LIMITS },
    ...Object.entries(PLAN_LIMITS).filter(([k, v]) => v).map(([k, v]) => ({
      id: k, name: k === "plus" ? "Plus" : k === "pro" ? "Pro" : k === "company" ? "Company" : k === "teacher" ? "Teacher" : "Student pass",
      price: "with the TabShark plan", limits: { ...LIMITS, ...v },
    })),
  ],
  note: "Your own limits follow the TabShark plan on your account. GET /v1/me shows them for your key.",
});

function usageHeaders(reads, writes, storage, L) {
  return {
    "x-quota-reads-limit": L.reads_per_day,
    "x-quota-reads-remaining": Math.max(0, L.reads_per_day - reads),
    "x-quota-writes-limit": L.writes_per_day,
    "x-quota-writes-remaining": Math.max(0, L.writes_per_day - writes),
    "x-storage-limit-bytes": L.storage_bytes_per_account,
    "x-storage-used-bytes": storage,
    "x-orca-plan": L.plan,
  };
}

const SITE = "https://orca.tabshark.cv";

async function proxyAsset(request, url, origin) {
  const target = SITE + url.pathname + (url.search || "");
  const r = await fetch(target, { headers: { accept: request.headers.get("accept") || "*/*" } });
  const h = new Headers();
  for (const k of ["content-type", "cache-control", "etag", "last-modified"]) {
    const v = r.headers.get(k);
    if (v) h.set(k, v);
  }
  if (!h.get("cache-control")) h.set("cache-control", "public, max-age=3600");
  h.set("x-content-type-options", "nosniff");
  if (origin) h.set("access-control-allow-origin", origin);
  return new Response(r.body, { status: r.status, headers: h });
}

async function serveDocs(request, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const page = DOCS[path] || DOCS[path + "/"];
  if (!page) {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  return new Response(page, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": page.includes('id="keys-keys"') ? "no-store" : "public, max-age=300",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin") || "";
    const path = url.pathname;

    /* the standalone Apex site: its own host, its own pages, the same API underneath */
    if (url.hostname === "apex.tabshark.cv" || url.hostname === "www.apex.tabshark.cv") {
      if (path.startsWith("/assets/apex/")) {
        const asset = ASSETS[path.slice("/assets/apex/".length)];
        if (!asset) return new Response("Not found", { status: 404 });
        const bytes = Uint8Array.from(atob(asset.b64), (c) => c.charCodeAt(0));
        return new Response(bytes, { status: 200, headers: { "content-type": asset.type, "cache-control": "public, max-age=86400" } });
      }
      const isApi = path === "/v1" || path.startsWith("/v1/") || path === "/health" || path === "/_bootstrap";
      if (!isApi) {
        if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
        const page = APEX_PAGES[path] || APEX_PAGES[path.replace(/\/+$/, "") || "/"] || APEX_PAGES[path + "/"]
          || (path.startsWith("/verify/") ? APEX_PAGES["/verify/"] : null);
        const body = page || APEX_PAGES["/404"];
        return new Response(body, {
          status: page ? 200 : 404,
          headers: {
            "content-type": "text/html; charset=utf-8",
            "cache-control": "public, max-age=60",
            "x-content-type-options": "nosniff",
            "referrer-policy": "strict-origin-when-cross-origin",
          },
        });
      }
    }

    /* brand files: the logo, the icon and the favicons.
       They live under the docs route because that is the only path this worker is routed for. */
    {
      const assetMatch = /^\/(?:en|ar)\/docs\/api\/assets\/([A-Za-z0-9._-]+)$/.exec(path);
      if (assetMatch) {
        const asset = ASSETS[assetMatch[1]];
        if (!asset) return new Response("Not found", { status: 404 });
        const bytes = Uint8Array.from(atob(asset.b64), (c) => c.charCodeAt(0));
        return new Response(bytes, {
          status: 200,
          headers: { "content-type": asset.type, "cache-control": "public, max-age=86400" },
        });
      }
    }

    /* the docs pages live on the site's own hostname, served by a route to this worker */
    if (path.startsWith("/assets/") || path.startsWith("/fonts/")) {
      return proxyAsset(request, url, origin);
    }

    if (path === "/en/docs/api" || path.startsWith("/en/docs/api/") || path === "/ar/docs/api" || path.startsWith("/ar/docs/api/")) {
      if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
      return serveDocs(request, url);
    }

    const isBoot = path === "/_bootstrap";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: isBoot ? bootCors(origin) : cors(origin) });
    }

    const withCors = (res) => {
      const h = new Headers(res.headers);
      for (const [k, v] of (isBoot ? bootCors(origin) : cors(origin))) h.set(k, v);
      return new Response(res.body, { status: res.status, headers: h });
    };

    try {
      const res = await route(request, env, url);
      return withCors(res);
    } catch (e) {
      const msg = String(e && e.message || e);
      if (msg === "no_storage") {
        return withCors(fail(503, "storage_unavailable", "The database is not configured yet."));
      }
      return withCors(fail(500, "server_error", "Something went wrong on our side. Try again."));
    }
  },
};

async function route(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method;

  if (path === "/_bootstrap") {
    const secret = request.headers.get("x-orca-bootstrap") || "";
    if (!env.BOOTSTRAP || secret !== env.BOOTSTRAP) return fail(401, "unauthorized", "bootstrap secret required");
    if (method === "GET") {
      const t = await tursoConfig(env);
      if (url.searchParams.get("probe")) {
        try {
          const db = await store(env);
          const row = await db.prepare("SELECT 1 AS n").first();
          return json({ ok: true, probe: row });
        } catch (e) {
          return json({ ok: false, probe_error: String(e && e.message || e).slice(0, 300) });
        }
      }
      return json({ ok: true, configured: !!t, host: t ? new URL(t.url).host : null });
    }
    if (method !== "POST") return fail(405, "method", "POST only");
    const { body, error } = await readJson(request, 8192);
    if (error) return fail(400, error, "Send {url, token} or {init:true}.");
    if (body.url && body.token) {
      await env.CONFIG.put("config:turso", JSON.stringify({ url: String(body.url), token: String(body.token) }));
      cfgCache = { at: 0, value: null };
      return json({ ok: true, stored: true, host: new URL(String(body.url)).host });
    }
    if (body.init) {
      const db = await store(env);
      const clean = SCHEMA.split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
      const stmts = clean.split(";").map((x) => x.trim()).filter(Boolean);
      const done = [];
      for (const q of stmts) {
        try { await db.prepare(q).run(); done.push(q.slice(0, 40)); }
        catch (e) { return json({ ok: false, failed_at: q.slice(0, 120), error: String(e && e.message || e).slice(0, 200), done }); }
      }
      const migrations = [
        "ALTER TABLE accounts ADD COLUMN plan TEXT DEFAULT 'free'",
        "ALTER TABLE accounts ADD COLUMN plan_checked_at INTEGER DEFAULT 0",
        "ALTER TABLE accounts ADD COLUMN plan_error TEXT",
      ];
      const migrated = [];
      for (const q of migrations) {
        try { await db.prepare(q).run(); migrated.push(q); } catch { /* already there */ }
      }
      return json({ ok: true, initialized: true, statements: stmts.length, migrated: migrated.length });
    }
    return fail(400, "bad_request", "Send {url, token} or {init:true}.");
  }

  if (method === "GET" && (path === "/" || path === "/v1")) {
    return json({
      ok: true,
      service: "Apex API",
      version: VERSION,
      docs: "https://orca.tabshark.cv/en/docs/api/",
      plans: "/v1/plans",
    });
  }
  if (method === "GET" && (path === "/health" || path === "/v1/health")) return json({ ok: true, version: VERSION });
  if (method === "GET" && path === "/v1/plans") return json({ ok: true, ...PLANS() });

  /* --- public certificate check: the QR on a printed certificate lands here.
     No sign-in, and the answer carries five fields and nothing else. --- */
  if (path === "/v1/certificates" && method === "POST") {
    const secret = String(env.CERT_ADMIN || "");
    if (!secret || String(request.headers.get("x-orca-cert-admin") || "") !== secret) {
      return fail(404, "not_found", "No certificate with that id.");
    }
    const { body, error } = await readJson(request, 8192);
    if (error) return fail(400, error, "Send {name, course, issued_on}.");
    const name = String(body.name || "").trim().slice(0, 120);
    const course = String(body.course || "").trim().slice(0, 120);
    const issued = String(body.issued_on || "").trim().slice(0, 10);
    const status = String(body.status || "valid").trim().toLowerCase();
    const issuer = String(body.issuer || CERT_ISSUER).trim().slice(0, 80);
    const wanted = String(body.id || "").trim().toUpperCase();
    if (!name || !course) return fail(400, "bad_request", "A certificate needs a name and a course.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(issued)) return fail(400, "bad_request", "issued_on must look like 2026-06-18.");
    if (status !== "valid" && status !== "revoked") return fail(400, "bad_request", "status is valid or revoked.");
    if (wanted && !/^[A-Z0-9-]{4,64}$/.test(wanted)) return fail(400, "bad_request", "That id shape is not allowed.");
    const db = await store(env);
    const id = wanted || newCertificateId(issued.slice(0, 4));
    try {
      await db.prepare("INSERT INTO certificates (id, name, course, issued_on, status, issuer, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(id, name, course, issued, status, issuer, now()).run();
    } catch {
      return fail(409, "exists", "A certificate with that id already exists.");
    }
    return json({ ok: true, id }, 201);
  }

  {
    const certMatch = path.match(/^\/v1\/certificates\/([^/]{4,64})$/);
    if (certMatch) {
      if (method === "DELETE") {
        const secret = String(env.CERT_ADMIN || "");
        if (!secret || String(request.headers.get("x-orca-cert-admin") || "") !== secret) {
          return fail(404, "not_found", "No certificate with that id.");
        }
        const db = await store(env);
        const gone = await db.prepare("DELETE FROM certificates WHERE id = ?").bind(certMatch[1].toUpperCase()).run();
        const n = gone && gone.meta && typeof gone.meta.changes === "number" ? gone.meta.changes : 1;
        return n > 0 ? json({ ok: true, deleted: certMatch[1].toUpperCase() }) : fail(404, "not_found", "No certificate with that id.");
      }
      if (method !== "GET") return fail(405, "method", "GET or DELETE.");
      const db = await store(env);
      const ip = request.headers.get("cf-connecting-ip") || "unknown";
      const n = await bumpRate(db, "cert:" + ip);
      if (n > CERT_PER_MINUTE) {
        return json({ ok: false, error: "rate_limited", detail: "Too many certificate checks. Wait a minute." }, 429, { "retry-after": 60 });
      }
      const id = certMatch[1].toUpperCase();
      if (!/^[A-Z0-9-]{4,64}$/.test(id)) return fail(404, "not_found", "No certificate with that id.");
      const row = await db.prepare("SELECT name, course, issued_on, status, issuer FROM certificates WHERE id = ?").bind(id).first();
      if (!row) return fail(404, "not_found", "No certificate with that id.");
      return json({
        ok: true,
        certificate: {
          name: row.name,
          course: row.course,
          issued_on: row.issued_on,
          status: row.status === "revoked" ? "revoked" : "valid",
          issuer: row.issuer || CERT_ISSUER,
        },
      });
    }
  }

  /* --- terms --- */
  if (path === "/v1/terms") {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    if (method === "GET") {
      const c = await consentRow(db, who.id);
      return json({ ok: true, terms_version: TERMS_VERSION, accepted: !!(c && c.terms_version === TERMS_VERSION),
                    accepted_at: c && c.terms_version === TERMS_VERSION ? c.accepted_at : null });
    }
    if (method === "POST") {
      const { body, error } = await readJson(request, 4096);
      if (error) return fail(400, error, "Send {accept:true}.");
      if (body.accept !== true) return fail(400, "not_accepted", "Send {accept:true} to record your agreement.");
      const at = now();
      await db.prepare("INSERT INTO consents (account_id, terms_version, accepted_at) VALUES (?, ?, ?) ON CONFLICT(account_id) DO UPDATE SET terms_version = ?, accepted_at = ?")
        .bind(who.id, TERMS_VERSION, at, TERMS_VERSION, at).run();
      return json({ ok: true, terms_version: TERMS_VERSION, accepted: true, accepted_at: at });
    }
    return fail(405, "method", "GET or POST.");
  }

  /* --- the code --- */
  if (path === "/v1/otp:send") {
    if (method !== "POST") return fail(405, "method", "POST only.");
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const gate = await requireGate(request, env, db, who);
    /* sending a code is allowed before the code itself, but not before the terms */
    if (gate.error && !(gate.error.status === 403)) return gate.error;
    if (!who.email) return fail(400, "no_email", "This account has no email address on file.");
    const { body: sentBody, error: sentErr } = await readJson(request, 8192);
    if (sentErr) return fail(400, sentErr, "Send {turnstile_token}.");
    const turnstile = String((sentBody && sentBody.turnstile_token) || "").slice(0, 4000);
    const sendPayload = { requestType: "PASSWORD_RESET", email: who.email };
    if (turnstile) sendPayload.turnstile_token = turnstile;
    const r = await accountsCall(env, "/v1/accounts:sendOobCode", sendPayload);
    if (!r.ok) {
      const code = r.data && r.data.error && (r.data.error.message || r.data.error);
      if (r.status === 429) return fail(429, "rate_limited", "A code was just sent. Wait a minute before asking for another.");
      if (code === "captcha" || code === "CAPTCHA_REQUIRED") {
        return fail(400, "captcha", "Finish the quick check, then send again.");
      }
      return fail(400, "code_not_sent", "We could not send the code right now. Try again in a moment.", { reason: String(code || r.status).slice(0, 60) });
    }
    const challenge = r.data && (r.data.challenge_id || (r.data.data && r.data.data.challenge_id)) || null;
    return json({ ok: true, challenge_id: challenge, sent_to: maskEmail(who.email), expires_in: 600 });
  }

  if (path === "/v1/otp:verify") {
    if (method !== "POST") return fail(405, "method", "POST only.");
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const consent = await consentRow(db, who.id);
    if (!consent || consent.terms_version !== TERMS_VERSION) {
      return fail(403, "terms_required", "Accept the API terms first.", { terms_version: TERMS_VERSION });
    }
    const { body, error } = await readJson(request, 4096);
    if (error) return fail(400, error, "Send {challenge_id, code}.");
    const challenge = String(body.challenge_id || "").slice(0, 200);
    const code = String(body.code || "").replace(/\D/g, "").slice(0, 6);
    if (!challenge || code.length !== 6) return fail(400, "bad_code", "Enter the six digits from the email.");
    const window = String(Math.floor(Date.now() / (OTP_WINDOW_MINUTES * 60000)));
    const tries = await db.prepare("INSERT INTO otp_attempts (account_id, window, n) VALUES (?, ?, 1) ON CONFLICT(account_id, window) DO UPDATE SET n = n + 1 RETURNING n")
      .bind(who.id, window).first();
    if (Number(tries.n) > OTP_TRIES) {
      return fail(429, "otp_locked", "Too many tries. Wait a few minutes and ask for a new code.");
    }
    const r = await accountsCall(env, "/v1/accounts:verifyOtp", { challenge_id: challenge, code, device_id: String(body.device_id || "orca-api").slice(0, 120) });
    if (!r.ok) return fail(400, "code_not_accepted", "That code was not accepted. Check the six digits and try again.");
    const enrolled = await db.prepare("SELECT confirmed_at FROM totp WHERE account_id = ?").bind(who.id).first();
    const twoFactor = !!(enrolled && enrolled.confirmed_at);
    const minted = await mintElevated(env, who.id, twoFactor ? "email" : "email");
    return json({ ok: true, elevated: minted.token, scope: "email", totp_enrolled: twoFactor, expires_in: minted.expires_in, expires_at: minted.expires_at });
  }

  /* --- two-factor: enrolment on first use, then the code that opens the keys --- */
  if (path === "/v1/totp" && method === "GET") {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const row = await db.prepare("SELECT confirmed_at FROM totp WHERE account_id = ?").bind(who.id).first();
    const left = await db.prepare("SELECT COUNT(*) AS n FROM recovery_codes WHERE account_id = ? AND used_at IS NULL").bind(who.id).first();
    return json({ ok: true, enrolled: !!(row && row.confirmed_at), recovery_codes_left: Number(left && left.n || 0) });
  }

  if (path === "/v1/totp:start" && method === "POST") {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const consent = await consentRow(db, who.id);
    if (!consent || consent.terms_version !== TERMS_VERSION) {
      return fail(403, "terms_required", "Accept the API terms first.", { terms_version: TERMS_VERSION });
    }
    const scope = await elevatedScope(env, who.id, request.headers.get("x-orca-elevated"));
    if (!scope) return fail(403, "otp_required", "Confirm the code we emailed you first.", { expires_in: ELEVATED_SECONDS });
    const row = await db.prepare("SELECT confirmed_at FROM totp WHERE account_id = ?").bind(who.id).first();
    if (row && row.confirmed_at) return fail(409, "already_enrolled", "Two-factor is already on for this account.");
    const secret = newTotpSecret();
    const sealed = await sealSecret(env, secret);
    await db.prepare(
      "INSERT INTO totp (account_id, secret, confirmed_at, last_counter, created_at) VALUES (?, ?, NULL, 0, ?) ON CONFLICT(account_id) DO UPDATE SET secret = ?, confirmed_at = NULL, last_counter = 0, created_at = ?"
    ).bind(who.id, sealed, now(), sealed, now()).run();
    const label = encodeURIComponent(`${TOTP_ISSUER}:${who.email || who.id}`);
    const uri = `otpauth://totp/${label}?secret=${secret}&issuer=${TOTP_ISSUER}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP}`;
    return json({ ok: true, secret, otpauth_uri: uri, digits: TOTP_DIGITS, period: TOTP_STEP, algorithm: "SHA1" });
  }

  if (path === "/v1/totp:confirm" && method === "POST") {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const scope = await elevatedScope(env, who.id, request.headers.get("x-orca-elevated"));
    if (!scope) return fail(403, "otp_required", "Confirm the code we emailed you first.", { expires_in: ELEVATED_SECONDS });
    const { body, error } = await readJson(request, 4096);
    if (error) return fail(400, error, "Send {code}.");
    const row = await db.prepare("SELECT secret, confirmed_at, last_counter FROM totp WHERE account_id = ?").bind(who.id).first();
    if (!row) return fail(400, "not_started", "Start two-factor first.");
    if (row.confirmed_at) return fail(409, "already_enrolled", "Two-factor is already on for this account.");
    const tries = await bumpTries(db, who.id, "totp");
    if (tries > OTP_TRIES) return fail(429, "otp_locked", "Too many tries. Wait a few minutes and try again.");
    const secret = await openSecret(env, row.secret);
    const counter = await totpCounter(secret, body.code, row.last_counter);
    if (counter === null) return fail(400, "code_not_accepted", "That code was not accepted. Check the six digits and try again.");
    await db.prepare("UPDATE totp SET confirmed_at = ?, last_counter = ? WHERE account_id = ?").bind(now(), counter, who.id).run();
    await clearTries(db, who.id, "totp");
    const codes = [];
    for (let i = 0; i < RECOVERY_COUNT; i++) {
      const code = newRecoveryCode();
      codes.push(code);
      await db.prepare("INSERT INTO recovery_codes (account_id, hash, used_at) VALUES (?, ?, NULL)").bind(who.id, await sha256hex(code)).run();
    }
    const minted = await mintElevated(env, who.id, "full");
    return json({ ok: true, recovery_codes: codes, elevated: minted.token, expires_in: minted.expires_in, expires_at: minted.expires_at });
  }

  if (path === "/v1/totp:verify" && method === "POST") {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const consent = await consentRow(db, who.id);
    if (!consent || consent.terms_version !== TERMS_VERSION) {
      return fail(403, "terms_required", "Accept the API terms first.", { terms_version: TERMS_VERSION });
    }
    const row = await db.prepare("SELECT secret, confirmed_at, last_counter FROM totp WHERE account_id = ?").bind(who.id).first();
    if (!row || !row.confirmed_at) {
      return fail(403, "totp_not_set_up", "Two-factor is not set up yet.", { enrolled: false });
    }
    const { body, error } = await readJson(request, 4096);
    if (error) return fail(400, error, "Send {code} or {recovery_code}.");
    const tries = await bumpTries(db, who.id, "totp");
    if (tries > OTP_TRIES) return fail(429, "otp_locked", "Too many tries. Wait a few minutes and try again.");

    const recovery = String(body.recovery_code || "").trim().toUpperCase();
    if (recovery) {
      const hash = await sha256hex(recovery);
      const hit = await db.prepare("SELECT hash FROM recovery_codes WHERE account_id = ? AND hash = ? AND used_at IS NULL").bind(who.id, hash).first();
      if (!hit) return fail(400, "code_not_accepted", "That recovery code was not accepted.");
      await db.prepare("UPDATE recovery_codes SET used_at = ? WHERE account_id = ? AND hash = ?").bind(now(), who.id, hash).run();
      await clearTries(db, who.id, "totp");
      const left = await db.prepare("SELECT COUNT(*) AS n FROM recovery_codes WHERE account_id = ? AND used_at IS NULL").bind(who.id).first();
      const minted = await mintElevated(env, who.id, "full");
      return json({ ok: true, elevated: minted.token, scope: "full", recovery_codes_left: Number(left && left.n || 0), expires_in: minted.expires_in, expires_at: minted.expires_at });
    }

    const secret = await openSecret(env, row.secret);
    const counter = await totpCounter(secret, body.code, row.last_counter);
    if (counter === null) return fail(400, "code_not_accepted", "That code was not accepted. Check the six digits and try again.");
    await db.prepare("UPDATE totp SET last_counter = ? WHERE account_id = ?").bind(counter, who.id).run();
    await clearTries(db, who.id, "totp");
    const minted = await mintElevated(env, who.id, "full");
    return json({ ok: true, elevated: minted.token, scope: "full", expires_in: minted.expires_in, expires_at: minted.expires_at });
  }

  /* --- signed-in student: projects and keys --- */
  if (path === "/v1/projects" || path.startsWith("/v1/projects/")) {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const gate = await requireGate(request, env, db, who);
    if (gate.error) return gate.error;
    await refreshPlan(env, db, who, sess.idToken);
    const ctx = { db, L: limitsFor(who.plan, env) };
    if (method === "GET" && path === "/v1/projects") return listProjects(ctx, who);
    if (method === "POST" && path === "/v1/projects") {
      const { body, error } = await readJson(request);
      if (error) return fail(400, error, "Send a JSON body with a name.");
      return createProject(ctx, who, body);
    }
    if (method === "DELETE" && path.startsWith("/v1/projects/")) return deleteProject(ctx, who, path.slice("/v1/projects/".length));
  }

  if (path === "/v1/keys" || path.startsWith("/v1/keys/")) {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const gate = await requireGate(request, env, db, who);
    if (gate.error) return gate.error;
    await refreshPlan(env, db, who, sess.idToken);
    const ctx = { db, L: limitsFor(who.plan, env) };
    if (method === "GET" && path === "/v1/keys") return listKeys(ctx, who, url);
    if (method === "POST" && path === "/v1/keys") {
      const { body, error } = await readJson(request);
      if (error) return fail(400, error, "Send a JSON body with project and name.");
      return createKeyRoute(ctx, who, body);
    }
    if (method === "DELETE" && path.startsWith("/v1/keys/")) return revokeKey(ctx, who, path.slice("/v1/keys/".length));
  }

  /* --- the console: a signed-in student looking at their own data --- */
  if (path === "/v1/console/projects" || path.startsWith("/v1/console/")) {
    const sess = await accountFromSession(request, env);
    if (sess.error) return sess.error;
    const db = await store(env);
    const who = await ensureAccount(db, sess.who);
    const gate = await requireGate(request, env, db, who);
    if (gate.error) return gate.error;
    await refreshPlan(env, db, who, sess.idToken);
    const Lc = limitsFor(who.plan, env);

    if (path === "/v1/console/projects" && method === "GET") {
      const rows = await db.prepare("SELECT id, name, storage_bytes, created_at FROM projects WHERE account_id = ? ORDER BY created_at").bind(who.id).all();
      const out = [];
      for (const pr of rows.results || []) {
        const tables = await db.prepare("SELECT tbl AS name, COUNT(*) AS rows FROM data_rows WHERE project_id = ? GROUP BY tbl ORDER BY tbl").bind(pr.id).all();
        out.push({ id: pr.id, name: pr.name, storage_bytes: pr.storage_bytes, created_at: pr.created_at, tables: tables.results || [] });
      }
      const used = await storageUsed(db, who.id);
      return json({ ok: true, projects: out, storage: { used, limit: Lc.storage_bytes_per_account } });
    }

    const ownProject = async (projectId) => {
      const pr = await db.prepare("SELECT id, name FROM projects WHERE id = ? AND account_id = ?").bind(String(projectId || ""), who.id).first();
      return pr || null;
    };

    if (path === "/v1/console/rows" && method === "GET") {
      const pr = await ownProject(url.searchParams.get("project"));
      if (!pr) return fail(404, "not_found", "No project with that id.");
      const tbl = String(url.searchParams.get("table") || "");
      if (!tableNameOk(tbl)) return fail(400, "bad_table", "Pick a table.");
      const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") || 50)));
      const offset = Math.max(0, Number(url.searchParams.get("offset") || 0));
      const rows = await db.prepare("SELECT id, data, created_at, updated_at FROM data_rows WHERE project_id = ? AND tbl = ? ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(pr.id, tbl, limit, offset).all();
      const count = await db.prepare("SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ? AND tbl = ?").bind(pr.id, tbl).first();
      return json({
        ok: true, project: pr, table: tbl, total: Number(count && count.n || 0), limit, offset,
        rows: (rows.results || []).map((r) => ({ ...JSON.parse(r.data), _id: r.id, _created: r.created_at, _updated: r.updated_at })),
      });
    }

    if (path === "/v1/console/files" && method === "GET") {
      const pr = await ownProject(url.searchParams.get("project"));
      if (!pr) return fail(404, "not_found", "No project with that id.");
      const files = await db.prepare("SELECT id, name, mime, bytes, created_at FROM files WHERE project_id = ? ORDER BY created_at DESC LIMIT 200").bind(pr.id).all();
      return json({ ok: true, files: files.results || [], limit_bytes: FILE_MAX_BYTES });
    }

    if (path === "/v1/console/files" && method === "POST") {
      const { body, error } = await readJson(request, FILE_MAX_BYTES * 2 + 16384);
      if (error) return fail(400, error, "Send {project, name, mime, data}.");
      const pr = await ownProject(body.project);
      if (!pr) return fail(404, "not_found", "No project with that id.");
      const fakeKey = { id: "console", project_id: pr.id, account_id: who.id, name: "console" };
      const writes = await counter(db, `w:${pr.id}`);
      return uploadFile({ db, L: Lc }, fakeKey, body, Lc, writes);
    }

    {
      const fMatch = /^\/v1\/console\/files\/([A-Za-z0-9_-]{4,64})(\:link)?$/.exec(path);
      if (fMatch) {
        const file = await db.prepare("SELECT f.id, f.project_id, f.name, f.mime, f.bytes, p.account_id FROM files f JOIN projects p ON p.id = f.project_id WHERE f.id = ? AND p.account_id = ?").bind(fMatch[1], who.id).first();
        if (!file) return fail(404, "not_found", "No image with that id.");
        if (fMatch[2] === ":link" && method === "POST") {
          const exp = Math.floor(Date.now() / 1000) + FILE_LINK_SECONDS;
          const sig = await fileLinkSig(env, file.id, file.project_id, exp);
          const base = new URL(request.url).origin;
          return json({ ok: true, url: `${base}/v1/files/${file.id}/raw?exp=${exp}&sig=${sig}`, expires_at: exp * 1000 });
        }
        if (method === "DELETE") {
          await db.prepare("DELETE FROM file_chunks WHERE file_id = ?").bind(file.id).run();
          await db.prepare("DELETE FROM files WHERE id = ?").bind(file.id).run();
          await db.prepare("UPDATE projects SET storage_bytes = storage_bytes - ? WHERE id = ?").bind(Number(file.bytes), file.project_id).run();
          return json({ ok: true, deleted: true });
        }
      }
    }
  }

  /* --- images served to <img>: signed, short-lived, no key in the URL --- */
  {
    const rawMatch = /^\/v1\/files\/([A-Za-z0-9_-]{4,64})\/raw$/.exec(path);
    if (rawMatch && method === "GET") {
      const db = await store(env);
      const id = rawMatch[1];
      const exp = Number(url.searchParams.get("exp") || 0);
      const sig = String(url.searchParams.get("sig") || "");
      if (!exp || exp * 1000 < Date.now() || !sig) return new Response("Link expired", { status: 403 });
      const file = await db.prepare("SELECT id, project_id, name, mime, bytes, chunks FROM files WHERE id = ?").bind(id).first();
      if (!file) return new Response("Not found", { status: 404 });
      const want = await fileLinkSig(env, file.id, file.project_id, exp);
      if (want !== sig) return new Response("Bad link", { status: 403 });
      const parts = [];
      for (let n = 0; n < Number(file.chunks); n++) {
        const row = await db.prepare("SELECT data FROM file_chunks WHERE file_id = ? AND n = ?").bind(file.id, n).first();
        if (row) parts.push(row.data);
      }
      const bytes = fromBase64(parts.join(""));
      return new Response(bytes, {
        status: 200,
        headers: {
          "content-type": file.mime,
          "content-length": String(bytes.length),
          "cache-control": "private, max-age=600",
          "content-disposition": `inline; filename="${String(file.name).replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 60)}"`,
          "x-content-type-options": "nosniff",
        },
      });
    }
  }

  /* --- everything below needs a key --- */
  const keyed = await keyFromRequest(request, env);
  if (keyed.error) return keyed.error;
  const { key, db } = keyed;
  const L = limitsFor(key.account_plan, env);
  const ctx = { db, L };

  const minuteCount = await bumpRate(db, key.id);
  if (minuteCount > L.per_minute) {
    return fail(429, "rate_limited", `Slow down: ${L.per_minute} requests a minute.`, { limit: { per_minute: L.per_minute } });
  }
  db.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").bind(now(), key.id).run().catch(() => {});

  const reads = await counter(db, `r:${key.project_id}`);
  const writes = await counter(db, `w:${key.project_id}`);
  const storage = await storageUsed(db, key.account_id);
  const headers = { ...usageHeaders(reads, writes, storage, L), ...rateHeaders(minuteCount, L) };

  const counted = (res, kind) => {
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(headers)) h.set(k, String(v));
    return new Response(res.body, { status: res.status, headers: h });
  };

  if (method === "GET" && path === "/v1/me") {
    return counted(json({
      ok: true,
      project: { id: key.project_id, name: key.project_name },
      key: { id: key.id, name: key.name, prefix: key.prefix },
      plan: L.plan,
      tier: L.tier,
      paid_pending: !!L.paid_pending,
      limits: {
        per_minute: L.per_minute,
        reads_per_day: L.reads_per_day,
        writes_per_day: L.writes_per_day,
        row_bytes: L.row_bytes,
        rows_per_table: L.rows_per_table,
        tables_per_project: L.tables_per_project,
        storage_bytes_per_account: L.storage_bytes_per_account,
      },
    }));
  }

  if (method === "GET" && path === "/v1/usage") {
    const tables = await tableCount(db, key.project_id);
    const rows = await db.prepare("SELECT COUNT(*) AS n FROM data_rows WHERE project_id = ?").bind(key.project_id).first();
    return counted(json({
      ok: true,
      day: dayKey(),
      reads_today: reads,
      writes_today: writes,
      reads_limit: L.reads_per_day,
      writes_limit: L.writes_per_day,
      storage_used_bytes: storage,
      storage_limit_bytes: L.storage_bytes_per_account,
      plan: L.plan,
      tier: L.tier,
      tables,
      rows: Number(rows.n),
    }));
  }

  /* rows */
  if (method === "POST" && path === "/v1/rows") {
    if (writes >= L.writes_per_day) {
      return counted(fail(429, "quota_reached", `Writes are used up for today (${L.writes_per_day}). It starts again at midnight UTC.`, { limit: { writes_per_day: L.writes_per_day } }));
    }
    const { body, error } = await readJson(request);
    if (error) return counted(fail(400, error, "Send a JSON body: {\"table\": \"notes\", \"row\": {...}}."));
    const res = await insertRow(ctx, key, body);
    if (res.status === 201) await bumpCounter(db, `w:${key.project_id}`);
    return counted(res);
  }

  const rowsMatch = /^\/v1\/rows\/([a-z][a-z0-9_]{0,39})(:where|:count)?$/.exec(path);
  if (rowsMatch) {
    const tbl = rowsMatch[1];
    const verb = rowsMatch[2] || "";
    if (method === "GET" && verb === ":count") {
      const info = await tableInfo(db, key.project_id, tbl);
      await bumpCounter(db, `r:${key.project_id}`);
      return counted(json({ ok: true, table: tbl, count: info.rows }));
    }
    if (method === "GET" && !verb) {
      if (reads >= L.reads_per_day) {
        return counted(fail(429, "quota_reached", `Reads are used up for today (${L.reads_per_day}). It starts again at midnight UTC.`, { limit: { reads_per_day: L.reads_per_day } }));
      }
      const res = await listRows(ctx, key, tbl, url, null);
      await bumpCounter(db, `r:${key.project_id}`);
      return counted(res);
    }
    if (method === "POST" && verb === ":where") {
      if (reads >= L.reads_per_day) {
        return counted(fail(429, "quota_reached", `Reads are used up for today (${L.reads_per_day}).`, { limit: { reads_per_day: L.reads_per_day } }));
      }
      const { body, error } = await readJson(request);
      if (error) return counted(fail(400, error, "Send a JSON body: {\"match\": {\"field\": value}}."));
      const res = await listRows(ctx, key, tbl, url, body.match || body);
      await bumpCounter(db, `r:${key.project_id}`);
      return counted(res);
    }
  }

  /* images, with a key */
  if (path === "/v1/files" && method === "POST") {
    const { body: fileBody, error: fileError } = await readJson(request, FILE_MAX_BYTES * 2 + 16384);
    if (fileError) return counted(fail(400, fileError, "Send {name, mime, data} with the image as base64."));
    return counted(await uploadFile(ctx, key, fileBody, L, writes));
  }
  if (path === "/v1/files" && method === "GET") {
    const rows = await db.prepare("SELECT id, name, mime, bytes, created_at FROM files WHERE project_id = ? ORDER BY created_at DESC LIMIT 200").bind(key.project_id).all();
    return counted(json({ ok: true, files: rows.results || [], limit_bytes: FILE_MAX_BYTES }));
  }
  {
    const fMatch = /^\/v1\/files\/([A-Za-z0-9_-]{4,64})(\:link)?$/.exec(path);
    if (fMatch) {
      const id = fMatch[1];
      const file = await db.prepare("SELECT id, project_id, name, mime, bytes, created_at FROM files WHERE id = ? AND project_id = ?").bind(id, key.project_id).first();
      if (!file) return counted(fail(404, "not_found", "No image with that id."));
      if (fMatch[2] === ":link" && method === "POST") {
        const exp = Math.floor(Date.now() / 1000) + FILE_LINK_SECONDS;
        const sig = await fileLinkSig(env, file.id, file.project_id, exp);
        const base = new URL(request.url).origin;
        return counted(json({ ok: true, url: `${base}/v1/files/${file.id}/raw?exp=${exp}&sig=${sig}`, expires_at: exp * 1000 }));
      }
      if (method === "GET") return counted(json({ ok: true, file }));
      if (method === "DELETE") {
        await db.prepare("DELETE FROM file_chunks WHERE file_id = ?").bind(file.id).run();
        await db.prepare("DELETE FROM files WHERE id = ? AND project_id = ?").bind(file.id, key.project_id).run();
        await db.prepare("UPDATE projects SET storage_bytes = storage_bytes - ? WHERE id = ?").bind(Number(file.bytes), key.project_id).run();
        return counted(json({ ok: true, deleted: true }));
      }
    }
  }

  const rowPath = /^\/v1\/rows\/([a-z][a-z0-9_]{0,39})\/([A-Za-z0-9_\-]{1,64})$/.exec(path);
  if (rowPath) {
    const [, tbl, id] = rowPath;
    if (method === "GET") {
      if (reads >= L.reads_per_day) {
        return counted(fail(429, "quota_reached", `Reads are used up for today (${L.reads_per_day}).`, { limit: { reads_per_day: L.reads_per_day } }));
      }
      const res = await getRow(ctx, key, tbl, id);
      await bumpCounter(db, `r:${key.project_id}`);
      return counted(res);
    }
    if (method === "PATCH" || method === "PUT") {
      if (writes >= L.writes_per_day) {
        return counted(fail(429, "quota_reached", `Writes are used up for today (${L.writes_per_day}).`, { limit: { writes_per_day: L.writes_per_day } }));
      }
      const { body, error } = await readJson(request);
      if (error) return counted(fail(400, error, "Send a JSON body: {\"patch\": {...}}."));
      const res = await updateRow(ctx, key, tbl, id, body.patch || body);
      if (res.status === 200) await bumpCounter(db, `w:${key.project_id}`);
      return counted(res);
    }
    if (method === "DELETE") {
      if (writes >= L.writes_per_day) {
        return counted(fail(429, "quota_reached", `Writes are used up for today (${L.writes_per_day}).`, { limit: { writes_per_day: L.writes_per_day } }));
      }
      const res = await deleteRow(ctx, key, tbl, id);
      await bumpCounter(db, `w:${key.project_id}`);
      return counted(res);
    }
  }

  return fail(404, "not_found", "No such endpoint. See https://orca.tabshark.cv/en/docs/api/reference/ for the list.");
}
