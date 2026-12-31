/* Licence and development requests: POST /v1/requests on the TabShark API.
   The server sends the confirmation email with the reference number. */

const ERR = {
  INVALID_EMAIL: ["That email does not look right.", "الإيميل ده مش صحيح."],
  MESSAGE_REQUIRED: ["Write a few words about what you need.", "اكتب كام كلمة عن اللي محتاجه."],
  BAD_TYPE: ["Something was wrong with the request. Reload and try again.", "في حاجة غلط في الطلب. اعمل تحديث للصفحة وجرّب تاني."],
  TOO_MANY_REQUESTS: ["Too many requests from here. Try again in a little while.", "طلبات كتير من هنا. جرّب تاني بعد شوية."],
  CAPTCHA_REQUIRED: ["The quick check was not accepted. Try it again.", "التأكيد السريع مش مقبول. جرّبه تاني."],
  captcha: ["The quick check was not accepted. Try it again.", "التأكيد السريع مش مقبول. جرّبه تاني."],
};

document.querySelectorAll("[data-docs]").forEach((form) => {
  const api = form.dataset.api || "https://api.tabshark.cv";
  const kind = form.dataset.kind;
  const ar = form.dataset.lang === "ar";
  const msg = form.querySelector("[data-msg]");
  const btn = form.querySelector('button[type="submit"]');
  const box = form.querySelector("[data-ts]");
  const kindSel = form.querySelector("[data-licence-kind]");
  const devs = form.querySelector("[data-devs]");

  /* The developer count only matters for the commercial-shaped licences. */
  const syncDevs = () => {
    if (!kindSel || !devs) return;
    devs.hidden = !["commercial", "startup", "internal"].includes(kindSel.value);
  };
  if (kindSel) { kindSel.addEventListener("change", syncDevs); syncDevs(); }
  let widget = null;

  const mount = () => {
    if (widget || !window.turnstile || !box) return;
    const holder = box.querySelector(".cf-turnstile");
    try {
      widget = window.turnstile.render(holder, {
        sitekey: holder.dataset.sitekey,
        theme: "light",
        callback: (t) => { form.dataset.token = t; },
        "expired-callback": () => { form.dataset.token = ""; },
        "error-callback": () => { form.dataset.token = ""; },
      });
    } catch { widget = null; }
  };
  if (window.turnstile) mount();
  else window.addEventListener("load", mount, { once: true });

  const say = (text, bad) => { if (msg) { msg.textContent = text; msg.classList.toggle("is-bad", !!bad); } };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = {
      type: kind,
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      subject: form.subject.value.trim(),
      message: form.message.value.trim(),
    };
    if (!body.email || !body.email.includes("@")) { say(ERR.INVALID_EMAIL[ar ? 1 : 0], true); return; }
    if (body.message.length < 5) { say(ERR.MESSAGE_REQUIRED[ar ? 1 : 0], true); return; }
    if (kindSel) {
      const label = kindSel.options[kindSel.selectedIndex].textContent.trim();
      body.subject = `[${label}] ` + body.subject;
      if (devs && !devs.hidden && form.developers) body.message += `\n\n— ${ar ? "عدد المطورين" : "Developers"}: ${form.developers.value}`;
    }
    if (form.dataset.token) body.turnstile_token = form.dataset.token;
    btn.disabled = true;
    say(ar ? "بنبعت…" : "Sending…", false);
    try {
      const r = await fetch(`${api}/v1/requests`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      let data = null;
      try { data = await r.json(); } catch {}
      const rawErr = data && data.error;
      const code = rawErr && (typeof rawErr === "string" ? rawErr : rawErr.message);
      if (!r.ok) {
        if (code === "CAPTCHA_REQUIRED") {
          try { if (widget !== null && window.turnstile) window.turnstile.reset(widget); } catch {}
        }
        const hit = ERR[code];
        say(hit ? hit[ar ? 1 : 0] : (ar ? "مش قادر أبعت الطلب. جرّب تاني." : "Could not send the request. Try again."), true);
        return;
      }
      form.reset();
      try { if (widget !== null && window.turnstile) window.turnstile.reset(widget); } catch {}
      form.dataset.token = "";
      const ref = (data && data.ref) || "";
      say(ar
        ? `وصل الطلب. رقمه المرجعي ${ref} — هيوصلك إيميل استلام، والرد هيوصلك على نفس الإيميل.`
        : `Sent. Your reference is ${ref} — a confirmation email is on its way, and the reply comes to the same address.`, false);
    } catch {
      say(ar ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    } finally {
      btn.disabled = false;
    }
  });
});
