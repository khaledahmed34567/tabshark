const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function sharePage(lang) {
  return `<section class="band">
  <div class="wrap" style="max-width:920px">
    <span class="eyebrow">${L(lang, "Shared project", "مشروع مشترك")}</span>
    <h1 style="font-size:clamp(26px,3.4vw,40px)" data-sh-name>${L(lang, "A shared Orca project", "مشروع أوركا مشترك")}</h1>
    <p class="lead" style="color:var(--ink-2)" data-sh-meta>${L(lang, "Reading the link…", "بنقرا اللينك…")}</p>
    <div class="pg-tabs" data-sh-tabs></div>
    <div class="win" style="margin-top:10px"><div class="win-bar"><i></i><i></i><i></i><b data-sh-file>main.orca</b></div>
      <pre class="allow-select" data-sh-code style="max-height:520px;overflow:auto;margin:0"> </pre></div>
    <div class="pg-bar" style="margin-top:12px">
      <button class="pc" type="button" data-sh-copy>${L(lang, "Copy the code", "انسخ الكود")}</button>
      <button class="pc" type="button" data-sh-open>${L(lang, "Take a copy into the playground", "خد نسخة في الملعب")}</button>
    </div>
    <p class="auth-note" data-sh-note>${L(lang, "This link is read-only: it shows a snapshot of the code. Nothing here changes the original project.", "اللينك ده للقراءة بس: بيعرض صورة من الكود. أي تعديل هنا مش بيغيّر المشروع الأصلي.")}</p>
    <p class="auth-msg" data-sh-err></p>
  </div>
</section>
<script type="module" src="/assets/js/share.js?v=1"></script>`;
}
