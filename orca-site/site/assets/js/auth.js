/* Orca accounts: the TabShark account service is the backend (same users, same
   password). The session lives on this domain: tokens in localStorage, sent as
   a Bearer header. No redirect to tabshark.cv, no shared cookie. */

const API = (document.querySelector("[data-auth]") || {}).dataset?.api || "https://api.tabshark.cv";
import { summary as progressSummary, push as progressPush, pull as progressPull } from "/assets/js/progress.js?v=4a9a799f";
const KEY = "orca.session";
/* One stable device id per browser, plus the token the server gives back once
   this device is confirmed by a code. Both live on the orca domain. */
const DKEY = "orca.device";

function deviceId() {
  let v = null;
  try { v = localStorage.getItem(DKEY + ".id"); } catch {}
  if (!v) {
    v = (crypto.randomUUID && crypto.randomUUID()) ||
      "dev-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    try { localStorage.setItem(DKEY + ".id", v); } catch {}
  }
  return v;
}
function deviceToken() {
  try { return localStorage.getItem(DKEY + ".token") || ""; } catch { return ""; }
}
function setDeviceToken(t) {
  if (!t) return;
  try { localStorage.setItem(DKEY + ".token", t); } catch {}
}

export function readSession() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.idToken ? s : null;
  } catch { return null; }
}

export function writeSession(s) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent("orca:session"));
}

/* Signing out has to win over a token refresh that is already in flight: the
   refresh used to land a moment later and write the session straight back, so
   the button looked like it did nothing. */
let AUTH_EPOCH = 0;

export function signOut() {
  AUTH_EPOCH += 1;
  writeSession(null);
}

