API = "https://api.orca.tabshark.cv"

def nav(lang, cur):
    base = f"/{lang}/docs/"
    if lang == "ar":
        items = [("start", "ابدأ من هنا"), ("reference", "مرجع اللغة"), ("cli", "سطر الأوامر"),
                 ("stdlib", "المكتبة القياسية"), ("guides", "الأدلة"), ("faq", "الأسئلة الشائعة"),
                 ("licence", "الترخيص والطلبات"), ("changelog", "سجل التغييرات"), ("roadmap", "خريطة الطريق"),
                 ("privacy", "الخصوصية"), ("terms", "شروط الاستخدام"), ("support", "الدعم"), ("security", "الأمان")]
    else:
        items = [("start", "Start here"), ("reference", "Language reference"), ("cli", "Command line"),
                 ("stdlib", "Standard library"), ("guides", "Guides"), ("faq", "FAQ"),
                 ("licence", "Licence and requests"), ("changelog", "Changelog"), ("roadmap", "Roadmap"),
                 ("privacy", "Privacy"), ("terms", "Terms of use"), ("support", "Support"), ("security", "Security")]
    li = "".join(f'<li><a href="{base}{s}/">{t}</a></li>' for s, t in items)
    api = ([("", "واجهة Apex"), ("keys", "المفاتيح"), ("reference", "المرجع"), ("errors", "الأخطاء والحدود"), ("examples", "أمثلة")]
           if lang == "ar" else
           [("", "Apex API"), ("keys", "Keys"), ("reference", "Reference"), ("errors", "Errors and limits"), ("examples", "Examples")])
    api_li = ""
    for s, t in api:
        tail = "" if s == "" else "/"
        on = ' class="is-on"' if s == cur else ""
        api_li += '<li><a href="%sapi/%s%s"%s>%s</a></li>' % (base, s, tail, on, t)
    home = "فهرس التوثيق" if lang == "ar" else "Docs index"
    return (f'<nav class="docnav" aria-label="Docs"><a class="docnav-home" href="{base}">{home}</a>'
            f'<ol>{li}{api_li}</ol></nav>')

def shell(lang, cur, inner):
    return (f'<section class="band" style="padding-bottom:14px"><div class="wrap docs-shell">{nav(lang, cur)}'
            f'<div class="docs-main"><article class="card lic-guide"><div class="lic-body">{inner}</div></article></div>'
            f'</div></section>')

def code(s):
    return f'<pre class="code"><code>{s.replace("&", "&amp;").replace("<", "&lt;")}</code></pre>'

OVERVIEW = """
<h2 class="lic-h2">Apex API</h2>
<p><b>Apex</b> is a database that outlives the program: a project, tables, and rows that stay put. The code runs in the browser,
the rows stay on the server, and you can also reach the same rows from a terminal or any other language.</p>
<p>The host is <code>{api}</code>. Every call answers with JSON, and every call needs a key.</p>

<h3 class="lic-h3">In one minute</h3>
<ol class="lic-ol">
<li><b>Sign in</b> on this site with your Orca account (the same account as TabShark).</li>
<li><b>Accept the terms and confirm the code</b> we email you, then make a key on the <a href="/en/docs/api/keys/">keys page</a>. The key is shown once, and the keys stay open for 10 minutes.</li>
<li><b>Write a row</b> with <code>curl</code>, or straight from an Orca program.</li>
</ol>
{curl}

<h3 class="lic-h3">Reading it back</h3>
{read}

<h3 class="lic-h3">What the numbers are</h3>
<p>One free plan, no card: <b>120 requests a minute</b> per key, <b>10,000 reads</b> and <b>2,000 writes</b> a day per project,
<b>4 KB</b> a row, <b>5,000 rows</b> a table, <b>20 tables</b> a project, <b>5 projects</b> an account and <b>5 MB</b> of storage an account.
The full list is on <a href="/en/docs/api/errors/">Errors and limits</a>.</p>
<div class="docgrid" style="margin-top:18px">
<a class="card doccard" href="/en/docs/api/keys/"><strong>Keys</strong><span class="fine">Make one, keep it out of your code, revoke it.</span></a>
<a class="card doccard" href="/en/docs/api/reference/"><strong>Reference</strong><span class="fine">Every call, its fields and what comes back.</span></a>
<a class="card doccard" href="/en/docs/api/errors/"><strong>Errors and limits</strong><span class="fine">What each error means, and how much is left.</span></a>
<a class="card doccard" href="/en/docs/api/examples/"><strong>Examples</strong><span class="fine">Whole programs in Orca, and the same calls with curl.</span></a>
</div>
"""

