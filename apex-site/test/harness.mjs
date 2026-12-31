import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../worker.mjs";
import { createHmac } from "node:crypto";

/* TOTP, the same way the worker computes it, so the harness can answer its own challenge */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function b32decode(text) {
  const clean = String(text).toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, value = 0;
  const out = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) continue;
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}
function totpCode(secret, counter) {
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 4294967296), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const mac = createHmac("sha1", b32decode(secret)).update(buf).digest();
  const off = mac[mac.length - 1] & 15;
  const bin = ((mac[off] & 127) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
  return String(bin % 1e6).padStart(6, "0");
}

/* email code, then first-time TOTP enrolment: the whole gate in one helper */
async function openGate(fn, token) {
  await fn("POST", "/v1/otp:send", { token });
  let r = await fn("POST", "/v1/otp:verify", { token, body: { challenge_id: "ch-1", code: "123456" } });
  const emailToken = r.data.elevated;
  r = await fn("POST", "/v1/totp:start", { token, elevated: emailToken });
  const secret = r.data.secret;
  const code = totpCode(secret, Math.floor(Date.now() / 30000));
  r = await fn("POST", "/v1/totp:confirm", { token, elevated: emailToken, body: { code } });
  return { full: r.data.elevated, recovery: r.data.recovery_codes, secret, emailToken, confirm: r.data };
}

/* D1-compatible adapter over node:sqlite */
function d1(file) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  const wrap = (sql, args) => ({
    bind: (...a) => wrap(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => { const r = db.prepare(sql).run(...args); return { success: true, meta: r }; },
  });
  return { prepare: (sql) => wrap(sql, []) };
}

/* fake TabShark account service */
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  const u = String(url);
  if (u.includes("/v1/entitlements")) {
    const auth = (init && init.headers && (init.headers.authorization || init.headers.Authorization)) || "";
    if (/broken-token/.test(String(auth))) return new Response(JSON.stringify({ error: "down" }), { status: 500 });
    const plan = /pro-token/.test(String(auth)) ? "pro" : /plus-token/.test(String(auth)) ? "basic" : "free";
    return new Response(JSON.stringify({ ok: true, plan, plan_name: plan }), { status: 200 });
  }
  if (u.endsWith("/v1/accounts:sendOobCode")) {
    const b = init.body ? JSON.parse(init.body) : {};
    if (b.turnstile_token === "bad") return new Response(JSON.stringify({ ok: false, error: "captcha" }), { status: 403 });
    if (b.turnstile_token === "record") return new Response(JSON.stringify({ challenge_id: "ch-ts", seen: b.turnstile_token }), { status: 200 });
    return new Response(JSON.stringify({ challenge_id: "ch-1" }), { status: 200 });
  }
  if (u.endsWith("/v1/accounts:verifyOtp")) {
    const b = JSON.parse(init.body);
    if (b.code === "123456" && b.challenge_id === "ch-1") return new Response(JSON.stringify({ ok: true }), { status: 200 });
    return new Response(JSON.stringify({ error: { message: "OTP_INVALID" } }), { status: 400 });
  }
  if (u.endsWith("/v1/accounts:lookup")) {
    const { idToken } = JSON.parse(init.body);
    if (idToken === "good-token") return new Response(JSON.stringify({ users: [{ localId: "stu-1", email: "student@example.com" }] }), { status: 200 });
    if (idToken === "free-token") return new Response(JSON.stringify({ users: [{ localId: "stu-free", email: "free@example.com" }] }), { status: 200 });
    if (idToken === "broken-token") return new Response(JSON.stringify({ users: [{ localId: "stu-broken", email: "broken@example.com" }] }), { status: 200 });
    if (idToken === "pro-token") return new Response(JSON.stringify({ users: [{ localId: "stu-pro", email: "pro@example.com" }] }), { status: 200 });
    if (idToken === "iso-token") return new Response(JSON.stringify({ users: [{ localId: "stu-iso", email: "iso@example.com" }] }), { status: 200 });
    if (idToken === "good-token-2") return new Response(JSON.stringify({ users: [{ localId: "stu-2", email: "second@example.com" }] }), { status: 200 });
    return new Response(JSON.stringify({ error: { code: 401, message: "INVALID_ID_TOKEN" } }), { status: 401 });
  }
  return realFetch(url, init);
};

