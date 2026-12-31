import fs from "node:fs";
import path from "node:path";

const ROOT = "/workspace/orca";
const L = (lang, en, ar) => (lang === "ar" ? ar : en);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function readText(rel, fallback) {
  try { return fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { return fallback; }
}

export function licensePage(lang) {
  const apache = readText("site/license/LICENSE.txt", "Apache License 2.0");
  const notice = readText("site/license/NOTICE.txt", "Orca Programming Language");
  const ar = lang === "ar";

  return `<section class="band" style="padding-bottom:10px">
  <div class="wrap" style="max-width:900px">
    <img src="/assets/img/apache-feather.svg" alt="Apache" width="28" height="28" style="height:28px;width:28px;margin-bottom:10px">
    <span class="eyebrow">${L(lang, "Licence", "الترخيص")}</span>
    <h1 style="font-size:clamp(30px,3.8vw,44px)">${L(lang, "Orca is licensed under the Apache License 2.0", "أوركا مرخّصة تحت Apache License 2.0")}</h1>
    <p class="lead" style="color:var(--ink-2)">${L(
      lang,
      "Free to use, change and ship, including in commercial products. Keep the notices, and there is no warranty.",
      "استخدمها وعدّلها ووزّعها براحتك، حتى في منتجات تجارية. حافظ على الإشعارات، ومفيش أي ضمان."
    )}</p>

    <div class="lic-badge" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:18px 0 6px">
      <span style="display:inline-flex;align-items:center;gap:8px;border:2px solid var(--ink);background:#fff;padding:8px 14px;box-shadow:4px 4px 0 var(--ink);font-family:var(--mono);font-size:14px">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#2563EB" d="M3 21c6-1 11-4 14-9 2-3 3-6 3-9-3 0-6 1-9 3-5 3-8 8-8 15Z"/><path fill="#F59E0B" d="M3 21c1-6 4-11 9-14 2-1 4-2 6-2-1 2-2 4-4 6-3 3-7 6-11 10Z"/></svg>
        Apache License 2.0
      </span>
      <a class="btn ghost sm" href="https://www.apache.org/licenses/LICENSE-2.0.html" target="_blank" rel="noopener">${L(lang, "The official licence text", "النص الرسمي للترخيص")}</a>
      <a class="btn ghost sm" href="/license/LICENSE.txt" download>LICENSE.txt</a>
      <a class="btn ghost sm" href="/license/NOTICE.txt" download>NOTICE.txt</a>
    </div>

  </div>
</section>

<section class="band" style="padding-top:6px">
  <div class="wrap" style="max-width:900px">
    <div class="lic-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-bottom:22px">
      <div class="card" style="border:2px solid var(--ink);background:#fff;box-shadow:5px 5px 0 var(--ink);padding:16px">
        <h3 style="margin:0 0 8px">${L(lang, "What you can do", "إيه المسموح")}</h3>
        <ul class="lic-ul" style="margin:0;padding-inline-start:18px">
          <li>${L(lang, "Use it in commercial products, closed or open", "تستخدمها في منتجات تجارية، مفتوحة أو مقفولة")}</li>
          <li>${L(lang, "Change it, rename your fork, sell what you build", "تعدّلها، تسمّي النسخة بتاعتك، وتبيع اللي تبنيه")}</li>
          <li>${L(lang, "No permission needed and no fee", "مفيش إذن مطلوب ومفيش فلوس")}</li>
        </ul>
      </div>
      <div class="card" style="border:2px solid var(--ink);background:#fff;box-shadow:5px 5px 0 var(--ink);padding:16px">
        <h3 style="margin:0 0 8px">${L(lang, "What you must keep", "إيه المطلوب منك")}</h3>
        <ul class="lic-ul" style="margin:0;padding-inline-start:18px">
          <li>${L(lang, "The copyright notice and the licence text", "إشعار حقوق النشر ونص الترخيص")}</li>
          <li>${L(lang, "The NOTICE file, if you redistribute", "ملف NOTICE لو بتوزّع")}</li>
          <li>${L(lang, "Say what you changed in the files you changed", "تقول إيه اللي غيّرته في الملفات اللي غيّرتها")}</li>
        </ul>
      </div>
      <div class="card" style="border:2px solid var(--ink);background:#fff;box-shadow:5px 5px 0 var(--ink);padding:16px">
        <h3 style="margin:0 0 8px">${L(lang, "What you should know", "حاجات تعرفها")}</h3>
        <ul class="lic-ul" style="margin:0;padding-inline-start:18px">
          <li>${L(lang, "No warranty: use it at your own risk", "مفيش ضمان: الاستخدام على مسؤوليتك")}</li>
          <li>${L(lang, "The Orca name and logo are not covered by the licence", "اسم أوركا والشعار مش داخلين في الترخيص")}</li>
          <li>${L(lang, "Patents: the licence includes a patent grant", "البراءات: الترخيص فيه منح صريح للبراءات")}</li>
        </ul>
      </div>
    </div>

    <h2 style="margin-bottom:6px">${L(lang, "NOTICE", "ملف NOTICE")}</h2>
    <pre style="border:2px solid var(--ink);background:#fff;box-shadow:4px 4px 0 var(--ink);padding:14px;overflow:auto;font-family:var(--mono);font-size:13.5px;white-space:pre-wrap;margin:0 0 22px">${esc(notice.trim())}</pre>

    <h2 style="margin-bottom:6px">${L(lang, "How to check this", "إزاي تتحقق")}</h2>
    <ul class="lic-ul" style="margin:0 0 22px;padding-inline-start:18px">
      <li>${L(lang, "The Apache Software Foundation does not keep a register of projects that use this licence, so there is no official record to look up.", "مؤسسة Apache مش بتحتفظ بسجل للمشاريع اللي بتستخدم الترخيص، فمفيش سجل رسمي تدوّر فيه.")}</li>
      <li>${L(lang, "What you can check: the LICENSE and NOTICE files in the repository itself.", "اللي تقدر تتأكد منه: ملفَّي LICENSE وNOTICE في المستودع نفسه.")}</li>
      <li>${L(lang, "And that the text here matches the official text published on apache.org.", "وإن النص اللي هنا مطابق للنص الرسمي المنشور على apache.org.")}</li>
    </ul>
    <p style="margin:0 0 22px;display:flex;gap:10px;flex-wrap:wrap">
      <a class="btn ghost sm" href="https://github.com/khaledahmed34567/orca/blob/main/LICENSE" target="_blank" rel="noopener">LICENSE ${L(lang, "on GitHub", "على جيت هاب")}</a>
      <a class="btn ghost sm" href="https://github.com/khaledahmed34567/orca/blob/main/NOTICE" target="_blank" rel="noopener">NOTICE ${L(lang, "on GitHub", "على جيت هاب")}</a>
      <a class="btn ghost sm" href="https://github.com/khaledahmed34567/orca" target="_blank" rel="noopener">${L(lang, "The repository", "المستودع")}</a>
      <a class="btn ghost sm" href="https://www.apache.org/licenses/LICENSE-2.0.html" target="_blank" rel="noopener">${L(lang, "The official text", "النص الرسمي")}</a>
    </p>

    <h2 style="margin-bottom:6px">${L(lang, "The full licence", "نص الترخيص كامل")}</h2>
    <p class="auth-note" style="margin-top:0">${L(lang, "The same text that ships in the repository and in every release.", "نفس النص اللي في الريبو وفي كل إصدار.")}</p>
    <pre style="border:2px solid var(--ink);background:#fff;box-shadow:4px 4px 0 var(--ink);padding:14px;max-height:520px;overflow:auto;font-family:var(--mono);font-size:12.5px;line-height:1.55;white-space:pre-wrap">${esc(apache.trim())}</pre>
    <p style="margin-top:14px"><a href="/${lang}/docs/">${L(lang, "Licences, support and requests", "التراخيص والدعم والطلبات")}</a> · <a href="/${lang}/projects/">${L(lang, "Projects", "المشاريع")}</a></p>
  </div>
</section>`;
}
