const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function securityPage(lang) {
  const kinds = [
    ["auth", L(lang, "Sign-in and accounts", "الدخول والحسابات")],
    ["data", L(lang, "Data or privacy", "بيانات أو خصوصية")],
    ["injection", L(lang, "Code injection", "حقن كود")],
    ["xss", L(lang, "Cross-site scripting", "XSS")],
    ["csrf", L(lang, "Cross-site request forgery", "CSRF")],
    ["rate-limit", L(lang, "Brute force or rate limits", "محاولات متكررة أو حدود المعدل")],
    ["exposure", L(lang, "Something exposed that should not be", "حاجة ظاهرة المفروض متبقاش")],
    ["other", L(lang, "Something else", "حاجة تانية")],
  ];
  const sevs = [
    ["low", L(lang, "Low", "منخفضة")],
    ["medium", L(lang, "Medium", "متوسطة")],
    ["high", L(lang, "High", "عالية")],
    ["critical", L(lang, "Critical", "حرجة")],
  ];
  const opts = (rows) => rows.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");

  return `<section class="band" style="padding-bottom:10px">
  <div class="wrap" style="max-width:860px">
    <span class="eyebrow">${L(lang, "Security", "الأمان")}</span>
    <h1 style="font-size:clamp(30px,3.8vw,44px)">${L(lang, "Found a security problem? Tell us.", "لقيت ثغرة؟ قوللنا.")}</h1>
    <p class="lead" style="color:var(--ink-2)">${L(
      lang,
      "We read every report. If you report in good faith, we will not pursue you, and we will tell you what happened to it.",
      "إحنا بنقرا كل بلاغ. لو بلّغت بنية حسنة مش هنلاحقك قانونيًا، وهنقولك إيه اللي حصل في البلاغ."
    )}</p>
    <ul class="ticks" style="margin-bottom:6px">
      <li>${L(lang, "We reply within 3 working days, and keep you updated until it is fixed.", "بنرد في خلال ٣ أيام عمل، وبنقولك آخر حاجة لحد ما تتصلح.")}</li>
      <li>${L(lang, "Please give us 90 days before you publish anything.", "لو سمحت استنى ٩٠ يوم قبل ما تنشر أي حاجة.")}</li>
      <li>${L(lang, "Do not touch other people's data, do not run destructive tests, and do not attack our users.", "متمسّش بيانات حد تاني، متعملش تجارب مدمّرة، ومتهاجمش مستخدمينا.")}</li>
    </ul>
  </div>
</section>

<section class="band" style="padding-top:0">
  <div class="wrap" style="max-width:860px">
    <form class="card" data-sec-form novalidate data-lang="${lang}" style="border:2px solid var(--ink);background:#fff;box-shadow:6px 6px 0 var(--ink);padding:18px">
      <div class="fld-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px">
        <label class="fld"><span>${L(lang, "The kind of issue", "نوع الثغرة")}</span>
          <select name="kind" required>${opts(kinds)}</select></label>
        <label class="fld"><span>${L(lang, "How serious", "الخطورة")}</span>
          <select name="severity" required>${opts(sevs)}</select></label>
      </div>
      <label class="fld"><span>${L(lang, "Where is it? (URL or part of the site)", "فين بالظبط؟ (رابط أو جزء من الموقع)")}</span>
        <input type="text" name="url" dir="ltr" required maxlength="300" placeholder="https://orca.tabshark.cv/..."></label>
      <label class="fld"><span>${L(lang, "How to reproduce it", "خطوات إعادة الإنتاج")}</span>
        <textarea name="steps" rows="6" required minlength="20" maxlength="4000" placeholder="${L(lang, "Step by step, what you did and what happened.", "خطوة بخطوة: عملت إيه وحصل إيه.")}"></textarea></label>
      <label class="fld"><span>${L(lang, "Proof (text or a link) - optional", "إثبات (نص أو رابط) — اختياري")}</span>
        <textarea name="evidence" rows="3" maxlength="2000"></textarea></label>
      <label class="fld"><span>${L(lang, "Your email, if you want an answer - optional", "بريدك، لو عايز رد — اختياري")}</span>
        <input type="email" name="email" dir="ltr" maxlength="160" autocomplete="email"></label>
      <div class="auth-ts" data-sec-ts>
        <div class="cf-turnstile" data-sitekey="__TURNSTILE_SITEKEY__" data-theme="light" data-size="flexible"></div>
      </div>
      <label class="terms"><input type="checkbox" name="agree">
        <span>${L(lang, "I report this in good faith and I did not touch anyone else's data.", "البلاغ ده بنية حسنة، وملمستش بيانات حد تاني.")}</span></label>
      <button class="btn" type="submit" data-sec-submit>${L(lang, "Send the report", "ابعت البلاغ")}</button>
      <p class="auth-msg" data-sec-msg role="status"></p>
      <p class="auth-note">${L(lang, "Reports are stored privately and are never shown to visitors.", "البلاغات بتتخزن بشكل خاص وعمرها ما بتتعرض لزائر.")}</p>
    </form>
    <p class="auth-note">${L(lang, "Prefer email? security@tabshark.cv", "تفضّل الإيميل؟ security@tabshark.cv")}</p>
  </div>
</section>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
<script type="module" src="/assets/js/security.js?v=1"></script>`;
}
