"""Builds the standalone Apex site: its own shell, its own design, its own pages.
Input: build/filled.json (the doc bodies, already filled) + assets/.
Output: apex-pages.mjs (path -> html), served by the worker when the host is apex.tabshark.cv.
"""
import json, pathlib, html

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "apex-pages.mjs"
FILLED = json.loads((HERE / "filled.json").read_text(encoding="utf-8"))

GOLD = "#E3A72F"
INK = "#1D1A15"
CREAM = "#F7F4ED"

FONT_CSS = """
@font-face{font-family:"Diodrum Arabic";src:url("/assets/apex/fonts/DiodrumArabic-Light.woff2") format("woff2");font-weight:300;font-style:normal;font-display:swap}
@font-face{font-family:"Diodrum Arabic";src:url("/assets/apex/fonts/DiodrumArabic-Bold.woff2") format("woff2");font-weight:700;font-style:normal;font-display:swap}
"""

CSS = """
:root{--gold:#E3A72F;--ink:#1D1A15;--cream:#F7F4ED;--line:#E6DCC6;--muted:#6B6152}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--cream);color:var(--ink);font:16px/1.75 "Diodrum Arabic",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-weight:300;
 -webkit-user-select:none;-moz-user-select:none;user-select:none}
h1,h2,h3,h4{font-family:"Diodrum Arabic",Georgia,"Times New Roman",serif;font-weight:700;line-height:1.3;letter-spacing:0}
a{color:inherit}
.wrap{max-width:1080px;margin:0 auto;padding:0 22px}
header.top{position:sticky;top:0;z-index:30;background:rgba(247,244,237,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.top .wrap{display:flex;align-items:center;gap:18px;min-height:64px}
.top img.logo{height:34px;width:auto}
/* code and anything Latin inside it stays left to right, even on an Arabic page */
pre{direction:ltr;text-align:left;unicode-bidi:isolate}
code{direction:ltr;unicode-bidi:isolate}
pre code{direction:ltr;unicode-bidi:isolate;text-align:left}
.top nav{display:flex;gap:16px;margin-inline-start:auto;font-size:15px;flex-wrap:wrap}
.top nav a{text-decoration:none;opacity:.8}
.top nav a:hover{opacity:1;color:#8a6410}
.beta{background:var(--ink);color:var(--gold);font-size:12px;font-weight:700;letter-spacing:.06em;padding:4px 9px;border-radius:999px;text-transform:uppercase}
.banner{background:var(--ink);color:#F3E7C8;font-size:13.5px;padding:7px 0}
.banner .wrap{display:flex;gap:10px;align-items:center}
.hero{padding:66px 0 34px;text-align:center}
.hero img{height:88px;width:auto;margin:0 auto 18px;display:block}
.hero h1{font-size:clamp(30px,4.6vw,50px);margin:0 0 14px}
.hero p.lead{font-size:clamp(16px,1.6vw,19px);max-width:680px;margin:0 auto 26px;color:#4a4335}
.cta{display:inline-flex;gap:12px;flex-wrap:wrap;justify-content:center}
.btn{display:inline-block;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:600;border:1.5px solid var(--ink);background:var(--ink);color:#fff}
.btn.ghost{background:transparent;color:var(--ink)}
.btn.gold{background:var(--gold);border-color:var(--gold);color:var(--ink)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;margin:26px 0 40px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 18px 16px}
.card h3{margin:.1em 0 .4em;font-size:18px}
.card p{margin:0;color:#544c3d;font-size:15px}
section{padding:26px 0}
h2.sect{font-size:clamp(22px,2.6vw,30px);margin:0 0 8px}
p.sub{color:#544c3d;margin:0 0 18px}
pre,code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
pre{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 16px;overflow:auto;font-size:14px;-webkit-user-select:text;user-select:text}
code{background:#fff5dd;padding:1px 5px;border-radius:5px;font-size:.92em;-webkit-user-select:text;user-select:text}
pre code{background:none;padding:0}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:15px}
th,td{text-align:start;padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:top}
th{background:#FBF7EC;font-weight:700}
tr:last-child td{border-bottom:0}
.docs{display:grid;grid-template-columns:230px 1fr;gap:26px;align-items:start;padding:26px 0 50px}
.docs aside{position:sticky;top:80px;background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px}
.docs aside strong{display:block;margin-bottom:8px;font-family:Georgia,serif}
.docs aside a{display:block;padding:6px 8px;border-radius:9px;text-decoration:none;font-size:15px;color:#4a4335}
.docs aside a:hover{background:#FBF3DE}
.docs aside a[aria-current]{background:var(--gold);color:var(--ink);font-weight:600}
article.doc{background:#fff;border:1px solid var(--line);border-radius:18px;padding:26px 28px}
article.doc h2{margin-top:0}
article.doc a,.card a{text-decoration:underline;text-underline-offset:2px}
footer.site{border-top:1px solid var(--line);padding:26px 0 40px;color:var(--muted);font-size:14px}
footer.site .wrap{display:flex;gap:14px;flex-wrap:wrap;align-items:center}
footer.site a{text-decoration:none}
footer.site .sep{opacity:.4}
.notice{background:#FFF7E2;border:1px solid var(--line);border-radius:12px;padding:12px 14px;font-size:14.5px;color:#5a4a22}
@media(max-width:820px){.docs{grid-template-columns:1fr}.docs aside{position:static}}
"""

