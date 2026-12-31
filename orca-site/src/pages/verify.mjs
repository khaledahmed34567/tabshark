const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function verifyPage(lang) {
  return `<section class="band">
  <div class="wrap" style="max-width:720px">
    <span class="eyebrow">${L(lang, "Certificate", "شهادة")}</span>
    <h1 style="font-size:clamp(28px,3.6vw,42px)">${L(lang, "Verify an Orca certificate", "تحقّق من شهادة أوركا")}</h1>
    <form class="vf-form" data-vf-form style="margin:18px 0 0;display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">
      <label class="fld" style="flex:1 1 300px">
        <span>${L(lang, "The certificate number", "رقم الشهادة")}</span>
        <input type="text" data-vf-input dir="ltr" placeholder="ORCA-2026-XXXXXXXX" autocomplete="off" spellcheck="false">
      </label>
      <button class="btn" type="submit">${L(lang, "Verify", "تحقّق")}</button>
    </form>
    <p class="auth-note" style="margin:10px 0 0">${L(
      lang,
      "It looks like <bdi>ORCA-2026-G6RF8YMJ</bdi>: the letters and numbers printed under the name on the certificate, and in the file we emailed you.",
      "شكله زي <bdi>ORCA-2026-G6RF8YMJ</bdi>: الحروف والأرقام اللي مطبوعة تحت الاسم على الشهادة، وفي الملف اللي اتبعتلك على الإيميل."
    )}</p>
    <div class="vf-card" data-verify data-lang="${lang}" data-state="loading" hidden style="margin-top:18px;border:2px solid var(--ink);background:#fff;box-shadow:6px 6px 0 var(--ink);padding:22px">
      <p class="auth-note" data-vf-msg style="margin:0">${L(lang, "Checking the number…", "بنتحقق من الرقم…")}</p>
      <div data-vf-body hidden>
        <p class="vf-who" data-vf-name style="font-size:22px;font-weight:800;margin:0 0 6px"></p>
        <p class="vf-course" data-vf-course style="margin:0 0 14px;color:var(--ink-2)"></p>
        <div class="vf-rows" style="margin:0 0 18px">
          <div class="vf-row"><span class="vf-k">${L(lang, "Issued", "تاريخ الإصدار")}</span><bdi class="vf-v" data-vf-date dir="ltr"></bdi></div>
          <div class="vf-row"><span class="vf-k">${L(lang, "Issuer", "الجهة")}</span><span class="vf-v" data-vf-issuer></span></div>
          <div class="vf-row"><span class="vf-k">${L(lang, "Number", "الرقم")}</span><bdi class="vf-v" data-vf-id dir="ltr"></bdi></div>
        </div>
        <div class="vf-stamp" data-vf-stamp style="display:inline-block;border:2px solid var(--ink);padding:12px 26px;font-weight:800;font-size:19px;letter-spacing:.08em;box-shadow:4px 4px 0 var(--ink)"></div>
      </div>
      <p class="auth-msg" data-vf-err style="margin-top:12px"></p>
      <p class="auth-note" style="margin-top:14px">${L(
        lang,
        "Anyone can check this page. The certificate number is the one printed on the <bdi>PDF</bdi> that was sent to you.",
        "أي حد يقدر يفتح الصفحة دي ويتحقق. رقم الشهادة هو نفس الرقم اللي مطبوع على ملف الـ<bdi>PDF</bdi> اللي اتبعتلك."
      )}</p>
    </div>
  </div>
</section>
<script type="module" src="/assets/js/verify.js?v=1"></script>`;
}
