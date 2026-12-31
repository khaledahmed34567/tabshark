API = "https://api.orca.tabshark.cv"

OVERVIEW = """
<h2 class="lic-h2">واجهة Apex (Apex API)</h2>
<p><b>Apex</b> قاعدة بيانات بتفضل موجودة بعد ما البرنامج يقفل: مشروع، وجداول، وصفوف. الكود بيشتغل في المتصفح،
والصفوف بتتخزن على السيرفر، ونفس الصفوف تقدر توصلها من الترمنال أو من أي لغة تانية.</p>
<p>العنوان <code>{api}</code>. كل نداء بيرجّع JSON، وكل نداء محتاج مفتاح.</p>

<h3 class="lic-h3">في دقيقة واحدة</h3>
<ol class="lic-ol">
<li><b>سجّل دخول</b> على الموقع بحساب أوركا (نفس حساب تابشارك).</li>
<li><b>وافق على الشروط وأكّد الكود</b> اللي بنبعته على بريدك، وبعدها اعمل مفتاح من <a href="/ar/docs/api/keys/">صفحة المفاتيح</a>. المفتاح بيظهر مرة واحدة، والمفاتيح بتفضل مفتوحة ١٠ دقايق.</li>
<li><b>اكتب صف</b> بـ<code>curl</code>، أو من برنامج أوركا مباشرة.</li>
</ol>
{curl}

<h3 class="lic-h3">وترجعه تقراه</h3>
{read}

<h3 class="lic-h3">الأرقام معناها إيه</h3>
<p>خطة واحدة مجانية بدون كارت: <b>١٢٠ طلب في الدقيقة</b> لكل مفتاح، و<b>١٠٠٠٠ قراءة</b> و<b>٢٠٠٠ كتابة</b> في اليوم لكل مشروع،
و<b>٤ كيلوبايت</b> للصف، و<b>٥٠٠٠ صف</b> للجدول، و<b>٢٠ جدول</b> للمشروع، و<b>٥ مشاريع</b> للحساب، و<b>٥ ميجا</b> تخزين للحساب.
القايمة الكاملة في <a href="/ar/docs/api/errors/">الأخطاء والحدود</a>.</p>
<div class="docgrid" style="margin-top:18px">
<a class="card doccard" href="/ar/docs/api/keys/"><strong>المفاتيح</strong><span class="fine">اعمل مفتاح، وخليه بعيد عن الكود، وألغيه وقت ما تحب.</span></a>
<a class="card doccard" href="/ar/docs/api/reference/"><strong>المرجع</strong><span class="fine">كل نداء وحقوله وشكل الرد.</span></a>
<a class="card doccard" href="/ar/docs/api/errors/"><strong>الأخطاء والحدود</strong><span class="fine">كل خطأ معناه إيه، وفاضل لك قد إيه.</span></a>
<a class="card doccard" href="/ar/docs/api/examples/"><strong>أمثلة</strong><span class="fine">برامج كاملة بأوركا، ونفس النداءات بـcurl.</span></a>
</div>
"""

