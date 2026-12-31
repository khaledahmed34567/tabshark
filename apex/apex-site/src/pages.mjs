/* Home, sign-in, dashboard shell, certificate check, privacy, terms, 404. */
import { shell, pick, at, icon, STUDENTS, SHARK } from "./shell.mjs";
import { BRAND } from "./icons.mjs";
import { LIMITS, TIERS, FILE_MAX_BYTES } from "../../apex-api/limits.mjs";
const S = { ...LIMITS, ...TIERS.plus }, n = (x) => x.toLocaleString("en-US"), mb = (x) => x / 1048576 + " MB", kb = (x) => x / 1024 + " KB";
const DOORS = [["github", "GitHub"], ["google", "Google"], ["linkedin", "LinkedIn"], ["discord", "Discord"]];
const doors = (l) => `<div class="doors">${DOORS.map(([p, name]) => `<a class="door" data-door="${p}" href="${at(l, "/signin/")}">${BRAND[p]}<span>${pick(l)("Continue with " + name, `كمّل بحساب <bdi>${name}</bdi>`)}</span></a>`).join("")}</div>`;

export function home(l) {
  const t = pick(l);
  const camps = [["boots", t("Walk in", "ادخل"), t("GitHub, Google, LinkedIn or Discord. No new password to remember.", "بحساب GitHub أو Google أو LinkedIn أو Discord. من غير كلمة سر جديدة.")],
    ["tent", t("Pitch a project", "انصب مشروعك"), t("Give it a name. It keeps its own tables, images and keys.", "اديله اسم. وليه جداوله وصوره ومفاتيحه لوحده.")],
    ["key", t("Take the key", "خد المفتاح"), t("It is shown once. Put it in your code and call from any language.", "بيظهر مرة واحدة. حطه في كودك وناديه من أي لغة.")],
    ["flag", t("Plant the first row", "ازرع أول صف"), t("Send one object. The table appears by itself, and your data stays.", "ابعت كائن واحد. الجدول بيظهر لوحده، وبياناتك بتفضل.")]];
  const kit = [["book", t("Tables you can leaf through", "جداول بتتصفّح"), t("Search, sort and edit rows by hand, like a notebook.", "دوّر ورتّب وعدّل الصفوف بإيدك زي الكراسة.")],
    ["bringin", t("Bring your file in", "دخّل ملفك"), t("Drop a CSV or JSON file and it becomes rows.", "ارمي ملف CSV أو JSON ويبقى صفوف.")],
    ["takeout", t("Take it all with you", "خد كله معاك"), t("One file holds the whole project, and puts it back later.", "ملف واحد فيه المشروع كله، وبيرجّعه بعدين.")],
    ["map", t("A map of your data", "خريطة بياناتك"), t("See every table, its fields, and what points where.", "شوف كل جدول وحقوله ومين بيشاور على مين.")],
    ["compass", t("Try any call", "جرّب أي نداء"), t("Pick it, fill it, send it, and read the answer.", "اختاره واملاه وابعته واقرا الرد.")],
    ["rope", t("Code that is already written", "كود مكتوب جاهز"), t("curl, JavaScript, Python, C# and Orca, with your own table in it.", "curl وJavaScript وPython وC# وأوركا، وفيه جدولك إنت.")],
    ["camera", t("An album for images", "ألبوم للصور"), t("Upload, look, and copy a link that ends in 15 minutes.", "ارفع واتفرّج وانسخ لينك بيخلص بعد 15 دقيقة.")],
    ["route", t("Fourteen days in one line", "14 يوم في خط واحد"), t("See when your program read and wrote.", "شوف برنامجك قرا وكتب إمتى.")],
    ["tent", t("Ready-made starts", "بدايات جاهزة"), t("A timetable, a library, a game board: filled in one tap.", "جدول مذاكرة أو مكتبة أو لوحة لعبة: بتتملي بضغطة.")],
    ["lantern", t("A light on weak spots", "نور على الناقص"), t("It tells you about unused keys, mixed types and empty fields.", "بيقولك على المفاتيح المركونة والأنواع المتلخبطة والحقول الفاضية.")],
    ["report", t("A report to hand in", "تقرير تسلّمه"), t("Print the project's tables and fields for your teacher.", "اطبع جداول المشروع وحقوله للمدرس.")],
    ["helmet", t("Safe on the way up", "أمان وإنت طالع"), t("Two-factor on every dashboard, and keys you can stop any second.", "تحقق بخطوتين على كل داش بورد، ومفاتيح توقّفها في ثانية.")]];
  const row = (a, b, c) => `<tr><td>${a}</td><td><bdi>${b}</bdi></td><td><bdi>${c}</bdi></td></tr>`;
  return shell(l, { path: "/", cls: "home", js: ["snippets.js", "home.js"], title: t("Apex: a database for students", "Apex: قاعدة بيانات للطلاب والطالبات"), about: t("Apex keeps your project's data after the program closes. Tables, images and a dashboard, for holders of the TabShark student pass.", "Apex بيحفظ بيانات مشروعك بعد ما البرنامج يقفل. جداول وصور وداش بورد، للي معاهم باقة الطلاب من تابشارك."), body: `
<section class="hero"><picture><source media="(max-width:760px)" srcset="/assets/dawn-tall.webp"><img src="/assets/dawn.webp" alt="${t("An ibex on a ledge, looking at a summit above the clouds at sunrise", "وعل واقف على صخرة بيبص لقمة فوق السحاب وقت الشروق")}" fetchpriority="high"></picture>
<svg class="birds" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g><g><path d="M40 300c9-10 17-9 22 1c6-10 14-11 23-2M100 330c7-8 13-7 17 1c5-8 11-8 18-1M20 350c6-7 12-6 15 1c4-7 10-7 16-1"/></g></g></svg>
<div class="hero-t"><h1>${t("Your data stays up there.", "بياناتك فوق ومش بتقع")}</h1><p>${t("Your program closes and the rows are still waiting. Apex is the database for your projects as a student.", "البرنامج بيقفل والصفوف لسه مستنياك. Apex قاعدة البيانات لمشاريعك وإنت طالب.")}</p><a class="btn" href="${at(l, "/signin/")}">${t("Open your dashboard", "افتح الداش بورد")}</a><a class="btn line" href="#try">${t("Try it here", "جرّب هنا")}</a><a class="power" href="${SHARK}" dir="ltr">Powered by <b>TabShark</b></a></div></section>

<section class="play" id="try"><div class="wrap"><div class="play-h"><h2>${t("Write a row and watch it land", "اكتب صف وشوفه وهو بينزل")}</h2><p class="lead">${t("Change any field. The code changes with you, in five languages.", "غيّر أي حقل، والكود بيتغيّر معاك بخمس لغات.")}</p></div>
<div class="desk"><div><div class="sheet lined"><div class="chips" id="d-t" role="group" aria-label="${t("Table", "الجدول")}"></div><form id="d-f"></form></div><div class="trail"><svg viewBox="0 0 500 74" preserveAspectRatio="none" aria-hidden="true"><path d="M20 66C80 10 120 70 190 34S300 8 350 40s90 22 130-22"/></svg></div><div class="say" id="d-s" aria-live="polite"></div></div>
<div class="sheet"><div class="demo-t" id="d-o"></div></div></div><div id="d-c" style="margin-top:40px"></div><p class="note">${t("This table lives in your page only: nothing is sent. The dashboard gives you the real one.", "الجدول ده جوه صفحتك بس، ومفيش حاجة بتتبعت. الحقيقي في الداش بورد.")}</p></div></section>

<section class="climb" data-see><div class="climb-i"><img src="/assets/night.webp" alt="" loading="lazy"></div><div class="climb-h"><h2>${t("Four camps to the top", "أربع محطات للقمة")}</h2><p>${t("From a closed laptop to a saved row, in a few minutes.", "من لابتوب مقفول لصف محفوظ، في كام دقيقة.")}</p></div>
<div class="wrap" style="position:relative"><ol class="steps"><svg class="rope" viewBox="0 0 1180 210" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M-120 204C-40 214 0 200 42 190C140 168 240 176 345 146C450 116 540 130 649 102C760 74 850 90 952 58C1030 34 1100 40 1240 -30"/></svg>${camps.map(([i, h, p]) => `<li class="rise">${icon(i, 84)}<h3>${h}</h3><p>${p}</p></li>`).join("")}</ol></div></section>

<section class="mapsec"><div class="wrap two"><div><h2>${t("Your data has a map", "بياناتك ليها خريطة")}</h2><p class="lead">${t("Apex reads your rows and draws the tables for you. When one field holds another row's id, a trail joins them. Drag a camp and see.", "Apex بيقرا صفوفك ويرسملك الجداول. ولما حقل يشيل رقم صف تاني، بيتمد بينهم طريق. اسحب محطة وشوف.")}</p></div><div class="chart" id="map" role="img" aria-label="${t("Three tables joined by trails: loans point at books and at members", "تلات جداول بينهم طرق: الاستعارات بتشاور على الكتب وعلى الأعضاء")}"></div></div></section>

<section class="kit"><div class="wrap"><div class="kit-h"><h2>${t("What is in the backpack", "في الشنطة إيه")}</h2>${icon("pack", 130)}</div><ul>${kit.map(([i, h, p]) => `<li class="rise">${icon(i, 68)}<div><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ul></div></section>

<section class="alt"><img src="/assets/day.webp" alt="" loading="lazy"><div class="wrap alt-in"><div class="sheet"><h2>${t("How far you can go", "توصل لحد فين")}</h2><p class="lead" style="margin-top:12px">${t("The numbers come with the student pass. When it ends your rows stay, and your keys go on with the smaller numbers.", "الأرقام دي بتيجي مع باقة الطلاب. ولما تخلص صفوفك بتفضل، ومفاتيحك بتكمّل بالأرقام الأصغر.")}</p><div style="overflow-x:auto"><table class="grid"><thead><tr><th></th><th>${t("With the student pass", "مع باقة الطلاب")}</th><th>${t("After it ends", "بعد ما تخلص")}</th></tr></thead><tbody>${[
  [t("Projects", "مشاريع"), n(S.projects_per_account), n(LIMITS.projects_per_account)], [t("Storage", "مساحة"), mb(S.storage_bytes_per_account), mb(LIMITS.storage_bytes_per_account)], [t("Reads a day, for a project", "قراءات في اليوم للمشروع"), n(S.reads_per_day), n(LIMITS.reads_per_day)], [t("Writes a day, for a project", "كتابات في اليوم للمشروع"), n(S.writes_per_day), n(LIMITS.writes_per_day)], [t("Rows in a table", "صفوف في الجدول"), n(S.rows_per_table), n(LIMITS.rows_per_table)], [t("One row", "الصف الواحد"), kb(S.row_bytes), kb(LIMITS.row_bytes)], [t("One image", "الصورة الواحدة"), kb(FILE_MAX_BYTES), kb(FILE_MAX_BYTES)], [t("Requests a minute, for a key", "طلبات في الدقيقة للمفتاح"), n(S.per_minute), n(LIMITS.per_minute)]].map((r) => row(...r)).join("")}</tbody></table></div></div></div></section>

<section class="join"><div class="wrap"><h2>${t("For students only", "للطلاب والطالبات فقط")}</h2><p class="lead">${t("Apex opens with the TabShark student pass. Sign in with the account that holds it.", "Apex بيفتح مع باقة الطلاب من تابشارك. ادخل بالحساب اللي عليه الباقة.")}</p>${doors(l)}<p style="margin-top:24px"><a class="link" href="${STUDENTS}">${t("How to get the student pass", "إزاي تاخد باقة الطلاب")}</a></p></div></section>` });
}

export function signin(l) {
  const t = pick(l);
  return shell(l, { path: "/signin/", index: false, js: ["session.js", "signin.js"], title: t("Sign in to Apex", "الدخول لـ Apex"), about: t("Sign in with GitHub, Google, LinkedIn or Discord.", "ادخل بحساب GitHub أو Google أو LinkedIn أو Discord."), body: `
<div class="gate"><div class="gate-p"><img src="/assets/dawn.webp" alt=""></div><div class="gate-f"><h1>${t("Back to the climb", "نكمّل الطلوع")}</h1><p class="lead">${t("Use the account that holds your student pass.", "ادخل بالحساب اللي عليه باقة الطلاب.")}</p><div id="s-m" aria-live="polite"></div>${doors(l)}<p class="note">${t("There is no password on Apex. A new account is made on TabShark the first time you sign in.", "مفيش كلمة سر في Apex. أول مرة تدخل بيتعملك حساب على تابشارك.")}</p><p><a class="link" href="${STUDENTS}">${t("No student pass yet?", "لسه مامعاكش باقة الطلاب؟")}</a></p><a class="power" href="${SHARK}" dir="ltr">Powered by <b>TabShark</b></a></div></div>` });
}

export function console_(l) {
  const t = pick(l);
  return shell(l, { path: "/console/", cls: "app", index: false, js: ["session.js", "snippets.js", "definition.js", "qr.js", "console.js"], title: t("Apex dashboard", "داش بورد Apex"), about: t("Your projects, tables, images and keys.", "مشاريعك وجداولك وصورك ومفاتيحك."), body: `<div id="app"><p class="wrap wait">${t("Opening your dashboard…", "بنفتح الداش بورد…")}</p></div><noscript><p class="wrap">${t("The dashboard needs JavaScript.", "الداش بورد محتاج JavaScript.")}</p></noscript>` });
}

export function verify(l) {
  const t = pick(l);
  return shell(l, { path: "/verify/", js: ["verify.js"], title: t("Check a certificate", "اتأكد من شهادة"), about: t("Type the number printed on an Orca certificate.", "اكتب الرقم المطبوع على شهادة أوركا."), body: `<section class="page wrap" style="max-width:760px;min-height:62svh">${icon("spark", 92)}<h1>${t("Check a certificate", "اتأكد من شهادة")}</h1><p class="lead">${t("Type the number printed on it and see whose it is.", "اكتب الرقم المطبوع عليها وشوف هي بتاعة مين.")}</p><form id="v-f" style="display:flex;gap:10px;flex-wrap:wrap;margin:30px 0"><input class="in" id="v-i" dir="ltr" style="flex:1 1 260px;font-family:TSMono" placeholder="ORCA-2026-XXXXXXXX" maxlength="40" autocomplete="off" aria-label="${t("Certificate number", "رقم الشهادة")}"><button class="btn gold">${t("Check", "اتأكد")}</button></form><div id="v-o" aria-live="polite"></div></section>` });
}

export function notFound(l) {
  const t = pick(l);
  return shell(l, { path: "/404/", index: false, title: t("Not on the map", "مش على الخريطة"), about: t("This page does not exist.", "الصفحة دي مش موجودة."), body: `<section class="lost"><img src="/assets/night.webp" alt=""><h1>${t("Off the trail", "خرجت عن الطريق")}</h1><p>${t("There is no page at this address.", "مفيش صفحة في العنوان ده.")}</p><a class="btn gold" href="${at(l, "/")}">${t("Back to camp", "ارجع للمحطة الأولى")}</a></section>` });
}

const legal = (l, path, title, about, body) => shell(l, { path, title: title + " · Apex", about, body: `<section class="page wrap"><div class="prose"><h1>${title}</h1>${body}</div></section>` });
export function privacy(l) {
  const t = pick(l), li = (a) => `<ul>${a.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  return legal(l, "/privacy/", t("Privacy", "الخصوصية"), t("What Apex keeps, why, and how to remove it.", "Apex بيحتفظ بإيه وليه وإزاي تمسحه."), `<p>${t("Updated 1 January 2027.", "آخر تحديث: 1 يناير 2027.")}</p>
<h2>${t("What is kept", "إيه اللي بيتحفظ")}</h2>${li([t("<b>Your account:</b> your email and your TabShark account number. GitHub, Google, LinkedIn or Discord tells TabShark who you are; Apex never sees their password.", "<b>حسابك:</b> إيميلك ورقم حسابك في تابشارك. GitHub أو Google أو LinkedIn أو Discord بيقول لتابشارك إنت مين، وApex مش بيشوف كلمة السر بتاعتهم."), t("<b>Your student pass:</b> whether it is live, so the dashboard can open.", "<b>باقة الطلاب:</b> سارية ولا لأ، عشان الداش بورد يفتح."), t("<b>Safety data:</b> when you accepted the terms, your two-factor secret (encrypted) and your recovery codes (hashed).", "<b>بيانات الأمان:</b> وافقت على الشروط إمتى، وسر التحقق بخطوتين (مشفّر)، وأكواد الاسترجاع (بصمتها بس)."), t("<b>Keys:</b> a hash and the first letters. Never the key itself.", "<b>المفاتيح:</b> بصمة المفتاح وأول حروفه. مش المفتاح نفسه."), t("<b>What you store:</b> your projects, rows and images.", "<b>اللي بتخزّنه:</b> مشاريعك وصفوفك وصورك."), t("<b>Counters:</b> reads, writes and storage, so the limits work.", "<b>عدادات:</b> القراءات والكتابات والمساحة، عشان الحدود تشتغل."), t("<b>IP address:</b> for a few minutes, to stop guessing. Not for tracking.", "<b>عنوان IP:</b> لكام دقيقة عشان نوقف التخمين. مش للتتبع.")])}
<h2>${t("Why", "ليه")}</h2><p>${t("To run the service, keep your account safe, apply the limits and answer you. No ads, no selling data, no following you across sites.", "عشان الخدمة تشتغل وحسابك يفضل آمن والحدود تتطبق ونرد عليك. مفيش إعلانات ولا بيع بيانات ولا تتبع بين المواقع.")}</p>
<h2>${t("Who can see it", "مين يقدر يشوفه")}</h2><p>${t("You, us, and the companies that host the service and the database, who handle it on our instructions only.", "إنت، وإحنا، والشركات اللي بتستضيف الخدمة وقاعدة البيانات، وبيتعاملوا معاه بتعليماتنا بس.")}</p>
<h2>${t("How long", "قد إيه")}</h2><p>${t("Until you delete it. Rows and images leave when you delete them; a deleted project takes its rows, images and keys with it. If your pass ends your data stays, and you can still open the dashboard to read it, save it or delete it.", "لحد ما تمسحه. الصف أو الصورة بيروحوا أول ما تمسحهم، والمشروع الممسوح بياخد معاه صفوفه وصوره ومفاتيحه. لو باقتك خلصت بياناتك بتفضل، وتقدر تفتح الداش بورد تقراها أو تاخد نسخة أو تمسحها.")}</p>
<h2>${t("In your browser", "في متصفحك")}</h2><p>${t("Your sign-in is kept in this browser until you sign out. There are no advertising cookies.", "دخولك بيتحفظ في المتصفح ده لحد ما تخرج. مفيش كوكيز إعلانات.")}</p>
<h2>${t("Age", "السن")}</h2><p>${t("The service is not for anyone under 13.", "الخدمة مش لأي حد أقل من 13 سنة.")}</p>
<h2>${t("Ask us", "كلّمنا")}</h2><p>${t("To delete the whole account, or for any question:", "لمسح الحساب كله أو لأي سؤال:")} <a href="mailto:support@tabshark.cv" dir="ltr">support@tabshark.cv</a></p>`);
}
export function terms(l) {
  const t = pick(l), s = [
    [t("The service", "الخدمة"), t("Apex keeps rows and images and gives them back to any program you write. It is in beta: features and limits can change or stop, so keep your own copy of anything you cannot lose. The dashboard makes one for you.", "Apex بيحفظ صفوف وصور ويرجّعها لأي برنامج بتكتبه. الخدمة تجريبية: المميزات والحدود ممكن تتغيّر أو تقف، فخلي معاك نسخة من أي حاجة مش عايز تخسرها. الداش بورد بيعملها لك.")],
    [t("Who it is for", "لمين")  , t("Students who hold a live TabShark student pass. When the pass ends nothing new can be made from the dashboard; what you have stays, and your keys keep the smaller numbers.", "الطلاب والطالبات اللي معاهم باقة طلاب سارية من تابشارك. لما الباقة تخلص مش بينفع تعمل حاجة جديدة من الداش بورد، واللي عندك بيفضل، ومفاتيحك بتكمّل بالأرقام الأصغر.")],
    [t("Your keys", "مفاتيحك"), t("Anything done with your key counts as done by you. If one leaks, stop it from the dashboard right away.", "أي حاجة بتتعمل بمفتاحك محسوبة عليك. لو مفتاح اتسرّب وقّفه من الداش بورد فورًا.")],
    [t("Not allowed", "الممنوع"), t("Reaching for somebody else's data, breaking or flooding the service, spam or attacks, illegal content, and content you have no right to.", "محاولة الوصول لبيانات حد تاني، أو تخريب الخدمة أو إغراقها، أو السبام أو الهجمات، أو محتوى مخالف للقانون، أو محتوى مش من حقك.")],
    [t("Other people's details", "بيانات ناس تانية"), t("Do not store ID numbers, bank or health data, or passwords. Apex is not built for them, and accounts that do it are stopped.", "ماتخزّنش أرقام هوية ولا بيانات بنكية أو صحية ولا كلمات سر. Apex مش معمول لكده، والحساب اللي يعملها بيتوقف.")],
    [t("Limits", "الحدود"), t(`They are on the <a href="${at(l, "/docs/errors/")}">limits page</a> and the server applies them. Past a limit a call fails with a clear error.`, `مكتوبة في <a href="${at(l, "/docs/errors/")}">صفحة الحدود</a> والسيرفر بيطبّقها. بعد الحد النداء بيرجع بخطأ واضح.`)],
    [t("Your data is yours", "بياناتك ملكك"), t("We keep it and give it back to you, and use it for nothing else. Deleting is final.", "بنحفظها ونرجّعهالك، ومش بنستخدمها في أي حاجة تانية. والمسح نهائي.")],
    [t("Stopping an account", "إيقاف حساب"), t("We may stop an account or a key that breaks these terms or harms the service, and we say why.", "ممكن نوقف حساب أو مفتاح بيخالف الشروط أو بيضر الخدمة، وبنقول السبب.")],
    [t("Changes", "التغييرات"), t("New terms or limits are written here first, and the dashboard asks you to accept a new version.", "أي شروط أو حدود جديدة بتتكتب هنا الأول، والداش بورد بيطلب موافقتك على النسخة الجديدة.")]];
  return legal(l, "/terms/", t("Terms", "الشروط"), t("The rules for using Apex.", "قواعد استخدام Apex."), `<p>${t("Version of 1 January 2027.", "نسخة 1 يناير 2027.")}</p>${s.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("")}<p><a href="mailto:support@tabshark.cv" dir="ltr">support@tabshark.cv</a></p>`);
}
