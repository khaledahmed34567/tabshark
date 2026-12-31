/* Signing in, the terms, and two-factor. */
import { json, fail, now, sha256hex } from "../lib.mjs";
import { LIMITS, TIERS, publicLimits, isStudent, limitsFor } from "../limits.mjs";
import { VERSION } from "../lib.mjs";
import * as A from "../auth.mjs";
import { TOTP, matchCode, seal, unseal, newSecret, newRecoveryCode } from "../totp.mjs";

export const info = () => json({ ok: true, service: "Apex API", version: VERSION, for: "students", powered_by: "TabShark", docs: "https://apex.tabshark.cv/docs/", openapi: "https://apex.tabshark.cv/openapi.json" });
export const health = () => json({ ok: true, version: VERSION });

export const plans = () => json({
  ok: true,
  plans: [
    { id: "student", name: "Student pass", for: "students", limits: publicLimits({ ...LIMITS, ...TIERS.plus }) },
    { id: "student-pro", name: "Student pass on a Pro account", for: "students", limits: publicLimits({ ...LIMITS, ...TIERS.pro }) },
    { id: "ended", name: "After the pass ends", for: "keys made before", limits: publicLimits(LIMITS) },
  ],
  note: "Apex opens with the TabShark student pass. When the pass ends your rows stay and your keys keep the base numbers.",
});

/* The browser comes back from GitHub, Google, LinkedIn or Discord with a one-time ticket. Trading it here, on the server,
   is what proves the sign-in has just happened, so this answer may also pair the authenticator app. */
export async function signin({ req, env, db, body }) {
  const ticket = String(body.ticket || "");
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(ticket)) return fail(400, "bad_request", "ticket is missing.");
  if (await A.bumpRate(db, "signin:" + (req.headers.get("cf-connecting-ip") || "unknown")) > 20) return fail(429, "rate_limited", "Too many sign-ins from here. Wait a minute.", {}, { "retry-after": 60 });
  let r;
  try { r = await A.accountsCall(env, "/auth/github/ticket", { ticket, deviceId: A.deviceId(body.device), ...(/^[A-Za-z0-9_-]{32,128}$/.test(String(body.proof || "")) ? { verifier: body.proof } : {}) }, req.headers.get("user-agent")); }
  catch { return fail(503, "accounts_unavailable", "The account service did not answer. Try again in a moment."); }
  if (r.status >= 500) return fail(503, "accounts_unavailable", "The account service did not answer. Try again in a moment.");
  const got = r.ok && r.data && r.data.auth; /* the account service puts the session under "auth" */
  if (!got || !got.idToken) return fail(401, "signin_expired", "That sign-in has expired. Start again.");
  const s = await A.accountOf(env, got.idToken);
  if (s.error) return s.error;
  await A.ensureAccount(db, s.who);
  const e = await A.mint(env, s.who.id, "signin");
  return json({
    ok: true,
    session: { idToken: got.idToken, refreshToken: got.refreshToken || "", expires_in: Number(got.expiresIn || 3600), email: s.who.email, name: String(got.displayName || ""), device_token: String(got.deviceToken || "") },
    elevated: e.token, scope: e.scope, expires_in: e.expires_in,
  });
}

export async function session({ req, env, db, who, idToken }) {
  await A.refreshPlan(env, db, who, idToken, true);
  const [terms, t, n] = await Promise.all([
    A.termsAccepted(db, who.id),
    db.prepare("SELECT confirmed_at FROM totp WHERE account_id = ?").bind(who.id).first(),
    db.prepare("SELECT COUNT(*) AS n FROM projects WHERE account_id = ?").bind(who.id).first(),
  ]);
  const L = limitsFor(who.plan, env);
  return json({
    ok: true, email: who.email, student: isStudent(who.plan), student_until: who.until || null, plan_unavailable: !!who.plan_error,
    terms_accepted: !!terms, terms_version: A.TERMS_VERSION, two_factor: !!(t && t.confirmed_at),
    scope: await A.scopeOf(env, who.id, req.headers.get("x-orca-elevated")), projects: Number(n.n), limits: publicLimits(L),
  });
}

export async function termsGet({ db, who }) {
  const at = await A.termsAccepted(db, who.id);
  return json({ ok: true, terms_version: A.TERMS_VERSION, accepted: !!at, accepted_at: at || null });
}
export async function termsPost({ db, who, body }) {
  if (body.accept !== true) return fail(400, "not_accepted", "Send {\"accept\": true} to record your agreement.");
  const at = now();
  await db.prepare("INSERT INTO consents (account_id, terms_version, accepted_at) VALUES (?, ?, ?) ON CONFLICT(account_id) DO UPDATE SET terms_version = ?, accepted_at = ?").bind(who.id, A.TERMS_VERSION, at, A.TERMS_VERSION, at).run();
  return json({ ok: true, terms_version: A.TERMS_VERSION, accepted: true, accepted_at: at });
}

