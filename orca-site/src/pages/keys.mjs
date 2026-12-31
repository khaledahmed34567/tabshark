/* The keys live on the Apex dashboard now; this address stays for the links that point here. */
const L = (lang, en, ar) => (lang === "ar" ? ar : en);
export function keysPage(lang) {
  const to = `https://apex.tabshark.cv/${lang === "ar" ? "ar/" : ""}`;
  return `<section class="band">
  <div class="wrap">
    <span class="eyebrow">Apex</span>
    <h1 style="font-size:clamp(30px,3.8vw,46px)">${L(lang, "Your keys moved to Apex", "مفاتيحك بقت في Apex")}</h1>
    <p class="lead" style="max-width:60ch;color:var(--ink-2)">${L(lang,
      "Projects, keys, tables and images now have a dashboard of their own. It is for students who hold the TabShark student pass, and you sign in with GitHub, Google, LinkedIn or Discord. A key you already have keeps working in Orca.",
      "المشاريع والمفاتيح والجداول والصور بقى ليهم داش بورد لوحدهم. هو للطلاب والطالبات اللي معاهم باقة الطلاب من تابشارك، والدخول بحساب GitHub أو Google أو LinkedIn أو Discord. المفتاح اللي معاك لسه شغال في أوركا.")}</p>
    <p style="display:flex;gap:10px;flex-wrap:wrap;margin-top:24px"><a class="btn" href="${to}console/">${L(lang, "Open the dashboard", "افتح الداش بورد")}</a><a class="btn ghost" href="${to}docs/">${L(lang, "Read the docs", "اقرا الدوكس")}</a></p>
  </div>
</section>`;
}