/* A token lives an hour; refresh a minute before it runs out. */
export async function freshToken() {
  const s = readSession();
  if (!s) return null;
  if (s.expiresAt && Date.now() < s.expiresAt - 60000) return s.idToken;
  const epoch = AUTH_EPOCH;
  try {
    const r = await fetch(`${API}/v1/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ refresh_token: s.refreshToken || "" }).toString(),
    });
    if (!r.ok) { signOut(); return null; }
    const j = await r.json();
    if (epoch !== AUTH_EPOCH) return null;
    const next = {
      ...s,
      idToken: j.id_token || j.idToken || s.idToken,
      refreshToken: j.refresh_token || s.refreshToken,
      expiresAt: Date.now() + Number(j.expires_in || 3600) * 1000,
    };
    writeSession(next);
    return next.idToken;
  } catch {
    return s.idToken;
  }
}

async function api(path, { method = "GET", body, token, form = false, device = false } = {}) {
  const headers = {};
  if (body) headers["content-type"] = form ? "application/x-www-form-urlencoded" : "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  if (device) {
    headers["x-ts-device-id"] = deviceId();
    const dt = deviceToken();
    if (dt) headers["x-ts-device-token"] = dt;
  }
  const r = await fetch(API + path, { method, headers, body });
  let data = null;
  try { data = await r.json(); } catch {}
  const retry = r.headers.get("retry-after");
  return { ok: r.ok, status: r.status, data, retry };
}

export async function profile() {
  const token = await freshToken();
  if (!token) return null;
  const { ok, data } = await api("/profile/status", { token });
  if (!ok) return null;
  return data;
}

/* The header chip shows the name once there is a session. */
async function paintHeader() {
  const chips = document.querySelectorAll("[data-account-chip]");
  if (!chips.length) return;
  const s = readSession();
  const label = chips[0].dataset.label || "My account";
  if (!s) {
    chips.forEach((c) => { c.querySelector("span").textContent = label; });
    return;
  }
  let name = s.name || s.email || "";
  try {
    const p = await profile();
    /* the profile call can come back after a sign-out: never write the old
       session back over it */
    const still = readSession();
    if (p && p.name && still && still.idToken === s.idToken) {
      name = p.name;
      writeSession({ ...still, name });
    }
  } catch {}
  const short = String(name).split("@")[0].split(" ")[0].slice(0, 14);
  const lg = document.documentElement.lang === "ar" ? "ar" : "en";
  chips.forEach((c) => {
    c.querySelector("span").textContent = short;
    if (c.tagName === "A") c.setAttribute("href", `/${lg}/account/`);
  });
}

function mountForm() {
  const root = document.querySelector("[data-auth]");
  if (!root) return;
  /* the account page is for signed-in people; without a session it points at the way in */
  if (root.hasAttribute("data-account-page") && !readSession()) {
    const lg = document.documentElement.lang === "ar" ? "ar" : "en";
    location.replace(`/${lg}/auth/`);
    return;
  }
  const form = root.querySelector("[data-form]");
  const msg = root.querySelector("[data-msg]");
  const me = root.querySelector("[data-me]");
  const who = root.querySelector("[data-who]");
  const profileBox = root.querySelector("[data-profile]");
  const pmsg = root.querySelector("[data-pmsg]");
  const submit = root.querySelector("[data-submit]");
  const tsBox = root.querySelector("[data-ts]");
  const otpForm = root.querySelector("[data-otp]");
  const otpMsg = root.querySelector("[data-otp-msg]");
  const otpTo = root.querySelector("[data-otp-to]");
  const otpSubmit = root.querySelector("[data-otp-submit]");
  const resetForm = root.querySelector("[data-reset]");
  const resetMsg = root.querySelector("[data-reset-msg]");
  const resetLead = root.querySelector("[data-reset-lead]");
  const resetSubmit = root.querySelector("[data-reset-submit]");
  const resetRow = {
    email: root.querySelector("[data-reset-email]"),
    ts: root.querySelector("[data-reset-ts]"),
    code: root.querySelector("[data-reset-code]"),
    pw: root.querySelector("[data-reset-pw]"),
    pw2: root.querySelector("[data-reset-pw2]"),
  };
  let mode = "in";
  let challenge = null;

  const say = (el, text, bad) => { if (el) { el.textContent = text; el.classList.toggle("is-bad", !!bad); } };

  const ERR = {
    /* an account created with GitHub or Google has no password: say so instead
       of "wrong password", which sends people round in circles */
    INVALID_LOGIN_CREDENTIALS: [
      "Email or password is wrong. If you created this account with GitHub, Google, LinkedIn or Discord, use that button below — those accounts have no password to type.",
      "الإيميل أو الباسورد غلط. ولو كنت عملت الحساب بجيت هاب أو جوجل أو لينكد إن أو ديسكورد، ادخل من الزرار بتاعهم تحت — الحسابات دي ملهاش باسورد تتكتب.",
    ],
    USER_DISABLED: ["This account is disabled.", "الحساب ده متوقف."],
    EMAIL_EXISTS: ["That email already has an account. Sign in instead.", "الإيميل ده عليه حساب بالفعل. سجّل دخول."],
    INVALID_EMAIL: ["That email does not look right.", "الإيميل ده مش صحيح."],
    WEAK_PASSWORD: ["The password needs at least 8 characters.", "الباسورد لازم ٨ حروف على الأقل."],
    OTP_INVALID: ["That code is not right.", "الكود ده مش صح."],
    OTP_EXPIRED: ["That code has expired. Sign in again to get a new one.", "الكود خلص وقته. سجّل دخول تاني عشان يوصلك كود جديد."],
    OTP_ATTEMPTS: ["Too many wrong codes. Sign in again to get a new one.", "جربت الكود غلط كتير. سجّل دخول تاني عشان يوصلك كود جديد."],
    OTP_DEVICE: ["This code was sent for another device. Sign in again.", "الكود ده اتبعت لجهاز تاني. سجّل دخول تاني."],
    INVALID_REQUEST: ["Something in the request was not accepted. Try again.", "في حاجة في الطلب مش مقبولة. جرّب تاني."],
    CAPTCHA_REQUIRED: ["Finish the quick check above, then send again.", "كمّل التأكيد السريع اللي فوق وبعدين ابعت تاني."],
    captcha: ["Finish the quick check above, then send again.", "كمّل التأكيد السريع اللي فوق وبعدين ابعت تاني."],
    TOO_MANY_ATTEMPTS: ["Too many attempts. Try again in a few minutes.", "محاولات كتير. جرّب تاني بعد شوية دقايق."],
  };
  const text = (code, fallbackEn, fallbackAr) => {
    const lang = root.dataset.lang;
    const hit = ERR[code];
    if (hit) return lang === "ar" ? hit[1] : hit[0];
    return lang === "ar" ? fallbackAr : fallbackEn;
  };

  /* Turnstile: the public site key renders the widget; the token goes into
     turnstile_token on sign-up. Nothing secret lives in the page. */
  let tsWidget = null;
  const tsMount = () => {
    if (!tsBox) return;
    tsBox.hidden = mode !== "up";
    if (mode !== "up" || tsWidget || !window.turnstile) return;
    const holder = tsBox.querySelector(".cf-turnstile");
    try {
      tsWidget = window.turnstile.render(holder, {
        sitekey: holder.dataset.sitekey,
        theme: "light",
        callback: (t) => { window.turnstileToken = t; },
        "expired-callback": () => { window.turnstileToken = ""; },
        "error-callback": () => { window.turnstileToken = ""; },
      });
    } catch { tsWidget = null; }
  };
  if (window.turnstile) tsMount();
  else window.addEventListener("load", tsMount, { once: true });

  const upOnly = [...root.querySelectorAll("[data-only-up]")];
  const errBox = (name) => root.querySelector(`[data-err="${name}"]`);
  const setErr = (name, text) => {
    const el = errBox(name);
    if (el) { el.textContent = text || ""; el.classList.toggle("is-bad", !!text); }
  };
  const clearErrs = () => ["email", "password", "name", "phone", "terms"].forEach((n) => setErr(n, ""));

  /* Strength: length plus a mix of cases, digits and symbols. */
  const meter = root.querySelector("[data-meter]");
  const meterText = root.querySelector("[data-meter-text]");
  const scorePassword = (pw) => {
    let sc = 0;
    if (pw.length >= 8) sc++;
    if (pw.length >= 12) sc++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) sc++;
    if (/\d/.test(pw)) sc++;
    if (/[^A-Za-z0-9]/.test(pw)) sc++;
    return Math.min(3, Math.max(pw ? 1 : 0, Math.round(sc / 2)));
  };
  const paintMeter = () => {
    const pw = form.password.value;
    if (!meter) return;
    meter.hidden = !pw;
    const sc = scorePassword(pw);
    meter.dataset.score = String(sc);
    [...meter.querySelectorAll("i")].forEach((seg, i) => seg.classList.toggle("is-on", i < sc));
    if (meterText) meterText.textContent = ["", root.dataset.lang === "ar" ? "ضعيف" : "weak", root.dataset.lang === "ar" ? "متوسط" : "fair", root.dataset.lang === "ar" ? "قوي" : "strong"][sc] || "";
  };
  form.password?.addEventListener("input", paintMeter);

  root.querySelector("[data-eye]")?.addEventListener("click", (e) => {
    const input = form.password;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    e.currentTarget.textContent = show
      ? (root.dataset.lang === "ar" ? "إخفاء" : "Hide")
      : (root.dataset.lang === "ar" ? "إظهار" : "Show");
  });

  root.querySelectorAll("[data-tab]").forEach((b) => {
    b.addEventListener("click", () => {
      mode = b.dataset.tab;
      root.querySelectorAll("[data-tab]").forEach((x) => {
        const on = x === b;
        x.classList.toggle("is-on", on);
        x.setAttribute("aria-selected", on ? "true" : "false");
      });
      tsMount();
      upOnly.forEach((el) => { el.hidden = mode !== "up"; });
      clearErrs();
      submit.textContent = mode === "in"
        ? (root.dataset.lang === "ar" ? "دخول" : "Sign in")
        : (root.dataset.lang === "ar" ? "أنشئ الحساب" : "Create account");
      say(msg, "", false);
    });
  });

  const toAccount = () => {
    const lang = document.documentElement.lang === "ar" ? "ar" : "en";
    if (root.hasAttribute("data-account-page")) return;
    location.href = `/${lang}/account/`;
  };

  const saveSession = (data) => {
    /* never store half a session: without idToken the header and /account/
       both read as signed out, which is what made a finished sign-up look
       like it never happened */
    if (!data || !data.idToken) {
      say(msg, root.dataset.lang === "ar"
        ? "الحساب اتعمل، بس الجلسة مش اتفتحت. سجّل دخول بنفس الإيميل والباسورد."
        : "The account was created, but the session did not open. Sign in with the same email and password.", true);
      return false;
    }
    setDeviceToken(data.device_token);
    writeSession({
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
      email: data.email,
      localId: data.localId,
      name: data.displayName || "",
    });
    toAccount();
    return true;
  };

  const retryText = (retry) => {
    const mins = Math.max(1, Math.ceil(Number(retry || 900) / 60));
    return root.dataset.lang === "ar"
      ? `محاولات كتير. جرّب تاني بعد ${mins} دقيقة.`
      : `Too many attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}.`;
  };

  /* A new device gets a 6-digit code by email instead of tokens. */
  const showOtp = (ch) => {
    challenge = ch;
    form.hidden = true;
    root.querySelector(".auth-tabs").hidden = true;
    otpForm.hidden = false;
    otpTo.textContent = root.dataset.lang === "ar"
      ? `بعتنالك كود ٦ أرقام على ${ch.sent_to || "إيميلك"}. اكتبه تحت.`
      : `We sent a 6-digit code to ${ch.sent_to || "your email"}. Enter it below.`;
    say(otpMsg, "", false);
    otpForm.querySelector('input[name="code"]').value = "";
    otpForm.querySelector('input[name="code"]').focus();
  };

  const showSignedIn = () => {
    const on = !!readSession();
    form.hidden = on;
    const tabs = root.querySelector(".auth-tabs");
    if (tabs) tabs.hidden = on;
    const social = root.querySelector("[data-social]");
    if (social) social.hidden = on;
    if (me) me.hidden = !on;
  };

  const hideOtp = () => {
    challenge = null;
    otpForm.hidden = true;
    showSignedIn();
    say(otpMsg, "", false);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearErrs();
    const email = form.email.value.trim();
    const password = form.password.value;
    const signup = mode === "up";
    /* form.name is the form's own name attribute, so reach the inputs by name */
    const field = (n) => { const el = form.elements.namedItem(n); return el ? String(el.value || "").trim() : ""; };
    const name = signup ? field("name") : "";
    const phone = signup ? field("phone") : "";

    let bad = false;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErr("email", text("INVALID_EMAIL", "That email does not look right.", "الإيميل ده مش صحيح."));
      bad = true;
    }
    if (password.length < 8) {
      setErr("password", text("WEAK_PASSWORD", "At least 8 characters.", "٨ حروف على الأقل."));
      bad = true;
    }
    if (signup) {
      if (name.length < 2) {
        setErr("name", root.dataset.lang === "ar" ? "اكتب اسمك." : "Enter your name.");
        bad = true;
      }
      if (phone && !/^[+]?[0-9\s()-]{8,20}$/.test(phone)) {
        setErr("phone", root.dataset.lang === "ar" ? "رقم الموبايل مش صحيح." : "That phone number does not look right.");
        bad = true;
      }
      if (!form.terms.checked) {
        setErr("terms", root.dataset.lang === "ar" ? "لازم توافق على شروط الترخيص." : "Please accept the licence terms.");
        bad = true;
      }
    }
    if (bad) { say(msg, "", false); return; }
    submit.disabled = true;
    say(msg, root.dataset.lang === "ar" ? "لحظة…" : "One moment…", false);
    try {
      const path = mode === "in" ? "/v1/accounts:signInWithPassword" : "/v1/accounts:signUp";
      const payload = { email, password };
      if (mode === "up") {
        if (name) payload.displayName = name;
        if (phone) payload.phone = phone;
      }
      if (mode === "up" && window.turnstileToken) payload.turnstile_token = window.turnstileToken;
      const { ok, status, data, retry } = await api(path, { method: "POST", body: JSON.stringify(payload), device: true });
      const rawErr = data && data.error;
      const code = rawErr && (typeof rawErr === "string" ? rawErr : rawErr.message);
      if (status === 429) { say(msg, retryText(retry), true); return; }
      if (ok && data && data.otp_required) { showOtp(data); return; }
      if (!ok) {
        if ((code === "CAPTCHA_REQUIRED" || code === "captcha" || status === 403) && mode === "up") {
          try { if (tsWidget !== null && window.turnstile) window.turnstile.reset(tsWidget); } catch {}
          say(msg, text("CAPTCHA_REQUIRED", "A quick check is needed before signing up.", "محتاجين تأكيد سريع قبل إنشاء الحساب."), true);
          return;
        }
        if (code === "EMAIL_EXISTS") {
          setErr("email", root.dataset.lang === "ar"
            ? "الإيميل ده عليه حساب بالفعل. لو معمول بجوجل أو جيت هاب ادخل من زرارهم، أو ضيف باسورد من اللينك تحت."
            : "That email already has an account. If it was made with Google or GitHub, use their button, or add a password from the link below.");
        }
        else if (code === "INVALID_EMAIL") setErr("email", text("INVALID_EMAIL", "That email does not look right.", "الإيميل ده مش صحيح."));
        else if (code === "WEAK_PASSWORD") setErr("password", text("WEAK_PASSWORD", "At least 8 characters.", "٨ حروف على الأقل."));
        say(msg, text(code, "Could not sign you in. Try again.", "مش قادر أدخلك. جرّب تاني."), true);
        return;
      }
      if (!saveSession(data)) return;
      say(msg, mode === "up"
        ? (root.dataset.lang === "ar" ? "تم إنشاء الحساب. أنت داخل دلوقتي." : "Account created. You are signed in.")
        : "", false);
      form.reset();
      if (meter) meter.hidden = true;
      await render();
      paintHeader();
    } catch {
      say(msg, root.dataset.lang === "ar" ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    } finally {
      submit.disabled = false;
    }
  });

  /* Password: "I forgot it" and "this account has no password yet" are one
     flow - email, quick check, 6-digit code, new password. The code is checked
     by the account service, and the page never sets a password without one. */
  const PASSWORD_ENDPOINT = "/v1/accounts:resetPassword";
  const AR = () => root.dataset.lang === "ar";
  let resetStep = "email";
  let resetEmail = "";
  let resetWidget = null;
  let resetToken = "";

  const resetMount = () => {
    if (!resetRow.ts || resetWidget || !window.turnstile) return;
    const holder = resetRow.ts.querySelector(".cf-turnstile");
    try {
      resetWidget = window.turnstile.render(holder, {
        sitekey: holder.dataset.sitekey,
        theme: "light",
        callback: (t) => { resetToken = t; },
        "expired-callback": () => { resetToken = ""; },
        "error-callback": () => { resetToken = ""; },
      });
    } catch { resetWidget = null; }
  };

  const paintReset = () => {
    const email = resetStep === "email";
    const code = resetStep === "code";
    if (resetRow.email) resetRow.email.hidden = !email;
    if (resetRow.ts) resetRow.ts.hidden = !email;
    if (resetRow.code) resetRow.code.hidden = !code;
    if (resetRow.pw) resetRow.pw.hidden = !code;
    if (resetRow.pw2) resetRow.pw2.hidden = !code;
    if (resetLead) {
      resetLead.textContent = email
        ? (AR()
          ? "اكتب إيميل حسابك. لو ليه باسورد هتغيّره، ولو معمول بجوجل أو جيت هاب هنضيفله باسورد وتسيب الطريقة اللي بتدخل بيها زي ما هي."
          : "Enter your account email. If it has a password you replace it; if you created it with Google or GitHub we add one and keep the sign-in you already use.")
        : code
          ? (AR()
            ? "بعتنالك كود ٦ أرقام على إيميلك. اكتبه واختار الباسورد الجديد."
            : "We sent a 6-digit code to your email. Enter it and choose the new password.")
          : (AR()
            ? "الباسورد اتحدد. تقدر تدخل بيه دلوقتي، أو بزرار جوجل/جيت هاب زي الأول."
            : "Password set. Sign in with it now, or keep using the Google/GitHub button.");
    }
    if (resetSubmit) {
      resetSubmit.textContent = resetStep === "email"
        ? (AR() ? "ابعت الكود" : "Send the code")
        : resetStep === "code"
          ? (AR() ? "حدّد الباسورد" : "Set the password")
          : (AR() ? "دخول" : "Sign in");
    }
  };

  const openReset = () => {
    resetStep = "email";
    form.hidden = true;
    const tabs = root.querySelector(".auth-tabs");
    if (tabs) tabs.hidden = true;
    const social = root.querySelector("[data-social]");
    if (social) social.hidden = true;
    if (me) me.hidden = true;
    if (resetForm) { resetForm.hidden = false; resetForm.reset(); }
    paintReset();
    say(resetMsg, "", false);
    if (window.turnstile) resetMount();
    else window.addEventListener("load", resetMount, { once: true });
    resetForm?.querySelector('input[name="email"]')?.focus();
  };

  const leaveReset = () => {
    if (resetForm) resetForm.hidden = true;
    resetStep = "email";
    showSignedIn();
    say(resetMsg, "", false);
  };

  root.querySelector("[data-forgot]")?.addEventListener("click", openReset);
  root.querySelector("[data-reset-back]")?.addEventListener("click", leaveReset);

  resetForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (resetStep === "done") { leaveReset(); return; }

    if (resetStep === "email") {
      const email = String(resetForm.email.value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        say(resetMsg, AR() ? "الإيميل ده مش صحيح." : "That email does not look right.", true);
        return;
      }
      resetEmail = email;
      resetSubmit.disabled = true;
      say(resetMsg, AR() ? "بنبعت…" : "Sending…", false);
      try {
        const payload = { requestType: "PASSWORD_RESET", email };
        if (resetToken) payload.turnstile_token = resetToken;
        const { ok, status, data, retry } = await api("/v1/accounts:sendOobCode", { method: "POST", body: JSON.stringify(payload) });
        const rawErr = data && data.error;
        const err = rawErr && (typeof rawErr === "string" ? rawErr : rawErr.message);
        if (status === 429) { say(resetMsg, retryText(retry), true); return; }
        if (!ok && (err === "captcha" || err === "CAPTCHA_REQUIRED" || status === 403)) {
          try { if (resetWidget !== null && window.turnstile) window.turnstile.reset(resetWidget); } catch {}
          resetToken = "";
          say(resetMsg, text("CAPTCHA_REQUIRED", "Finish the quick check above, then send again.", "كمّل التأكيد السريع اللي فوق وبعدين ابعت تاني."), true);
          return;
        }
        /* one answer for every email: never say whether an account exists */
        resetStep = "code";
        paintReset();
        say(resetMsg, AR()
          ? "لو الإيميل ده عليه حساب، الكود في السكة. اكتبه تحت."
          : "If that email has an account, the code is on its way. Enter it below.", false);
        resetForm.querySelector('input[name="code"]')?.focus();
      } catch {
        say(resetMsg, AR() ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
      } finally {
        resetSubmit.disabled = false;
      }
      return;
    }

    /* reach the fields by selector: the page has more than one input named
       "code" (the sign-in one-time code), so form.code is a list, not a field,
       and reading .value off it always gave an empty string */
    const field = (n) => String((resetForm.querySelector(`input[name="${n}"]`) || {}).value || "");
    const code = field("code").replace(/\D/g, "").slice(0, 6);
    const pw = field("password");
    const pw2 = field("password2");
    if (code.length !== 6) { say(resetMsg, AR() ? "اكتب الأرقام الستة." : "Enter the six digits.", true); return; }
    if (pw.length < 8) { say(resetMsg, AR() ? "الباسورد لازم ٨ حروف على الأقل." : "The password needs at least 8 characters.", true); return; }
    if (pw !== pw2) { say(resetMsg, AR() ? "الباسورد مش متطابق." : "The passwords do not match.", true); return; }
    resetSubmit.disabled = true;
    say(resetMsg, AR() ? "بنسجّل…" : "Saving…", false);
    try {
      const { ok, status, data, retry } = await api(PASSWORD_ENDPOINT, {
        method: "POST",
        body: JSON.stringify({ email: resetEmail, oobCode: code, newPassword: pw }),
      });
      if (status === 429) { say(resetMsg, retryText(retry), true); return; }
      const rawErr = data && data.error;
      const err = rawErr && (typeof rawErr === "string" ? rawErr : rawErr.message);
      if (!ok) {
        if (status === 404 || status === 501 || err === "OPERATION_NOT_ALLOWED" || err === "NOT_IMPLEMENTED") {
          say(resetMsg, AR()
            ? "خدمة ضبط الباسورد لسه بتتجهّز على السيرفر. جرّب تاني بعد شوية، أو ادخل بزرار جوجل/جيت هاب."
            : "Setting a password is still being switched on at the server. Try again later, or use the Google/GitHub button.", true);
          return;
        }
        if (err === "INVALID_OOB_CODE" || err === "OTP_INVALID" || err === "INVALID_CODE") {
          say(resetMsg, AR() ? "الكود غلط أو انتهت صلاحيته. ابعت كود جديد." : "The code is wrong or has expired. Send a new one.", true);
          return;
        }
        if (err === "OTP_EXPIRED") {
          resetStep = "email";
          paintReset();
          say(resetMsg, AR() ? "الكود خلص وقته. ابعت واحد جديد." : "That code has expired. Send a new one.", true);
          return;
        }
        if (err === "WEAK_PASSWORD") {
          say(resetMsg, AR() ? "الباسورد لازم ٨ حروف على الأقل." : "The password needs at least 8 characters.", true);
          return;
        }
        say(resetMsg, text(err, "Could not set the password. Try again.", "مش قادر أحدد الباسورد. جرّب تاني."), true);
        return;
      }
      resetStep = "done";
      paintReset();
      say(resetMsg, AR()
        ? "تم. الباسورد اتحدد — ادخل بيه دلوقتي، أو بزرار جوجل/جيت هاب زي الأول."
        : "Done. The password is set - sign in with it now, or with the Google/GitHub button as before.", false);
      if (resetRow.code) resetRow.code.hidden = true;
      if (resetRow.pw) resetRow.pw.hidden = true;
      if (resetRow.pw2) resetRow.pw2.hidden = true;
    } catch {
      say(resetMsg, AR() ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    } finally {
      resetSubmit.disabled = false;
    }
  });

  otpForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = String(otpForm.code.value || "").replace(/\D/g, "").slice(0, 6);
    if (!challenge || code.length !== 6) {
      say(otpMsg, root.dataset.lang === "ar" ? "اكتب الأرقام الستة." : "Enter the six digits.", true);
      return;
    }
    otpSubmit.disabled = true;
    say(otpMsg, root.dataset.lang === "ar" ? "بنتحقق…" : "Checking…", false);
    try {
      const { ok, status, data, retry } = await api("/v1/accounts:verifyOtp", {
        method: "POST",
        body: JSON.stringify({ challenge_id: challenge.challenge_id, code, device_id: deviceId() }),
        device: true,
      });
      const rawErr = data && data.error;
      const err = rawErr && (typeof rawErr === "string" ? rawErr : rawErr.message);
      if (status === 429) { say(otpMsg, retryText(retry), true); return; }
      if (!ok) {
        say(otpMsg, text(err, "That code was not accepted. Try again.", "الكود مش مقبول. جرّب تاني."), true);
        if (err === "OTP_EXPIRED" || err === "OTP_ATTEMPTS" || err === "OTP_DEVICE") hideOtp();
        return;
      }
      saveSession(data);
      hideOtp();
      await render();
      paintHeader();
    } catch {
      say(otpMsg, root.dataset.lang === "ar" ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.", true);
    } finally {
      otpSubmit.disabled = false;
    }
  });

  root.querySelector("[data-otp-back]")?.addEventListener("click", () => { hideOtp(); say(msg, "", false); });

  root.querySelector("[data-signout]")?.addEventListener("click", () => {
    signOut();
    /* a signed-out visitor has no account page: go back to the way in */
    const lg = document.documentElement.lang === "ar" ? "ar" : "en";
    location.replace(`/${lg}/auth/`);
  });

  root.querySelector("[data-save-profile]")?.addEventListener("click", async () => {
    const token = await freshToken();
    if (!token) return;
    const name = profileBox.querySelector('input[name="name"]').value.trim();
    const phone = profileBox.querySelector('input[name="phone"]').value.trim();
    const { ok, data } = await api("/profile/save", { method: "POST", token, body: JSON.stringify({ name, phone }) });
    if (!ok) {
      const err = data && data.error;
      say(pmsg, err === "phone"
        ? (root.dataset.lang === "ar" ? "الموبايل لازم ٨ أرقام على الأقل." : "The phone needs at least 8 digits.")
        : (root.dataset.lang === "ar" ? "الاسم لازم حرفين على الأقل." : "The name needs at least 2 characters."), true);
      return;
    }
    say(pmsg, root.dataset.lang === "ar" ? "اتحفظ." : "Saved.", false);
    await render();
    paintHeader();
  });

  async function paintProgress() {
    const box = root.querySelector("[data-prog]");
    const line = root.querySelector("[data-prog-line]");
    if (!box || !line) return;
    box.hidden = !readSession();
    if (box.hidden) return;
    const s = progressSummary();
    line.textContent = root.dataset.lang === "ar"
      ? `على الجهاز ده: ${s.done} درس خلصت، ${s.started} درس بدأته.`
      : `On this device: ${s.done} lesson${s.done === 1 ? "" : "s"} finished, ${s.started} started.`;
  }

  root.querySelector("[data-sync]")?.addEventListener("click", async () => {
    const out = root.querySelector("[data-sync-msg]");
    say(out, root.dataset.lang === "ar" ? "بنحفظ…" : "Saving…", false);
    const pulled = await progressPull();
    const ok = await progressPush();
    await paintProgress();
    say(out, ok
      ? (root.dataset.lang === "ar" ? "التقدم اتحفظ على الحساب." : "Progress saved to your account.")
      : (root.dataset.lang === "ar" ? "مش قادر أحفظ على الحساب دلوقتي — التقدم محفوظ على الجهاز." : "Could not save to the account right now — the device copy is kept."), !ok);
    if (pulled) say(out, (root.dataset.lang === "ar" ? `اتزامن ${pulled} عنصر من حسابك.` : `Synced ${pulled} item${pulled === 1 ? "" : "s"} from your account.`), false);
  });

  /* The TabShark plan that comes with this account, read from the account
     service. A free or unknown plan is shown, never an error. */
  const ENTITLEMENTS = "/api/plan";
  async function paintPlan() {
    const box = root.querySelector("[data-plan]");
    const line = root.querySelector("[data-plan-line]");
    if (!box || !line) return;
    const ar = root.dataset.lang === "ar";
    box.hidden = false;
    line.textContent = ar ? "الباقة: مجاني" : "Plan: Free";
    try {
      let t = await freshToken();
      if (!t) return;
      let r = await fetch(ENTITLEMENTS, { headers: { authorization: `Bearer ${t}` } });
      if (r.status === 401) {
        /* the token was refused: drop it and let freshToken trade the refresh
           token once, then ask again */
        try { localStorage.removeItem(KEY); } catch {}
        t = await freshToken();
        if (!t) return;
        r = await fetch(ENTITLEMENTS, { headers: { authorization: `Bearer ${t}` } });
      }
      if (!r.ok) return;
      const j = await r.json();
      if (!j || typeof j !== "object") return;
      const raw = String(j.plan || "").toLowerCase();
      const nice = j.plan_name || (raw === "free" || !raw ? (ar ? "مجاني" : "Free") : raw);
      const active = String(j.status || "").toLowerCase() === "active";
      const status = active ? (ar ? "نشطة" : "Active") : (ar ? "مش مفعّلة" : "Not active");
      let until = "";
      if (j.paid_until) {
        let d = String(j.paid_until);
        try { d = new Date(d).toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "short", day: "numeric" }); } catch {}
        until = ar ? ` — لحد ${d}` : ` — until ${d}`;
        if (j.renews === false) until += ar ? " (آخر يوم)" : " (last day)";
      }
      line.textContent = ar ? `الباقة: ${nice} · ${status}${until}` : `Plan: ${nice} · ${status}${until}`;
    } catch { /* keep the free line */ }
  }

  async function render() {
    const s = readSession();
    const signedIn = !!s;
    form.hidden = signedIn || !otpForm?.hidden;
    me.hidden = !signedIn;
    root.querySelector(".auth-tabs").hidden = signedIn || !otpForm?.hidden;
    if (!signedIn) return;
    who.textContent = [s.name, s.email].filter(Boolean).join(" · ");
    paintProgress();
    paintPlan();
    const p = await profile();
    if (p && p.complete === false) {
      profileBox.hidden = false;
      if (p.name) profileBox.querySelector('input[name="name"]').value = p.name;
      if (p.phone) profileBox.querySelector('input[name="phone"]').value = p.phone;
    } else {
      profileBox.hidden = true;
      if (p && p.name) who.textContent = [p.name, s.email].filter(Boolean).join(" · ");
    }
  }

  render();
}

/* The social sign-in comes back to /#/auth?gh_ticket=… — exchange it for a
   session, wipe it from the URL, and land on the account page. */
async function takeTicket() {
  if (window.__orcaTicket) return;
  const hash = location.hash || "";
  const q = hash.indexOf("?") >= 0 ? hash.slice(hash.indexOf("?") + 1) : "";
  const params = new URLSearchParams(q);
  const ticket = params.get("gh_ticket");
  if (!ticket) return;
  const root = document.querySelector("[data-auth]");
  const say = (t, bad) => {
    const m = root && root.querySelector("[data-msg]");
    if (m) { m.textContent = t; m.classList.toggle("is-bad", !!bad); }
  };
  say("…", false);
  try {
    const r = await fetch(`${API}/v1/accounts:ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket }),
    });
    const data = await r.json().catch(() => null);
    if (!r.ok || !data || !data.idToken) {
      const ar = root && root.dataset.lang === "ar";
      say(ar ? "لينك الدخول ده مش صالح. جرّب تاني." : "That sign-in link is not valid. Try again.", true);
    } else {
      setDeviceToken(data.device_token);
      writeSession({
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
        email: data.email,
        localId: data.localId,
        name: data.displayName || "",
      });
      history.replaceState(null, "", location.pathname + location.search);
      paintHeader();
      if (!root || !root.hasAttribute("data-account-page")) {
        const lg = document.documentElement.lang === "ar" ? "ar" : "en";
        location.href = `/${lg}/account/`;
      }
    }
  } catch {
    say("network", true);
  }
}

