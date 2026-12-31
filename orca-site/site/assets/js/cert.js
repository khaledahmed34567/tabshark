/* The certificate an account earned: read from the worker, drawn here, with the
   verification link the QR points at. Nothing is issued in the browser. */

import { freshToken, readSession } from "/assets/js/auth.js";

const holder = document.querySelector("[data-cert]");
if (holder) {
  const lang = holder.dataset.lang || "en";
  const L = (en, ar) => (lang === "ar" ? ar : en);

  const render = (c) => {
    const url = location.origin + "/" + lang + "/verify/" + encodeURIComponent(c.code);
    const qr = "https://api.qrserver.com/v1/create-qr-code/?size=150x150&margin=0&data=" + encodeURIComponent(url);
    const d = c.issued_on ? new Date(c.issued_on) : null;
    const date = d && !isNaN(d) ? d.toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" }) : (c.issued_on || "—");
    holder.innerHTML = `<div class="cert-card">
      <div class="cert-main">
        <span class="eyebrow">${L("Certificate", "شهادة")}</span>
        <h3 style="margin:8px 0 4px">${L("Orca — the complete track", "أوركا — المسار الكامل")}</h3>
        <p class="cert-name">${(c.name || "").replace(/</g, "&lt;") || L("Awarded to this account", "ممنوحة للحساب ده")}</p>
        <div class="vf-rows">
          <div class="vf-row"><span class="vf-k">${L("Issued", "تاريخ الإصدار")}</span><bdi class="vf-v" dir="ltr">${date}</bdi></div>
          <div class="vf-row"><span class="vf-k">${L("Issuer", "الجهة")}</span><span class="vf-v">${c.issuer || "Orca — TabShark"}</span></div>
          <div class="vf-row"><span class="vf-k">${L("Number", "الرقم")}</span><bdi class="vf-v" dir="ltr">${c.code}</bdi></div>
        </div>
        <p style="margin:14px 0 0"><a class="btn sm" href="/${lang}/verify/${encodeURIComponent(c.code)}">${L("Check this certificate", "تحقّق من الشهادة")}</a></p>
      </div>
      <div class="cert-qr">
        <img src="${qr}" alt="${L("QR code to the verification page", "كود QR لصفحة التحقق")}" width="150" height="150" loading="lazy">
        <span class="fine">${L("Scan to verify", "امسح للتحقق")}</span>
      </div>
    </div>`;
  };

  (async () => {
    if (!readSession()) {
      holder.innerHTML = `<p class="fine" style="margin:0">${L("Sign in to see your certificate.", "سجّل الدخول عشان تشوف شهادتك.")}</p>`;
      return;
    }
    try {
      const token = await freshToken();
      const r = await fetch("/api/exam", { headers: { authorization: "Bearer " + token } });
      const j = await r.json();
      if (j && j.cert) {
        const cr = await fetch("/api/verify?id=" + encodeURIComponent(j.cert));
        const cj = await cr.json().catch(() => null);
        if (cj && cj.certificate) render(cj.certificate);
        else holder.innerHTML = `<p class="fine" style="margin:0">${L("Your certificate is being issued. Refresh in a moment.", "شهادتك بتتصدر. حدّث الصفحة بعد لحظة.")}</p>`;
      } else {
        holder.innerHTML = `<p class="fine" style="margin:0">${L("Certificates come from the Orca courses on TabShark, after a watched exam.", "الشهادات بتيجي من كورسات أوركا على تابشارك، بعد امتحان مراقَب.")}</p>`;
      }
    } catch {
      holder.innerHTML = `<p class="fine" style="margin:0">${L("Could not reach the certificate service.", "مش قادر أوصل لخدمة الشهادات.")}</p>`;
    }
  })();
}
