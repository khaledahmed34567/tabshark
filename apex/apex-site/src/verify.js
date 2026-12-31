{
  const show = async (id) => {
    const o = $("#v-o"); o.innerHTML = `<p class="note">${T("Looking…", "بندوّر…")}</p>`;
    try {
      const r = await fetch("/v1/certificates/" + encodeURIComponent(id)), d = await r.json();
      if (d.ok) { const c = d.certificate, good = c.status === "valid"; o.innerHTML = `<div class="sheet"><p class="note">${good ? T("This certificate is real and stands.", "الشهادة دي حقيقية وسارية.") : T("This certificate was real, and has been withdrawn.", "الشهادة دي كانت حقيقية، واتسحبت.")}</p><h2 style="font-family:RB;margin:8px 0"><bdi>${esc(c.name)}</bdi></h2><p><bdi>${esc(c.course)}</bdi> · <bdi>${esc(c.issued_on)}</bdi></p><p class="note"><bdi>${esc(c.issuer)}</bdi></p></div>`; }
      else o.innerHTML = `<p class="msg bad">${d.error === "rate_limited" ? T("Too many tries. Wait a minute.", "محاولات كتير. استنى دقيقة.") : T("No certificate has this number. Check the letters and try again.", "مفيش شهادة بالرقم ده. راجع الحروف وجرّب تاني.")}</p>`;
    } catch { o.innerHTML = `<p class="msg bad">${T("Could not reach the server. Try again.", "ماقدرناش نوصل للسيرفر. جرّب تاني.")}</p>`; }
  };
  $("#v-f").onsubmit = (e) => { e.preventDefault(); const v = $("#v-i").value.trim(); if (v) show(v); };
  const m = /\/verify\/([^/]+)/.exec(location.pathname); if (m) { const id = decodeURIComponent(m[1]); $("#v-i").value = id; show(id); }
}