const boot = () => {
  mountForm();
  /* the shared return handler sends people here when a ticket did not exchange */
  const q = new URLSearchParams(location.search || "");
  if (q.get("oauth_failed")) {
    const root0 = document.querySelector("[data-auth]");
    const m0 = root0 && root0.querySelector("[data-msg]");
    if (m0) {
      const ar0 = root0.dataset.lang === "ar";
      const p = String(q.get("p") || "").toLowerCase();
      const names = {
        github: ["GitHub", "جيت هاب"], google: ["Google", "جوجل"],
        linkedin: ["LinkedIn", "لينكد إن"], discord: ["Discord", "ديسكورد"],
      };
      const who = names[p] ? (ar0 ? names[p][1] : names[p][0]) : "";
      const reason = String(q.get("oauth_failed") || "");
      m0.textContent = who
        ? (ar0
          ? `الدخول من ${who} مش كمّل${reason && reason !== "1" ? ` (${reason})` : ""}. جرّب تاني، أو ادخل بالإيميل والباسورد.`
          : `Signing in with ${who} did not finish${reason && reason !== "1" ? ` (${reason})` : ""}. Try again, or sign in with email and password.`)
        : (ar0
          ? "الدخول من المزوّد مش كمّل. جرّب تاني، أو ادخل بالإيميل والباسورد."
          : "Signing in with that provider did not finish. Try again, or sign in with email and password.");
      m0.classList.add("is-bad");
    }
  }
  if (q.get("ticket_failed")) {
    const root = document.querySelector("[data-auth]");
    const m = root && root.querySelector("[data-msg]");
    if (m) {
      m.textContent = root.dataset.lang === "ar"
        ? "لينك الدخول ده مش صالح أو خلص وقته. جرّب تدخل تاني."
        : "That sign-in link is not valid or has expired. Try signing in again.";
      m.classList.add("is-bad");
    }
  }
  paintHeader();
  takeTicket();
  /* a page that already has a session hides the way-in controls at once */
  const root = document.querySelector("[data-auth]");
  if (root && readSession()) {
    const f = root.querySelector("[data-form]");
    const tabs = root.querySelector(".auth-tabs");
    const social = root.querySelector("[data-social]");
    const meBox = root.querySelector("[data-me]");
    if (f) f.hidden = true;
    if (tabs) tabs.hidden = true;
    if (social) social.hidden = true;
    if (meBox) meBox.hidden = false;
  }
};
if (document.readyState !== "loading") boot();
else document.addEventListener("DOMContentLoaded", boot);
window.addEventListener("orca:session", paintHeader);
