/* Turns the definition into answers: finds the call, checks who is asking, counts it, runs its handler. */
import { json, fail, cors, readJson, now, dayKey } from "./lib.mjs";
import { API } from "./definition.mjs";
import { limitsFor, FILE_MAX_BYTES } from "./limits.mjs";
import { store } from "./store.mjs";
import * as A from "./auth.mjs";
import * as account from "./routes/account.mjs";
import * as projects from "./routes/projects.mjs";
import * as rows from "./routes/rows.mjs";
import * as files from "./routes/files.mjs";
import * as consol from "./routes/console.mjs";
import * as feedback from "./routes/feedback.mjs";
import * as certs from "./routes/certificates.mjs";

export const HANDLERS = {
  "rows.insert": rows.insert, "rows.list": rows.list, "rows.where": rows.where, "rows.count": rows.countRows, "rows.csv": rows.csv, "rows.get": rows.get, "rows.patch": rows.patch, "rows.delete": rows.remove,
  "files.upload": files.upload, "files.list": files.list, "files.get": files.get, "files.link": files.link, "files.delete": files.remove,
  "key.me": rows.me, "key.usage": rows.usage,
  "public.plans": account.plans, "public.certificate": certs.check, "public.health": account.health, "public.info": account.info, "public.raw": files.raw, "public.rate": feedback.rate, "public.check": feedback.check,
  "admin.certificate.add": certs.add, "admin.certificate.remove": certs.remove,
  "account.signin": account.signin, "account.session": account.session, "account.terms": account.termsGet, "account.accept": account.termsPost,
  "account.totp": account.totpGet, "account.totp.start": account.totpStart, "account.totp.confirm": account.totpConfirm, "account.totp.verify": account.totpVerify,
  "projects.list": projects.list, "projects.create": projects.create, "projects.delete": projects.remove, "keys.list": projects.keys, "keys.create": projects.keyCreate, "keys.revoke": projects.keyRevoke,
  "console.overview": consol.overview, "console.rows": consol.rows, "console.rows.add": consol.rowsAdd, "console.row.change": consol.rowChange, "console.row.delete": consol.rowDrop, "console.columns": consol.columns,
  "console.files": consol.files, "console.file.add": consol.fileAdd, "console.file.link": consol.fileLink, "console.file.delete": consol.fileDrop,
};

const ROUTES = API.map((e) => ({ e, methods: [e.method, ...(e.also || [])], names: [...e.path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]), re: new RegExp("^" + e.path.replace(/\./g, "\\.").replace(/\{\w+\}/g, "([^/:]{1,64})") + "$") }));

function find(method, path) {
  const hits = ROUTES.map((r) => ({ r, m: r.re.exec(path) })).filter((x) => x.m);
  const hit = hits.find((x) => x.r.methods.includes(method));
  if (!hit) return { allow: hits.flatMap((x) => x.r.methods) };
  return { e: hit.r.e, params: Object.fromEntries(hit.r.names.map((n, i) => [n, decodeURIComponent(hit.m[i + 1])])) };
}

async function run(req, env, url) {
  let hit;
  try { hit = find(req.method === "HEAD" ? "GET" : req.method, url.pathname.replace(/\/+$/, "") || "/"); } catch { hit = { allow: [] }; }
  const { e, params, allow } = hit;
  if (!e) return allow.length ? fail(405, "method", "Use " + allow.join(" or ") + " here.", {}, { allow: allow.join(", ") }) : fail(404, "not_found", "No such call. The list is at https://apex.tabshark.cv/docs/reference/");
  const c = { req, env, url, params };
  if (e.bare) return HANDLERS[e.id](c);
  const db = c.db = await store(env);
  let done = (res) => res;

  if (e.auth === "key") {
    const k = await A.keyOf(req, db); if (k.error) return k.error;
    const key = c.key = k.key, L = c.L = limitsFor(key.account_plan, env), n = await A.bumpRate(db, key.id);
    const limits = { "x-ratelimit-limit": L.per_minute, "x-ratelimit-remaining": Math.max(0, L.per_minute - n), "x-ratelimit-reset": (Math.floor(now() / 60000) + 1) * 60 };
    if (n > L.per_minute) return fail(429, "rate_limited", `Slow down: ${L.per_minute} requests a minute.`, { limit: { per_minute: L.per_minute } }, { ...limits, "retry-after": 60 - Math.floor(now() / 1000) % 60 });
    const [reads, writes, storage] = await Promise.all([A.counter(db, `r:${key.project_id}`), A.counter(db, `w:${key.project_id}`), A.storageUsed(db, key.account_id), db.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").bind(now(), key.id).run().catch(() => 0)]);
    Object.assign(c, { reads, writes, storage });
    const head = { ...limits, "x-quota-reads-limit": L.reads_per_day, "x-quota-reads-remaining": Math.max(0, L.reads_per_day - reads), "x-quota-writes-limit": L.writes_per_day, "x-quota-writes-remaining": Math.max(0, L.writes_per_day - writes), "x-storage-limit-bytes": L.storage_bytes_per_account, "x-storage-used-bytes": storage };
    done = (res) => { for (const [k2, v] of Object.entries(head)) res.headers.set(k2, String(v)); return res; };
    const [used, max] = e.cost === "write" ? [writes, L.writes_per_day] : [reads, L.reads_per_day];
    if (e.cost && used >= max) return done(fail(429, "quota_reached", `${e.cost === "write" ? "Writes" : "Reads"} are used up for today (${max}). They start again at midnight UTC.`, { limit: { [e.cost + "s_per_day"]: max } }));
  } else if (e.auth !== "public") {
    const s = await A.sessionOf(req, env); if (s.error) return s.error;
    c.idToken = s.idToken;
    const who = c.who = await A.ensureAccount(db, s.who);
    if (e.auth === "view" || e.auth === "full") {
      const shut = await A.gate(req, env, db, who, e.auth); if (shut) return shut;
      await A.refreshPlan(env, db, who, s.idToken);
      c.L = limitsFor(who.plan, env);
    }
    if (e.student) { const no = A.studentOnly(who); if (no) return no; }
  }

  if (req.method !== "GET" && req.method !== "DELETE" && req.method !== "HEAD") {
    const { body, error } = await readJson(req, e.big ? FILE_MAX_BYTES * 2 + 16384 : undefined);
    if (error) return done(error === "too_large" ? fail(413, "too_large", "The request body is too big.") : fail(400, "bad_json", "Send a JSON object in the body."));
    c.body = body;
  }
  const res = await HANDLERS[e.id](c);
  if (e.cost && res.status < 300) await A.bumpCounter(db, `${e.cost[0]}:${c.key.project_id}`);
  return done(res);
}

/* a call that takes a key may be made from any page; the signed-in calls only from our own */
const openTo = (path) => !/^\/v1\/(signin|session|terms|totp|projects|keys|console)/.test(path);

export async function api(req, env, url) {
  const head = cors(req.headers.get("origin") || "", openTo(url.pathname));
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: head });
  let res;
  try { res = await run(req, env, url); } catch (e) {
    const m = String((e && e.message) || e);
    console.error("apex_api", url.pathname.replace(/\/[^/]*\d[^/]*/g, "/*"), m.slice(0, 200));
    res = /^(no_storage|turso_)/.test(m) ? fail(503, "storage_unavailable", "The database did not answer. Try again in a moment.") : fail(500, "server_error", "Something went wrong on our side. Try again.");
  }
  for (const [k, v] of Object.entries(head)) res.headers.set(k, v);
  res.headers.set("x-powered-by", "TabShark");
  return res;
}
export { json, dayKey };