KEYS = """
<h2 class="lic-h2">Keys</h2>
<p>A key belongs to a project. It is the only thing the API asks for, so treat it like a password: keep it in an environment variable, never in a page, a public repository or a screenshot.</p>
<p>The full key is shown <b>once</b>, when you make it. After that only its first characters are kept, so a lost key is replaced, not recovered.</p>

<h3 class="lic-h3">Three steps before the first key</h3>
<ol class="lic-ol">
<li><b>Sign in</b> with your Orca account.</li>
<li><b>Accept the terms</b> below. We record the account, the version and the time.</li>
<li><b>Confirm a code</b> we email you. It opens the keys for <b>10 minutes</b>; after that, ask for a new code.</li>
</ol>

<div id="orca-keys" data-api="{api}">
  <p class="fine" id="keys-msg">Checking your session…</p>
  <div id="keys-signin" hidden>
    <p>You are not signed in. <a href="/en/auth/">Sign in</a> first, then come back to this page.</p>
  </div>
  <div id="keys-terms" hidden>
    <h4 style="margin:18px 0 8px">Apex API terms and fair use</h4>
    <ul class="lic-ol">
      <li><b>Free, for learning.</b> One plan, no card: 120 requests a minute per key, 10,000 reads and 2,000 writes a day per project, 4 KB a row, 5,000 rows a table, 5 MB of storage an account.</li>
      <li><b>No abuse.</b> Do not hammer the API, do not try to read other projects, do not use it to send spam or to attack anything.</li>
      <li><b>No personal or sensitive data.</b> Every row is reachable with the key alone. Do not store passwords, keys, phone numbers, addresses, ID numbers, health or payment data.</li>
      <li><b>We may pause a key</b> that breaks these rules or the limits, and we may change the limits with notice on this page.</li>
      <li><b>Your rows are yours.</b> You can delete a project at any time, and that deletes its rows and keys.</li>
    </ul>
    <p class="fine">Version {terms}. Accepting records your account, this version and the time.</p>
    <button class="btn" id="terms-accept" type="button">I have read and accept</button>
  </div>
  <div id="keys-code" hidden>
    <p>We send a six-digit code to the email on your account. A quick check comes first.</p>
    <div id="code-ts" style="margin:10px 0"></div>
    <button class="btn" id="code-send" type="button">Email me a code</button>
    <p class="fine" id="code-sent" hidden>Sent to <b id="code-to"></b>. It works once and expires in a few minutes.</p>
    <form id="code-form" hidden style="margin-top:12px">
      <label class="fine" for="code-input">The six digits</label>
      <input id="code-input" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
      <button class="btn" id="code-submit" type="submit">Confirm</button>
    </form>
  </div>
  <div id="keys-totp" hidden>
    <p>One more step: the six digits from your authenticator app.</p>
    <form id="totp-form" style="margin-top:10px">
      <label class="fine" for="totp-input">The six digits</label>
      <input id="totp-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
      <button class="btn" id="totp-submit" type="submit">Open my keys</button>
    </form>
    <form id="totp-recovery-form" style="margin-top:12px">
      <label class="fine" for="totp-recovery">Or a recovery code</label>
      <input id="totp-recovery" placeholder="XXXX-XXXX" autocomplete="off" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:2px">
      <button class="btn" type="submit">Use it</button>
    </form>
    <div id="totp-setup" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin-top:14px">
      <p><b>First time: turn on two-factor.</b> Add this key to your authenticator app (Google Authenticator, Authy, 1Password, anything that takes a setup key).</p>
      <pre class="code" style="overflow-x:auto"><code id="totp-secret"></code></pre>
<div id="totp-qr" style="margin:10px 0"></div>
      <p class="fine">The app asks for a key, not a link — paste the line above. Then type the six digits it shows.</p>
      <form id="totp-setup-form" style="margin-top:8px">
        <label class="fine" for="totp-setup-code">The six digits</label>
        <input id="totp-setup-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px;letter-spacing:4px">
        <button class="btn" type="submit">Turn on two-factor</button>
      </form>
    </div>
    <div id="totp-codes" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin-top:14px">
      <p><b>Your recovery codes.</b> Each one works once. This is the only time they are shown.</p>
      <pre class="code" style="overflow-x:auto"><code id="totp-codes-list"></code></pre>
      <button class="btn" id="totp-codes-done" type="button">I saved them</button>
    </div>
  </div>
  <div id="keys-keys" hidden>
    <p>Signed in as <b id="keys-who"></b>. <span class="fine" id="keys-window"></span></p>
    <div id="keys-new" hidden style="border:1px solid #e6ded2;border-radius:12px;padding:14px;margin:12px 0">
      <p><b>Your new key</b> — copy it now. It is not shown again.</p>
      <pre class="code" style="overflow-x:auto"><code id="keys-value"></code></pre>
      <p class="fine">Project: <b id="keys-project"></b></p>
    </div>
    <table class="lic-table" id="keys-table" hidden>
      <thead><tr><th>Project</th><th>Key</th><th>Name</th><th>Made</th><th>Last used</th><th></th></tr></thead>
      <tbody id="keys-rows"></tbody>
    </table>
    <form id="keys-form" style="margin-top:14px">
      <label class="fine" for="keys-pname">New project name</label>
      <input id="keys-pname" name="pname" placeholder="my-project" autocomplete="off" style="margin:6px 8px 0 0;padding:8px 10px;border:1px solid #e6ded2;border-radius:10px">
      <button class="btn" type="submit">Make a project and a key</button>
    </form>
    <p class="fine"><button class="btn" id="keys-again" type="button" style="margin-top:10px">Close the keys now</button></p>
    <div id="keys-data" hidden style="margin-top:22px;border-top:1px solid #e6ded2;padding-top:16px">
      <h3 class="lic-h3" style="margin-top:0">Your data</h3>
      <p class="fine">Storage: <b id="data-storage">—</b></p>
      <div id="data-projects"></div>
      <div id="data-rows-box" hidden>
        <p class="fine" id="data-rows-title"></p>
        <pre class="code" id="data-rows" style="overflow:auto;max-height:340px"></pre>
      </div>
      <div id="data-images-box" style="margin-top:14px">
        <p class="fine">Images — png, jpeg, webp or gif, up to 512 KB each.</p>
        <div id="data-images" style="display:flex;flex-wrap:wrap;gap:10px"></div>
        <p><input type="file" id="data-upload" accept="image/png,image/jpeg,image/webp,image/gif" style="margin-top:8px"></p>
        <p class="fine" id="data-upload-msg"></p>
      </div>
    </div>

  </div>
  <p class="fine" id="keys-err" style="color:#a33"></p>
</div>

<h3 class="lic-h3">Send the key with every call</h3>
{send}

<h3 class="lic-h3">If a key leaks</h3>
<p>Revoke it here. Revoking takes effect on the next call; the rows stay. Then make a new key for the same project.</p>
"""