# copy protection: text and images stay put, code stays copyable
COPY_JS = """
(() => {
  const inCode = (el) => !!(el && el.closest && el.closest('pre, code, input, textarea'));
  document.addEventListener('copy', (e) => {
    const sel = window.getSelection();
    const node = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
    if (!inCode(node)) { e.preventDefault(); }
  });
  document.addEventListener('contextmenu', (e) => { if (!inCode(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  document.addEventListener('selectstart', (e) => { if (!inCode(e.target)) e.preventDefault(); });
})();
"""

NAV = {
    "en": [("/", "Home"), ("/docs/", "Docs"), ("/console/", "Console"), ("/ar/", "العربية")],
    "ar": [("/ar/", "الرئيسية"), ("/ar/docs/", "الدوكس"), ("/ar/console/", "الكونسول"), ("/en/", "English")],
}
BETA = {"en": "Beta — features and limits change", "ar": "نسخة تجريبية — الميزات والحدود بتتغيّر"}
FOOT = {
    "en": [("© 2026 Apex. All rights reserved.", None), ("Privacy", "/privacy/"), ("Terms", "/terms/"), ("Docs", "/docs/"), ("Console", "/console/"), ("support@tabshark.cv", "mailto:support@tabshark.cv")],
    "ar": [("© 2026 Apex — كل الحقوق محفوظة.", None), ("الخصوصية", "/ar/privacy/"), ("الشروط", "/ar/terms/"), ("الدوكس", "/ar/docs/"), ("الكونسول", "/ar/console/"), ("support@tabshark.cv", "mailto:support@tabshark.cv")],
}
DOCS_NAV = {
    "en": [("/docs/", "Overview"), ("/docs/keys/", "Keys"), ("/docs/reference/", "Reference"), ("/docs/errors/", "Errors and limits"), ("/docs/examples/", "Examples")],
    "ar": [("/ar/docs/", "نظرة عامة"), ("/ar/docs/keys/", "المفاتيح"), ("/ar/docs/reference/", "المرجع"), ("/ar/docs/errors/", "الأخطاء والحدود"), ("/ar/docs/examples/", "أمثلة")],
}


def shell(lang, title, desc, body, canonical):
    nav = "".join(f'<a href="{h}">{html.escape(t)}</a>' for h, t in NAV[lang])
    foot = "".join(
        f'<span>{html.escape(t)}</span>' if h is None else f'<a href="{h}">{html.escape(t)}</a>'
        for t, h in FOOT[lang]
    ).replace("<a ", '<span class="sep">·</span><a ')
    return f"""<!doctype html>
<html lang="{lang}" dir="{'rtl' if lang == 'ar' else 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="https://apex.tabshark.cv{canonical}">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/apex/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/apex/favicon-16.png">
<link rel="apple-touch-icon" href="/assets/apex/icon.png">
<link rel="preload" href="/assets/apex/fonts/DiodrumArabic-Light.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/apex/fonts/DiodrumArabic-Bold.woff2" as="font" type="font/woff2" crossorigin>
<meta name="theme-color" content="{GOLD}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="https://apex.tabshark.cv/assets/apex/logo-gold.png">
<style>{FONT_CSS}{CSS}</style>
</head>
<body>
<div class="banner"><div class="wrap"><span class="beta">{'Beta' if lang == 'en' else 'تجريبي'}</span><span>{html.escape(BETA[lang])}</span></div></div>
<header class="top"><div class="wrap">
  <a href="/{'ar/' if lang == 'ar' else ''}"><img class="logo" src="/assets/apex/logo.png" alt="Apex"></a>
  <nav>{nav}</nav>
</div></header>
{body}
<footer class="site"><div class="wrap">{foot}</div></footer>
<script>{COPY_JS}</script>
</body>
</html>"""


