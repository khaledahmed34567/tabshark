/* The sign-in kept in this browser, and one function to call the API with it. */
const BASE = AR ? "/ar" : "", ACCOUNTS = "https://api.tabshark.cv";
const store = { get: (k, s = localStorage) => { try { return JSON.parse(s.getItem("apex." + k)); } catch { return null; } }, set: (k, v, s = localStorage) => { try { v === null ? s.removeItem("apex." + k) : s.setItem("apex." + k, JSON.stringify(v)); } catch {} } };
const Me = { s: store.get("session"), up: store.get("up", sessionStorage) || {} };
const keepSession = (s) => { Me.s = s; store.set("session", s); };
/* a name for this browser, so the account service knows it next time */
const deviceId = () => { let d = store.get("device"); if (!/^[a-f0-9]{32}$/.test(d || "")) store.set("device", (d = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join(""))); return d; };
/* the short-lived dashboard passes live only as long as this tab */
const keepUp = (d) => { const now = Date.now(); if (d.scope === "signin") Me.up.signin = { t: d.elevated, x: now + d.expires_in * 1000 }; if (d.scope === "full") { Me.up.full = { t: d.elevated, x: now + d.expires_in * 1000 }; Me.up.view = { t: d.view, x: now + d.view_expires_in * 1000 }; } store.set("up", Me.up, sessionStorage); };
const live = (k) => (Me.up[k] && Me.up[k].x > Date.now() + 5000 ? Me.up[k].t : "");
function signOut(go = true) { keepSession(null); Me.up = {}; store.set("up", null, sessionStorage); if (go) location.href = BASE + "/signin/"; }
let renewing = null;
async function token() {
  if (!Me.s) return "";
  if (Me.s.x > Date.now() + 60000) return Me.s.idToken;
  renewing ||= (async () => {
    try {
      const r = await fetch(ACCOUNTS + "/v1/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: Me.s.refreshToken }) }), d = await r.json().catch(() => ({}));
      if (r.ok && d.id_token) keepSession({ ...Me.s, idToken: d.id_token, refreshToken: d.refresh_token || Me.s.refreshToken, x: Date.now() + Number(d.expires_in || 3600) * 1000 }); else if (r.status >= 400 && r.status < 500) keepSession(null);
    } catch {} finally { renewing = null; }
  })();
  await renewing; return Me.s ? Me.s.idToken : "";
}
/* returns { ok, status, ...answer }. need: "view" or "full" sends that pass along. */
async function call(method, path, body, need) {
  const h = {}, tk = await token(); if (tk) { h.authorization = "Bearer " + tk; if (Me.s.dt) { h["x-ts-device-id"] = deviceId(); h["x-ts-device-token"] = Me.s.dt; } }
  const up = need === "full" ? live("full") : need === "signin" ? live("signin") : live("full") || live("view"); if (up) h["x-orca-elevated"] = up;
  if (body !== undefined) h["content-type"] = "application/json";
  try { const r = await fetch(path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), d = await r.json(); return { ...d, status: r.status }; }
  catch { return { ok: false, status: 0, error: "offline", detail: "" }; }
}
const SAY = { offline: T("Could not reach the server. Check your connection and try again.", "ماقدرناش نوصل للسيرفر. اتأكد من النت وجرّب تاني."), unauthorized: T("Your sign-in ended. Sign in again.", "دخولك انتهى. ادخل تاني."), signin_expired: T("That sign-in ran out. Press the button again.", "محاولة الدخول دي خلصت. اضغط الزر تاني."), student_only: T("This needs a live student pass.", "ده محتاج باقة طلاب سارية."), plan_unavailable: T("Could not read your plan just now. Try again in a minute.", "ماقدرناش نقرا باقتك دلوقتي. جرّب بعد دقيقة."), code_not_accepted: T("That code is wrong or was already used. Wait for the next one.", "الكود غلط أو اتستخدم. استنى اللي بعده."), otp_locked: T("Too many wrong codes. Wait a few minutes.", "أكواد غلط كتير. استنى كام دقيقة."), totp_required: T("Enter a fresh code.", "اكتب كود جديد."), project_limit: T("You have as many projects as the pass allows.", "وصلت لأقصى عدد مشاريع."), key_limit: T("This project has as many live keys as it can. Stop one first.", "المشروع وصل لأقصى عدد مفاتيح. وقّف واحد الأول."), name_taken: T("You already have a project with this name.", "عندك مشروع بنفس الاسم."), storage_full: T("Your storage is full. Delete something first.", "مساحتك خلصت. امسح حاجة الأول."), quota_reached: T("Today's limit is used up. It starts again at midnight UTC.", "حد النهارده خلص. بيبدأ تاني نص الليل بتوقيت UTC."), rate_limited: T("Too many requests. Wait a minute.", "طلبات كتير. استنى دقيقة."), row_too_large: T("A row is too big.", "فيه صف أكبر من المسموح."), table_limit: T("The project has as many tables as it can.", "المشروع وصل لأقصى عدد جداول."), table_full: T("The table is full.", "الجدول اتملى."), bad_table: T("A table's name is a small English letter, then letters, digits or _.", "اسم الجدول حرف إنجليزي صغير وبعده حروف أو أرقام أو _."), image_too_large: T("The image is over 512 KB.", "الصورة أكبر من 512 كيلوبايت."), bad_type: T("Only png, jpeg, webp or gif images.", "صور png أو jpeg أو webp أو gif بس."), not_found: T("It is not there any more.", "مابقاش موجود."), accounts_unavailable: T("The account service did not answer. Try again in a moment.", "خدمة الحسابات مردتش. جرّب بعد لحظة."), storage_unavailable: T("The database did not answer. Try again in a moment.", "قاعدة البيانات مردتش. جرّب بعد لحظة."), server_error: T("Something went wrong on our side. Try again.", "حصلت مشكلة من عندنا. جرّب تاني.") };
const said = (d) => SAY[d.error] || (AR ? "الطلب ماتنفّذش. راجع البيانات وجرّب تاني." : d.detail || "That did not work. Check what you typed and try again.");