KEYS = """
<h2 class="lic-h2">المفاتيح</h2>
<p>المفتاح بيتبع مشروع. وهو الحاجة الوحيدة اللي الواجهة بتطلبها، فتعامله زي الباسورد: خليه في متغير بيئة، ومتحطهوش في صفحة ولا مستودع عام ولا سكرين شوت.</p>
<p>المفتاح كامل بيظهر <b>مرة واحدة</b> وقت ما تعمله. بعد كده بنحفظ أول حروفه بس، فالمفتاح الضايع بيتستبدل مش بيترجع.</p>

<h3 class="lic-h3">تلات خطوات قبل أول مفتاح</h3>
<ol class="lic-ol">
<li><b>سجّل دخول</b> بحساب أوركا.</li>
<li><b>وافق على الشروط</b> اللي تحت. بنسجّل الحساب والنسخة والوقت.</li>
<li><b>أكّد كود</b> بنبعته على بريدك. بيفتح المفاتيح <b>١٠ دقايق</b>؛ بعدها تطلب كود جديد.</li>
</ol>

<div id="orca-keys" data-api="{api}">
  <p class="fine" id="keys-msg">بنتأكد من جلستك…</p>
  <div id="keys-signin" hidden>
    <p>انت مش مسجّل دخول. <a href="/ar/auth/">سجّل دخول</a> الأول وارجع للصفحة دي.</p>
  </div>
  <div id="keys-terms" hidden>
    <h4 style="margin:18px 0 8px">شروط الاستخدام والاستخدام العادل لواجهة Apex</h4>
    <ul class="lic-ol">
      <li><b>مجاني للتعلّم.</b> خطة واحدة بدون كارت: ١٢٠ طلب في الدقيقة لكل مفتاح، و١٠٠٠٠ قراءة و٢٠٠٠ كتابة في اليوم لكل مشروع، و٤ كيلوبايت للصف، و٥٠٠٠ صف للجدول، و٥ ميجا تخزين للحساب.</li>
      <li><b>ممنوع الإساءة.</b> متضربش الواجهة بطلبات، ومتحاولش تقرا مشاريع حد تاني، ومتستخدمهاش في سبام ولا في مهاجمة أي حاجة.</li>
      <li><b>ممنوع البيانات الشخصية أو الحساسة.</b> أي صف بيوصله أي حد معاه المفتاح. متخزّنش باسوردات ولا مفاتيح ولا أرقام تليفونات ولا عناوين ولا أرقام هوية ولا بيانات صحية أو بنكية.</li>
      <li><b>من حقنا نوقف مفتاح</b> يخالف القواعد أو الحدود، ومن حقنا نغيّر الحدود ونعلنها على الصفحة دي.</li>
      <li><b>صفوفك ملكك.</b> تقدر تمسح المشروع في أي وقت، وده بيمسح صفوفه ومفاتيحه.</li>
    </ul>
    <p class="fine">النسخة {terms}. الموافقة بتسجّل حسابك والنسخة دي والوقت.</p>
    <button class="btn" id="terms-accept" type="button">قرأت الشروط وموافق</button>
  </div>
  <div id="keys-code" hidden>
    <p>بنبعت كود من ستة أرقام على البريد المسجّل في حسابك. قبله تأكيد سريع.</p>
    <div id="code-ts" style="margin:10px 0"></div>
    <button class="btn" id="code-send" type="button">ابعتلي كود</button>
    <p class="fine" id="code-sent" hidden>اتبعت على <b id="code-to"></b>. بيتستخدم مرة واحدة وصلاحيته دقايق.</p>
    <form id="code-form" hidden style="margin-top:12px">
      <label class="fine" for="code-input">الأرقام الستة</label>
      <input id="code-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
      <button class="btn" id="code-submit" type="submit">تأكيد</button>
    </form>
  </div>
  <div id="keys-totp" hidden>
    <p>خطوة كمان: الأرقام الستة من تطبيق المصادقة.</p>
    <form id="totp-form" style="margin-top:10px">
      <label class="fine" for="totp-input">الأرقام الستة</label>
      <input id="totp-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
      <button class="btn" id="totp-submit" type="submit">افتح مفاتيحي</button>
    </form>
    <form id="totp-recovery-form" style="margin-top:12px">
      <label class="fine" for="totp-recovery">أو رمز استرجاع</label>
      <input id="totp-recovery" placeholder="XXXX-XXXX" autocomplete="off" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:2px">
      <button class="btn" type="submit">استخدمه</button>
    </form>
    <div id="totp-setup" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin-top:14px">
      <p><b>أول مرة: فعّل المصادقة الثنائية.</b> ضيف المفتاح ده في تطبيق المصادقة بتاعك (Google Authenticator أو Authy أو 1Password أو أي تطبيق بياخد مفتاح إعداد).</p>
      <pre class="code" style="overflow-x:auto"><code id="totp-secret"></code></pre>
<div id="totp-qr" style="margin:10px 0"></div>
      <p class="fine">التطبيق بيطلب مفتاح مش لينك — الصق السطر اللي فوق. وبعدين اكتب الأرقام الستة اللي هيظهرها.</p>
      <form id="totp-setup-form" style="margin-top:8px">
        <label class="fine" for="totp-setup-code">الأرقام الستة</label>
        <input id="totp-setup-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
        <button class="btn" type="submit">فعّل المصادقة</button>
      </form>
    </div>
    <div id="totp-codes" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin-top:14px">
      <p><b>رموز الاسترجاع.</b> كل رمز بيتستخدم مرة واحدة، ودي المرة الوحيدة اللي بيظهروا فيها.</p>
      <pre class="code" style="overflow-x:auto"><code id="totp-codes-list"></code></pre>
      <button class="btn" id="totp-codes-done" type="button">حفظتهم</button>
    </div>
  </div>
  <div id="keys-keys" hidden>
    <p>مسجّل دخول بحساب <b id="keys-who"></b>. <span class="fine" id="keys-window"></span></p>
    <div id="keys-new" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin:12px 0">
      <p><b>مفتاحك الجديد</b> — انسخه دلوقتي. مش هيظهر تاني.</p>
      <pre class="code" style="overflow-x:auto"><code id="keys-value"></code></pre>
      <p class="fine">المشروع: <b id="keys-project"></b></p>
    </div>
    <table class="lic-table" id="keys-table" hidden>
      <thead><tr><th>المشروع</th><th>المفتاح</th><th>الاسم</th><th>اتعمل</th><th>آخر استخدام</th><th></th></tr></thead>
      <tbody id="keys-rows"></tbody>
    </table>
    <form id="keys-form" style="margin-top:14px">
      <label class="fine" for="keys-pname">اسم مشروع جديد</label>
      <input id="keys-pname" name="pname" placeholder="my-project" autocomplete="off" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px">
      <button class="btn" type="submit">اعمل مشروع ومفتاح</button>
    </form>
    <p class="fine"><button class="btn" id="keys-again" type="button" style="margin-top:10px">اقفل المفاتيح دلوقتي</button></p>
    <div id="keys-data" hidden style="margin-top:22px;border-top:1px solid #e6ded2;padding-top:16px">
      <h3 class="lic-h3" style="margin-top:0">بياناتك</h3>
      <p class="fine">التخزين: <b id="data-storage">—</b></p>
      <div id="data-projects"></div>
      <div id="data-rows-box" hidden>
        <p class="fine" id="data-rows-title"></p>
        <pre class="code" id="data-rows" style="overflow:auto;max-height:340px"></pre>
      </div>
      <div id="data-images-box" style="margin-top:14px">
        <p class="fine">الصور — png أو jpeg أو webp أو gif، وبحد أقصى ٥١٢ كيلوبايت للصورة.</p>
        <div id="data-images" style="display:flex;flex-wrap:wrap;gap:10px"></div>
        <p><input type="file" id="data-upload" accept="image/png,image/jpeg,image/webp,image/gif" style="margin-top:8px"></p>
        <p class="fine" id="data-upload-msg"></p>
      </div>
    </div>

  </div>
  <p class="fine" id="keys-err" style="color:#a33"></p>
</div>

<h3 class="lic-h3">ابعت المفتاح مع كل نداء</h3>
{send}

<h3 class="lic-h3">لو المفتاح اتسرّب</h3>
<p>ألغيه من هنا. الإلغاء بيسري على النداء اللي بعده، والصفوف بتفضل زي ما هي. بعدها اعمل مفتاح جديد لنفس المشروع.</p>
"""