def doc_shell(lang, title, desc, slug, content, canonical):
    CUR = ' aria-current="page"'
    items = "".join(
        '<a href="' + h + '"' + (CUR if h == canonical else "") + '>' + html.escape(t) + "</a>"
        for h, t in DOCS_NAV[lang]
    )
    body = f"""<main class="wrap docs">
  <aside><strong>{'Apex API' if lang == 'en' else 'واجهة Apex'}</strong>{items}</aside>
  <article class="doc">{content}</article>
</main>"""
    return shell(lang, title, desc, body, canonical)


HOME_EN = """
<main>
  <section class="hero wrap">
    <img src="/assets/apex/logo.png" alt="Apex">
    <h1>A database for your projects, one key away.</h1>
    <p class="lead">Apex keeps rows and images on the server, gives every project its own key, and answers in plain JSON from any language. Made for students who want their work to outlive the tab.</p>
    <div class="cta">
      <a class="btn gold" href="/docs/">Read the docs</a>
      <a class="btn ghost" href="/console/">Open the console</a>
    </div>
  </section>
  <section class="wrap">
    <h2 class="sect">What you get</h2>
    <p class="sub">Ten things, no fine print.</p>
    <div class="grid">
      <div class="card"><h3>One project, one key</h3><p>Each project has its own keys. Revoke any key at any time and the rows stay.</p></div>
      <div class="card"><h3>Any language</h3><p>HTTP and JSON. Works from the browser, the terminal, or whatever you write next.</p></div>
      <div class="card"><h3>Clear limits</h3><p>4 KB a row, 5,000 rows a table, published read and write counts.</p></div>
      <div class="card"><h3>Images</h3><p>Upload and serve pictures with a size and type limit, each one owned by its project.</p></div>
      <div class="card"><h3>Two factors, always</h3><p>An email code plus an authenticator app. Recovery codes for the day the phone dies.</p></div>
      <div class="card"><h3>Isolation by default</h3><p>Every query is bound to your project. Nobody reaches your rows with someone else's key.</p></div>
      <div class="card"><h3>A console</h3><p>Your projects, tables, rows and images in one place, without writing a line.</p></div>
      <div class="card"><h3>Docs in two languages</h3><p>Arabic and English, with examples you can paste and run.</p></div>
      <div class="card"><h3>Limits from your plan</h3><p>The server decides what your account gets. The client cannot ask for more.</p></div>
      <div class="card"><h3>Certificate checks</h3><p>Every certificate has a public page that answers with its number.</p></div>
    </div>
  </section>
  <section class="wrap">
    <h2 class="sect">One call, start to finish</h2>
    <p class="sub">Get a key in the console, then:</p>
<pre><code>curl https://apex.tabshark.cv/v1/rows \\
  -H "X-API-Key: $APEX_KEY" \\
  -H "content-type: application/json" \\
  -d '{"table":"notes","row":{"title":"first","done":false}}'</code></pre>
  </section>
</main>
"""

