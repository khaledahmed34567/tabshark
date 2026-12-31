/* The Apex keys page. The session and its refresh live in auth.js; this file
   only drives api.orca.tabshark.cv. */

import { readSession, freshToken } from "/assets/js/auth.js";

const root = document.querySelector("[data-keys]");
if (root) {
  const API = root.dataset.api;
  const lang = root.dataset.lang || "en";
  const L = (en, ar) => (lang === "ar" ? ar : en);
  const q = (s) => root.querySelector(s);
  const msg = q("[data-msg]");
  const errBox = q("[data-err]");
  const ELEV = "orca.elevated";
  const TS_SITEKEY = "__TURNSTILE_SITEKEY__";

  const say = (s) => { msg.hidden = !s; msg.textContent = s || ""; };
  const fail = (s) => { errBox.textContent = s || ""; };

  const elevated = () => {
    try { const e = JSON.parse(sessionStorage.getItem(ELEV) || "null"); return e && e.exp > Date.now() ? e.token : null; } catch { return null; }
  };
  const setElevated = (token, secs) => sessionStorage.setItem(ELEV, JSON.stringify({ token, exp: Date.now() + secs * 1000 }));
  const dropElevated = () => sessionStorage.removeItem(ELEV);

  async function call(method, path, body, opts = {}) {
    const idToken = await freshToken();
    if (!idToken) throw Object.assign(new Error("session"), { kind: "session" });
    const headers = { authorization: "Bearer " + idToken };
    if (opts.gate) {
      const e = elevated();
      if (!e) throw Object.assign(new Error("otp"), { kind: "otp" });
      headers["x-orca-elevated"] = e;
    }
    if (opts.key) headers["x-api-key"] = opts.key;
    if (body) headers["content-type"] = "application/json";
    const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const kind = j.error === "terms_required" ? "terms" : j.error === "otp_required" ? "otp" : j.error === "captcha" ? "captcha" : "other";
      throw Object.assign(new Error(j.detail || j.error || "HTTP " + r.status), { kind, code: j.error, data: j });
    }
    return j;
  }

  const steps = { signin: q('[data-step="signin"]'), terms: q('[data-step="terms"]'), code: q('[data-step="code"]'), keys: q('[data-step="keys"]') };
  const show = (name) => {
    for (const [k, el] of Object.entries(steps)) if (el) el.hidden = k !== name;
    if (name === "code") tsMount();
  };

  /* Turnstile refuses to render inside a hidden box, so it mounts when the step
     is on screen. Without a token the account service sends no code at all. */
  let tsWidget = null, tsToken = "";
  function tsMount(tries = 0) {
    if (tsWidget !== null) return;
    const holder = q("[data-ts]");
    if (!holder) return;
    if (!window.turnstile || !holder.offsetParent) {
      if (tries < 60) setTimeout(() => tsMount(tries + 1), 250);
      return;
    }
    tsWidget = window.turnstile.render(holder, {
      sitekey: TS_SITEKEY, theme: "light",
      callback: (t) => { tsToken = t; },
      "expired-callback": () => { tsToken = ""; },
      "error-callback": () => { tsToken = ""; },
    });
  }
  (function loadTs() {
    if (!q("[data-ts]") || window.turnstile) { if (window.turnstile) tsMount(); return; }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.defer = true;
    s.onload = () => tsMount();
    document.head.appendChild(s);
  })();

  const fmt = (d) => (d ? new Date(d).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB") : "—");

  async function paintKeys() {
    say("");
    const [projects, keys] = await Promise.all([
      call("GET", "/v1/projects", null, { gate: true }),
      call("GET", "/v1/keys", null, { gate: true }),
    ]);
    const s = readSession() || {};
    q("[data-who]").textContent = s.email || "";
    const rows = q("[data-rows]");
    rows.innerHTML = "";
    const list = keys.keys || [];
    for (const k of list) {
      const tr = document.createElement("tr");
      const live = !k.revoked_at;
      const td = (html) => { const c = document.createElement("td"); c.innerHTML = html; tr.appendChild(c); return c; };
      td(escapeHtml(k.project_name || ""));
      td(`<code>${escapeHtml(k.prefix || "")}…</code>`);
      td(fmt(k.created_at));
      td(k.last_used_at ? fmt(k.last_used_at) : "—");
      const last = td("");
      if (live) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn ghost sm"; b.textContent = L("Revoke", "إلغاء");
        b.addEventListener("click", async () => {
          b.disabled = true;
          try { await call("DELETE", "/v1/keys/" + encodeURIComponent(k.id), null, { gate: true }); await paintKeys(); }
          catch (e) { fail(e.message); b.disabled = false; }
        });
        last.appendChild(b);
      } else last.textContent = L("revoked", "ملغي");
      rows.appendChild(tr);
    }
    q("[data-table]").hidden = list.length === 0;
    q("[data-empty]").hidden = list.length !== 0;
    const exp = (() => { try { return JSON.parse(sessionStorage.getItem(ELEV) || "{}").exp || 0; } catch { return 0; } })();
    const left = Math.max(0, Math.round((exp - Date.now()) / 60000));
    q("[data-window]").textContent = L(`Keys stay open for ${left} more minutes.`, `المفاتيح مفتوحة كمان ${left} دقيقة.`);
    show("keys");
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  async function start() {
    fail("");
    if (!readSession()) { show("signin"); return; }
    try {
      const terms = await call("GET", "/v1/terms");
      if (!terms.accepted) { show("terms"); return; }
      if (!elevated()) { show("code"); return; }
      await paintKeys();
    } catch (e) {
      if (e.kind === "session") { show("signin"); return; }
      if (e.kind === "terms") { show("terms"); return; }
      if (e.kind === "otp") { show("code"); return; }
      fail(e.message);
    }
  }

  q("[data-accept]")?.addEventListener("click", async () => {
    fail("");
    try { await call("POST", "/v1/terms", { accept: true }); show("code"); }
    catch (e) { fail(e.message); }
  });

  q("[data-send]")?.addEventListener("click", async (ev) => {
    fail("");
    const b = ev.currentTarget; b.disabled = true;
    try {
      tsMount();
      if (!tsToken) { await new Promise((r) => setTimeout(r, 1200)); tsMount(); }
      if (!tsToken) {
        const el = root.querySelector('[data-ts] input[name="cf-turnstile-response"]');
        if (el && el.value) tsToken = el.value;
      }
      if (!tsToken) { fail(L("Finish the quick check above, then send again.", "كمّل التأكيد السريع اللي فوق وبعدين ابعت تاني.")); b.disabled = false; return; }
      const r = await call("POST", "/v1/otp:send", { turnstile_token: tsToken });
      tsToken = "";
      q("[data-to]").textContent = r.sent_to || "";
      root.__challenge = r.challenge_id || "";
      q("[data-code-form]").hidden = false;
      q("[data-sent]").hidden = false;
      q("[data-code]").focus();
    } catch (e) {
      if (e.kind === "captcha") { try { if (tsWidget !== null) window.turnstile.reset(tsWidget); } catch {} tsToken = ""; }
      fail(e.message);
    }
    b.disabled = false;
  });

  q("[data-code-form]")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const code = (q("[data-code]").value || "").replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) { fail(L("Enter the six digits.", "اكتب الأرقام الستة.")); return; }
    const b = ev.currentTarget.querySelector("button[type=submit]"); b.disabled = true;
    try {
      const r = await call("POST", "/v1/otp:verify", { challenge_id: root.__challenge || "", code, device_id: (navigator.userAgent || "web").slice(0, 60) });
      setElevated(r.elevated, r.expires_in || 600);
      q("[data-code]").value = "";
      await paintKeys();
    } catch (e) { fail(e.message); }
    b.disabled = false;
  });

  q("[data-new-form]")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const name = q("[data-pname]").value.trim();
    if (!name) return;
    try {
      const r = await call("POST", "/v1/projects", { name }, { gate: true });
      q("[data-rkey]").textContent = r.key.key;
      q("[data-rproject]").textContent = r.project.name;
      q("[data-reveal]").hidden = false;
      q("[data-pname]").value = "";
      await paintKeys();
      q("[data-reveal]").hidden = false;
    } catch (e) { if (e.kind === "otp") { dropElevated(); show("code"); } else fail(e.message); }
  });

  q("[data-copy]")?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(q("[data-rkey]").textContent); say(L("Copied.", "اتنسخ.")); } catch {}
  });
  q("[data-reveal-close]")?.addEventListener("click", () => { q("[data-reveal]").hidden = true; q("[data-rkey]").textContent = ""; say(""); });

  q("[data-usage-form]")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const key = q("[data-ukey]").value.trim();
    if (!key) return;
    const out = q("[data-usage]");
    try {
      const r = await call("GET", "/v1/usage", null, { key });
      out.hidden = false;
      out.innerHTML = renderUsage(r);
    } catch (e) {
      out.hidden = false;
      out.textContent = e.message;
    }
  });

  function renderUsage(u) {
    const num = (v) => (v === undefined || v === null ? "—" : String(v));
    const rows = [
      [L("Reads today", "قراءات النهارده"), num(u.reads), num(u.reads_limit ?? 10000)],
      [L("Writes today", "كتابات النهارده"), num(u.writes), num(u.writes_limit ?? 2000)],
      [L("Rows", "الصفوف"), num(u.rows), num(u.rows_limit ?? 5000)],
    ];
    return `<table class="keys-table"><tbody>${rows.map(([a, b, c]) => `<tr><td>${a}</td><td><b>${b}</b> / ${c}</td></tr>`).join("")}</tbody></table>`;
  }

  start();
}