REFERENCE = """
<h2 class="lic-h2">المرجع</h2>
<p>كل حاجة تحت <code>{api}/v1</code>. الطلبات JSON، والردود JSON، والفشل شكله
<code>{{"ok": false, "error": "...", "detail": "..."}}</code> مع كود حالة بيقولك تعمل إيه.</p>

<h3 class="lic-h3">المفاتيح والمشاريع</h3>
<p>دي محتاجة <b>جلستك</b> مش مفتاح: <code>Authorization: Bearer &lt;idToken&gt;</code> (التوكن اللي الموقع بيحفظه في
<code>localStorage["orca.session"]</code>). وهي نفس النداءات اللي <a href="/ar/docs/api/keys/">صفحة المفاتيح</a> بتعملها.</p>
<table class="lic-table">
<thead><tr><th>النداء</th><th>الجسم</th><th>الرد</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/terms</code></td><td>—</td><td>هل الحساب وافق على الشروط، وامتى</td></tr>
<tr><td><code>POST /v1/terms</code></td><td><code>{"accept":true}</code></td><td>بيسجّل الحساب ونسخة الشروط والوقت</td></tr>
<tr><td><code>POST /v1/otp:send</code></td><td>—</td><td>بيبعت كود من ستة أرقام على بريد الحساب</td></tr>
<tr><td><code>POST /v1/otp:verify</code></td><td><code>{"challenge_id":"…","code":"123456"}</code></td><td>بيفتح المفاتيح ١٠ دقايق (توكن <code>elevated</code>)</td></tr>
<tr><td><code>GET /v1/projects</code></td><td>—</td><td>مشاريعك بعدد المفاتيح والجداول والصفوف والبايتات</td></tr>
<tr><td><code>POST /v1/projects</code></td><td><code>{"name":"my-project"}</code></td><td>المشروع وأول مفتاح (يظهر مرة واحدة)</td></tr>
<tr><td><code>DELETE /v1/projects/{id}</code></td><td>—</td><td>بيمسح المشروع وصفوفه ومفاتيحه</td></tr>
<tr><td><code>GET /v1/keys</code></td><td>—</td><td>كل مفاتيح الحساب (أول الحروف، الاسم، التواريخ، ملغي ولا لأ)</td></tr>
<tr><td><code>POST /v1/keys</code></td><td><code>{"project":"prj_...","name":"laptop"}</code></td><td>مفتاح جديد (يظهر مرة واحدة)</td></tr>
<tr><td><code>DELETE /v1/keys/{id}</code></td><td>—</td><td>بيلغيه فورًا</td></tr>
</tbody></table>

<h3 class="lic-h3">بمفتاح</h3>
<table class="lic-table">
<thead><tr><th>النداء</th><th>بيعمل إيه</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/me</code></td><td>المشروع والمفتاح وحدود الخطة</td></tr>
<tr><td><code>GET /v1/usage</code></td><td>فاضل كام قراءة وكتابة النهاردة، والبايتات، والجداول والصفوف</td></tr>
<tr><td><code>POST /v1/rows</code></td><td>يضيف صف: <code>{"table":"notes","row":{...}}</code> → <code>{"id":"row_..."}</code></td></tr>
<tr><td><code>GET /v1/rows/{table}</code></td><td>صفوف الجدول من الأقدم. <code>?limit=</code> (أقصى ١٠٠٠) و<code>?after=</code> للتنقل</td></tr>
<tr><td><code>POST /v1/rows/{table}:where</code></td><td>الصفوف اللي حقولها مطابقة: <code>{"match":{"done":false}}</code></td></tr>
<tr><td><code>GET /v1/rows/{table}:count</code></td><td>عدد صفوف الجدول</td></tr>
<tr><td><code>GET /v1/rows/{table}/{id}</code></td><td>صف واحد، أو 404 لو اتمسح</td></tr>
<tr><td><code>PATCH /v1/rows/{table}/{id}</code></td><td>بيغيّر الحقول اللي تبعتلها وبيسيب الباقي: <code>{"patch":{"done":true}}</code></td></tr>
<tr><td><code>DELETE /v1/rows/{table}/{id}</code></td><td>بيمسح الصف</td></tr>
<tr><td><code>GET /v1/plans</code></td><td>الخطة وحدودها. مش محتاج مفتاح</td></tr>
</tbody></table>
<h3 class="lic-h3">الصور</h3>
<p>الصورة بتتخزن على السيرفر وبتترجع برابط. الحد ٥١٢ كيلوبايت للصورة، والنوع png أو jpeg أو webp أو gif.
البيانات بتتبعت base64 جوه JSON، فمتنساش إن الصورة بتكبر حوالي التلت لما تتحوّل.</p>
<table class="lic-table">
<thead><tr><th>النداء</th><th>بيعمل إيه</th></tr></thead>
<tbody>
<tr><td><code>POST /v1/files</code></td><td>يرفع صورة: <code>{"name":"logo.png","mime":"image/png","data":"&lt;base64&gt;"}</code> ويرجّع بياناتها ومعاها <code>id</code></td></tr>
<tr><td><code>GET /v1/files</code></td><td>صور المشروع، الأحدث الأول (أقصى ٢٠٠) والحد الأقصى للصورة الواحدة</td></tr>
<tr><td><code>GET /v1/files/{id}</code></td><td>بيانات صورة واحدة: الاسم والنوع والحجم والتاريخ</td></tr>
<tr><td><code>POST /v1/files/{id}:link</code></td><td>رابط موقّع للصورة صالح لفترة قصيرة: <code>{"url":"...","expires_at":...}</code></td></tr>
<tr><td><code>DELETE /v1/files/{id}</code></td><td>بيمسح الصورة وبيرجّع مساحة التخزين</td></tr>
</tbody></table>
<p>الرابط اللي بيرجع من <code>:link</code> بيفتح من غير مفتاح، وبيشتغل لحد ما وقتها يخلص.
متلزقهوش في مكان عام لو الصورة خاصة، لأن أي حد عنده الرابط بيشوفها لحد ما الرابط يبطل.</p>

<h3 class="lic-h3">التحقق بخطوتين (إجباري للمفاتيح)</h3>
<p>بعد أول دخول بتربط تطبيق مصادقة (Google Authenticator أو أي تطبيق TOTP). من بعد كده فتح المفاتيح محتاج كود التطبيق،
مش بس كود الإيميل. النداءات دي بجلسة الحساب زي نداءات المفاتيح:</p>
<table class="lic-table">
<thead><tr><th>النداء</th><th>الجسم</th><th>الرد</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/totp</code></td><td>—</td><td>هل التحقق بخطوتين مفعّل، وفاضل كام رمز استرجاع</td></tr>
<tr><td><code>POST /v1/totp:start</code></td><td>—</td><td>مفتاح سري جديد و<code>otpauth://</code> للـQR (٦ أرقام، ٣٠ ثانية، SHA1)</td></tr>
<tr><td><code>POST /v1/totp:confirm</code></td><td><code>{"code":"123456"}</code></td><td>بيفعّله ويرجّع رموز الاسترجاع — اعرضها مرة واحدة</td></tr>
<tr><td><code>POST /v1/totp:verify</code></td><td><code>{"code":"123456"}</code> أو <code>{"recovery_code":"XXXX-XXXX"}</code></td><td>توكن <code>elevated</code> بصلاحية كاملة للمفاتيح</td></tr>
</tbody></table>
<p>لو ضيّعت التطبيق استخدم رمز استرجاع، وكل رمز بيشتغل مرة واحدة بس. كود الإيميل بيفتح جلسة قصيرة لضبط التحقق بخطوتين،
ومش بيفتح المفاتيح لو التحقق مفعّل.</p>


<h3 class="lic-h3">حقول الواجهة بتضيفها</h3>
<p>كل صف بيرجع بحقولك اللي خزنتها ومعاها <code>_id</code> و<code>_created</code> و<code>_updated</code>.
ابعت حقولك انت بس؛ التلاتة اللي بشرطة تحت دي بتاعة السيرفر.</p>

<h3 class="lic-h3">أسماء الجداول والحقول</h3>
<p>اسم الجدول بحروف صغيرة: حرف، وبعده حروف أو أرقام أو <code>_</code>، لحد ٤٠. اسم الحقل نفس الكلام من غير شرط الحروف الصغيرة.
والصف كائن JSON واحد، أقصى ٤ كيلوبايت.</p>
"""

