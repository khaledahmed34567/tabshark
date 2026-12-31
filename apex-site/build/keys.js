(() => {
  const root = document.getElementById("orca-keys");
  if (!root) return;
  const API = root.dataset.api;
  const ACCOUNTS = "https://api.tabshark.cv";
  const SESSION_KEYS = ["apex.session", "orca.session"];
  const readSession = () => { for (const k of SESSION_KEYS) { const v = localStorage.getItem(k); if (v) return v; } return null; };
  const ELEV = "orca.elevated";
  const ar = document.documentElement.lang === "ar";
  const t = (en, a) => (ar ? a : en);
  const $ = (id) => document.getElementById(id);
  const msg = $("keys-msg"), err = $("keys-err");
  const say = (s) => { if (msg) { msg.hidden = !s; msg.textContent = s; } };
  const fail = (s) => { if (err) err.textContent = s || ""; };

  const session = () => { try { return JSON.parse(readSession() || "null"); } catch { return null; } };
  const elevatedRaw = () => {
    try { const e = JSON.parse(sessionStorage.getItem(ELEV) || "null"); return e && e.exp > Date.now() ? e : null; } catch { return null; }
  };
  const elevated = () => { const e = elevatedRaw(); return e ? e.token : null; };
  const elevatedScope = () => { const e = elevatedRaw(); return e ? (e.scope || "full") : null; };
  const setElevated = (token, secs, scope) => sessionStorage.setItem(ELEV, JSON.stringify({ token, scope: scope || "full", exp: Date.now() + secs * 1000 }));
  const dropElevated = () => sessionStorage.removeItem(ELEV);

  async function token() {
    const s = session();
    if (!s) return null;
    if (s.expiresAt && Date.now() < s.expiresAt - 60000) return s.idToken;
    try {
      const r = await fetch(ACCOUNTS + "/v1/token", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ refresh_token: s.refreshToken || "" }).toString(),
      });
      if (!r.ok) return null;
      const j = await r.json();
      const next = { ...s, idToken: j.id_token || j.idToken || s.idToken, refreshToken: j.refresh_token || s.refreshToken,
                     expiresAt: Date.now() + Number(j.expires_in || 3600) * 1000 };
      localStorage.setItem(readSession() !== null ? SESSION_KEYS[0] : SESSION_KEYS[0], JSON.stringify(next));
      return next.idToken;
    } catch { return null; }
  }

  async function call(method, path, body, { gate = false } = {}) {
    const idToken = await token();
    if (!idToken) throw Object.assign(new Error("session"), { kind: "session" });
    const headers = { authorization: "Bearer " + idToken };
    if (gate) { const e = elevated(); if (!e) throw Object.assign(new Error("otp"), { kind: "otp" }); headers["x-orca-elevated"] = e; }
    if (body) headers["content-type"] = "application/json";
    const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const kind = j.error === "terms_required" ? "terms" : j.error === "otp_required" ? "otp" : j.error === "totp_required" ? "totp" : "other";
      throw Object.assign(new Error(j.detail || j.error || ("HTTP " + r.status)), { kind, code: j.error, data: j });
    }
    return j;
  }

  const stepSignin = $("keys-signin"), stepTerms = $("keys-terms"), stepCode = $("keys-code"), stepTotp = $("keys-totp"), stepKeys = $("keys-keys");
  const show = (el) => { for (const s of [stepSignin, stepTerms, stepCode, stepTotp, stepKeys]) if (s) s.hidden = s !== el; if (el === stepCode) tsMount(); };

  /* The account service only sends a code with a Turnstile token. Same site key as
     the Orca account page, and this page is served from the same domain. */
  const TS_SITEKEY = "0x4AAAAAAHJ6G5cilw3Onjlb";
  let tsWidget = null, tsToken = "";
  function tsMount(tries) {
    if (tsWidget !== null) return;
    const holder = $("code-ts");
    if (!holder) return;
    if (!window.turnstile || !holder.offsetParent) {
      /* Cloudflare fails a widget rendered inside a hidden box, so wait until the step is on screen. */
      if ((tries || 0) < 60) setTimeout(() => tsMount((tries || 0) + 1), 250);
      return;
    }
    tsWidget = window.turnstile.render(holder, {
      sitekey: TS_SITEKEY,
      theme: "light",
      "callback": (tok) => { tsToken = tok; },
      "expired-callback": () => { tsToken = ""; },
      "error-callback": () => { tsToken = ""; },
    });
  }
  (function loadTurnstile() {
    if (!document.getElementById("code-ts")) return;
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.defer = true;
    s.onload = () => { tsMount(); };
    document.head.appendChild(s);
  })();

  async function paintKeys() {
    say("");
    const [projects, keys] = await Promise.all([
      call("GET", "/v1/projects", null, { gate: true }),
      call("GET", "/v1/keys", null, { gate: true }),
    ]);
    $("keys-who").textContent = (session() || {}).email || "";
    const rows = $("keys-rows"); rows.innerHTML = "";
    for (const k of keys.keys) {
      const tr = document.createElement("tr");
      const live = !k.revoked_at;
      tr.innerHTML = `<td>${k.project_name || ""}</td><td><code>${k.prefix}…</code></td><td>${k.name || ""}</td>` +
        `<td>${new Date(k.created_at).toLocaleDateString()}</td>` +
        `<td>${k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : "—"}</td>` +
        `<td>${live ? `<button class="btn" type="button">${t("Revoke", "إلغاء")}</button>` : t("revoked", "ملغي")}</td>`;
      if (live) tr.querySelector("button").addEventListener("click", async () => {
        try { await call("DELETE", "/v1/keys/" + k.id, null, { gate: true }); await paintKeys(); }
        catch (e) { fail(e.message); }
      });
      rows.appendChild(tr);
    }
    $("keys-table").hidden = keys.keys.length === 0;
    const left = Math.max(0, Math.round(((JSON.parse(sessionStorage.getItem(ELEV) || "{}").exp || 0) - Date.now()) / 60000));
    $("keys-window").textContent = t(`Keys stay open for ${left} more minutes.`, `المفاتيح مفتوحة كمان ${left} دقيقة.`);
    show(stepKeys);
    loadData().catch(() => {});
  }

  async function start() {
    fail(""); 
    if (!session()) { say(""); show(stepSignin); return; }
    try {
      const terms = await call("GET", "/v1/terms");
      if (!terms.accepted) { say(""); show(stepTerms); return; }
      if (!elevated()) { say(""); show(stepCode); return; }
      if (elevatedScope() !== "full") { say(""); await openTotp(); return; }
      await paintKeys();
    } catch (e) {
      if (e.kind === "session") { show(stepSignin); return; }
      say(""); fail(e.message);
    }
  }

  $("terms-accept")?.addEventListener("click", async () => {
    fail("");
    try { await call("POST", "/v1/terms", { accept: true }); show(stepCode); }
    catch (e) { fail(e.message); }
  });

  $("code-send")?.addEventListener("click", async () => {
    fail("");
    const b = $("code-send"); b.disabled = true;
    try {
      tsMount();
      if (!tsToken) {
        await new Promise((r) => setTimeout(r, 1200));
        tsMount();
      }
      if (!tsToken) {
        const box = $("code-ts");
        const el = box && box.querySelector('input[name="cf-turnstile-response"]');
        if (el && el.value) tsToken = el.value;
      }
      if (!tsToken) {
        fail(t("Finish the quick check above, then send again.", "كمّل التأكيد السريع اللي فوق وبعدين ابعت تاني."));
        b.disabled = false;
        return;
      }
      const r = await call("POST", "/v1/otp:send", { turnstile_token: tsToken });
      tsToken = "";
      $("code-to").textContent = r.sent_to || "";
      window.__challenge = r.challenge_id || "";
      $("code-form").hidden = false;
      $("code-sent").hidden = false;
      $("code-input").focus();
    } catch (e) {
      if (e.code === "captcha") { try { if (tsWidget !== null) window.turnstile.reset(tsWidget); } catch {} tsToken = ""; }
      fail(e.message);
    }
    b.disabled = false;
  });

  $("code-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const code = ($("code-input").value || "").replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) { fail(t("Enter the six digits.", "اكتب الأرقام الستة.")); return; }
    const btn = $("code-submit"); btn.disabled = true;
    try {
      const r = await call("POST", "/v1/otp:verify", {
        challenge_id: window.__challenge || "", code,
        device_id: (navigator.userAgent || "web").slice(0, 60),
      });
      setElevated(r.elevated, r.expires_in || 600, "email");
      $("code-input").value = "";
      await openTotp();
    } catch (e) { fail(e.message); }
    btn.disabled = false;
  });

  function drawQr(text, holder) {
    if (!holder || !text) return;
    try {
      const m = qrMatrix(text);
      const n = m.length, quiet = 4, total = n + quiet * 2;
      let d = "";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (m[r][c]) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
      }
      holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="220" height="220" shape-rendering="crispEdges" role="img" aria-label="QR">` +
        `<rect width="${total}" height="${total}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
    } catch (e) {
      holder.textContent = "";
    }
  }

  async function openTotp() {
    fail("");
    show(stepTotp);
    try {
      const st = await call("GET", "/v1/totp");
      if (st.enrolled) {
        $("totp-setup").hidden = true;
        $("totp-input").focus();
        return;
      }
      const start = await call("POST", "/v1/totp:start", null);
      $("totp-secret").textContent = start.secret || "";
      $("totp-setup").hidden = false;
      drawQr(start.otpauth_uri || "", $("totp-qr"));
      $("totp-setup-code").focus();
    } catch (e) {
      if (e.kind === "otp") { show(stepCode); return; }
      fail(e.message);
    }
  }

  $("totp-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const code = ($("totp-input").value || "").replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) { fail(t("Enter the six digits.", "اكتب الأرقام الستة.")); return; }
    const btn = $("totp-submit"); btn.disabled = true;
    try {
      const r = await call("POST", "/v1/totp:verify", { code });
      setElevated(r.elevated, r.expires_in || 600, "full");
      $("totp-input").value = "";
      await paintKeys();
    } catch (e) { fail(e.message); }
    btn.disabled = false;
  });

  $("totp-recovery-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const rc = ($("totp-recovery").value || "").trim().toUpperCase();
    if (!rc) return;
    try {
      const r = await call("POST", "/v1/totp:verify", { recovery_code: rc });
      setElevated(r.elevated, r.expires_in || 600, "full");
      $("totp-recovery").value = "";
      await paintKeys();
    } catch (e) { fail(e.message); }
  });

  $("totp-setup-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const code = ($("totp-setup-code").value || "").replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) { fail(t("Enter the six digits.", "اكتب الأرقام الستة.")); return; }
    try {
      const r = await call("POST", "/v1/totp:confirm", { code });
      $("totp-setup").hidden = true;
      $("totp-codes-list").textContent = (r.recovery_codes || []).join("\n");
      $("totp-codes").hidden = false;
      setElevated(r.elevated, r.expires_in || 600, "full");
    } catch (e) { fail(e.message); }
  });

  $("totp-codes-done")?.addEventListener("click", async () => {
    $("totp-codes").hidden = true;
    try { await paintKeys(); } catch (e) { fail(e.message); }
  });

  /* --- your data: projects, tables, rows and images --- */
  let dataProject = null;
  const bytesFmt = (n) => {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  };

  async function loadData() {
    const box = $("keys-data");
    if (!box) return;
    box.hidden = false;
    const r = await call("GET", "/v1/console/projects", null, { gate: true });
    if (r.storage) $("data-storage").textContent = `${bytesFmt(r.storage.used)} / ${bytesFmt(r.storage.limit)}`;
    const holder = $("data-projects");
    holder.innerHTML = "";
    if (!r.projects.length) {
      holder.innerHTML = `<p class="fine">${t("No project yet. Make one above.", "مفيش مشروع لسه. اعمل واحد من فوق.")}</p>`;
      $("data-rows-box").hidden = true;
      $("data-images").innerHTML = "";
      return;
    }
    if (!dataProject || !r.projects.some((p) => p.id === dataProject)) dataProject = r.projects[0].id;
    for (const pr of r.projects) {
      const row = document.createElement("div");
      row.style.cssText = "border:1px solid #e6ded2;border-radius:12px;padding:12px;margin:10px 0";
      const tables = pr.tables.map((tb) =>
        `<button class="btn" type="button" data-table="${tb.name}" style="margin:4px 6px 0 0;padding:4px 10px;font-size:14px">${tb.name} · ${tb.rows}</button>`
      ).join("");
      row.innerHTML = `<p><b>${pr.name}</b> <span class="fine">${bytesFmt(pr.storage_bytes || 0)}</span></p>` +
        (tables || `<p class="fine">${t("No tables yet.", "مفيش جداول لسه.")}</p>`);
      for (const b of row.querySelectorAll("button[data-table]")) {
        b.addEventListener("click", () => { dataProject = pr.id; showRows(pr.id, b.dataset.table); });
      }
      holder.appendChild(row);
    }
    await loadImages(dataProject);
  }

  async function showRows(project, table) {
    const r = await call("GET", `/v1/console/rows?project=${encodeURIComponent(project)}&table=${encodeURIComponent(table)}&limit=50`, null, { gate: true });
    $("data-rows-title").textContent = t(`${r.table} — ${r.total} row${r.total === 1 ? "" : "s"}, newest first`, `${r.table} — ${r.total} صف، الأحدث الأول`);
    $("data-rows").textContent = (r.rows || []).map((x) => JSON.stringify(x)).join("\n") || t("Empty table.", "جدول فاضي.");
    $("data-rows-box").hidden = false;
  }

  async function loadImages(project) {
    const holder = $("data-images");
    holder.innerHTML = "";
    if (!project) return;
    const r = await call("GET", `/v1/console/files?project=${encodeURIComponent(project)}`, null, { gate: true });
    for (const f of r.files || []) {
      const link = await call("POST", `/v1/console/files/${f.id}:link`, null, { gate: true });
      const card = document.createElement("figure");
      card.style.cssText = "margin:0;width:150px";
      card.innerHTML = `<img src="${link.url}" alt="" style="width:150px;height:110px;object-fit:cover;border-radius:10px;border:1px solid #e6ded2">` +
        `<figcaption class="fine" style="font-size:12px">${f.name} · ${bytesFmt(f.bytes)}</figcaption>`;
      const del = document.createElement("button");
      del.className = "btn";
      del.type = "button";
      del.textContent = t("Delete", "امسح");
      del.style.cssText = "padding:2px 8px;font-size:12px;margin-top:4px";
      del.addEventListener("click", async () => {
        try { await call("DELETE", `/v1/console/files/${f.id}`, null, { gate: true }); await loadImages(project); }
        catch (e) { fail(e.message); }
      });
      card.appendChild(del);
      holder.appendChild(card);
    }
  }

  $("data-upload")?.addEventListener("change", async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const msg = $("data-upload-msg");
    if (file.size > 512 * 1024) { msg.textContent = t("That image is bigger than 512 KB.", "الصورة أكبر من ٥١٢ كيلوبايت."); return; }
    msg.textContent = t("Uploading…", "بنرفع…");
    try {
      const data = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result).split(",")[1] || "");
        fr.onerror = rej;
        fr.readAsDataURL(file);
      });
      await call("POST", "/v1/console/files", { project: dataProject, name: file.name, mime: file.type, data }, { gate: true });
      msg.textContent = t("Uploaded.", "اترفعت.");
      await loadImages(dataProject);
      await loadData();
    } catch (e) {
      msg.textContent = e.message;
    }
    ev.target.value = "";
  });

  $("keys-form")?.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    fail("");
    const name = $("keys-pname").value.trim();
    if (!name) return;
    try {
      const r = await call("POST", "/v1/projects", { name }, { gate: true });
      $("keys-value").textContent = r.key.key;
      $("keys-project").textContent = r.project.name;
      $("keys-new").hidden = false;
      $("keys-pname").value = "";
      await paintKeys();
    } catch (e) { if (e.kind === "otp") { dropElevated(); show(stepCode); } else if (e.kind === "totp") { dropElevated(); await openTotp(); } else fail(e.message); }
  });

  $("keys-again")?.addEventListener("click", () => { dropElevated(); show(stepCode); });

  start();
})();
