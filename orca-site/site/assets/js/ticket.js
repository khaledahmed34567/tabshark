/* Signing in with the TabShark phone app (door.js), or with GitHub, Google, LinkedIn or Discord. The button leaves with a one-time word this tab made; the
   account service sends the visitor back to /<lang>/auth/#ticket=...&s=<the word>, and only a return that carries it is
   believed, so nobody can sign you in to an account of theirs by a link. The ticket works once, for two minutes. */
(() => {
  const API = "https://api.tabshark.cv", KEY = "orca.session", DKEY = "orca.device", lang = document.documentElement.lang === "ar" ? "ar" : "en";
  const box = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch {} } };
  const onAuth = /^\/(ar|en)\/auth\/?$/.test(location.pathname);

  /* where the visitor was when we asked for an account, to go back there after */
  if (onAuth && document.referrer) { try { const r = new URL(document.referrer); if (r.origin === location.origin && !/^\/(ar|en)\/(auth|account)\//.test(r.pathname)) box.set("orca.after", r.pathname + r.search); } catch {} }

  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-provider]"); if (!a) return;
    e.preventDefault();
    const s = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join("");
    box.set("orca.door", JSON.stringify({ s, p: a.dataset.provider }));
    location.href = `${API}/auth/${a.dataset.provider}/start?return=orca&l=${lang}&s=${s}`;
  });

  /* the ticket becomes a session, kept the way auth.js reads it. Answers with "" or with why it did not. */
  const enter = async (ticket, verifier) => {
    let id = ""; try { id = localStorage.getItem(DKEY + ".id") || ""; if (!/^[A-Za-z0-9_-]{16,64}$/.test(id)) localStorage.setItem(DKEY + ".id", (id = crypto.randomUUID())); } catch {}
    let a = null, why = "expired";
    try {
      const r = await fetch(`${API}/auth/github/ticket`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ticket, deviceId: id, ...(verifier ? { verifier } : {}) }) });
      const d = await r.json().catch(() => null); a = r.ok && d && d.auth;
    } catch { why = "offline"; }
    if (!a || !a.idToken) return why;
    try {
      if (a.deviceToken) localStorage.setItem(DKEY + ".token", a.deviceToken);
      localStorage.setItem(KEY, JSON.stringify({ idToken: a.idToken, refreshToken: a.refreshToken, expiresAt: Date.now() + Number(a.expiresIn || 3600) * 1000, email: a.email, localId: a.localId, name: a.displayName || "" }));
    } catch {}
    const after = box.get("orca.after"); box.set("orca.after", null);
    location.replace(after && /^\/(ar|en)\//.test(after) ? after : `/${lang}/account/`); return "";
  };
  /* door.js is lower in the page than this file, so the button waits for it */
  addEventListener("DOMContentLoaded", () => { const host = document.querySelector("[data-phone]"); if (host && window.TabSharkDoor) window.TabSharkDoor({ host, ask: `${API}/auth/door`, done: async (t, v) => ((await enter(t, v)) ? (lang === "ar" ? "مفتحش. اطلب كود جديد." : "It did not open. Ask for a new code.") : "") }); });

  const h = new URLSearchParams((location.hash || "").replace(/^#\/?/, ""));
  if (!onAuth || !(h.has("ticket") || h.has("error"))) return;
  let door = null; try { door = JSON.parse(box.get("orca.door")); } catch {}
  box.set("orca.door", null);
  const clean = (q) => history.replaceState(null, "", location.pathname + (q || ""));
  const failed = (why) => { const p = door && door.p; clean(`?oauth_failed=${encodeURIComponent(why)}${p ? "&p=" + p : ""}`); window.dispatchEvent(new CustomEvent("orca:signin-failed")); };
  if (h.get("error")) return failed(h.get("error"));
  if (!door || door.s !== h.get("s")) return failed("other_tab");
  clean(); document.documentElement.classList.add("signing-in");

  enter(h.get("ticket")).then((why) => { document.documentElement.classList.remove("signing-in"); if (why) failed(why); });
})();