ERRORS = """
<h2 class="lic-h2">الأخطاء والحدود</h2>
<p>الخطأ JSON برضه: <code>ok</code> بتبقى false، و<code>error</code> كود قصير لبرنامجك، و<code>detail</code> جملة للإنسان.</p>
{err}

<h3 class="lic-h3">الحدود</h3>
<p>حدودك بتتبع <b>باقة تابشارك المسجّلة على حسابك</b>. السيرفر بيقرا الباقة بنفسه ومش بياخد حد من الطلب، فمحدش يقدر يرفع سقفه
من الكلاينت. المجاني هو الأرضية، والباقة المدفوعة بترفع الأرقام.</p>
<table class="lic-table">
<thead><tr><th>الحاجة</th><th>المجاني</th><th>مع باقة تابشارك مدفوعة</th></tr></thead>
<tbody>
<tr><td>طلبات في الدقيقة لكل مفتاح</td><td>١٢٠</td><td>٣٠٠ (Plus، باقة الطلاب، المعلم) / ٦٠٠ (Pro، Company)</td></tr>
<tr><td>قراءات في اليوم لكل مشروع</td><td>١٠٠٠٠</td><td>٥٠٠٠٠ / ٢٠٠٠٠٠</td></tr>
<tr><td>كتابات في اليوم لكل مشروع</td><td>٢٠٠٠</td><td>١٠٠٠٠ / ٤٠٠٠٠</td></tr>
<tr><td>الصف الواحد</td><td>٤ كيلو</td><td>٨ كيلو / ١٦ كيلو</td></tr>
<tr><td>صفوف الجدول الواحد</td><td>٥٠٠٠</td><td>٢٠٠٠٠ / ٥٠٠٠٠</td></tr>
<tr><td>جداول المشروع الواحد</td><td>٢٠</td><td>٥٠ / ١٠٠</td></tr>
<tr><td>مشاريع الحساب الواحد</td><td>٥</td><td>١٠ / ٢٠</td></tr>
<tr><td>مفاتيح شغالة للمشروع</td><td>٥</td><td>١٠ / ٢٠</td></tr>
<tr><td>تخزين الحساب الواحد</td><td>٥ ميجا</td><td>٥٠ ميجا / ٢٠٠ ميجا</td></tr>
<tr><td>جسم الطلب الواحد</td><td>٦٤ كيلو</td><td>٦٤ كيلو</td></tr>
</tbody></table>
<p class="fine">الباقة بتتقرا على السيرفر من حساب تابشارك بتاعك، وبتتحفظ خمس دقايق. ولو القراءة فشلت، الحساب بيرجع لأرقام
المجاني — عمره ما بيطلع لفوق. و<code>GET /v1/me</code> هو الإجابة الصادقة لمفتاحك: بيعرض الباقة والحدود اللي بتنطبق عليه فعلاً.</p>

<h3 class="lic-h3">فاضل قد إيه</h3>
<p>كل رد معاه العدادات، فبرنامجك يقراها بدل ما يعد لوحده:</p>
{headers}
<p>القراءات والكتابات بتبدأ من جديد الساعة ١٢ بالليل UTC. والطلب المرفوض مش بياخد قراءة ولا كتابة.</p>
"""

EXAMPLES = """
<h2 class="lic-h2">أمثلة</h2>
<p>برامج كاملة مش قطع. الأول والتاني برامج أوركا بتنادي الواجهة؛ والباقي بيوصل لنفس الصفوف من الترمنال أو من لغة تانية.</p>

<h3 class="lic-h3">قايمة بتفضل بعد ما التاب يتقفل</h3>
{ex1}

<h3 class="lic-h3">وترجع تقراها، بالحقول اللي انت عايزها</h3>
{ex2}

<h3 class="lic-h3">نفس الحاجة بـcurl</h3>
{ex3}

<h3 class="lic-h3">من JavaScript</h3>
{ex4}

<h3 class="lic-h3">لما كتابات اليوم تخلص</h3>
{ex5}
"""