HOME_AR = """
<main>
  <section class="hero wrap">
    <img src="/assets/apex/logo.png" alt="Apex">
    <h1>قاعدة بيانات لمشاريعك، على بعد مفتاح واحد.</h1>
    <p class="lead">Apex بتحفظ الصفوف والصور على السيرفر، وبتدّي كل مشروع مفاتيحه، وبترد JSON عادي من أي لغة. معمولة لطلبة عايزين شغلهم يفضل موجود بعد ما التاب يتقفل.</p>
    <div class="cta">
      <a class="btn gold" href="/ar/docs/">اقرا الدوكس</a>
      <a class="btn ghost" href="/ar/console/">افتح الكونسول</a>
    </div>
  </section>
  <section class="wrap">
    <h2 class="sect">اللي بتاخده</h2>
    <p class="sub">عشر حاجات، من غير حروف صغيرة.</p>
    <div class="grid">
      <div class="card"><h3>مشروع ومفتاح</h3><p>كل مشروع له مفاتيحه. الغي أي مفتاح في أي وقت والصفوف بتفضل مكانها.</p></div>
      <div class="card"><h3>أي لغة</h3><p>HTTP وJSON. تشتغل من المتصفح أو الترمنال أو أي حاجة تكتبها بعدين.</p></div>
      <div class="card"><h3>حدود واضحة</h3><p>٤ كيلوبايت للصف، ٥٠٠٠ صف للجدول، وعدّادات قراءة وكتابة معلنة.</p></div>
      <div class="card"><h3>صور</h3><p>ارفع واعرض صور بحدود نوع وحجم، وكل صورة ملك مشروعها.</p></div>
      <div class="card"><h3>عاملين أمان دايمًا</h3><p>كود على بريدك + تطبيق مصادقة، ورموز استرجاع لليوم اللي الموبايل يضيع فيه.</p></div>
      <div class="card"><h3>عزل من الأساس</h3><p>كل استعلام مربوط بمشروعك. محدش يوصل صفوفك بمفتاح غيره.</p></div>
      <div class="card"><h3>كونسول</h3><p>مشاريعك وجداولك وصفوفك وصورك في مكان واحد، من غير سطر كود.</p></div>
      <div class="card"><h3>دوكس بلغتين</h3><p>عربي وإنجليزي، بأمثلة تقدر تلصقها وتشغّلها.</p></div>
      <div class="card"><h3>الحدود من باقتك</h3><p>السيرفر هو اللي بيحدد اللي حسابك ياخده. الكود مش يقدر يطلب أكتر.</p></div>
      <div class="card"><h3>تحقق الشهادات</h3><p>كل شهادة لها صفحة عامة بترد برقمها.</p></div>
    </div>
  </section>
  <section class="wrap">
    <h2 class="sect">نداء واحد من الأول للآخر</h2>
    <p class="sub">خد مفتاح من الكونسول، وبعدها:</p>
<pre><code>curl https://apex.tabshark.cv/v1/rows \\
  -H "X-API-Key: $APEX_KEY" \\
  -H "content-type: application/json" \\
  -d '{"table":"notes","row":{"title":"first","done":false}}'</code></pre>
  </section>
</main>
"""

PRIVACY_AR = """<main class="wrap docs"><article class="doc">
<h2>سياسة الخصوصية</h2>
<p class="notice">نسخة تجريبية. آخر تحديث: يوم النشر.</p>
<h3>اللي بنجمعه</h3>
<ul>
<li><b>بيانات الحساب:</b> البريد الإلكتروني ومعرّف الحساب، عشان تسجّل دخول وتستلم أكواد التحقق.</li>
<li><b>بيانات الأمان:</b> موافقتك على الشروط، سرّ المصادقة الثنائية (متخزّن مشفّر)، ورموز الاسترجاع (متخزّنة hash بس).</li>
<li><b>مفاتيح الـAPI:</b> بنخزّن hash المفتاح وبريفكس قصير للعرض، مش المفتاح نفسه.</li>
<li><b>بياناتك:</b> المشاريع والصفوف والصور اللي بتحطها بنفسك.</li>
<li><b>عدّادات الاستخدام:</b> عدد القراءات والكتابات والتخزين، عشان الحدود.</li>
<li><b>عنوان IP:</b> لدقايق معدودة لمنع التخمين والضغط على الخدمة، مش للتحليل ولا للتتبع.</li>
</ul>
<h3>بنستخدمها ليه</h3>
<p>تشغيل الخدمة، تأمين حسابك، تطبيق الحدود، والرد على طلبات الدعم. مفيش إعلانات، ومفيش بيع بيانات، ومفيش تتبع عبر المواقع.</p>
<h3>مين بيشوفها</h3>
<p>إحنا فقط، ومزوّدو البنية التحتية اللي بنشغّل عليهم (استضافة وشبكة توصيل وقاعدة بيانات)، وكلهم بيعالجوا البيانات بتعليماتنا وبس.</p>
<h3>مدة الاحتفاظ</h3>
<p>بياناتك بتفضل موجودة لحد ما تمسحها أو تمسح حسابك. عدّادات الاستخدام اليومية بتتصفّر كل يوم.</p>
<h3>حقوقك</h3>
<p>تشوف بياناتك وتصدّرها وتمسحها من الكونسول. مسح الحساب بيمسح المشاريع والصفوف والصور والمفاتيح نهائيًا.</p>
<h3>الكوكيز والتخزين المحلي</h3>
<p>بنستخدم تخزين المتصفح لحفظ جلسة الدخول بس. مفيش كوكيز إعلانات.</p>
<h3>الأطفال</h3>
<p>الخدمة مش موجهة لأقل من ١٣ سنة.</p>
<h3>التغييرات والتواصل</h3>
<p>أي تغيير جوهري بنعلنه على الصفحة دي قبل ما يسري. للتواصل: <a href="mailto:support@tabshark.cv">support@tabshark.cv</a>.</p>
</article></main>"""

