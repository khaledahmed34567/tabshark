/* Runs the real API against an in-memory SQLite made from schema.sql, with a stand-in for the TabShark account service.
   Every answer is also held against definition.mjs: same status, same fields, only the errors it lists. */
import { readFileSync } from "node:fs";
import { sql, env, PEOPLE, totp } from "./world.mjs";
import { api, HANDLERS } from "../apex-api/router.mjs";
import { API, ERRORS, errorsOf } from "../apex-api/definition.mjs";

let pass = 0; const bad = [];
const ok = (name, yes, more) => { if (yes) pass++; else { bad.push(name); console.log("  FAIL", name, more === undefined ? "" : JSON.stringify(more).slice(0, 400)); } };
const group = (n) => console.log("== " + n);

/* ---- the contract ---- */
const RE = API.map((e) => [e, new RegExp("^" + e.path.replace(/\{\w+\}/g, "[^/:]{1,64}") .replace(/\.csv$/, "\\.csv") + "$")]);
const seen = new Set();
function shape(got, doc, at) {
  if (doc === "..." || doc === null || got === null) return null;
  if (Array.isArray(doc)) return Array.isArray(got) ? (doc.length && got.length ? shape(got[0], doc[0], at + "[]") : null) : at + " is not a list";
  if (typeof doc === "object") {
    if (typeof got !== "object") return at + " is not an object";
    if (/row(\[\])?$|rows\[\]$/.test(at) && "_id" in doc) return ["_id", "_created", "_updated"].every((k) => k in got) ? null : at + " lacks the server's fields";
    const a = Object.keys(got).sort().join(), b = Object.keys(doc).sort().join();
    if (a !== b) return `${at}: answered {${a}} but the docs say {${b}}`;
    for (const k of Object.keys(doc)) { const e = shape(got[k], doc[k], at + "." + k); if (e) return e; }
    return null;
  }
  return typeof got === typeof doc ? null : `${at} is ${typeof got}, the docs say ${typeof doc}`;
}
async function call(method, path, { who, up, key, body, headers = {}, raw } = {}) {
  const h = { "cf-connecting-ip": "10.0.0.1", ...headers };
  if (who) h.authorization = "Bearer tk-" + who; if (up) h["x-orca-elevated"] = up; if (key) h["x-api-key"] = key;
  const url = new URL("https://apex.tabshark.cv" + path);
  const r = await api(new Request(url, { method, headers: h, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) }), env, url);
  const text = await r.text(); let d = null; if (/csv/.test(r.headers.get("content-type") || "")) d = text; else try { d = JSON.parse(text); } catch { d = { text }; }
  const e = (RE.find(([x, re]) => re.test(url.pathname) && [x.method, ...(x.also || [])].includes(method)) || [])[0];
  if (e && !e.hidden) {
    if (r.status < 300) { seen.add(e.id); const no = shape(d, e.answer, e.id); ok("docs match: " + e.id, !no && r.status === (e.status || 200), no || r.status); }
    else ok(`docs list ${d.error} for ${e.id}`, errorsOf(e).includes(d.error), errorsOf(e));
  }
  if (d.error) ok(`${d.error} is in ERRORS with status ${r.status}`, ERRORS[d.error] && ERRORS[d.error].status === r.status, d);
  return { s: r.status, d, h: r.headers, err: d.error };
}
/* a new account all the way to an open dashboard */
async function enter(n) {
  const t = await call("POST", "/v1/signin", { body: { ticket: "ticket-" + n + "-0123456789" } }), up = t.d.elevated;
  await call("POST", "/v1/terms", { who: n, body: { accept: true } });
  const s = await call("POST", "/v1/totp:start", { who: n, up }), c = await call("POST", "/v1/totp:confirm", { who: n, up, body: { code: totp(s.d.secret, -1) } });
  return { signin: up, full: c.d.elevated, view: c.d.view, secret: s.d.secret, codes: c.d.recovery_codes };
}