CURL = code('''curl {api}/v1/rows \\
  -H "X-API-Key: $APEX_KEY" \\
  -H "content-type: application/json" \\
  -d '{"table":"notes","row":{"title":"first note","done":false}}'
# {"ok":true,"id":"row_1f9c2a7b4d8e3a6c0b5d","row":{...,"_id":"row_1f9c..."}}''')

READ = code('''import db

let d = db.open("my-project")
match d.insert("notes", {"title": "first note", "done": false})
    Ok(id) -> say "saved as ${id}"
    Err(e) -> say "could not save: ${e}"

let notes = d.all("notes")
say "${len(notes)} notes on the server"''')

SEND = code('''X-API-Key: apex_live_...
# or
Authorization: Bearer apex_live_...''')

REFERENCE = """
<h2 class="lic-h2">Reference</h2>
<p>Everything under <code>{api}/v1</code>. Bodies are JSON, answers are JSON, and a failure is
<code>{{"ok": false, "error": "...", "detail": "..."}}</code> with a status code that says what to do.</p>

<h3 class="lic-h3">Keys and projects</h3>
<p>These need your <b>session</b>, not a key: <code>Authorization: Bearer &lt;idToken&gt;</code> (the token the site keeps in
<code>localStorage["orca.session"]</code>). They are the calls the <a href="/en/docs/api/keys/">keys page</a> makes.</p>
<table class="lic-table">
<thead><tr><th>Call</th><th>Body</th><th>Answer</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/terms</code></td><td>—</td><td>Whether this account accepted the API terms, and when</td></tr>
<tr><td><code>POST /v1/terms</code></td><td><code>{"accept":true}</code></td><td>Records the account, the terms version and the time</td></tr>
<tr><td><code>POST /v1/otp:send</code></td><td>—</td><td>Emails a six-digit code to the account address</td></tr>
<tr><td><code>POST /v1/otp:verify</code></td><td><code>{"challenge_id":"…","code":"123456"}</code></td><td>Opens the keys for 10 minutes (<code>elevated</code> token)</td></tr>
<tr><td><code>GET /v1/projects</code></td><td>—</td><td>Your projects with keys, tables, rows and bytes used</td></tr>
<tr><td><code>POST /v1/projects</code></td><td><code>{"name":"my-project"}</code></td><td>The project and its first key (shown once)</td></tr>
<tr><td><code>DELETE /v1/projects/{id}</code></td><td>—</td><td>Deletes the project, its rows and its keys</td></tr>
<tr><td><code>GET /v1/keys</code></td><td>—</td><td>Every key of the account (prefix, name, dates, revoked)</td></tr>
<tr><td><code>POST /v1/keys</code></td><td><code>{"project":"prj_...","name":"laptop"}</code></td><td>A new key (shown once)</td></tr>
<tr><td><code>DELETE /v1/keys/{id}</code></td><td>—</td><td>Revokes it at once</td></tr>
</tbody></table>

<h3 class="lic-h3">With a key</h3>
<table class="lic-table">
<thead><tr><th>Call</th><th>What it does</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/me</code></td><td>The project, the key and the limits of the plan</td></tr>
<tr><td><code>GET /v1/usage</code></td><td>Reads and writes left today, bytes used, tables and rows</td></tr>
<tr><td><code>POST /v1/rows</code></td><td>Inserts one row: <code>{"table":"notes","row":{...}}</code> → <code>{"id":"row_..."}</code></td></tr>
<tr><td><code>GET /v1/rows/{table}</code></td><td>Rows of a table, oldest first. <code>?limit=</code> (max 1000) and <code>?after=</code> page it</td></tr>
<tr><td><code>POST /v1/rows/{table}:where</code></td><td>Rows whose fields match: <code>{"match":{"done":false}}</code></td></tr>
<tr><td><code>GET /v1/rows/{table}:count</code></td><td>How many rows the table holds</td></tr>
<tr><td><code>GET /v1/rows/{table}/{id}</code></td><td>One row, or 404 when it is gone</td></tr>
<tr><td><code>PATCH /v1/rows/{table}/{id}</code></td><td>Changes the fields you send and keeps the rest: <code>{"patch":{"done":true}}</code></td></tr>
<tr><td><code>DELETE /v1/rows/{table}/{id}</code></td><td>Removes the row</td></tr>
<tr><td><code>GET /v1/plans</code></td><td>The plan and its limits. No key needed</td></tr>
</tbody></table>
<h3 class="lic-h3">Images</h3>
<p>Images live on the server and come back as a link. 512 KB per image, and the type is png, jpeg, webp or gif.
The bytes go up as base64 inside JSON, so a file grows by about a third on the way.</p>
<table class="lic-table">
<thead><tr><th>Call</th><th>What it does</th></tr></thead>
<tbody>
<tr><td><code>POST /v1/files</code></td><td>Upload an image: <code>{"name":"logo.png","mime":"image/png","data":"&lt;base64&gt;"}</code> and get its details back with an <code>id</code></td></tr>
<tr><td><code>GET /v1/files</code></td><td>The project's images, newest first (up to 200), with the per-image limit</td></tr>
<tr><td><code>GET /v1/files/{id}</code></td><td>One image's details: name, type, size, date</td></tr>
<tr><td><code>POST /v1/files/{id}:link</code></td><td>A signed link that works for a short while: <code>{"url":"...","expires_at":...}</code></td></tr>
<tr><td><code>DELETE /v1/files/{id}</code></td><td>Deletes the image and gives the storage back</td></tr>
</tbody></table>
<p>The link from <code>:link</code> opens without a key and works until it expires. Do not paste it anywhere public if the
image is private: whoever holds the link sees the image until the link runs out.</p>

<h3 class="lic-h3">Two-factor (required for keys)</h3>
<p>After the first sign-in you pair an authenticator app (Google Authenticator or any TOTP app). From then on opening your
keys needs the app's code, not just the emailed code. These calls use your session, like the key calls:</p>
<table class="lic-table">
<thead><tr><th>Call</th><th>Body</th><th>Answer</th></tr></thead>
<tbody>
<tr><td><code>GET /v1/totp</code></td><td>—</td><td>Whether two-factor is on, and how many recovery codes are left</td></tr>
<tr><td><code>POST /v1/totp:start</code></td><td>—</td><td>A fresh secret and an <code>otpauth://</code> URI for the QR (6 digits, 30 seconds, SHA1)</td></tr>
<tr><td><code>POST /v1/totp:confirm</code></td><td><code>{"code":"123456"}</code></td><td>Turns it on and returns the recovery codes, show them once</td></tr>
<tr><td><code>POST /v1/totp:verify</code></td><td><code>{"code":"123456"}</code> or <code>{"recovery_code":"XXXX-XXXX"}</code></td><td>An <code>elevated</code> token with full access to the keys</td></tr>
</tbody></table>
<p>If you lose the app, use a recovery code; each code works once. The emailed code opens a short session for setting
two-factor up, and it does not open your keys once two-factor is on.</p>


<h3 class="lic-h3">Fields the API adds</h3>
<p>Every row comes back with the fields you stored plus <code>_id</code>, <code>_created</code> and <code>_updated</code>.
Send only your own fields back; the three underscored ones are the server's.</p>

<h3 class="lic-h3">Table and field names</h3>
<p>A table name is lowercase: a letter, then letters, digits or <code>_</code>, up to 40. A field name is the same without the
lowercase rule. A row is one JSON object, at most 4 KB.</p>
"""