PRIVACY_EN = """<main class="wrap docs"><article class="doc">
<h2>Privacy policy</h2>
<p class="notice">Beta. Last updated: launch day.</p>
<h3>What we collect</h3>
<ul>
<li><b>Account data:</b> your email and account id, so you can sign in and receive codes.</li>
<li><b>Security data:</b> your terms acceptance, your two-factor secret (stored encrypted) and your recovery codes (stored hashed).</li>
<li><b>API keys:</b> only a hash and a short display prefix, never the key itself.</li>
<li><b>Your data:</b> the projects, rows and images you store yourself.</li>
<li><b>Usage counters:</b> reads, writes and storage, so limits can work.</li>
<li><b>IP address:</b> kept for a few minutes to stop guessing and abuse, not for analytics or tracking.</li>
</ul>
<h3>Why we use it</h3>
<p>To run the service, secure your account, enforce limits and answer support requests. No ads, no selling data, no cross-site tracking.</p>
<h3>Who sees it</h3>
<p>Us, and the infrastructure providers we run on (hosting, delivery network, database), who process it only on our instructions.</p>
<h3>Retention</h3>
<p>Your data stays until you delete it or delete your account. Daily usage counters reset every day.</p>
<h3>Your rights</h3>
<p>See, export and delete your data from the console. Deleting your account deletes projects, rows, images and keys permanently.</p>
<h3>Cookies and local storage</h3>
<p>Browser storage holds your sign-in session only. No advertising cookies.</p>
<h3>Children</h3>
<p>The service is not for anyone under 13.</p>
<h3>Changes and contact</h3>
<p>Material changes are announced on this page before they take effect. Contact: <a href="mailto:support@tabshark.cv">support@tabshark.cv</a>.</p>
</article></main>"""

TERMS_AR = """<main class="wrap docs"><article class="doc">
<h2>شروط الاستخدام</h2>
<p class="notice">نسخة تجريبية. آخر تحديث: يوم النشر.</p>
<h3>١. الخدمة</h3>
<p>Apex خدمة تخزين بيانات وواجهة برمجية بتخليك تحفظ صفوف وصور وتقراها من أي برنامج. الخدمة في مرحلة تجريبية: الميزات والحدود ممكن تتغيّر أو تتوقف، ومفيش ضمان إن البيانات تفضل للأبد.</p>
<h3>٢. الحساب</h3>
<p>بتستخدم حسابك في Apex، ومسؤول عن سرية مفاتيحك. أي استخدام بمفتاحك يعتبر استخدام منك. لو مفتاح اتسرّب، الغيه فورًا من الكونسول.</p>
<h3>٣. الاستخدام المسموح</h3>
<p>ممنوع محاولة الوصول لبيانات حساب تاني، أو تخريب الخدمة أو الضغط عليها بطلبات، أو استخدامها في سبام أو هجوم على أي جهة، أو تخزين محتوى مخالف للقانون، أو رفع محتوى مش من حقك.</p>
<h3>٤. البيانات الشخصية</h3>
<p>ممنوع تخزين بيانات شخصية أو حساسة عن أشخاص تانيين (أرقام هوية، بيانات بنكية أو صحية، كلمات سر). الخدمة مش مصممة لكده، وأي حساب يخالف ده بيتوقف.</p>
<h3>٥. الحدود</h3>
<p>الحدود معلنة على صفحة الحدود وبتتحدد على السيرفر حسب باقتك. لو تعدّيت الحد، الطلبات بترجع بخطأ واضح وبتستنى الدورة الجديدة.</p>
<h3>٦. ملكية بياناتك</h3>
<p>اللي بتحطه في Apex ملكك. إحنا بنخزّنه وبنسلّمه لك وبس، ومش بنستخدمه في أي غرض تاني. تقدر تمسح أي صف أو صورة أو مشروع في أي وقت، والمسح نهائي.</p>
<h3>٧. الإيقاف</h3>
<p>من حقنا نوقف حساب أو مفتاح بيخالف الشروط أو بيضر الخدمة، وبنبلّغ بالسبب.</p>
<h3>٨. التغييرات</h3>
<p>بنغيّر الشروط أو الحدود ونعلن على الصفحة دي، والاستخدام بعد التغيير معناه موافقة.</p>
<h3>٩. التواصل</h3>
<p><a href="mailto:support@tabshark.cv">support@tabshark.cv</a></p>
</article></main>"""

