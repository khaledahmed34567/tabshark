/* The four doors, and the phone app. Each leaves with a one-time word this tab made, and only a return that carries it is believed. */
(async () => {
  const say = (t, bad) => ($("#s-m").innerHTML = t ? `<p class="msg${bad ? " bad" : ""}">${t}</p>` : "");
  const WHY = { denied: T("You closed the sign-in before it finished.", "قفلت الدخول قبل ما يخلص."), no_email: T("That account has no confirmed email. Confirm one there, or use another account.", "الحساب ده مفيهوش إيميل متأكد. أكّد إيميلك هناك أو استخدم حساب تاني.") };
  $$("[data-door]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); const s = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join(""); store.set("door", s, sessionStorage); location.href = `${ACCOUNTS}/auth/${a.dataset.door}/start?return=apex&s=${s}${AR ? "&l=ar" : ""}`; }));
  const enter = async (ticket, proof) => {
    const d = await call("POST", "/v1/signin", { ticket, device: deviceId(), ...(proof ? { proof } : {}) });
    if (!d.ok) return said(d);
    Me.up = {}; keepSession({ idToken: d.session.idToken, refreshToken: d.session.refreshToken, email: d.session.email, name: d.session.name, dt: d.session.device_token, x: Date.now() + d.session.expires_in * 1000 }); keepUp(d);
    location.replace(BASE + "/console/"); return "";
  };
  if (window.TabSharkDoor && $("#phone")) window.TabSharkDoor({ host: $("#phone"), ask: `${ACCOUNTS}/auth/door`, done: enter });
  const back = new URLSearchParams(location.hash.slice(1));
  if (back.has("ticket") || back.has("error")) {
    history.replaceState(null, "", location.pathname); const mine = store.get("door", sessionStorage); store.set("door", null, sessionStorage);
    if (back.get("error")) return say(WHY[back.get("error")] || T("The sign-in did not finish. Try again.", "الدخول ماكملش. جرّب تاني."), true);
    if (!mine || mine !== back.get("s")) return say(T("This sign-in did not start in this tab. Press a button below.", "الدخول ده مابدأش من الصفحة دي. اضغط زر من اللي تحت."), true);
    say(T("Signing you in…", "بندخّلك…"));
    const no = await enter(back.get("ticket"), back.get("v")); if (no) say(no, true);
  } else if (Me.s && !location.search.includes("again")) location.replace(BASE + "/console/");
})();
