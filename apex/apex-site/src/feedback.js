/* The rating page and the live check. */
{
  const post = async (path, b) => { try { const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }), d = await r.json(); return { ...d, ok: r.ok && d.ok }; } catch { return { ok: false }; } };
  const no = (d) => `<p class="msg bad">${{ rate_limited: T("That is a lot for now. Try again a little later.", "كفاية كده دلوقتي. جرّب تاني بعد شوية."), bad_request: T("Check the email and the stars, then send again.", "راجع الإيميل والنجوم وابعت تاني."), feedback_off: T("This is not switched on right now.", "دي مش شغالة دلوقتي.") }[d.error] || T("Could not reach the server. Try again.", "ماقدرناش نوصل للسيرفر. جرّب تاني.")}</p>`;

  const f = $("#f-f");
  if (f) {
    const stars = $$("#f-s button"), sun = $("#f-sun"); let v = 0;
    const show = (n) => { stars.forEach((b, i) => { b.classList.toggle("on", i < n); b.setAttribute("aria-checked", i + 1 === v); b.tabIndex = i + 1 === (v || 1) ? 0 : -1; }); sun.style.transform = `translateY(${-n * 40}px)`; };
    stars.forEach((b, i) => { b.onmouseenter = () => show(i + 1); b.onmouseleave = () => show(v); b.onclick = () => { v = i + 1; show(v); }; });
    $("#f-s").onkeydown = (e) => { const s = { ArrowUp: 1, ArrowDown: -1, ArrowRight: AR ? -1 : 1, ArrowLeft: AR ? 1 : -1 }[e.key]; if (!s) return; e.preventDefault(); v = Math.max(1, Math.min(5, v + s)); show(v); stars[v - 1].focus(); };
    const done = () => { f.hidden = true; $("#f-o").innerHTML = `<h2>${T("It arrived. Thank you.", "وصل. شكرًا ليك.")}</h2><p>${T("If you left an email, we may write back.", "لو سبت إيميل ممكن نرد عليك.")}</p>`; };
    show(0); if (localStorage.getItem("apex.rated")) { show(5); done(); }
    f.onsubmit = async (e) => {
      e.preventDefault(); if (!v) { $("#f-o").innerHTML = `<p class="msg bad">${T("Pick a star first.", "اختار نجمة الأول.")}</p>`; return stars[0].focus(); }
      const b = $("form .btn"); b.disabled = true; const d = await post("/v1/feedback", { stars: v, comment: $("#f-c").value, name: $("#f-n").value, email: $("#f-e").value, page: location.pathname }); b.disabled = false;
      if (!d.ok) return ($("#f-o").innerHTML = no(d)); localStorage.setItem("apex.rated", "1"); done();
    };
  }

  const c = $("#c-f");
  if (c) c.onsubmit = async (e) => {
    e.preventDefault(); const b = $("button", c), o = $("#c-o"); b.disabled = true; o.innerHTML = ""; $$("#c-t li").forEach((x) => { x.classList.remove("on"); $("b", x).textContent = "–"; });
    const d = await post("/v1/check", { text: $("#c-i").value || "Apex" }); b.disabled = false; if (!d.ok) return (o.innerHTML = no(d));
    $$("#c-t li").forEach((x, i) => setTimeout(() => { x.classList.add("on"); $("b", x).textContent = d[x.dataset.k] + " ms"; }, i * 260));
    setTimeout(() => (o.innerHTML = `<p class="msg">${d.same ? T("Awake. What came back is ", "صاحية. اللي رجع هو ") : T("It answered, but gave back ", "ردت، بس رجّعت ")}<bdi>${esc(d.text)}</bdi></p>`), 800);
  };
}