TERMS_EN = """<main class="wrap docs"><article class="doc">
<h2>Terms of use</h2>
<p class="notice">Beta. Last updated: launch day.</p>
<h3>1. The service</h3>
<p>Apex is a data store and API that lets you save rows and images and read them from any program. It is in beta: features and limits can change or stop, and storage is not guaranteed forever.</p>
<h3>2. Your account</h3>
<p>You use your Apex account and are responsible for your keys. Anything done with your key counts as done by you. If a key leaks, revoke it in the console immediately.</p>
<h3>3. Acceptable use</h3>
<p>Do not try to reach another account's data, overload or break the service, use it for spam or attacks, store illegal content, or upload content you do not have the rights to.</p>
<h3>4. Personal data</h3>
<p>Do not store personal or sensitive data about other people (ID numbers, bank or health data, passwords). The service is not built for it, and accounts that do it are stopped.</p>
<h3>5. Limits</h3>
<p>Limits are published on the limits page and enforced on the server from your plan. Over a limit, requests fail with a clear error until the window resets.</p>
<h3>6. Your data is yours</h3>
<p>What you put in Apex belongs to you. We store it and serve it back, and use it for nothing else. You can delete any row, image or project at any time, and deletion is permanent.</p>
<h3>7. Suspension</h3>
<p>We may stop an account or key that breaks these terms or harms the service, and we say why.</p>
<h3>8. Changes</h3>
<p>We change these terms or the limits and announce it on this page. Using the service after a change means you accept it.</p>
<h3>9. Contact</h3>
<p><a href="mailto:support@tabshark.cv">support@tabshark.cv</a></p>
</article></main>"""

SIGNIN_JS = r"""
(() => {
  const API = "https://api.tabshark.cv";
  const KEY = "apex.session";
  const ar = document.documentElement.lang === "ar";
  const t = (en, a) => (ar ? a : en);
  const $ = (id) => document.getElementById(id);
  const msg = $("si-msg");
  const say = (s, bad) => { msg.textContent = s || ""; msg.style.color = bad ? "#a33" : "#2a6"; };
  const device = () => {
    let d = localStorage.getItem("apex.device");
    if (!d) { d = "web-" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("apex.device", d); }
    return d;
  };
  const store = (data) => {
    localStorage.setItem(KEY, JSON.stringify({
      idToken: data.idToken, refreshToken: data.refreshToken, email: data.email, localId: data.localId,
      expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000,
    }));
    location.href = ar ? "/ar/console/" : "/console/";
  };
  async function post(path, body) {
    const r = await fetch(API + path, { method: "POST", headers: { "content-type": "application/json", "x-ts-device-id": device() }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data: j };
  }
  let challenge = null;
  $("si-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    say(t("One moment…", "لحظة…"));
    const email = $("si-email").value.trim();
    const password = $("si-pass").value;
    const r = await post("/v1/accounts:signInWithPassword", { email, password });
    if (r.ok && r.data.otp_required) {
      challenge = r.data.challenge_id || r.data.challenge;
      $("si-code-box").hidden = false;
      say(t("We emailed you a code.", "بعتنالك كود على بريدك."));
      return;
    }
    if (r.ok && r.data.idToken) return store(r.data);
    const code = r.data && r.data.error && (r.data.error.message || r.data.error);
    say(code === "INVALID_LOGIN_CREDENTIALS" ? t("That email and password do not match.", "البريد أو كلمة السر مش صح.") : t("Could not sign in. Try again.", "مش قادر أسجّل دخول. جرّب تاني."), true);
  });
  $("si-code-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("si-code").value.replace(/\D/g, "").slice(0, 6);
    if (code.length !== 6) return say(t("Six digits.", "ستة أرقام."), true);
    const r = await post("/v1/accounts:verifyOtp", { challenge_id: challenge, code, device_id: device() });
    if (r.ok && r.data.idToken) return store(r.data);
    say(t("That code was not accepted.", "الكود مش مقبول."), true);
  });
})();
"""

SIGNIN_EN = """
<main class="wrap" style="max-width:520px;padding-top:40px">
  <div class="card">
    <h2 style="margin-top:0">Sign in to Apex</h2>
    <p class="sub">Same account for the console and the docs.</p>
    <form id="si-form">
      <label class="fine">Email<br><input id="si-email" type="email" required autocomplete="email" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px"></label>
      <label class="fine">Password<br><input id="si-pass" type="password" required autocomplete="current-password" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px"></label>
      <button class="btn gold" type="submit">Sign in</button>
    </form>
    <div id="si-code-box" hidden style="margin-top:16px">
      <form id="si-code-form">
        <label class="fine">The six digits we emailed<br><input id="si-code" inputmode="numeric" maxlength="6" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px;letter-spacing:4px"></label>
        <button class="btn" type="submit">Confirm</button>
      </form>
    </div>
    <p class="fine" id="si-msg" style="min-height:20px"></p>
  </div>
</main>"""