ERRORS = """
<h2 class="lic-h2">Errors and limits</h2>
<p>An error is JSON too: <code>ok</code> is false, <code>error</code> is a short code for your program, and <code>detail</code>
is a sentence for a person.</p>
{err}

<h3 class="lic-h3">Limits</h3>
<p>Your limits follow the <b>TabShark plan on your account</b>. The server reads the plan itself and never takes a limit
from the request, so a client cannot raise its own ceiling. Free is the floor; a paid plan raises the numbers.</p>
<table class="lic-table">
<thead><tr><th>Thing</th><th>Free</th><th>With a paid TabShark plan</th></tr></thead>
<tbody>
<tr><td>Requests a minute, per key</td><td>120</td><td>300 (Plus, Student pass, Teacher) / 600 (Pro, Company)</td></tr>
<tr><td>Reads a day, per project</td><td>10,000</td><td>50,000 / 200,000</td></tr>
<tr><td>Writes a day, per project</td><td>2,000</td><td>10,000 / 40,000</td></tr>
<tr><td>One row</td><td>4 KB</td><td>8 KB / 16 KB</td></tr>
<tr><td>Rows in one table</td><td>5,000</td><td>20,000 / 50,000</td></tr>
<tr><td>Tables in one project</td><td>20</td><td>50 / 100</td></tr>
<tr><td>Projects in one account</td><td>5</td><td>10 / 20</td></tr>
<tr><td>Live keys in one project</td><td>5</td><td>10 / 20</td></tr>
<tr><td>Storage in one account</td><td>5 MB</td><td>50 MB / 200 MB</td></tr>
<tr><td>One request body</td><td>64 KB</td><td>64 KB</td></tr>
</tbody></table>
<p class="fine">The plan is read on the server, from your TabShark account, and kept for five minutes. If that read fails,
the account falls back to the free numbers, never up. <code>GET /v1/me</code> is the honest answer for your own key: it
lists the plan and the limits that actually apply to it.</p>

<h3 class="lic-h3">How much is left</h3>
<p>Every answer carries the counts, so a program can read them instead of counting:</p>
{headers}
<p>Reads and writes start again at midnight UTC. A rejected call does not use a read or a write.</p>
"""

EXAMPLES = """
<h2 class="lic-h2">Examples</h2>
<p>Whole programs, not fragments. The first two are Orca programs calling the API; the rest reach the same rows from
a terminal or another language.</p>

<h3 class="lic-h3">A list that survives the tab</h3>
{ex1}

<h3 class="lic-h3">Reading it back, with the fields you asked for</h3>
{ex2}

<h3 class="lic-h3">The same thing with curl</h3>
{ex3}

<h3 class="lic-h3">From JavaScript</h3>
{ex4}

<h3 class="lic-h3">When the day's writes are gone</h3>
{ex5}
"""
