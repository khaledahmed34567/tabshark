/* /verify/<id>: reads the number from the address, asks the site's own worker
   (which asks the certificate API), and shows the result. No session needed. */

const root = document.querySelector("[data-verify]");
if (root) {
  const ar = root.dataset.lang === "ar";
  const msg = root.querySelector("[data-vf-msg]");
  const body = root.querySelector("[data-vf-body]");
  const err = root.querySelector("[data-vf-err]");
  const stamp = root.querySelector("[data-vf-stamp]");

  const idFromPath = () => {
    const parts = location.pathname.split("/").filter(Boolean);
    const i = parts.indexOf("verify");
    const raw = i >= 0 ? parts[i + 1] : "";
    const clean = decodeURIComponent(String(raw || "").replace(/\/+$/, ""));
    /* /verify/index.html is the same page, not a number */
    return /^index\.html?$/i.test(clean) ? "" : clean;
  };

  const show = (text, bad) => {
    if (msg) msg.hidden = true;
    if (err) { err.textContent = text || ""; err.classList.toggle("is-bad", !!bad); }
  };

  const paint = (c) => {
    root.querySelector("[data-vf-name]").textContent = c.name || (ar ? "شهادة لحساب على أوركا" : "A certificate for an Orca account");
    root.querySelector("[data-vf-course]").textContent = c.course || c.track || "";
    const d = c.issued_on ? new Date(c.issued_on) : null;
    root.querySelector("[data-vf-date]").textContent = d && !isNaN(d)
      ? d.toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" })
      : (c.issued_on || "—");
    root.querySelector("[data-vf-issuer]").textContent = c.issuer || "";
    root.querySelector("[data-vf-id]").textContent = idFromPath();
    const revoked = String(c.status || "").toLowerCase() === "revoked";
    stamp.textContent = revoked
      ? (ar ? "ملغاة" : "Revoked")
      : (ar ? "صالحة" : "Valid");
    stamp.style.background = revoked ? "#FDE8E8" : "#E8F7EE";
    stamp.style.color = revoked ? "#9B1C1C" : "#166534";
    stamp.style.borderColor = revoked ? "#9B1C1C" : "#166534";
    body.hidden = false;
    show("", false);
  };

  /* The address may carry no number at all: then the page asks for one
     instead of reporting an error about something the visitor never typed. */
  const form = document.querySelector("[data-vf-form]");
  const input = document.querySelector("[data-vf-input]");
  if (form) {
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const raw = String((input && input.value) || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
      if (!raw) { if (input) input.focus(); return; }
      location.href = "/" + (ar ? "ar" : "en") + "/verify/" + encodeURIComponent(raw);
    });
    if (input && /^[a-z]{2}$/i.test(location.pathname.split("/")[1] || "")) input.value = idFromPath();
  }

  const card = document.querySelector("[data-verify]");

  (async () => {
    const id = idFromPath();
    if (!id) {
      if (card) card.hidden = true;   /* nothing to check yet: the form is the page */
      if (input) input.focus();
      return;
    }
    if (card) card.hidden = false;
    try {
      const r = await fetch(`/api/verify?id=${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
      const j = await r.json().catch(() => null);
      if (r.status === 429) {
        show(ar ? "طلبات كتير على الرقم ده. جرّب تاني بعد دقيقة." : "Too many checks for this number. Try again in a minute.", true);
        return;
      }
      if (r.status === 404 || (j && j.error === "not_found")) {
        show(ar ? "مفيش شهادة بالرقم ده." : "There is no certificate with that number.", true);
        return;
      }
      if (!r.ok || !j || !j.certificate) {
        show(ar ? "مش قادر أتحقق دلوقتي. جرّب تاني." : "Could not check that right now. Try again.", true);
        return;
      }
      paint(j.certificate);
    } catch {
      show(ar ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    }
  })();
}
