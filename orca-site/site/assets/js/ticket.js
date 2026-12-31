/* The OAuth return: GitHub, Google, LinkedIn and Discord all come back to this
   domain with a one-time ticket in the URL. It used to be read only by auth.js,
   which loads on the auth page alone - so a return that landed anywhere else
   dropped the ticket and the visitor saw the sign-in page again with no
   session. Every page loads this, so the ticket is caught wherever it lands. */

(() => {
  const API = "https://api.tabshark.cv";
  const KEY = "orca.session";
  const DKEY = "orca.device";

  const lang = () => (document.documentElement.lang === "ar" ? "ar" : "en");

  const readTicket = () => {
    const hash = (location.hash || "").replace(/^#\/?/, "");
    const hq = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : hash;
    const h = new URLSearchParams(hq);
    const s = new URLSearchParams(location.search || "");
    const named = (params) => {
      for (const key of ["gh_ticket", "ticket", "orca_ticket", "auth_ticket"]) {
        const v = params.get(key);
        if (v) return v;
      }
      /* any provider may name it its own way: take the first *ticket* param */
      for (const [key, v] of params) if (/ticket/i.test(key) && v) return v;
      return "";
    };
    return named(h) || named(s);
  };

  /* the same return can carry a failure instead of a ticket: ?gh=exchange */
  const readFailure = () => {
    const hash = (location.hash || "").replace(/^#\/?/, "");
    const hq = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : hash;
    const h = new URLSearchParams(hq);
    /* the service answers a failed sign-in with ?gh=<reason>&p=<provider> */
    return { reason: h.get("gh") || "", provider: h.get("p") || "" };
  };

  const ticket = readTicket();
  if (!ticket) {
    const why = readFailure();
    if (why.reason || why.provider) {
      /* strip the hash first: the auth page must never see it again */
      try { history.replaceState(null, "", "/"); } catch {}
      const q = new URLSearchParams();
      q.set("oauth_failed", why.reason || "1");
      if (why.provider) q.set("p", why.provider);
      location.replace(`/${lang()}/auth/?${q.toString()}`);
    }
    return;
  }
  /* auth.js skips its own exchange when this one is already running */
  window.__orcaTicket = ticket;

  const cleanUrl = () => {
    try { history.replaceState(null, "", location.pathname + (location.search || "")); } catch {}
  };

  const fail = () => {
    cleanUrl();
    const where = `/${lang()}/auth/?ticket_failed=1`;
    if (location.pathname.replace(/\/+$/, "") !== `/${lang()}/auth`) location.replace(where);
  };

  (async () => {
    let data = null;
    let ok = false;
    try {
      const r = await fetch(`${API}/v1/accounts:ticket`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ticket }),
      });
      data = await r.json().catch(() => null);
      ok = r.ok && !!data && !!data.idToken;
    } catch { ok = false; }
    if (!ok) { fail(); return; }
    try {
      if (data.device_token) localStorage.setItem(DKEY + ".token", data.device_token);
      localStorage.setItem(KEY, JSON.stringify({
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
        email: data.email,
        localId: data.localId,
        name: data.displayName || "",
      }));
    } catch {}
    cleanUrl();
    window.dispatchEvent(new CustomEvent("orca:session"));
    location.replace(`/${lang()}/account/`);
  })();
})();