SIGNIN_AR = """
<main class="wrap" style="max-width:520px;padding-top:40px">
  <div class="card">
    <h2 style="margin-top:0">دخول Apex</h2>
    <p class="sub">نفس الحساب للكونسول والدوكس.</p>
    <form id="si-form">
      <label class="fine">البريد<br><input id="si-email" type="email" required autocomplete="email" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px"></label>
      <label class="fine">كلمة السر<br><input id="si-pass" type="password" required autocomplete="current-password" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px"></label>
      <button class="btn gold" type="submit">دخول</button>
    </form>
    <div id="si-code-box" hidden style="margin-top:16px">
      <form id="si-code-form">
        <label class="fine">الأرقام الستة اللي بعتناها على بريدك<br><input id="si-code" inputmode="numeric" maxlength="6" style="width:100%;margin:6px 0 12px;padding:11px 12px;border:1px solid #E6DCC6;border-radius:10px;letter-spacing:4px"></label>
        <button class="btn" type="submit">تأكيد</button>
      </form>
    </div>
    <p class="fine" id="si-msg" style="min-height:20px"></p>
  </div>
</main>"""


VERIFY_BODY = """
<main class="wrap" style="max-width:620px;padding-top:44px">
  <div class="card" id="verify-card">
    <p class="fine" id="verify-msg">Checking…</p>
    <div id="verify-body" hidden>
      <h2 style="margin:0 0 6px" id="verify-name"></h2>
      <p class="sub" id="verify-course" style="margin-bottom:14px"></p>
      <table>
        <tr><th style="width:40%">Issued</th><td id="verify-date"></td></tr>
        <tr><th>Status</th><td id="verify-status"></td></tr>
        <tr><th>Issuer</th><td id="verify-issuer"></td></tr>
        <tr><th>Certificate</th><td id="verify-id" style="font-family:ui-monospace,monospace"></td></tr>
      </table>
    </div>
  </div>
</main>
<script>
(() => {
  const id = decodeURIComponent(location.pathname.replace(/^\/verify\/?/, "").replace(/\/$/, ""));
  const msg = document.getElementById("verify-msg");
  const ar = document.documentElement.lang === "ar";
  const say = (t) => { msg.textContent = t; };
  if (!id) { say(ar ? "مفيش رقم شهادة في الرابط." : "No certificate number in the link."); return; }
  fetch("https://apex.tabshark.cv/v1/certificates/" + encodeURIComponent(id))
    .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
    .then(({ ok, j }) => {
      if (!ok || !j.certificate) { say(ar ? "مفيش شهادة بالرقم ده." : "No certificate with that number."); return; }
      const c = j.certificate;
      document.getElementById("verify-name").textContent = c.name;
      document.getElementById("verify-course").textContent = c.course;
      document.getElementById("verify-date").textContent = c.issued_on;
      document.getElementById("verify-status").textContent = c.status === "valid"
        ? (ar ? "صالحة" : "Valid") : (ar ? "ملغاة" : "Revoked");
      document.getElementById("verify-status").style.color = c.status === "valid" ? "#1a7f4b" : "#a33";
      document.getElementById("verify-issuer").textContent = c.issuer;
      document.getElementById("verify-id").textContent = id;
      document.getElementById("verify-body").hidden = false;
      msg.hidden = true;
    })
    .catch(() => say(ar ? "مش قادر أتحقق دلوقتي. جرّب تاني." : "Could not check right now. Try again."));
})();
</script>"""

NOT_FOUND = """<main class="wrap docs"><article class="doc">
<h2>404</h2>
<p>That page is not here. <a href="/">Back to the start</a>.</p>
</article></main>"""

pages = {}
pages["/"] = shell("en", "Apex — a database for your projects", "Apex keeps rows and images on the server, one key per project, JSON from any language.", HOME_EN, "/")
pages["/ar/"] = shell("ar", "Apex — قاعدة بيانات لمشاريعك", "Apex بتحفظ الصفوف والصور على السيرفر، مفتاح لكل مشروع، وJSON من أي لغة.", HOME_AR, "/ar/")
pages["/privacy/"] = shell("en", "Privacy policy — Apex", "What Apex collects, why, and what you can do about it.", PRIVACY_EN, "/privacy/")
pages["/ar/privacy/"] = shell("ar", "سياسة الخصوصية — Apex", "اللي Apex بتجمعه وليه وحقوقك.", PRIVACY_AR, "/ar/privacy/")
pages["/terms/"] = shell("en", "Terms of use — Apex", "The rules for using Apex.", TERMS_EN, "/terms/")
pages["/ar/terms/"] = shell("ar", "شروط الاستخدام — Apex", "قواعد استخدام Apex.", TERMS_AR, "/ar/terms/")

