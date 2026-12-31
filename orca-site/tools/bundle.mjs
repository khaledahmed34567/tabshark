import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const BASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.ORCA_OUT || path.join(BASE, ".worker.mjs");
const ROOT = path.join(BASE, "site");
const TYPES = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8",
  ".svg":"image/svg+xml", ".png":"image/png", ".webp":"image/webp", ".ico":"image/x-icon", ".woff2":"font/woff2", ".otf":"font/otf",
  ".ttf":"font/ttf", ".xml":"application/xml", ".txt":"text/plain; charset=utf-8", ".json":"application/json", ".sh":"text/plain; charset=utf-8", ".pdf":"application/pdf" };
/* The quick check's site key is public (it stands in every page that shows the check). It is not kept in the repository:
   take it from ORCA_SITEKEY, or from the live page. No key, no bundle. */
const SITEKEY = process.env.ORCA_SITEKEY || (/data-sitekey="(0x[A-Za-z0-9_-]+)"/.exec(await (await fetch("https://orca.tabshark.cv/en/security/")).text()) || [])[1];
if (!SITEKEY) { console.error("no site key: set ORCA_SITEKEY"); process.exit(1); }
const files = {};
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    const rel = "/" + path.relative(ROOT, p).split(path.sep).join("/");
    if (rel === "/_headers") continue;
    let raw = fs.readFileSync(p);
    if (/\.html$|\.js$/.test(rel) && raw.includes("__TURNSTILE_SITEKEY__")) raw = Buffer.from(raw.toString("utf8").replaceAll("__TURNSTILE_SITEKEY__", SITEKEY));
    files[rel] = { t: TYPES[path.extname(p)] || "application/octet-stream", b: raw.toString("base64") };
  }
}
walk(ROOT);
const script = `const F=${JSON.stringify(files)};
/* The two editions stand on tabshark.cv; the reader keeps an address on this site. */
async function bookFile(lg,wantAttach){
  const at="https://tabshark.cv/orca-book/orca-"+lg+".pdf";
  let r=null; try{ r=await fetch(at); }catch(e){ r=null; }
  if(!r||!r.ok||!/pdf/.test(r.headers.get("content-type")||"")) return Response.redirect(at,302);
  const h=new Headers();
  h.set("content-type","application/pdf");
  h.set("cache-control","public,max-age=60,must-revalidate");
  if(wantAttach) h.set("content-disposition",'attachment; filename="orca-'+lg+'.pdf"');
  return new Response(r.body,{status:200,headers:h});
}



/* Vulnerability reports: stored in KV under sec:<id> with status "new".
   Nothing about a report is ever served back to a visitor. The quick check is
   verified by the accounts service through the CAPTCHA service binding, and the
   owner is told through the MAILER binding. Missing CAPTCHA fails closed. */
const SEC_KINDS = ["auth","data","injection","xss","csrf","rate-limit","exposure","other"];
const SEC_SEV = ["low","medium","high","critical"];
const clean = (v, max) => String(v == null ? "" : v).replace(/[<>]/g, "").trim().slice(0, max);
const esc = (v) => String(v == null ? "" : v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

function ownerAlertMail(rec, first) {
  const row = (k, v) => '<tr><td style="padding:6px 0;color:#6b6880;font-size:13px;width:38%">' + k + '</td><td style="padding:6px 0;color:#262335;font-size:14px;font-weight:600">' + esc(v) + '</td></tr>';
  const html = '<!doctype html><html lang="en" dir="ltr"><body style="margin:0;padding:24px 12px;background:#FAF7F2;font-family:Arial,Helvetica,sans-serif">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;margin:0 auto;background:#ffffff;border:2px solid #262335">'
    + '<tr><td style="background:#262335;padding:14px 20px;text-align:center;color:#FAF7F2;font-size:20px;font-weight:800;letter-spacing:2px">ORCA</td></tr>'
    + '<tr><td style="padding:22px">'
    + '<h1 style="margin:0 0 8px;font-size:22px;color:#262335">New security report</h1>'
    + '<p style="margin:0 0 14px;font-size:14px;color:#262335">A new report came in for Orca.</p>'
    + '<table role="presentation" width="100%" style="border-top:1px solid #e8e3da;border-bottom:1px solid #e8e3da">'
    + row("Reference", rec.id) + row("Kind", rec.kind) + row("Severity", rec.severity) + row("Where", rec.url) + row("Received", rec.at)
    + '</table>'
    + '<p style="margin:16px 0 6px;font-size:13px;font-weight:700;color:#262335">First lines</p>'
    + '<pre style="margin:0 0 16px;padding:12px;background:#FAF7F2;border:1px solid #e8e3da;font-family:Consolas,Menlo,monospace;font-size:12.5px;color:#262335;white-space:pre-wrap">' + esc(first) + '</pre>'
    + '<p style="margin:0;font-size:14px;color:#262335">Open the reports store and triage it. Do not reply to the reporter until the wording is approved.</p>'
    + '</td></tr><tr><td style="padding:12px 22px;font-size:12px;color:#6b6880;border-top:1px solid #e8e3da">Orca security · orca.tabshark.cv</td></tr>'
    + '</table></body></html>';
  const text = "New security report " + rec.id + " - " + rec.severity + "\\n\\nReference: " + rec.id
    + "\\nKind: " + rec.kind + "\\nSeverity: " + rec.severity + "\\nWhere: " + rec.url
    + "\\nReceived: " + rec.at + "\\n\\nFirst lines:\\n" + first
    + "\\n\\nOpen the reports store and triage it. Do not reply to the reporter until the wording is approved.\\n\\n- Orca security";
  return { subject: "New security report " + rec.id + " - " + rec.severity, html, text };
}

async function securityReport(req, env){
  const cors = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const bad = (code, msg, status=400) => new Response(JSON.stringify({ok:false,code,message:msg}),{status,headers:cors});
  if(req.method !== "POST") return bad("METHOD","POST only",405);
  if(!env.BUDGET) return bad("NO_STORE","Reporting is not configured",503);
  let body = null;
  try { body = await req.json(); } catch { return bad("BAD_JSON","Send JSON"); }
  if(!body || typeof body !== "object") return bad("BAD_JSON","Send JSON");

  const kind = clean(body.kind, 24);
  const severity = clean(body.severity, 12);
  const url = clean(body.url, 300);
  const steps = clean(body.steps, 4000);
  const evidence = clean(body.evidence, 2000);
  const email = clean(body.email, 160);
  const token = clean(body.turnstile_token, 4000);
  if(!SEC_KINDS.includes(kind)) return bad("KIND","Pick the kind of issue");
  if(!SEC_SEV.includes(severity)) return bad("SEVERITY","Pick a severity");
  if(url.length < 4) return bad("URL","Where is it?");
  if(steps.length < 20) return bad("STEPS","Describe how to reproduce it, at least a sentence");
  if(body.agree !== true) return bad("AGREE","You have to accept the rules");
  if(email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) return bad("EMAIL","That email does not look right");
  if(!token) return bad("CAPTCHA","Finish the quick check",403);

  /* the quick check, verified by the accounts service. No binding, no reports. */
  let captchaOk = false;
  try {
    if (env.CAPTCHA && typeof env.CAPTCHA.fetch === "function") {
      const cr = await env.CAPTCHA.fetch("https://captcha.internal/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const cj = await cr.json().catch(() => null);
      captchaOk = !!(cj && cj.ok === true);
    }
  } catch { captchaOk = false; }
  if(!captchaOk) return bad("CAPTCHA","The quick check was not accepted",403);

  /* three reports an hour per address */
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  const hour = Math.floor(Date.now()/3600000);
  const rlKey = "rl:sec:" + ip + ":" + hour;
  const seen = Number(await env.BUDGET.get(rlKey)) || 0;
  if(seen >= 3) return bad("RATE","Too many reports from here. Try again later.",429);
  await env.BUDGET.put(rlKey, String(seen + 1), { expirationTtl: 3600 });

  const id = "ORCA-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2,7).toUpperCase();
  const rec = {
    id, status: "new", kind, severity, url, steps,
    evidence: evidence || "", email: email || "",
    ip_country: (req.cf && req.cf.country) || "", ua: clean(req.headers.get("user-agent"), 200),
    at: new Date().toISOString(),
  };
  await env.BUDGET.put("sec:" + id, JSON.stringify(rec));

  /* tell the owner. A mail problem never loses the report. */
  try {
    const inbox = env.SECURITY_INBOX || "";
    if (env.MAILER && typeof env.MAILER.fetch === "function" && inbox) {
      const first = steps.split(/\\r?\\n/).filter(Boolean).slice(0, 3).join("\\n");
      const mail = ownerAlertMail(rec, first);
      await env.MAILER.fetch("https://mailer.internal/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: inbox, subject: mail.subject, html: mail.html, text: mail.text }),
      });
    }
  } catch (e) { /* the report is already stored */ }

  return new Response(JSON.stringify({ok:true,id}),{status:200,headers:cors});
}

/* The plan that comes with the account: the page never calls the account
   service directly (it has no CORS for us), so the worker asks for it and
   returns only what the page shows. Nothing is cached or stored. */
async function planProxy(req){
  const h = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const auth = req.headers.get("authorization") || "";
  const free = (extra) => new Response(JSON.stringify(Object.assign({ok:false,plan:"free",plan_name:"Free",status:"none",paid_until:null,renews:true},extra||{})),{status:200,headers:h});
  if(!auth.startsWith("Bearer ")) return free({reason:"no_session"});
  let r;
  const dev = {}; for(const k of ["x-ts-device-id","x-ts-device-token"]){ const v = req.headers.get(k); if(v) dev[k] = v.slice(0,200); }
  try { r = await fetch("https://api-v1.tabshark.cv/v1/entitlements",{headers:{authorization:auth,...dev}}); }
  catch(e){ return free({reason:"upstream"}); }
  if(r.status === 401) return new Response(JSON.stringify({ok:false,reason:"invalid_token"}),{status:401,headers:h});
  if(!r.ok) return free({reason:"upstream_" + r.status});
  let j = null;
  try { j = await r.json(); } catch(e){ return free({reason:"bad_body"}); }
  const sp = j && j.student_pass;
  return new Response(JSON.stringify({
    ok: true,
    plan: String((j && j.plan) || "free"),
    plan_name: String((j && j.plan_name) || ""),
    status: String((j && j.status) || "none"),
    paid_until: (j && j.paid_until) || null,
    renews: !(j && j.renews === false),
    student_pass: { active: !!(sp && sp.active) },
  }),{status:200,headers:h});
}

/* Certificate check: the page asks us, we ask the certificate API, and only
   the five fields the page shows go back. Nothing is cached. */
async function verifyProxy(req, env){
  const h = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const u = new URL(req.url);
  const id = String(u.searchParams.get("id") || "").trim().slice(0, 120);
  if(!id) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
  /* a certificate this worker issued lives in KV; the sample certificates the
     API team made stay reachable through their own service */
  if(env && env.BUDGET){
    try {
      const own = await certRecord(env, id.toUpperCase());
      if(own) return new Response(JSON.stringify({ok:true, certificate: own}),{status:200,headers:h});
    } catch(e){ /* fall through to the outside API */ }
  }
  let r;
  try { r = await fetch("https://api.orca.tabshark.cv/v1/certificates/" + encodeURIComponent(id), { headers: { accept: "application/json" } }); }
  catch(e){ return new Response(JSON.stringify({ok:false,error:"upstream"}),{status:502,headers:h}); }
  if(r.status === 429){
    const out = new Response(JSON.stringify({ok:false,error:"rate_limited"}),{status:429,headers:h});
    out.headers.set("retry-after", r.headers.get("retry-after") || "60");
    return out;
  }
  if(r.status === 404) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
  if(!r.ok) return new Response(JSON.stringify({ok:false,error:"upstream"}),{status:502,headers:h});
  let j = null;
  try { j = await r.json(); } catch(e){ return new Response(JSON.stringify({ok:false,error:"upstream"}),{status:502,headers:h}); }
  const c = j && j.certificate;
  if(!c) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
  return new Response(JSON.stringify({ok:true,certificate:{
    name: String(c.name || ""), course: String(c.course || ""),
    issued_on: String(c.issued_on || ""), status: String(c.status || ""),
    issuer: String(c.issuer || ""),
  }}),{status:200,headers:h});
}

/* Shared projects: a link carries a snapshot of the code, not a way into
   anyone's repo. The snapshot is stored under share:<id>; the creator keeps a
   random key that can revoke it, and nothing here can read a repo or a token. */
const SHARE_MAX_BYTES = 64 * 1024;
const SHARE_TTL = 90 * 24 * 3600;

/* Level exams: the lock and the 72-hour window live here, not in the page. The
   account service decides who the caller is; this worker only remembers which
   levels they passed and when they last tried. */
const EXAM_TTL = 60*60*24*400;
async function examWho(auth){
  let r;
  try { r = await fetch("https://api.tabshark.cv/profile/status",{headers:{authorization:auth}}); }
  catch(e){ return {err:"upstream"}; }
  if(r.status === 401) return {err:"invalid_token"};
  if(!r.ok) return {err:"upstream_" + r.status};
  /* The session token is opaque, so the account is named by the one stable
     thing the account service returns for it: the email, hashed so the store
     never holds it in the clear. */
  let prof = {};
  try { prof = await r.json(); } catch(e){ prof = {}; }
  let email = "";
  try {
    const e = await fetch("https://api-v1.tabshark.cv/v1/entitlements",{headers:{authorization:auth}});
    if(e.ok){ const j = await e.json(); email = String((j && j.email) || "").toLowerCase(); }
  } catch(err){}
  if(!email) return {err:"no_id"};
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return {uid: hex.slice(0, 32), name: String((prof && prof.name) || "").trim().slice(0,80)};
}
/* Certificates this worker issues itself. The code is random, not sequential:
   eight characters from an alphabet with no look-alikes, so it cannot be
   guessed and cannot be read wrong off a print. */
const CERT_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function certCode(){
  const a = new Uint8Array(8);
  crypto.getRandomValues(a);
  let out = "";
  for(const b of a) out += CERT_ALPHABET[b % CERT_ALPHABET.length];
  return "ORCA-2026-" + out;
}
async function certRecord(env, code){
  try { const raw = await env.BUDGET.get("cert:" + code); return raw ? JSON.parse(raw) : null; } catch(e){ return null; }
}
async function issueCert(env, uid, name){
  const existing = await env.BUDGET.get("certOf:" + uid);
  if(existing){
    /* a certificate made before we knew the holder's name: put the name on it
       now, so no certificate is ever left anonymous */
    try {
      const raw = await env.BUDGET.get("cert:" + existing);
      const rec = raw ? JSON.parse(raw) : null;
      if(rec && !rec.name && name){
        rec.name = name;
        await env.BUDGET.put("cert:" + existing, JSON.stringify(rec), { expirationTtl: 60*60*24*365 });
      }
    } catch(e){}
    return existing;
  }
  let code = certCode();
  for(let i = 0; i < 5 && await env.BUDGET.get("cert:" + code); i++) code = certCode();
  const rec = { code, name: name || "", course: "Orca — the complete track", track: "Orca — the complete track",
                issued_on: new Date().toISOString().slice(0,10), issuer: "Orca — TabShark", status: "valid" };
  await env.BUDGET.put("cert:" + code, JSON.stringify(rec), { expirationTtl: 60*60*24*365 });
  await env.BUDGET.put("certOf:" + uid, code, { expirationTtl: 60*60*24*365 });
  return code;
}

/* The browser marks a level exam and sends its own score, so a pass proves nothing to anyone else. Since this moment
   a pass gives a badge only; the certificate comes from the watched exams on tabshark.cv. Whoever finished the track
   before it keeps the right to the certificate they were promised. */
const CERT_UNTIL = Date.UTC(2026, 11, 31, 12);
const oldTrack = (passed) => !!passed[3] && Number(passed[3]) < CERT_UNTIL;

async function examApi(req, env){
  const h = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const out = (o, st) => new Response(JSON.stringify(o), {status: st||200, headers: h});
  const auth = req.headers.get("authorization") || "";
  if(!auth.startsWith("Bearer ")) return out({ok:false, reason:"no_session"}, 401);
  if(!env.BUDGET) return out({ok:false, reason:"no_store"}, 503);
  const who = await examWho(auth);
  if(who.err) return out({ok:false, reason:who.err}, who.err === "invalid_token" ? 401 : 502);
  const key = "exam:" + who.uid;
  let rec = {};
  try { rec = JSON.parse(await env.BUDGET.get(key) || "{}") || {}; } catch(e){ rec = {}; }
  const level = Number(new URL(req.url).searchParams.get("level") || 0);
  const now = Date.now();
  const passed = rec.passed || {};
  const tries = rec.tries || {};

  const state = () => {
    const unlockAt = {1:true, 2:!!passed[1], 3:!!passed[2]};
    const nextAt = {};
    for(const n of [1,2,3]){
      const t = tries[n];
      nextAt[n] = t ? Math.max(0, (t + 72*3600*1000) - now) : 0;
    }
    return {ok:true, passed, nextAt, unlockAt};
  };

  if(req.method === "GET"){
    let cert = null;
    try { cert = await env.BUDGET.get("certOf:" + who.uid); } catch(e){}
    /* the track is done but the certificate was never written (an older attempt,
       or a store hiccup): make it now, once */
    /* reading never issues: a certificate is made once, by the pass that earned
       it, so two requests racing across edge locations cannot mint two codes */
    return out(Object.assign({cert, needName: oldTrack(passed) && !cert, name: who.name || ""}, state()));
  }

  let body = {};
  try { body = await req.json(); } catch(e){ return out({ok:false, reason:"bad_body"}, 400); }
  const n = Number(body.level || level);
  if(![1,2,3].includes(n)) return out({ok:false, reason:"bad_level"}, 400);
  if(n > 1 && !passed[n-1]) return out({ok:false, reason:"locked"}, 403);
  const last = tries[n] || 0;
  if(last && now - last < 72*3600*1000) return out({ok:false, reason:"wait", nextAt:(last + 72*3600*1000) - now}, 429);

  const score = Number(body.score || 0);
  const total = Number(body.total || 0);
  const ok = total > 0 && score / total >= 0.75;
  tries[n] = now;
  if(ok && !passed[n]) passed[n] = now;
  try { await env.BUDGET.put(key, JSON.stringify({passed, tries}), {expirationTtl: EXAM_TTL}); }
  catch(e){ return out({ok:false, reason:"no_write"}, 503); }
  let cert = null;
  if(oldTrack(passed)){
    const name = String(body.name || who.name || "").trim().slice(0, 80);
    if(name){
      try { cert = await issueCert(env, who.uid, name); } catch(e){ cert = null; }
    }
  }
  const needName = oldTrack(passed) && !cert;
  return out(Object.assign({ok:true, scored:ok, score, total, cert, needName}, state()));
}

async function certApi(req, env){
  const h = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const out = (o, st) => new Response(JSON.stringify(o), {status: st||200, headers: h});
  if(req.method !== "POST") return out({ok:false, reason:"method"}, 405);
  const auth = req.headers.get("authorization") || "";
  if(!auth.startsWith("Bearer ")) return out({ok:false, reason:"no_session"}, 401);
  if(!env.BUDGET) return out({ok:false, reason:"no_store"}, 503);
  const who = await examWho(auth);
  if(who.err) return out({ok:false, reason:who.err}, who.err === "invalid_token" ? 401 : 502);
  let body = {};
  try { body = await req.json(); } catch(e){ return out({ok:false, reason:"bad_body"}, 400); }
  const name = String((body && body.name) || who.name || "").trim().replace(/\s+/g, " ").slice(0, 80);
  if(name.length < 2) return out({ok:false, reason:"need_name"}, 400);
  let rec = {};
  try { rec = JSON.parse(await env.BUDGET.get("exam:" + who.uid) || "{}") || {}; } catch(e){ rec = {}; }
  const passed = rec.passed || {};
  if(!oldTrack(passed)) return out({ok:false, reason:"not_complete"}, 403);
  /* the name belongs on the account, not only on the certificate */
  if(!who.name){
    try { await fetch("https://api.tabshark.cv/profile/save", { method:"POST",
      headers:{ authorization: auth, "content-type":"application/json" },
      body: JSON.stringify({ name }) }); } catch(e){}
  }
  let code = null;
  try { code = await issueCert(env, who.uid, name); } catch(e){ return out({ok:false, reason:"no_write"}, 503); }
  let certificate = null;
  try { certificate = await certRecord(env, code); } catch(e){}
  return out({ok:true, cert: code, certificate, name});
}

async function shareApi(req, env){
  const h = {"content-type":"application/json; charset=utf-8","cache-control":"no-store"};
  const u = new URL(req.url);
  if(!env.BUDGET) return new Response(JSON.stringify({ok:false,error:"no_store"}),{status:503,headers:h});

  if(req.method === "POST"){
    let body = null;
    try { body = await req.json(); } catch { return new Response(JSON.stringify({ok:false,error:"bad_json"}),{status:400,headers:h}); }
    const files = Array.isArray(body && body.files) ? body.files.slice(0, 12) : [];
    if(!files.length) return new Response(JSON.stringify({ok:false,error:"empty"}),{status:400,headers:h});
    const clean = files.map((f) => ({
      name: String((f && f.name) || "main.orca").replace(/[^A-Za-z0-9._-]/g, "-").slice(0, 40) || "main.orca",
      code: String((f && f.code) || "").slice(0, 40000),
    }));
    const size = clean.reduce((n, f) => n + f.code.length, 0);
    if(size > SHARE_MAX_BYTES) return new Response(JSON.stringify({ok:false,error:"too_big"}),{status:413,headers:h});
    const id = randomId(10);
    const key = randomId(24);
    const rec = { name: String((body && body.name) || "project").slice(0, 60), files: clean, key, at: new Date().toISOString() };
    await env.BUDGET.put("share:" + id, JSON.stringify(rec), { expirationTtl: SHARE_TTL });
    return new Response(JSON.stringify({ok:true, id, key, path:"/s/" + id}),{status:200,headers:h});
  }

  const id = String(u.searchParams.get("id") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 24);
  if(!id) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});

  if(req.method === "DELETE"){
    const key = String(u.searchParams.get("key") || "");
    const raw = await env.BUDGET.get("share:" + id);
    if(!raw) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
    let rec = null;
    try { rec = JSON.parse(raw); } catch {}
    if(!rec || !key || key !== rec.key) return new Response(JSON.stringify({ok:false,error:"forbidden"}),{status:403,headers:h});
    await env.BUDGET.delete("share:" + id);
    return new Response(JSON.stringify({ok:true}),{status:200,headers:h});
  }

  const raw = await env.BUDGET.get("share:" + id);
  if(!raw) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
  let rec = null;
  try { rec = JSON.parse(raw); } catch {}
  if(!rec) return new Response(JSON.stringify({ok:false,error:"not_found"}),{status:404,headers:h});
  return new Response(JSON.stringify({ok:true, project:{ name: rec.name, at: rec.at, files: rec.files }}),{status:200,headers:h});
}

function randomId(n){
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
}

/*__ASSISTANT__*/

const OLD={"/ar/learn/01-hello/":"/ar/learn/lesson-1/","/en/learn/01-hello/":"/en/learn/lesson-1/",
  "/ar/learn/02-values/":"/ar/learn/lesson-2/","/en/learn/02-values/":"/en/learn/lesson-2/",
  "/ar/learn/03-decisions/":"/ar/learn/lesson-3/","/en/learn/03-decisions/":"/en/learn/lesson-3/"};
export default { async fetch(req, env){
  const u=new URL(req.url); let p=decodeURIComponent(u.pathname);
  /* one origin, so a session saved on one host is the session everywhere:
     www goes to the apex, which is what every link on the site already uses */
  if(u.hostname.startsWith("www.")) return Response.redirect("https://"+u.hostname.slice(4)+u.pathname+u.search,301);
  if(p==="/api/assistant") return assistant(req, env);
  if(p==="/api/security-report") return securityReport(req, env);
  if(p==="/api/plan") return planProxy(req);
  if(p==="/api/verify") return verifyProxy(req, env);
  if(p==="/api/share") return shareApi(req, env);
  if(p==="/api/exam") return examApi(req, env);
  if(p==="/api/cert") return certApi(req, env);
  if(OLD[p]) return Response.redirect(u.origin+OLD[p],301);
  if(p==="/ar/book/download/orca-ar.pdf"||p==="/book/download/orca-ar.pdf") return bookFile("ar",false);
  if(p==="/en/book/download/orca-en.pdf"||p==="/book/download/orca-en.pdf") return bookFile("en",false);
  if(p==="/ar/book/download"||p==="/en/book/download"||p==="/book/download"){
    const lg=p==="/en/book/download"?"en":"ar";
    return bookFile(lg,true);
  }
  if(p.startsWith("/books/")) return bookFile(/en\.pdf$/i.test(p)?"en":"ar",false);
  /* a certificate link carries the number in the path: serve the page and let
     it read the number, rather than 404 on a path that is not a file */
  {
    const segs = p.split("/").filter(Boolean);
    const vi = segs.indexOf("verify");
    if(vi >= 0 && segs.length > vi + 1 && !segs[vi + 1].includes(".")){
      const lg = (segs[0] === "ar" || segs[0] === "en") ? segs[0] : "en";
      p = "/" + lg + "/verify/index.html";
    }
  }
  /* /s/<id> is a shared project: the page reads the id from the address */
  {
    const segs = p.split("/").filter(Boolean);
    if(segs.length === 2 && segs[0] === "s" && /^[A-Za-z0-9]{4,24}$/.test(segs[1])) p = "/en/share/index.html";
  }
  if(p.endsWith("/")) p+="index.html";
  if(!F[p] && F[p+"/index.html"]) p=p+"/index.html";
  if(!F[p]){ const seg=p.split("/"); if(seg.length>3 && (seg[1]==="ar"||seg[1]==="en") && seg[2]==="learn") return Response.redirect(u.origin+"/"+seg[1]+"/learn/",302); }
  const f=F[p]||F["/404.html"];
  const body=Uint8Array.from(atob(f.b),c=>c.charCodeAt(0));
  return new Response(body,{status:F[p]?200:404,headers:{"content-type":f.t,"cache-control":p.startsWith("/fonts/")?"public,max-age=31536000,immutable":"no-cache"}});
}};`;
let assist = fs.readFileSync(BASE + "/tools/assistant-worker.js", "utf8");
const sysAr = fs.readFileSync(BASE + "/src/content/assistant/system.ar.txt", "utf8") + "\n\n" + fs.readFileSync(BASE + "/src/content/assistant/facts.ar.txt", "utf8");
const sysEn = fs.readFileSync(BASE + "/src/content/assistant/system.en.txt", "utf8") + "\n\n" + fs.readFileSync(BASE + "/src/content/assistant/facts.en.txt", "utf8");
assist = assist.replace("__SYS_AR__", () => JSON.stringify(sysAr)).replace("__SYS_EN__", () => JSON.stringify(sysEn));
const outScript = script.replace("/*__ASSISTANT__*/", () => assist);
fs.writeFileSync(OUT, outScript);
console.log("files", Object.keys(files).length, "bytes", outScript.length);
