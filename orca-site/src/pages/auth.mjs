import { SITE, ICONS } from "../layout.mjs";

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function authPage(lang, opts = {}) {
  const isAccount = !!opts.account;
  return `<section class="band" style="padding-bottom:14px">
  <div class="wrap auth-wrap">
    <div class="auth-copy">
      <span class="eyebrow">${L(lang, "Account", "الحساب")}</span>
      <h1 style="font-size:clamp(30px,3.8vw,46px)">${isAccount
        ? L(lang, "Your account", "حسابك")
        : L(lang, "Your Orca account, signed in here.", "حسابك في أوركا، من هنا.")}</h1>
      <p class="lead" style="color:var(--ink-2)">${L(
        lang,
        "The same account as TabShark: same email, same password, one profile. Sign in on this page and you stay on this page.",
        "نفس حساب تابشارك: نفس الإيميل ونفس الباسورد وبروفايل واحد. سجّل الدخول في الصفحة دي وتفضل في الصفحة دي."
      )}</p>
      <ul class="ticks">
        <li>${L(lang, "Your progress in every lesson, saved on the account", "تقدمك في كل درس، محفوظ على الحساب")}</li>
        <li>${L(lang, "The two book PDFs", "نسختي الكتاب PDF")}</li>
        <li>${L(lang, "Your saved programs in the playground", "برامجك المحفوظة في الـplayground")}</li>
      </ul>
    </div>
    <div class="auth-card" data-auth${isAccount ? " data-account-page" : ""} data-api="${SITE.api}" data-lang="${lang}">
      <div class="auth-tabs" role="tablist">
        <button class="auth-tab is-on" type="button" data-tab="in" role="tab" aria-selected="true">${L(lang, "Sign in", "دخول")}</button>
        <button class="auth-tab" type="button" data-tab="up" role="tab" aria-selected="false">${L(lang, "Create account", "حساب جديد")}</button>
      </div>

      <form class="auth-form" data-form novalidate>
        <label class="fld">
          <span>${L(lang, "Email", "الإيميل")}</span>
          <input type="email" name="email" autocomplete="email" required dir="ltr" placeholder="you@example.com">
          <small class="fld-err" data-err="email"></small>
        </label>
        <label class="fld">
          <span>${L(lang, "Password", "الباسورد")}</span>
          <span class="pw-wrap">
            <input type="password" name="password" autocomplete="current-password" required minlength="8" dir="ltr" placeholder="${L(lang, "at least 8 characters", "٨ حروف على الأقل")}">
            <button class="pw-eye" type="button" data-eye aria-label="${L(lang, "Show password", "إظهار الباسورد")}">${L(lang, "Show", "إظهار")}</button>
          </span>
          <span class="pw-meter" data-meter hidden><i></i><i></i><i></i><small data-meter-text></small></span>
          <small class="fld-err" data-err="password"></small>
        </label>
        <label class="fld" data-only-up hidden>
          <span>${L(lang, "Name", "الاسم")}</span>
          <input type="text" name="name" autocomplete="name" minlength="2">
          <small class="fld-err" data-err="name"></small>
        </label>
        <label class="fld" data-only-up hidden>
          <span>${L(lang, "Phone", "الموبايل")}</span>
          <input type="tel" name="phone" autocomplete="tel" dir="ltr" minlength="8" placeholder="+20 10 0000 0000">
          <small class="fld-err" data-err="phone"></small>
        </label>
        <label class="terms" data-only-up hidden>
          <input type="checkbox" name="terms">
          <span>${L(lang, "I read and accept the", "قريت وموافق على")} <a href="/${lang}/docs/" target="_blank" rel="noopener">${L(lang, "licence terms", "شروط الترخيص")}</a>.</span>
          <small class="fld-err" data-err="terms"></small>
        </label>
        <div class="auth-ts" data-ts hidden>
          <div class="cf-turnstile" data-sitekey="__TURNSTILE_SITEKEY__" data-theme="light" data-size="flexible"></div>
        </div>
        <button class="btn" type="submit" data-submit>${L(lang, "Sign in", "دخول")}</button>
        <button class="auth-forgot" type="button" data-forgot>${L(lang, "Forgot the password, or this account has none yet?", "نسيت الباسورد، أو الحساب لسه ملهوش باسورد؟")}</button>
        <p class="auth-msg" data-msg role="status"></p>
      </form>

      <form class="auth-form auth-otp" data-otp hidden novalidate>
        <p class="auth-note" data-otp-to></p>
        <label class="fld">
          <span>${L(lang, "The 6-digit code", "كود الـ٦ أرقام")}</span>
          <input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
                 pattern="[0-9]{6}" dir="ltr" placeholder="000000" style="letter-spacing:.35em;font-family:var(--mono)">
        </label>
        <button class="btn" type="submit" data-otp-submit>${L(lang, "Confirm and sign in", "أكّد وادخل")}</button>
        <button class="btn ghost sm" type="button" data-otp-back>${L(lang, "Back", "رجوع")}</button>
        <p class="auth-msg" data-otp-msg role="status"></p>
      </form>

      <form class="auth-form auth-reset" data-reset hidden novalidate>
        <p class="auth-note" data-reset-lead></p>
        <label class="fld" data-reset-email>
          <span>${L(lang, "Email", "الإيميل")}</span>
          <input type="email" name="email" autocomplete="email" dir="ltr" placeholder="you@example.com">
        </label>
        <div class="auth-ts" data-reset-ts hidden>
          <div class="cf-turnstile" data-sitekey="__TURNSTILE_SITEKEY__" data-theme="light" data-size="flexible"></div>
        </div>
        <label class="fld" data-reset-code hidden>
          <span>${L(lang, "The 6-digit code", "كود الـ٦ أرقام")}</span>
          <input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
                 pattern="[0-9]{6}" dir="ltr" placeholder="000000" style="letter-spacing:.35em;font-family:var(--mono)">
        </label>
        <label class="fld" data-reset-pw hidden>
          <span>${L(lang, "The new password", "الباسورد الجديد")}</span>
          <input type="password" name="password" autocomplete="new-password" minlength="8" dir="ltr" placeholder="${L(lang, "at least 8 characters", "٨ حروف على الأقل")}">
        </label>
        <label class="fld" data-reset-pw2 hidden>
          <span>${L(lang, "Confirm the new password", "تأكيد الباسورد الجديد")}</span>
          <input type="password" name="password2" autocomplete="new-password" dir="ltr">
        </label>
        <button class="btn" type="submit" data-reset-submit>${L(lang, "Send the code", "ابعت الكود")}</button>
        <button class="btn ghost sm" type="button" data-reset-back>${L(lang, "Back to sign in", "رجوع للدخول")}</button>
        <p class="auth-msg" data-reset-msg role="status"></p>
      </form>

      <div class="auth-me" data-me hidden>
        <h3 style="margin-bottom:4px">${L(lang, "Signed in", "أنت داخل")}</h3>
        <p class="auth-who" data-who></p>
        <p class="auth-plan" data-plan hidden><span data-plan-line></span></p>
        <div class="auth-prog" data-prog hidden>
          <p class="auth-note" data-prog-line></p>
          <button class="btn ghost sm" type="button" data-sync>${L(lang, "Save my progress to the account", "احفظ تقدمي على الحساب")}</button>
          <p class="auth-msg" data-sync-msg role="status"></p>
        </div>
        <div class="auth-fields" data-profile hidden>
          <p class="auth-note">${L(lang, "Finish your profile to keep it the same as on TabShark.", "كمّل بروفايلك عشان يفضل زي تابشارك.")}</p>
          <label class="fld"><span>${L(lang, "Name", "الاسم")}</span><input type="text" name="name" autocomplete="name" minlength="2"></label>
          <label class="fld"><span>${L(lang, "Phone", "الموبايل")}</span><input type="tel" name="phone" autocomplete="tel" dir="ltr" minlength="8"></label>
          <button class="btn ghost sm" type="button" data-save-profile>${L(lang, "Save profile", "احفظ البروفايل")}</button>
          <p class="auth-msg" data-pmsg role="status"></p>
        </div>
        <button class="btn ghost sm" type="button" data-signout>${L(lang, "Sign out", "خروج")}</button>
      </div>

      <div class="auth-social" data-social>
        <p class="auth-or"><span>${L(lang, "or continue with", "أو كمّل بـ")}</span></p>
        <p class="auth-note" style="margin:-2px 0 10px">${L(
          lang,
          "If your account was created with Google or GitHub, sign in with their button. You can add a password from the link above and then use either one.",
          "لو حسابك معمول بجوجل أو جيت هاب، ادخل من زرارهم. وتقدر تضيف باسورد من اللينك اللي فوق وتدخل بالاتنين بعد كده."
        )}</p>
        <div class="soc-grid">
          <a class="soc" data-provider="github" href="${SITE.api}/auth/github/start?return=https://orca.tabshark.cv">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#181717" d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 4.8 18 5.1 18 5.1c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z"/></svg>
            <span>${L(lang, "Continue with GitHub", "متابعة بجيت هاب")}</span>
          </a>
          <a class="soc" data-provider="google" href="${SITE.api}/auth/google/start?return=https://orca.tabshark.cv">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z"/><path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.6 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.6l3.8-3Z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.6 11.6 0 0 0 12 0 12 12 0 0 0 1.8 6.4l3.8 3C6.5 6.7 9 4.8 12 4.8Z"/></svg>
            <span>${L(lang, "Continue with Google", "متابعة بجوجل")}</span>
          </a>
          <a class="soc" data-provider="linkedin" href="${SITE.api}/auth/linkedin/start?return=https://orca.tabshark.cv">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#0A66C2" d="M20.4 20.4h-3.5v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6h.1a3.7 3.7 0 0 1 3.3-1.8c3.5 0 4.2 2.3 4.2 5.3v6.3ZM5.3 7.4a2 2 0 1 1 0-4.1 2 2 0 0 1 0 4.1ZM7.1 20.4H3.6V9h3.5v11.4Z"/></svg>
            <span>${L(lang, "Continue with LinkedIn", "متابعة بلينكد إن")}</span>
          </a>
          <a class="soc" data-provider="discord" href="${SITE.api}/auth/discord/start?return=https://orca.tabshark.cv">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#5865F2" d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.3.6a14.6 14.6 0 0 0-6.2 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.3 13.7.2 18.2a19.9 19.9 0 0 0 6 3l.8-1.3c-.6-.2-1.2-.5-1.8-.8l.4-.3a14.2 14.2 0 0 0 12.8 0l.4.3c-.6.3-1.2.6-1.8.8l.8 1.3a19.9 19.9 0 0 0 6-3c.6-5.2-.6-9.8-3.5-13.8ZM8.2 15.4c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm7.6 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>
            <span>${L(lang, "Continue with Discord", "متابعة بديسكورد")}</span>
          </a>
        </div>
      </div>

      <p class="auth-note">${L(
        lang,
        "Orca talks to the TabShark account service directly; your password is never stored in this page.",
        "أوركا بتكلم خدمة حسابات تابشارك مباشرة؛ الباسورد بتاعك مش بيتخزن في الصفحة دي."
      )}</p>
    </div>
  </div>
</section>
<section class="band paper">
  <div class="wrap">
    <div class="card" style="margin-bottom:16px">
      <h2 style="font-size:clamp(20px,2.4vw,26px);margin:0 0 10px">${L(lang, "Your certificate", "شهادتك")}</h2>
      <div data-cert data-lang="${lang}"><p class="fine" style="margin:0">${L("Checking…", "بنتحقق…")}</p></div>
    </div>
    <div class="card">
      <h2 style="font-size:clamp(20px,2.4vw,26px);margin:0 0 10px">${L(lang, "Your badges", "شاراتك")}</h2>
      <div data-badges data-lang="${lang}" style="display:flex;gap:8px;flex-wrap:wrap"></div>
      <p class="fine" style="margin:12px 0 0">${L("A badge comes with a passed level exam. The certificate comes at the end of the whole track.", "الشارة بتيجي مع نجاح امتحان المستوى. والشهادة في آخر المسار كله.")}</p>
    </div>
  </div>
</section>
<section class="band paper">
  <div class="wrap">
    <div class="card">
      <span class="eyebrow">Apex</span>
      <h2 style="font-size:clamp(22px,2.6vw,30px);margin:6px 0 10px">${L(lang, "API keys for Apex", "مفاتيح الـAPI بتاعة Apex")}</h2>
      <p style="max-width:68ch;color:var(--ink-2)">${L(
        lang,
        "Apex keeps a program's rows on the server, so the data outlives the tab. A key belongs to one project: the full key is shown once, and you can revoke it at any time without losing the rows.",
        "Apex بتخلي البرنامج يحفظ صفوفه على السيرفر، فالبيانات بتفضل بعد ما تقفل التاب. المفتاح بيخص مشروع واحد: بيظهر كامل مرة واحدة بس، وتقدر تلغيه في أي وقت من غير ما الصفوف تضيع."
      )}</p>
      <ul class="ticks" style="margin:14px 0 16px">
        <li>${L(lang, "Sign in, accept the terms, confirm the code we email you", "سجّل الدخول، اقبل الشروط، وأكّد الكود اللي بنبعته على إيميلك")}</li>
        <li>${L(lang, "Make a project and a key, then keep it in an environment variable", "اعمل مشروع ومفتاح، وسيبه في متغير بيئة مش في الكود")}</li>
        <li>${L(lang, "120 requests a minute, free, no card", "١٢٠ طلب في الدقيقة، مجانًا، من غير كارت")}</li>
      </ul>
      <a class="btn" href="/${lang}/account/keys/">${L(lang, "Open the keys page", "افتح صفحة المفاتيح")}${ICONS.arrow}</a>
      <a class="btn ghost sm" href="/${lang}/account/keys/" style="margin-inline-start:8px">${L(lang, "What the API can do", "الـAPI بتعمل إيه")}</a>
    </div>
  </div>
</section>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
<script type="module" src="/assets/js/auth.js?v=56"></script>
<script type="module" src="/assets/js/badges.js"></script>
<script type="module" src="/assets/js/cert.js"></script>`;
}