group("the definition");
for (const e of API) ok("handler for " + e.id, typeof HANDLERS[e.id] === "function");
for (const id of Object.keys(HANDLERS)) ok("definition for " + id, API.some((e) => e.id === id));
{
  const src = ["lib", "auth", "router", "routes/account", "routes/projects", "routes/rows", "routes/files", "routes/feedback", "routes/console", "routes/certificates"].map((f) => readFileSync(new URL(`../apex-api/${f}.mjs`, import.meta.url), "utf8")).join("\n");
  const used = new Set([...src.matchAll(/fail\((\d+), "(\w+)"/g)].map((m) => m[2] + ":" + m[1]));
  for (const u of used) { const [c, s] = u.split(":"); ok("error " + c + " is documented", ERRORS[c] && ERRORS[c].status === Number(s), u); }
  for (const e of API) if (!e.hidden) for (const t of [e.en, e.ar, e.about.en, e.about.ar]) ok("words for " + e.id, !!t);
}

group("open calls");
let r = await call("GET", "/v1"); ok("says who it is", r.d.powered_by === "TabShark" && r.d.for === "students");
r = await call("GET", "/health"); ok("health", r.d.ok); r = await call("GET", "/v1/plans"); ok("three sets of numbers", r.d.plans.length === 3 && r.d.plans[0].limits.per_minute === 300);
r = await call("OPTIONS", "/v1/rows", { headers: { origin: "https://my-homework.example" } }); ok("a key works from any page", r.s === 204 && r.h.get("access-control-allow-origin") === "*");
r = await call("GET", "/v1/session", { headers: { origin: "https://evil.example" } }); ok("signed-in calls do not", r.s === 401 && !r.h.get("access-control-allow-origin"));
r = await call("GET", "/v1/nothing"); ok("unknown call 404", r.s === 404); r = await call("DELETE", "/v1/rows"); ok("wrong method 405", r.s === 405 && r.h.get("allow") === "POST");
for (const p of ["/v1/otp:send", "/v1/otp:verify", "/_bootstrap"]) ok("gone: " + p, (await call("POST", p, { body: {} })).s === 404);

group("signing in");
r = await call("POST", "/v1/signin", { body: { ticket: "ticket-nobody-0123456789" } }); ok("a used ticket is refused", r.err === "signin_expired");
r = await call("POST", "/v1/signin", { body: {} }); ok("no ticket", r.s === 400);
r = await call("POST", "/v1/signin", { body: { ticket: "ticket-sara-0123456789" } }); ok("a fresh ticket gives a session", r.d.session.idToken === "tk-sara" && r.d.scope === "signin");
const first = r.d.elevated;
r = await call("GET", "/v1/session", { who: "nope" }); ok("a bad session is refused", r.s === 401);
r = await call("GET", "/v1/session", { who: "sara", up: first }); ok("sara is a student", r.d.student === true && r.d.student_until && !r.d.terms_accepted && !r.d.two_factor && r.d.scope === "signin", r.d);
r = await call("POST", "/v1/totp:start", { who: "sara", up: first }); ok("terms come before two-factor", r.err === "terms_required");
r = await call("GET", "/v1/terms", { who: "sara" }); ok("not accepted yet", r.d.accepted === false);
r = await call("POST", "/v1/terms", { who: "sara", body: { accept: "yes" } }); ok("accept must be true", r.err === "not_accepted");
r = await call("POST", "/v1/terms", { who: "sara", raw: "[1]" }); ok("a list is not a body", r.err === "bad_json");
r = await call("POST", "/v1/terms", { who: "sara", body: { accept: true } }); ok("accepted", r.d.accepted);
r = await call("GET", "/v1/terms", { who: "sara" }); ok("and remembered", r.d.accepted === true);
r = await call("POST", "/v1/totp:verify", { who: "sara", body: { code: "123456" } }); ok("nothing to verify yet", r.err === "totp_not_set_up");
r = await call("POST", "/v1/totp:confirm", { who: "sara", up: first, body: { code: "123456" } }); ok("nothing to confirm yet", r.err === "not_started");
r = await call("POST", "/v1/totp:start", { who: "sara" }); ok("a session alone cannot pair a phone", r.err === "signin_required");
r = await call("GET", "/v1/console", { who: "sara", up: first }); ok("a sign-in alone does not open the dashboard", r.err === "totp_required");
r = await call("POST", "/v1/totp:start", { who: "sara", up: first }); const secret = r.d.secret;
r = await call("POST", "/v1/totp:confirm", { who: "sara", up: first, body: { code: "000000" } }); ok("a wrong code is refused", r.err === "code_not_accepted");
r = await call("POST", "/v1/totp:confirm", { who: "sara", up: first, body: { code: totp(secret, -1) } }); ok("ten recovery codes", r.d.recovery_codes.length === 10);
let full = r.d.elevated, view = r.d.view; const codes = r.d.recovery_codes;
r = await call("POST", "/v1/totp:start", { who: "sara", up: full }); ok("cannot be paired twice", r.err === "already_enrolled");
const now = totp(secret);
r = await call("POST", "/v1/totp:verify", { who: "sara", body: { code: now } }); ok("the code opens it", r.d.scope === "full"); full = r.d.elevated;
r = await call("POST", "/v1/totp:verify", { who: "sara", body: { code: now } }); ok("the same code does not work twice", r.err === "code_not_accepted");
r = await call("POST", "/v1/totp:verify", { who: "sara", body: { recovery_code: codes[0].toLowerCase() } }); ok("a recovery code works", r.d.recovery_codes_left === 9);
r = await call("POST", "/v1/totp:verify", { who: "sara", body: { recovery_code: codes[0] } }); ok("once", r.err === "code_not_accepted");
r = await call("GET", "/v1/totp", { who: "sara" }); ok("nine left", r.d.enrolled && r.d.recovery_codes_left === 9);
r = await call("GET", "/v1/projects", { who: "sara", up: full.slice(0, -3) + "abc" }); ok("a changed token is refused", r.err === "totp_required");
{ const p = full.split("."); p[1] = String(Math.floor(Date.now() / 1000) - 5); r = await call("GET", "/v1/projects", { who: "sara", up: p.join(".") }); ok("an old token is refused", r.err === "totp_required"); }

group("students only");
const G = {}; for (const n of ["omar", "prostu", "pro", "free", "ended", "down"]) G[n] = await enter(n);
for (const n of ["pro", "free"]) { r = await call("POST", "/v1/projects", { who: n, up: G[n].full, body: { name: "x" } }); ok(n + " cannot make a project", r.err === "student_only"); }
r = await call("POST", "/v1/projects", { who: "down", up: G.down.full, body: { name: "x" } }); ok("a plan that cannot be read opens nothing", r.err === "plan_unavailable");
r = await call("GET", "/v1/session", { who: "down" }); ok("and says so", r.d.student === false && r.d.plan_unavailable === true);
r = await call("POST", "/v1/projects", { who: "prostu", up: G.prostu.full, body: { name: "both" } }); ok("a student with Pro is a student", r.s === 201); const PK = r.d.key.key;
r = await call("GET", "/v1/me", { key: PK }); ok("with Pro's numbers", r.d.limits.per_minute === 600 && r.d.tier === "pro", r.d);
await call("GET", "/v1/session", { who: "omar" });
const plan = (n) => sql.prepare("SELECT plan FROM accounts WHERE id = ?").get("u-" + n).plan;
await call("GET", "/v1/session", { who: "pro" }); await call("GET", "/v1/session", { who: "free" });
ok("reading one account's plan never touches another's", plan("prostu") === "student:pro" && plan("free") === "free" && plan("pro") === "pro" && plan("omar") !== "free", [plan("prostu"), plan("free"), plan("pro"), plan("omar")]);

group("projects and keys");
r = await call("POST", "/v1/projects", { who: "sara", up: view, body: { name: "diary" } }); ok("making needs a fresh code", r.err === "totp_required");
r = await call("POST", "/v1/projects", { who: "sara", up: full, body: { name: "9x" } }); ok("bad name", r.err === "bad_request");
r = await call("POST", "/v1/projects", { who: "sara", up: full, body: { name: "diary" } }); const P = r.d.project.id, K = r.d.key.key; ok("made, with a key", /^apex_live_[0-9a-z]{32}$/.test(K), K);
r = await call("POST", "/v1/projects", { who: "sara", up: full, body: { name: "diary" } }); ok("name taken", r.err === "name_taken");
r = await call("POST", "/v1/keys", { who: "sara", up: full, body: { project: P, name: "laptop" } }); const K2 = r.d.key; ok("second key", r.s === 201);
r = await call("POST", "/v1/keys", { who: "sara", up: full, body: { project: "prj_no" } }); ok("no such project", r.err === "not_found");
r = await call("POST", "/v1/keys", { who: "omar", up: G.omar.full, body: {} }); ok("no project yet", r.err === "no_project");
r = await call("GET", "/v1/keys?project=" + P, { who: "sara", up: view }); ok("two keys, never the whole key", r.d.keys.length === 2 && !JSON.stringify(r.d).includes(K));
r = await call("DELETE", "/v1/keys/" + K2.id, { who: "omar", up: G.omar.full }); ok("nobody else's key", r.err === "not_found");
r = await call("DELETE", "/v1/keys/" + K2.id, { who: "sara", up: full }); r = await call("GET", "/v1/me", { key: K2.key }); ok("a stopped key is refused", r.s === 401);
for (let i = 0; i < 9; i++) r = await call("POST", "/v1/keys", { who: "sara", up: full, body: { project: P } }); r = await call("POST", "/v1/keys", { who: "sara", up: full, body: { project: P } }); ok("ten live keys at most", r.err === "key_limit");
for (let i = 0; i < 10; i++) r = await call("POST", "/v1/projects", { who: "omar", up: G.omar.full, body: { name: "p" + i } }); const OK = r.d.key.key, OP = r.d.project.id;
r = await call("POST", "/v1/projects", { who: "omar", up: G.omar.full, body: { name: "more" } }); ok("ten projects at most", r.err === "project_limit");

group("rows with a key");
r = await call("GET", "/v1/me"); ok("no key", r.s === 401); r = await call("GET", "/v1/me", { key: "sk_123" }); ok("not our key", r.s === 401); r = await call("GET", "/v1/me", { key: "orca_live_x" }); ok("an old prefix is looked up", /not known/.test(r.d.detail));
r = await call("GET", "/v1/me", { key: K }); ok("the student's numbers", r.d.limits.per_minute === 300 && r.h.get("x-ratelimit-limit") === "300");
r = await call("POST", "/v1/rows", { key: K, body: { table: "notes", row: { title: "first", n: 1, done: false, tag: null, _id: "mine" } } }); const R1 = r.d.id; ok("a row", r.s === 201 && r.d.row._id === R1);
r = await call("POST", "/v1/rows", { key: K, body: { table: "notes", row: { title: "second", n: 2, done: true, of: R1 } } }); const R2 = r.d.id;
r = await call("GET", `/v1/rows/notes/${R1}`, { key: K }); ok("the server's fields are not stored", r.d.row._id === R1 && !JSON.parse(sql.prepare("SELECT data FROM data_rows WHERE id = ?").get(R1).data)._id);
r = await call("GET", "/v1/rows/notes?limit=1", { key: K }); ok("a page and its next", r.d.rows.length === 1 && r.d.next); r = await call("GET", "/v1/rows/notes?limit=1&after=" + r.d.next, { key: K }); ok("the next page", r.d.rows.length === 1 && r.d.next === null);
for (const [m, t] of [[{ n: 2 }, "second"], [{ done: false }, "first"], [{ done: true }, "second"], [{ title: "first" }, "first"], [{ tag: null, n: 1 }, "first"]]) { r = await call("POST", "/v1/rows/notes:where", { key: K, body: { match: m } }); ok("where " + JSON.stringify(m), r.d.rows.length === 1 && r.d.rows[0].title === t, r.d); }
r = await call("POST", "/v1/rows/notes:where", { key: K, body: { match: { "a') OR 1=1": 1 } } }); ok("a strange field is refused", r.err === "bad_field");
r = await call("GET", "/v1/rows/notes:count", { key: K }); ok("count", r.d.count === 2);
r = await call("PATCH", `/v1/rows/notes/${R1}`, { key: K, body: { patch: { n: 10 } } }); ok("changed, rest kept", r.d.row.n === 10 && r.d.row.title === "first");
r = await call("PUT", `/v1/rows/notes/${R1}`, { key: K, body: { n: 11 } }); ok("PUT too", r.d.row.n === 11);
r = await call("PATCH", "/v1/rows/notes/row_x", { key: K, body: { patch: {} } }); ok("no such row", r.err === "not_found");
r = await call("POST", "/v1/rows", { key: K, body: { table: "Bad Name", row: {} } }); ok("bad table", r.err === "bad_table"); r = await call("GET", "/v1/rows/BAD", { key: K }); ok("bad table in the address", r.err === "bad_table");
r = await call("POST", "/v1/rows", { key: K, body: { table: "notes", row: [1] } }); ok("a row is an object", r.err === "bad_request");
r = await call("POST", "/v1/rows", { key: K, body: { table: "notes", row: { a: "x".repeat(9000) } } }); ok("too big", r.err === "row_too_large"); r = await call("POST", "/v1/rows", { key: K, body: { a: "x".repeat(70000) } }); ok("body too big", r.err === "too_large");
r = await call("GET", `/v1/rows/notes/${R1}`, { key: OK }); ok("another project's key sees nothing", r.err === "not_found"); r = await call("DELETE", `/v1/rows/notes/${R1}`, { key: OK }); ok("and deletes nothing", r.err === "not_found");
r = await call("GET", "/v1/rows/notes.csv", { key: K }); ok("a table as a spreadsheet", r.s === 200 && r.d.startsWith("title,n,done,tag,of,_id,_created,_updated\r\n") && r.d.includes("second,2,true,"), r.d);
r = await call("GET", "/v1/rows/notesxcsv", { key: K }); ok("only a real dot makes a file", r.d.rows && !r.d.rows.length);
{
  const post = (p, body, ip) => call("POST", p, { body, headers: { "cf-connecting-ip": ip || "10.9.9.9" } });
  r = await post("/v1/feedback", { stars: 5 }); ok("ratings are off without a key", r.err === "feedback_off"); env.FEEDBACK_KEY = OK;
  r = await post("/v1/feedback", { stars: 6 }); ok("six stars refused", r.err === "bad_request"); r = await post("/v1/feedback", { stars: 5, email: "nope" }); ok("bad email refused", r.err === "bad_request");
  r = await post("/v1/feedback", { stars: 4, comment: "=1+1" }); ok("a rating is kept", r.s === 201 && Object.keys(r.d).join() === "ok"); r = await call("GET", "/v1/rows/feedback", { key: OK }); ok("its owner reads it as a table", r.d.rows.length === 1 && r.d.rows[0].stars === 4 && !JSON.stringify(r.d.rows).includes("10.9.9.9"));
  r = await call("GET", "/v1/rows/feedback.csv", { key: OK }); ok("a formula is made harmless", r.d.includes(",'=1+1,"));
  for (let i = 0; i < 4; i++) await post("/v1/feedback", { stars: 3 }); r = await post("/v1/feedback", { stars: 3 }); ok("five a day from one place", r.err === "rate_limited"); r = await post("/v1/feedback", { stars: 3 }, "10.9.9.8"); ok("another place is fine", r.s === 201);
  r = await post("/v1/check", { text: "سلام" }); ok("written, read, erased", r.d.same && r.d.text === "سلام" && r.d.erase_ms >= 0); r = await call("GET", "/v1/rows/checks:count", { key: OK }); ok("the check leaves nothing", r.d.count === 0);
  for (const x of (await call("GET", "/v1/rows/feedback", { key: OK })).d.rows) await call("DELETE", "/v1/rows/feedback/" + x._id, { key: OK }); delete env.FEEDBACK_KEY;
}
r = await call("GET", "/v1/usage", { key: K }); ok("usage counts", r.d.reads_today >= 8 && r.d.writes_today === 4 && r.d.rows === 2, r.d);
r = await call("DELETE", `/v1/rows/notes/${R2}`, { key: K }); ok("deleted", r.d.deleted); r = await call("GET", `/v1/rows/notes/${R2}`, { key: K }); ok("gone", r.s === 404);

group("images");
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", big = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(120000, 7)]).toString("base64");
r = await call("POST", "/v1/files", { key: K, body: { name: "dot.png", mime: "image/png", data: big } }); const F1 = r.d.file.id; ok("uploaded in pieces", r.d.file.bytes === 120004);
for (const [b, e] of [[{ mime: "image/svg+xml", data: PNG }, "bad_type"], [{ mime: "image/jpeg", data: PNG }, "bad_type"], [{ mime: "image/png", data: "" }, "bad_image"], [{ mime: "image/png", data: "%%%" }, "bad_image"], [{ mime: "image/png", data: Buffer.alloc(600000, 1).toString("base64") }, "image_too_large"]]) { r = await call("POST", "/v1/files", { key: K, body: b }); ok("refused: " + e, r.err === e, r.d); }
r = await call("GET", "/v1/files", { key: K }); ok("listed", r.d.files.length === 1); r = await call("GET", "/v1/files/" + F1, { key: K }); ok("details", r.d.file.name === "dot.png"); r = await call("GET", "/v1/files/" + F1, { key: OK }); ok("not another project's", r.s === 404);
r = await call("POST", `/v1/files/${F1}:link`, { key: K }); const link = new URL(r.d.url);
{ const x = await api(new Request(link), env, link), b = new Uint8Array(await x.arrayBuffer()); ok("the link serves the whole image", x.status === 200 && b.length === 120004 && b[120003] === 7, b.length); }
{ const u = new URL(link); u.searchParams.set("sig", "x".repeat(43)); ok("a changed link is refused", (await api(new Request(u), env, u)).status === 403); u.searchParams.set("exp", "1000"); ok("an old link is refused", (await api(new Request(u), env, u)).status === 403); }

group("the dashboard");
r = await call("POST", "/v1/console/rows", { who: "sara", up: view, body: { project: P, table: "books", rows: [{ title: "50% off_x", by: R1, on: "2027-01-02" }, { title: "plain", by: R1, on: "2027-01-03" }] } }); ok("two rows at once", r.d.added === 2); const B1 = r.d.ids[0];
r = await call("POST", "/v1/console/rows", { who: "sara", up: view, body: { project: P, table: "books", rows: Array(101).fill({}) } }); ok("a hundred at most", r.err === "bad_request");
r = await call("POST", "/v1/console/rows", { who: "omar", up: G.omar.view, body: { project: P, table: "books", rows: [{}] } }); ok("not in somebody else's project", r.err === "not_found");
r = await call("GET", `/v1/console/rows?project=${P}&table=books&q=${encodeURIComponent("50% off_")}`, { who: "sara", up: view }); ok("search takes the text as it is", r.d.total === 1 && r.d.rows[0]._id === B1, r.d);
r = await call("GET", `/v1/console/rows?project=${P}&table=books&limit=1&order=oldest`, { who: "sara", up: view }); ok("pages", r.d.total === 2 && r.d.rows.length === 1);
r = await call("PATCH", "/v1/console/rows/" + B1, { who: "sara", up: view, body: { project: P, table: "books", patch: { title: "new" } } }); ok("edited", r.d.row.title === "new");
r = await call("GET", "/v1/console/columns?project=" + P, { who: "sara", up: view }); { const by = r.d.tables.find((t) => t.name === "books").columns; ok("types are read", by.find((c) => c.name === "on").types[0] === "date" && by.find((c) => c.name === "by").links_to === "notes", by); }
r = await call("DELETE", `/v1/console/rows/${B1}?project=${P}&table=books`, { who: "sara", up: view }); ok("deleted", r.d.deleted);
r = await call("POST", "/v1/console/files", { who: "sara", up: view, body: { project: P, name: "a.png", mime: "image/png", data: PNG } }); const F2 = r.d.file.id;
r = await call("GET", "/v1/console/files?project=" + P, { who: "sara", up: view }); ok("both images", r.d.files.length === 2); r = await call("POST", `/v1/console/files/${F2}:link`, { who: "omar", up: G.omar.view }); ok("a link only for the owner", r.err === "not_found");
r = await call("POST", `/v1/console/files/${F2}:link`, { who: "sara", up: view }); ok("a link", /raw\?exp=/.test(r.d.url)); r = await call("DELETE", "/v1/console/files/" + F2, { who: "sara", up: view }); ok("image deleted", r.d.deleted);
r = await call("GET", "/v1/console", { who: "sara", up: view }); { const p = r.d.projects[0]; ok("fourteen days, today last", p.reads.length === 14 && p.reads[13] >= 8 && p.writes[13] >= 8 && r.d.days.length === 14, p); ok("storage adds up", r.d.storage.used === p.storage_bytes && p.storage_bytes === sql.prepare("SELECT (SELECT SUM(bytes) FROM data_rows WHERE project_id = ?1) + (SELECT SUM(bytes) FROM files WHERE project_id = ?1) AS n").get(P).n, p.storage_bytes); }

group("when the pass ends");
r = await call("POST", "/v1/projects", { who: "ended", up: G.ended.full, body: { name: "thesis" } }); const EP = r.d.project.id, EK = r.d.key.key; await call("POST", "/v1/rows", { key: EK, body: { table: "t", row: { a: 1 } } });
PEOPLE.ended = { plan: "free", pass: false }; sql.prepare("UPDATE accounts SET plan_checked_at = 0 WHERE id = 'u-ended'").run();
r = await call("GET", `/v1/console/rows?project=${EP}&table=t`, { who: "ended", up: G.ended.view }); ok("the rows can still be read", r.d.total === 1);
r = await call("POST", "/v1/console/rows", { who: "ended", up: G.ended.view, body: { project: EP, table: "t", rows: [{}] } }); ok("nothing new from the dashboard", r.err === "student_only"); r = await call("POST", "/v1/keys", { who: "ended", up: G.ended.full, body: {} }); ok("no new keys", r.err === "student_only");
r = await call("GET", "/v1/me", { key: EK }); ok("the key falls to the base numbers", r.d.limits.per_minute === 120);

group("limits");
sql.prepare("UPDATE counters SET n = 2000 WHERE scope = ?").run("w:" + EP); r = await call("POST", "/v1/rows", { key: EK, body: { table: "t", row: {} } }); ok("the day's writes end", r.err === "quota_reached");
sql.prepare("UPDATE projects SET storage_bytes = ? WHERE id = ?").run(52428800, OP); r = await call("POST", "/v1/rows", { key: OK, body: { table: "t", row: { a: 1 } } }); ok("storage ends", r.err === "storage_full");
sql.prepare("UPDATE projects SET storage_bytes = 0 WHERE id = ?").run(OP);
{ const ins = sql.prepare("INSERT INTO data_rows (project_id, tbl, id, data, bytes, created_at, updated_at) VALUES (?, ?, ?, '{}', 2, 1, 1)"); for (let i = 0; i < 20000; i++) ins.run(OP, "full", "row_" + i); for (let i = 0; i < 49; i++) ins.run(OP, "t" + i, "row_1"); }
r = await call("POST", "/v1/rows", { key: OK, body: { table: "full", row: {} } }); ok("a table ends", r.err === "table_full"); r = await call("POST", "/v1/rows", { key: OK, body: { table: "another", row: {} } }); ok("tables end", r.err === "table_limit");
sql.prepare("INSERT OR REPLACE INTO rate (key_id, minute, n) SELECT id, ?, 300 FROM api_keys WHERE project_id = ?").run(String(Math.floor(Date.now() / 60000)), OP); r = await call("GET", "/v1/me", { key: OK }); ok("a minute ends", r.err === "rate_limited" && Number(r.h.get("retry-after")) > 0);
for (let i = 0; i < 6; i++) r = await call("POST", "/v1/totp:verify", { who: "omar", body: { code: "000000" } }); ok("guessing codes is locked", r.err === "otp_locked");

group("deleting a project takes everything");
r = await call("DELETE", "/v1/projects/" + P, { who: "omar", up: G.omar.full }); ok("only its owner", r.err === "not_found");
r = await call("DELETE", "/v1/projects/" + P, { who: "sara", up: full }); ok("deleted", r.d.deleted);
for (const [t, c] of [["data_rows", "project_id"], ["files", "project_id"], ["api_keys", "project_id"], ["projects", "id"]]) ok(t + " is empty", sql.prepare(`SELECT COUNT(*) n FROM ${t} WHERE ${c} = ?`).get(P).n === 0); ok("no image pieces left", sql.prepare("SELECT COUNT(*) n FROM file_chunks").get().n === 0);
r = await call("GET", "/v1/projects", { who: "prostu", up: G.prostu.view }); ok("others are untouched", r.d.projects.length === 1);
r = await call("POST", "/v1/files", { key: PK, body: { name: "d.png", mime: "image/png", data: PNG } }); r = await call("DELETE", "/v1/files/" + r.d.file.id, { key: PK }); ok("a key deletes its image", r.d.deleted && sql.prepare("SELECT storage_bytes n FROM projects WHERE name = 'both'").get().n === 0);

group("certificates");
r = await call("POST", "/v1/certificates", { body: { name: "A", course: "B", issued_on: "2026-06-18" } }); ok("no secret looks like nothing", r.s === 404);
const AD = { "x-orca-cert-admin": "test-admin" }; r = await call("POST", "/v1/certificates", { headers: AD, body: { name: "Someone", course: "Orca", issued_on: "2026-06-18" } }); const C = r.d.id; ok("added", /^ORCA-2026-[0-9A-Z]{8}$/.test(C));
r = await call("GET", "/v1/certificates/" + C.toLowerCase()); ok("checked", r.d.certificate.name === "Someone"); r = await call("DELETE", "/v1/certificates/" + C, { headers: AD }); ok("removed", r.d.deleted === C); r = await call("GET", "/v1/certificates/" + C); ok("gone", r.s === 404);
for (let i = 0; i < 31; i++) r = await call("GET", "/v1/certificates/NOPE-1"); ok("guessing is slowed", r.err === "rate_limited");

group("the fault paths");
{ const u = new URL("https://apex.tabshark.cv/v1/me"), x = await api(new Request(u, { headers: { "x-api-key": "apex_live_x" } }), {}, u); ok("no database is a 503", x.status === 503 && (await x.json()).error === "storage_unavailable"); }
{ const keep = env.ELEVATE_KEY; env.ELEVATE_KEY = ""; r = await call("GET", "/v1/projects", { who: "prostu", up: G.prostu.full }); ok("no signing secret opens nothing", r.err === "totp_required"); env.ELEVATE_KEY = keep; }
for (const e of API) if (!e.hidden) ok("tried for real: " + e.id, seen.has(e.id));

console.log(`\n${pass} passed, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