const row = (db, id) => db.prepare("SELECT secret, confirmed_at, last_counter FROM totp WHERE account_id = ?").bind(id).first();
const codesLeft = async (db, id) => Number((await db.prepare("SELECT COUNT(*) AS n FROM recovery_codes WHERE account_id = ? AND used_at IS NULL").bind(id).first()).n);
const open = async (env, id, more) => {
  const [full, view] = [await A.mint(env, id, "full"), await A.mint(env, id, "view")];
  return json({ ok: true, ...more, elevated: full.token, scope: "full", expires_in: full.expires_in, expires_at: full.expires_at, view: view.token, view_expires_in: view.expires_in });
};
/* pairing needs a sign-in from the last ten minutes, so a session left open somewhere cannot pair somebody else's phone */
const fresh = async ({ req, env, who }) => await A.scopeOf(env, who.id, req.headers.get("x-orca-elevated")) ? null
  : fail(403, "signin_required", "Sign in again to set up two-factor: it needs a sign-in from the last ten minutes.");

export async function totpGet({ db, who }) {
  const r = await row(db, who.id);
  return json({ ok: true, enrolled: !!(r && r.confirmed_at), recovery_codes_left: await codesLeft(db, who.id) });
}
export async function totpStart(c) {
  const { env, db, who } = c;
  if (!(await A.termsAccepted(db, who.id))) return A.termsFail();
  const no = await fresh(c); if (no) return no;
  const r = await row(db, who.id);
  if (r && r.confirmed_at) return fail(409, "already_enrolled", "Two-factor is already on for this account.");
  const secret = newSecret(), sealed = await seal(env, secret), at = now();
  await db.prepare("INSERT INTO totp (account_id, secret, confirmed_at, last_counter, created_at) VALUES (?, ?, NULL, 0, ?) ON CONFLICT(account_id) DO UPDATE SET secret = ?, confirmed_at = NULL, last_counter = 0, created_at = ?").bind(who.id, sealed, at, sealed, at).run();
  const uri = `otpauth://totp/${encodeURIComponent(`${TOTP.issuer}:${who.email || who.id}`)}?secret=${secret}&issuer=${TOTP.issuer}&algorithm=SHA1&digits=${TOTP.digits}&period=${TOTP.step}`;
  return json({ ok: true, secret, otpauth_uri: uri, digits: TOTP.digits, period: TOTP.step, algorithm: "SHA1" });
}
export async function totpConfirm(c) {
  const { env, db, who, body } = c;
  const no = await fresh(c); if (no) return no;
  const r = await row(db, who.id);
  if (!r) return fail(400, "not_started", "Start two-factor first.");
  if (r.confirmed_at) return fail(409, "already_enrolled", "Two-factor is already on for this account.");
  const many = await A.tooManyTries(db, who.id); if (many) return many;
  const used = await matchCode(await unseal(env, r.secret), body.code, r.last_counter);
  if (used === null) return fail(400, "code_not_accepted", "That code was not accepted. Check the six digits and try again.");
  await db.prepare("UPDATE totp SET confirmed_at = ?, last_counter = ? WHERE account_id = ?").bind(now(), used, who.id).run();
  await A.clearTries(db, who.id);
  const codes = Array.from({ length: TOTP.recovery }, newRecoveryCode);
  for (const code of codes) await db.prepare("INSERT INTO recovery_codes (account_id, hash, used_at) VALUES (?, ?, NULL)").bind(who.id, await sha256hex(code)).run();
  return open(env, who.id, { recovery_codes: codes });
}
export async function totpVerify({ env, db, who, body }) {
  if (!(await A.termsAccepted(db, who.id))) return A.termsFail();
  const r = await row(db, who.id);
  if (!r || !r.confirmed_at) return fail(403, "totp_not_set_up", "Two-factor is not set up yet.");
  const many = await A.tooManyTries(db, who.id); if (many) return many;
  const recovery = String(body.recovery_code || "").trim().toUpperCase();
  if (recovery) {
    const got = await db.prepare("UPDATE recovery_codes SET used_at = ? WHERE account_id = ? AND hash = ? AND used_at IS NULL RETURNING hash").bind(now(), who.id, await sha256hex(recovery)).first();
    if (!got) return fail(400, "code_not_accepted", "That recovery code was not accepted.");
  } else {
    const used = await matchCode(await unseal(env, r.secret), body.code, r.last_counter);
    if (used === null) return fail(400, "code_not_accepted", "That code was not accepted. Check the six digits and try again.");
    await db.prepare("UPDATE totp SET last_counter = ? WHERE account_id = ?").bind(used, who.id).run();
  }
  await A.clearTries(db, who.id);
  return open(env, who.id, { recovery_codes_left: await codesLeft(db, who.id) });
}