DOC_META = {
    "": ("Apex API — the database for your projects", "Make a project, get a key, keep rows on the server.", "واجهة Apex — قاعدة بيانات مشاريعك", "اعمل مشروع، خد مفتاح، وخزّن صفوف على السيرفر."),
    "keys/": ("Keys — Apex API", "Make an Apex key, keep it out of your code, revoke it when you need to.", "المفاتيح — Apex", "اعمل مفتاح، خليه بعيد عن الكود، وألغيه وقت ما تحتاج."),
    "reference/": ("Reference — Apex API", "Every Apex call, its fields and its answer.", "المرجع — Apex", "كل نداء وحقوله وشكل رده."),
    "errors/": ("Errors and limits — Apex API", "Every error Apex returns, and the limits of each plan.", "الأخطاء والحدود — Apex", "كل خطأ بترجعه Apex، وحدود كل باقة."),
    "examples/": ("Examples — Apex API", "Whole programs and the same calls from curl and JavaScript.", "أمثلة — Apex", "برامج كاملة ونفس النداءات بـcurl وJavaScript."),
}

for slug, (ten, den, tar, dar) in DOC_META.items():
    for lang, title, desc, path in (("en", ten, den, f"/docs/{slug}"), ("ar", tar, dar, f"/ar/docs/{slug}")):
        content = FILLED[slug][lang].replace("https://api.orca.tabshark.cv", "https://apex.tabshark.cv")
        content = content.replace("<pre", '<pre dir="ltr"')
        content = content.replace('href="/en/auth/"', 'href="/signin/"').replace('href="/ar/auth/"', 'href="/ar/signin/"')
        content = content.replace("Sign in on the Orca site", "Sign in to Apex").replace("سجّل دخول على موقع أوركا", "سجّل دخول على Apex")
        # Apex stands alone: no other brand on its pages
        content = (content
            .replace("سجّل دخول</b> على الموقع بحساب أوركا (نفس حساب تابشارك).", "سجّل دخول</b> بحساب Apex.")
            .replace("سجّل دخول</b> بحساب أوركا.", "سجّل دخول</b> بحساب Apex.")
            .replace("<b>Sign in</b> with your Orca account.", "<b>Sign in</b> with your Apex account.")
            .replace("<b>Sign in</b> on this site with your Orca account (the same account as TabShark).", "<b>Sign in</b> with your Apex account.")
            .replace("حدودك بتتبع <b>باقة تابشارك المسجّلة على حسابك</b>", "حدودك بتتبع <b>باقة حسابك</b>")
            .replace("مع باقة تابشارك مدفوعة", "مع باقة مدفوعة")
            .replace("من حساب تابشارك بتاعك", "من حسابك")
            .replace("Your limits follow the <b>TabShark plan on your account</b>", "Your limits follow the <b>plan on your account</b>")
            .replace("With a paid TabShark plan", "With a paid plan")
            .replace("from your TabShark account", "from your account"))
        if slug == "keys/":
            content += "\n<script>\n" + (HERE / "qr.js").read_text(encoding="utf-8") + "\n" + (HERE / "keys.js").read_text(encoding="utf-8") + "\n</script>\n"
        pages[path] = doc_shell(lang, title, desc, slug, content, path)

pages["/signin/"] = shell("en", "Sign in — Apex", "Sign in to Apex.", SIGNIN_EN + "<script>" + SIGNIN_JS + "</script>", "/signin/")
pages["/ar/signin/"] = shell("ar", "دخول — Apex", "الدخول على Apex.", SIGNIN_AR + "<script>" + SIGNIN_JS + "</script>", "/ar/signin/")
# the console is the keys page, reachable at a short address
pages["/console/"] = pages["/docs/keys/"]
pages["/ar/console/"] = pages["/ar/docs/keys/"]
pages["/verify/"] = shell("en", "Certificate check — Apex", "Check an Apex certificate by its number.", VERIFY_BODY, "/verify/")
pages["/404"] = shell("en", "Not found — Apex", "That page is not here.", NOT_FOUND, "/404")

OUT.write_text(
    "/* generated by build/apex_site.py — do not edit by hand */\nexport const APEX_PAGES = "
    + json.dumps(pages, ensure_ascii=False) + ";\n",
    encoding="utf-8",
)
print("apex pages:", len(pages), "bytes:", sum(len(v) for v in pages.values()))