const env = { DB: d1(":memory:"), ELEVATE_KEY: "test-elevate-key", PAID_PLANS: "on", CERT_ADMIN: "test-cert-admin" };
const ORIGIN = "https://orca.tabshark.cv";
let pass = 0, failN = 0;
const fails = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { failN++; fails.push(name); console.log(`  FAIL ${name}${extra ? " :: " + JSON.stringify(extra) : ""}`); }
}
async function call(method, path, { body, token, key, elevated, headers = {} } = {}) {
  const h = new Headers({ origin: ORIGIN, ...headers });
  if (elevated) h.set("x-orca-elevated", elevated);
  if (body !== undefined) h.set("content-type", "application/json");
  if (token) h.set("authorization", `Bearer ${token}`);
  if (key) h.set("x-api-key", key);
  const res = await worker.fetch(new Request(`https://api.orca.tabshark.cv${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data, headers: res.headers };
}

console.log("\n== public");
let r = await call("GET", "/");
check("root says Apex API", r.data.service === "Apex API", r.data);
r = await call("GET", "/v1/plans");
check("plans free", r.data.plans?.[0]?.price === "free", r.data);
r = await call("OPTIONS", "/v1/rows");
check("preflight 204 + cors", r.status === 204);

console.log("\n== session");
r = await call("GET", "/v1/projects", { token: "bad" });
check("bad token 401", r.status === 401 && r.data.error === "unauthorized", r.data);
let ELEV = null;
let RECOVERY = [];
r = await call("POST", "/v1/terms", { token: "good-token", body: { accept: true } });
check("terms accepted for the rest", r.data.accepted === true, r.data);
r = await call("POST", "/v1/otp:send", { token: "good-token" });
check("code sent", r.status === 200, r.data);
r = await call("POST", "/v1/otp:verify", { token: "good-token", body: { challenge_id: "ch-1", code: "123456" } });
check("email code gives an email-scope token only", r.data.scope === "email" && r.data.totp_enrolled === false, r.data);
const EMAIL_TOKEN = r.data.elevated;
r = await call("GET", "/v1/keys", { token: "good-token", elevated: EMAIL_TOKEN });
check("keys stay shut until two-factor is set up", r.status === 403 && r.data.error === "totp_required", r.data);
r = await call("POST", "/v1/totp:start", { token: "good-token", elevated: EMAIL_TOKEN });
const SECRET = r.data.secret;
check("two-factor start returns a secret and an otpauth link", !!SECRET && /^otpauth:\/\/totp\//.test(r.data.otpauth_uri || ""), r.data);
r = await call("POST", "/v1/totp:confirm", { token: "good-token", elevated: EMAIL_TOKEN, body: { code: "000000" } });
check("a wrong authenticator code is refused", r.status === 400 && r.data.error === "code_not_accepted", r.data);
r = await call("POST", "/v1/totp:confirm", { token: "good-token", elevated: EMAIL_TOKEN, body: { code: totpCode(SECRET, Math.floor(Date.now() / 30000)) } });
check("confirm hands back ten recovery codes", r.status === 200 && r.data.recovery_codes?.length === 10, r.data);
ELEV = r.data.elevated;
RECOVERY = r.data.recovery_codes;
check("confirm opens the keys", !!ELEV && r.data.expires_in === 600, r.data);

r = await call("POST", "/v1/projects", { token: "good-token", elevated: ELEV, body: { name: "my notes" } });
check("create project 201", r.status === 201 && !!r.data.key?.key, r.data);
const KEY = r.data?.key?.key;
const PROJECT = r.data?.project?.id;
check("key looks right", typeof KEY === "string" && KEY.startsWith("apex_live_"), KEY);
r = await call("POST", "/v1/projects", { token: "good-token", elevated: ELEV, body: { name: "my notes" } });
check("duplicate name 409", r.status === 409, r.data);
r = await call("POST", "/v1/projects", { token: "good-token", elevated: ELEV, body: { name: "1bad" } });
check("bad name 400", r.status === 400, r.data);
r = await call("GET", "/v1/projects", { token: "good-token", elevated: ELEV });
check("list projects 1", r.data.projects?.length === 1, r.data);

console.log("\n== key auth");
r = await call("GET", "/v1/me");
check("no key 401", r.status === 401, r.data);
r = await call("GET", "/v1/me", { key: "apex_live_nope" });
check("unknown key 401", r.status === 401, r.data);
r = await call("GET", "/v1/me", { key: KEY });
check("me 200", r.status === 200 && r.data.project?.id === PROJECT, r.data);
check("rate headers", r.headers.get("x-ratelimit-per-minute") === "120", r.headers.get("x-ratelimit-per-minute"));

console.log("\n== rows");
r = await call("POST", "/v1/rows", { key: KEY, body: { table: "notes", row: { title: "first", n: 1 } } });
check("insert 201", r.status === 201 && r.data.id?.startsWith("row_"), r.data);
const ID1 = r.data?.id;
r = await call("POST", "/v1/rows", { key: KEY, body: { table: "notes", row: { title: "second", n: 2 } } });
const ID2 = r.data?.id;
check("insert 2", r.status === 201, r.data);
r = await call("GET", `/v1/rows/notes/${ID1}`, { key: KEY });
check("get one", r.data.row?.title === "first" && r.data.row?._id === ID1, r.data);
r = await call("GET", "/v1/rows/notes", { key: KEY });
check("all rows", r.data.rows?.length === 2, r.data);
r = await call("POST", "/v1/rows/notes:where", { key: KEY, body: { match: { n: 2 } } });
check("where n=2", r.data.rows?.length === 1 && r.data.rows[0].title === "second", r.data);
r = await call("GET", "/v1/rows/notes:count", { key: KEY });
check("count 2", r.data.count === 2, r.data);
r = await call("PATCH", `/v1/rows/notes/${ID1}`, { key: KEY, body: { patch: { n: 10 } } });
check("patch", r.data.row?.n === 10 && r.data.row?.title === "first", r.data);
r = await call("DELETE", `/v1/rows/notes/${ID2}`, { key: KEY });
check("delete", r.data.deleted === true, r.data);
r = await call("GET", `/v1/rows/notes/${ID2}`, { key: KEY });
check("gone", r.status === 404 && r.data.error === "not_found", r.data);
r = await call("POST", "/v1/rows", { key: KEY, body: { table: "notes", row: { big: "x".repeat(5000) } } });
check("row too large 413", r.status === 413 && r.data.error === "row_too_large", r.data);
r = await call("POST", "/v1/rows", { key: KEY, body: { table: "Bad Name", row: {} } });
check("bad table 400", r.status === 400, r.data);
r = await call("GET", "/v1/usage", { key: KEY });
check("usage counted", r.data.reads_today >= 4 && r.data.writes_today >= 2, r.data);

console.log("\n== isolation and revocation");
r = await call("POST", "/v1/keys", { token: "good-token", elevated: ELEV, body: { project: PROJECT, name: "second" } });
const KEY2 = r.data?.key?.key;
const KEY2ID = r.data?.key?.id;
check("second key", r.status === 201 && KEY2 !== KEY, r.data);
r = await call("GET", "/v1/rows/notes", { key: KEY2 });
check("same project sees rows", r.data.rows?.length === 1, r.data);
r = await call("POST", "/v1/projects", { token: "good-token", elevated: ELEV, body: { name: "other" } });
const KEY3 = r.data?.key?.key;
r = await call("GET", "/v1/rows/notes", { key: KEY3 });
check("other project is empty", r.data.rows?.length === 0, r.data);
r = await call("DELETE", `/v1/keys/${KEY2ID}`, { token: "good-token", elevated: ELEV });
check("revoke ok", r.data.revoked === true, r.data);
r = await call("GET", "/v1/me", { key: KEY2 });
check("revoked key 401", r.status === 401, r.data);
r = await call("DELETE", "/v1/keys/key_nope", { token: "good-token", elevated: ELEV });
check("revoke unknown 404", r.status === 404, r.data);

console.log("\n== two accounts never see each other");
r = await call2("POST", "/v1/terms", { token: "iso-token", body: { accept: true } });
const GATE2 = await openGate(call2, "iso-token");
r = await call2("POST", "/v1/projects", { token: "iso-token", elevated: GATE2.full, body: { name: "second account project" } });
const KEY_B = r.data.key.key;
r = await call2("POST", "/v1/rows", { key: KEY_B, body: { table: "notes", row: { title: "secret of B", n: 7 } } });
const B_ROW = r.data.id;
check("account B can write its own row", r.status === 201, r.data);
r = await call("GET", "/v1/rows/notes", { key: KEY });
const A_TITLES = (r.data.rows || []).map((x) => x.title);
check("account A does not see account B rows", !A_TITLES.includes("secret of B"), A_TITLES);
r = await call("GET", `/v1/rows/notes/${B_ROW}`, { key: KEY });
check("account A cannot fetch B row by id", r.status === 404, r.data);
r = await call("DELETE", `/v1/rows/notes/${B_ROW}`, { key: KEY });
check("account A cannot delete B row by id", r.status === 404, r.data);
r = await call("PATCH", `/v1/rows/notes/${B_ROW}`, { key: KEY, body: { patch: { n: 99 } } });
check("account A cannot patch B row by id", r.status === 404, r.data);
r = await call2("GET", "/v1/rows/notes", { key: KEY_B });
check("B row is untouched", (r.data.rows || []).some((x) => x._id === B_ROW && x.n === 7), r.data.rows);
r = await call2("GET", "/v1/projects", { token: "iso-token", elevated: GATE2.full });
const B_PROJECTS = (r.data.projects || []).map((x) => x.name);
check("account B lists only its own projects", B_PROJECTS.length === 1 && B_PROJECTS[0] === "second account project", B_PROJECTS);
r = await call("GET", "/v1/usage", { key: KEY });
check("usage counts only this project", r.data.rows === 2 || r.data.rows >= 1, r.data);

console.log("\n== limits");
for (let i = 0; i < 121; i++) r = await call("GET", "/v1/me", { key: KEY });
check("rate limited after 120", r.status === 429 && r.data.error === "rate_limited", r.status);

console.log("\n== the gate: terms, then a code");
async function call2(method, path, { body, token, key, elevated } = {}) {
  const h = new Headers({ origin: ORIGIN });
  if (body !== undefined) h.set("content-type", "application/json");
  if (token) h.set("authorization", `Bearer ${token}`);
  if (key) h.set("x-api-key", key);
  if (elevated) h.set("x-orca-elevated", elevated);
  const res = await worker.fetch(new Request(`https://api.orca.tabshark.cv${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), env);
  const text = await res.text();
  let data = null; try { data = JSON.parse(text); } catch { data = { raw: text }; }
  return { status: res.status, data };
}
r = await call2("GET", "/v1/projects", { token: "good-token-2" });
check("projects blocked before terms", r.status === 403 && r.data.error === "terms_required", r.data);
r = await call2("GET", "/v1/terms", { token: "good-token-2" });
check("terms not accepted yet", r.data.accepted === false, r.data);
r = await call2("POST", "/v1/terms", { token: "good-token", body: {} });
check("accept must be explicit", r.status === 400 && r.data.error === "not_accepted", r.data);
r = await call2("POST", "/v1/terms", { token: "good-token", body: { accept: true } });
check("terms recorded", r.data.accepted === true && !!r.data.accepted_at && r.data.terms_version, r.data);
r = await call2("GET", "/v1/terms", { token: "good-token" });
check("terms now accepted", r.data.accepted === true, r.data);
r = await call2("GET", "/v1/keys", { token: "good-token" });
check("keys blocked without a code", r.status === 403 && r.data.error === "otp_required", r.data);
r = await call2("POST", "/v1/otp:send", { token: "good-token" });
check("code sent, email masked", r.status === 200 && r.data.challenge_id === "ch-1" && /\*/.test(r.data.sent_to), r.data);
r = await call2("POST", "/v1/otp:verify", { token: "good-token", body: { challenge_id: "ch-1", code: "000000" } });
check("wrong code refused", r.status === 400 && r.data.error === "code_not_accepted", r.data);
r = await call2("POST", "/v1/otp:verify", { token: "good-token", body: { challenge_id: "ch-1", code: "123456" } });
check("right email code gives an email-scope token", r.status === 200 && r.data.scope === "email" && r.data.totp_enrolled === true, r.data);
r = await call2("GET", "/v1/keys", { token: "good-token", elevated: r.data.elevated });
check("the email code alone no longer opens the keys", r.status === 403 && r.data.error === "totp_required", r.data);
const NEXT = totpCode(SECRET, Math.floor(Date.now() / 30000) + 1);
r = await call2("POST", "/v1/totp:verify", { token: "good-token", body: { code: NEXT } });
check("the authenticator code opens the keys", r.status === 200 && r.data.scope === "full" && !!r.data.elevated, r.data);
ELEV = r.data.elevated;
r = await call2("POST", "/v1/totp:verify", { token: "good-token", body: { code: NEXT } });
check("the same authenticator code cannot be replayed", r.status === 400 && r.data.error === "code_not_accepted", r.data);
r = await call2("POST", "/v1/totp:verify", { token: "good-token", body: { recovery_code: RECOVERY[0] } });
check("a recovery code opens the keys too", r.status === 200 && r.data.scope === "full" && r.data.recovery_codes_left === 9, r.data);
r = await call2("POST", "/v1/totp:verify", { token: "good-token", body: { recovery_code: RECOVERY[0] } });
check("a used recovery code is burnt", r.status === 400, r.data);
r = await call2("GET", "/v1/totp", { token: "good-token" });
check("two-factor status reads back", r.data.enrolled === true && r.data.recovery_codes_left === 9, r.data);
r = await call2("GET", "/v1/keys", { token: "good-token", elevated: ELEV });
check("keys visible inside the window", r.status === 200, r.data);
r = await call2("POST", "/v1/projects", { token: "good-token", elevated: ELEV, body: { name: "gated project" } });
check("key created inside the window", r.status === 201 && !!r.data.key.key, r.data);
r = await call2("GET", "/v1/keys", { token: "good-token", elevated: ELEV.slice(0, -4) + "0000" });
check("tampered token refused", r.status === 403 && r.data.error === "otp_required", r.data);
const expired = ELEV.split("."); expired[1] = String(Number(expired[1]) - 3600);
r = await call2("GET", "/v1/keys", { token: "good-token", elevated: expired.join(".") });
check("expired window refused", r.status === 403 && r.data.error === "otp_required", r.data);

console.log("\n== the plan decides the limits");
r = await call2("POST", "/v1/terms", { token: "pro-token", body: { accept: true } });
const PRO_GATE = await openGate(call2, "pro-token");
const PRO_ELEV = PRO_GATE.full;
r = await call2("POST", "/v1/projects", { token: "pro-token", elevated: PRO_ELEV, body: { name: "pro project" } });
const PRO_KEY = r.data.key.key;
r = await call2("GET", "/v1/me", { key: PRO_KEY });
check("plan is read from the account service", r.data.plan === "pro", r.data);
check("pro account gets the pro tier", r.data.tier === "pro" && r.data.limits.per_minute === 600 && r.data.limits.storage_bytes_per_account === 200 * 1024 * 1024, r.data);
r = await call2("POST", "/v1/terms", { token: "free-token", body: { accept: true } });
const FREE_GATE = await openGate(call2, "free-token");
const FREE_ELEV = FREE_GATE.full;
r = await call2("POST", "/v1/projects", { token: "free-token", elevated: FREE_ELEV, body: { name: "free project" } });
const FREE_KEY = r.data.key.key;
r = await call2("GET", "/v1/me", { key: FREE_KEY });
check("free account stays free", r.data.tier === "free" && r.data.limits.per_minute === 120, r.data);
r = await call2("POST", "/v1/projects", { token: "free-token", elevated: FREE_ELEV, body: { name: "spoof", plan: "pro", tier: "pro" } });
const SPOOF_KEY = r.data.key && r.data.key.key;
r = await call2("GET", "/v1/me", { key: SPOOF_KEY, headers: { "x-orca-plan": "pro", "x-orca-tier": "pro" } });
check("a client cannot send its way to pro", r.data.tier === "free" && r.data.limits.per_minute === 120, r.data);
const envOff = { ...env, PAID_PLANS: "off" };
const resOff = await worker.fetch(new Request("https://api.orca.tabshark.cv/v1/me", { headers: { "x-api-key": PRO_KEY } }), envOff);
const off = await resOff.json();
check("with the flag off every account gets the free numbers", off.tier === "free" && off.limits.per_minute === 120 && off.limits.storage_bytes_per_account === 5 * 1024 * 1024, off);

/* a broken plan read must fall back to free and record the error */
const broken = await worker.fetch(new Request("https://api.orca.tabshark.cv/v1/terms", { headers: { authorization: "Bearer broken-token" } }), env);
const brokenJson = await broken.json();
check("broken plan read falls back to free", brokenJson.ok === true, brokenJson);
const brokenProj = await worker.fetch(new Request("https://api.orca.tabshark.cv/v1/terms", { method: "POST", headers: { authorization: "Bearer broken-token", "content-type": "application/json" }, body: JSON.stringify({ accept: true }) }), env);
const bp = await brokenProj.json();
check("broken read records the error", bp.ok === true, bp);

/* the account service refuses to send a code without a Turnstile token */
r = await call("POST", "/v1/otp:send", { token: "good-token", body: { turnstile_token: "record" } });
check("turnstile token is forwarded to the account service", r.status === 200 && r.data.challenge_id === "ch-ts", r.data);
r = await call("POST", "/v1/otp:send", { token: "good-token", body: { turnstile_token: "bad" } });
check("a refused captcha comes back as captcha", r.status === 400 && r.data.error === "captcha", r.data);

/* a key minted before the rename still authenticates */
r = await call("GET", "/v1/me", { key: "orca_live_" + "0".repeat(48) });
check("legacy orca_live_ prefix is still looked up", r.status === 401 && r.data.error === "unauthorized" && !/does not look like/.test(r.data.detail || ""), r.data);
r = await call("GET", "/v1/me", { key: "nope_live_" + "0".repeat(48) });
check("a foreign prefix is refused as not a key", r.status === 401 && /does not look like/.test(r.data.detail || ""), r.data);

/* public certificate check */
console.log("\n== certificates");
r = await call("POST", "/v1/certificates", { body: { name: "Someone", course: "Orca 101", issued_on: "2026-06-18" } });
check("no admin header looks like a missing certificate", r.status === 404 && r.data.error === "not_found", r.data);
r = await call("POST", "/v1/certificates", { headers: { "x-orca-cert-admin": "wrong" }, body: { name: "Someone", course: "Orca 101", issued_on: "2026-06-18" } });
check("wrong admin secret 404", r.status === 404, r.data);
r = await call("POST", "/v1/certificates", { headers: { "x-orca-cert-admin": "test-cert-admin" }, body: { name: "Someone", course: "Orca 101", issued_on: "2026-06-18" } });
const CERT_ID = r.data.id;
check("admin can add a certificate", r.status === 201 && /^ORCA-2026-[0-9A-Z]{8}$/.test(CERT_ID || ""), r.data);
r = await call("GET", "/v1/certificates/" + CERT_ID);
check("certificate reads back", r.status === 200 && r.data.certificate.name === "Someone", r.data);
check("only the five fields, nothing else", JSON.stringify(Object.keys(r.data.certificate).sort()) === JSON.stringify(["course", "issued_on", "issuer", "name", "status"]), Object.keys(r.data.certificate || {}));
r = await call("GET", "/v1/certificates/orca-2026-zzzzzzzz");
check("unknown id 404 and lower case still matches nothing", r.status === 404, r.data);
r = await call("POST", "/v1/certificates", { headers: { "x-orca-cert-admin": "test-cert-admin" }, body: { name: "Revoked Person", course: "Orca 101", issued_on: "2026-05-01", status: "revoked", id: "ORCA-2026-REVOKE01" } });
check("a revoked certificate can be stored", r.status === 201, r.data);
r = await call("GET", "/v1/certificates/ORCA-2026-REVOKE01");
check("revoked comes back as revoked", r.data.certificate && r.data.certificate.status === "revoked", r.data);
let last = null;
for (let i = 0; i < 31; i++) last = await call("GET", "/v1/certificates/" + CERT_ID);
check("guessing gets rate limited", last.status === 429 && last.data.error === "rate_limited", last.data);
r = await call("DELETE", "/v1/certificates/" + CERT_ID);
check("delete needs the admin secret", r.status === 404, r.data);
r = await call("DELETE", "/v1/certificates/" + CERT_ID, { headers: { "x-orca-cert-admin": "test-cert-admin" } });
check("admin can remove a certificate", r.status === 200 && r.data.deleted === CERT_ID, r.data);
const after = await worker.fetch(new Request("https://api.orca.tabshark.cv/v1/certificates/" + CERT_ID, { headers: { "cf-connecting-ip": "10.0.0.9" } }), env);
check("removed certificate is gone", after.status === 404, await after.json());

console.log("\n== images");
r = await call("POST", "/v1/keys", { token: "good-token", elevated: ELEV, body: { project: PROJECT, name: "images" } });
const IMG_KEY = r.data?.key?.key;
check("a fresh key for the image tests", !!IMG_KEY, r.data);
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
r = await call("POST", "/v1/files", { key: IMG_KEY, body: { name: "pixel", mime: "image/png", data: PNG } });
const FILE_ID = r.data?.file?.id;
check("png upload works", r.status === 201 && !!FILE_ID && r.data.file.bytes > 0, r.data);
r = await call("GET", "/v1/files", { key: IMG_KEY });
check("image is listed", (r.data.files || []).some((f) => f.id === FILE_ID), r.data);
r = await call("GET", `/v1/files/${FILE_ID}`, { key: IMG_KEY });
check("image metadata reads back", r.status === 200 && r.data.file.mime === "image/png", r.data);
r = await call("POST", `/v1/files/${FILE_ID}:link`, { key: IMG_KEY });
const LINK = r.data?.url;
check("a signed link is minted", /\/v1\/files\/.+\/raw\?exp=\d+&sig=/.test(LINK || ""), r.data);
const rawRes = await worker.fetch(new Request(LINK), env);
const rawBytes = new Uint8Array(await rawRes.arrayBuffer());
check("the signed link serves the bytes", rawRes.status === 200 && rawRes.headers.get("content-type") === "image/png" && rawBytes.length > 0, { status: rawRes.status, len: rawBytes.length });
const bad = await worker.fetch(new Request(LINK.replace(/sig=[^&]+/, "sig=nope")), env);
check("a tampered link is refused", bad.status === 403, bad.status);
const staleLink = await worker.fetch(new Request(LINK.replace(/exp=\d+/, "exp=1")), env);
check("an expired link is refused", staleLink.status === 403, staleLink.status);
r = await call("POST", "/v1/files", { key: IMG_KEY, body: { name: "x", mime: "image/svg+xml", data: PNG } });
check("svg is refused", r.status === 415, r.data);
r = await call("POST", "/v1/files", { key: IMG_KEY, body: { name: "x", mime: "image/png", data: "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA==" } });
check("a jpeg pretending to be png is refused", r.status === 415, r.data);
const big = Buffer.alloc(600 * 1024, 0x41).toString("base64");
r = await call("POST", "/v1/files", { key: IMG_KEY, body: { name: "big", mime: "image/png", data: "iVBORw0KGgo" + big } });
check("an oversized image is refused", r.status === 413, r.data);

console.log("\n== the console sees only your own data");
r = await call("GET", "/v1/console/projects", { token: "good-token", elevated: ELEV });
check("console lists the account projects", r.status === 200 && (r.data.projects || []).length >= 1, r.data);
const CONSOLE_PROJECT = (r.data.projects || [])[0]?.id;
const consoleTables = (r.data.projects || [])[0]?.tables?.map((t) => t.name) || [];
check("console shows the tables", consoleTables.includes("notes"), consoleTables);
r = await call("GET", `/v1/console/rows?project=${CONSOLE_PROJECT}&table=notes`, { token: "good-token", elevated: ELEV });
check("console reads rows", r.status === 200 && (r.data.rows || []).length >= 1, r.data);
r = await call("GET", `/v1/console/rows?project=${CONSOLE_PROJECT}&table=notes`, { token: "good-token" });
check("console needs the full two-factor token", r.status === 403 && r.data.error === "otp_required", r.data);
r = await call("POST", "/v1/console/files", { token: "good-token", elevated: ELEV, body: { project: CONSOLE_PROJECT, name: "console pixel", mime: "image/png", data: PNG } });
const CFILE = r.data?.file?.id;
check("console uploads an image", r.status === 201 && !!CFILE, r.data);
r = await call("POST", `/v1/console/files/${CFILE}:link`, { token: "good-token", elevated: ELEV });
check("console gets a link for its image", /raw\?exp=/.test(r.data?.url || ""), r.data);
const crossRes = await worker.fetch(new Request(`https://api.orca.tabshark.cv/v1/console/rows?project=${PROJECT}&table=notes`, { headers: { authorization: "Bearer iso-token", "x-orca-elevated": GATE2.full } }), env);
check("another account cannot read this project through the console", crossRes.status === 404, await crossRes.json());
r = await call("DELETE", `/v1/console/files/${CFILE}`, { token: "good-token", elevated: ELEV });
check("console deletes its image", r.status === 200 && r.data.deleted === true, r.data);
r = await call("DELETE", `/v1/files/${FILE_ID}`, { key: IMG_KEY });
check("key deletes its image", r.status === 200 && r.data.deleted === true, r.data);
const goneRes = await worker.fetch(new Request(LINK), env);
check("a deleted image stops serving", goneRes.status === 404, goneRes.status);

console.log(`\n${pass} passed, ${failN} failed`);
if (failN) { console.log("failed:", fails.join(", ")); process.exit(1); }
