/* The Apex keys page: the same account, a project, and a key that is shown
   once. The API lives on api.orca.tabshark.cv; this page only drives it. */

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function keysPage(lang) {
  return `<section class="band" style="padding-bottom:14px">
  <div class="wrap">
    <span class="eyebrow">Apex</span>
    <h1 style="font-size:clamp(30px,3.8vw,46px)">${L(lang, "API keys", "مفاتيح الـAPI")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "A key belongs to one project. It is the only thing the API asks for, so keep it in an environment variable, never in a page or a public repository. The full key is shown once; after that only its first characters are kept.",
      "المفتاح بيخص مشروع واحد. ده الحاجة الوحيدة اللي الـAPI بتطلبها، فسيبه في متغير بيئة، مش في صفحة ولا مستودع عام. المفتاح كامل بيظهر مرة واحدة، وبعد كده بيتحفظ أول حروف منه بس."
    )}</p>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap">
    <div class="keys" data-keys data-api="https://api.orca.tabshark.cv" data-lang="${lang}">

      <div class="keys-step" data-step="signin" hidden>
        <h2>${L(lang, "Sign in first", "سجّل الدخول الأول")}</h2>
        <p>${L(lang, "A key belongs to your Orca account, so the page needs you signed in.", "المفتاح بيتبع حسابك في أوركا، فالصفحة محتاجة تكون مسجّل دخول.")}</p>
        <a class="btn" href="/${lang}/account/">${L(lang, "Go to the account page", "روح لصفحة الحساب")}</a>
      </div>

      <div class="keys-step" data-step="terms" hidden>
        <h2>${L(lang, "The terms, once", "الشروط، مرة واحدة")}</h2>
        <ul class="keys-terms">
          <li>${L(lang, "Free, for learning: 120 requests a minute per key, 10,000 reads and 2,000 writes a day per project.", "مجانًا للتعلم: ١٢٠ طلب في الدقيقة للمفتاح، و١٠ آلاف قراءة و٢٠٠٠ كتابة في اليوم لكل مشروع.")}</li>
          <li>${L(lang, "No abuse, and no reading other people's projects.", "مفيش استغلال، ومفيش قراءة لمشاريع حد تاني.")}</li>
          <li>${L(lang, "No personal or sensitive data: every row is reachable with the key alone.", "مفيش بيانات شخصية أو حساسة: كل صف بيوصله أي حد معاه المفتاح.")}</li>
          <li>${L(lang, "Your rows are yours: deleting a project deletes its rows and keys.", "الصفوف بتاعتك: مسح المشروع بيمسح صفوفه ومفاتيحه.")}</li>
        </ul>
        <button class="btn" type="button" data-accept>${L(lang, "I have read and accept", "قرأت الشروط وموافق")}</button>
      </div>

      <div class="keys-step" data-step="code" hidden>
        <h2>${L(lang, "Confirm it is you", "أكّد إنك أنت")}</h2>
        <p>${L(lang, "We send a six-digit code to the email on your account. It opens the keys for 10 minutes.", "بنبعت كود من ٦ أرقام على إيميل حسابك. بيفتح المفاتيح ١٠ دقايق.")}</p>
        <div class="keys-ts" data-ts></div>
        <button class="btn" type="button" data-send>${L(lang, "Email me a code", "ابعتلي كود")}</button>
        <p class="keys-fine" data-sent hidden>${L(lang, "Sent to", "اتبعت لـ")} <b data-to></b></p>
        <form class="keys-code" data-code-form hidden>
          <label class="fld"><span>${L(lang, "The 6-digit code", "كود الـ٦ أرقام")}</span>
            <input type="text" data-code inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="000000" style="letter-spacing:.35em;font-family:var(--mono)"></label>
          <button class="btn" type="submit">${L(lang, "Confirm", "تأكيد")}</button>
        </form>
      </div>

      <div class="keys-step" data-step="keys" hidden>
        <div class="keys-top">
          <p class="keys-who"><b data-who></b></p>
          <p class="keys-window" data-window></p>
        </div>

        <form class="keys-new" data-new-form>
          <label class="fld"><span>${L(lang, "Project name", "اسم المشروع")}</span>
            <input type="text" data-pname required maxlength="40" placeholder="${L(lang, "my-first-project", "مشروعي-الأول")}"></label>
          <button class="btn" type="submit">${L(lang, "Make a project and a key", "اعمل مشروع ومفتاح")}</button>
        </form>

        <div class="keys-reveal" data-reveal hidden>
          <p class="keys-reveal-h">${L(lang, "This is the only time the key is shown", "دي المرة الوحيدة اللي المفتاح بيظهر فيها")}</p>
          <p class="keys-fine">${L(lang, "Project", "المشروع")}: <b data-rproject></b></p>
          <div class="keys-value"><code data-rkey></code><button class="btn ghost sm" type="button" data-copy>${L(lang, "Copy", "انسخ")}</button></div>
          <p class="keys-fine">${L(lang, "Put it in an environment variable, then close this box.", "حطه في متغير بيئة، وبعدين اقفل الصندوق ده.")}</p>
          <button class="btn ghost sm" type="button" data-reveal-close>${L(lang, "I saved it", "حفظته")}</button>
        </div>

        <h2 style="margin-top:22px">${L(lang, "Your keys", "مفاتيحك")}</h2>
        <table class="keys-table" data-table hidden>
          <thead><tr>
            <th>${L(lang, "Project", "المشروع")}</th>
            <th>${L(lang, "Key", "المفتاح")}</th>
            <th>${L(lang, "Created", "اتعمل")}</th>
            <th>${L(lang, "Last used", "آخر استخدام")}</th>
            <th></th>
          </tr></thead>
          <tbody data-rows></tbody>
        </table>
        <p class="keys-fine" data-empty>${L(lang, "No keys yet.", "مفيش مفاتيح لسه.")}</p>

        <h2 style="margin-top:22px">${L(lang, "Usage", "الاستخدام")}</h2>
        <p class="keys-fine">${L(lang, "Paste a key to see what it used today against the limits.", "الصق مفتاح عشان تشوف استهلاكه النهارده مقابل الحدود.")}</p>
        <form class="keys-usage" data-usage-form>
          <label class="fld"><span>${L(lang, "A key", "مفتاح")}</span>
            <input type="password" data-ukey dir="ltr" placeholder="apex_live_..." autocomplete="off"></label>
          <button class="btn ghost" type="submit">${L(lang, "Check usage", "اعرض الاستخدام")}</button>
        </form>
        <div class="keys-usage-out" data-usage hidden></div>
      </div>

      <p class="keys-msg" data-msg role="status" hidden></p>
      <p class="keys-err" data-err role="alert"></p>
    </div>
  </div>
</section>`;
}
