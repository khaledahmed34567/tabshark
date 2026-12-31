/* The vulnerability report form: validates in the page, checks the quick
   check, and posts JSON to the site's own worker. Nothing is stored in the
   browser, and the report is never read back from the page. */

const form = document.querySelector("[data-sec-form]");
if (form) {
  const lang = form.dataset.lang === "ar" ? "ar" : "en";
  const ar = lang === "ar";
  const msg = form.querySelector("[data-sec-msg]");
  const submit = form.querySelector("[data-sec-submit]");
  const tsBox = form.querySelector("[data-sec-ts]");
  const say = (t, bad) => { if (msg) { msg.textContent = t; msg.classList.toggle("is-bad", !!bad); } };

  let token = "";
  let widget = null;
  const mount = () => {
    if (widget || !window.turnstile) return;
    const holder = tsBox && tsBox.querySelector(".cf-turnstile");
    if (!holder) return;
    try {
      widget = window.turnstile.render(holder, {
        sitekey: holder.dataset.sitekey,
        theme: "light",
        callback: (t) => { token = t; },
        "expired-callback": () => { token = ""; },
        "error-callback": () => { token = ""; },
      });
    } catch { widget = null; }
  };
  if (window.turnstile) mount();
  else window.addEventListener("load", mount, { once: true });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = (n) => String((form[n] && form[n].value) || "").trim();
    if (v("url").length < 4) { say(ar ? "اكتب فين الثغرة (رابط أو جزء من الموقع)." : "Say where it is: a URL or part of the site.", true); return; }
    if (v("steps").length < 20) { say(ar ? "اكتب خطوات إعادة الإنتاج (جملة على الأقل)." : "Describe how to reproduce it, at least a sentence.", true); return; }
    if (v("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v("email"))) { say(ar ? "الإيميل ده مش صحيح." : "That email does not look right.", true); return; }
    if (!form.agree.checked) { say(ar ? "لازم تأكد إن البلاغ بنية حسنة." : "Confirm the report is in good faith.", true); return; }
    if (!token) { say(ar ? "كمّل التأكيد السريع اللي فوق وبعدين ابعت." : "Finish the quick check above, then send.", true); return; }

    submit.disabled = true;
    say(ar ? "بنبعت…" : "Sending…", false);
    try {
      const r = await fetch("/api/security-report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: v("kind"), severity: v("severity"), url: v("url"),
          steps: v("steps"), evidence: v("evidence"), email: v("email"),
          agree: !!form.agree.checked, turnstile_token: token,
        }),
      });
      const data = await r.json().catch(() => null);
      if (!r.ok || !data || !data.ok) {
        const code = data && data.code;
        if (code === "RATE") { say(ar ? "بلاغات كتير من هنا. جرّب بعد شوية." : "Too many reports from here. Try again later.", true); return; }
        if (code === "CAPTCHA") {
          token = "";
          try { if (widget !== null && window.turnstile) window.turnstile.reset(widget); } catch {}
          say(ar ? "التأكيد السريع مش مقبول. جرّبه تاني." : "The quick check was not accepted. Try it again.", true);
          return;
        }
        say((data && data.message) || (ar ? "البلاغ مابعتش. جرّب تاني." : "The report did not send. Try again."), true);
        return;
      }
      form.reset();
      say(ar
        ? `وصل البلاغ. الرقم المرجعي: ${data.id}. لو كتبت بريدك هيرد عليك حد في خلال ٣ أيام عمل.`
        : `Report received. Reference: ${data.id}. If you left an email, you will hear back within 3 working days.`, false);
    } catch {
      say(ar ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    } finally {
      submit.disabled = false;
    }
  });
}
