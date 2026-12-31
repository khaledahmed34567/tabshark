import sys, json, re, html, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import tpl
import content_en as EN
import content_ar as AR

API = "https://api.orca.tabshark.cv"
SITE = "https://orca.tabshark.cv"

def code(s):
    return '<pre class="code" style="overflow-x:auto"><code>' + html.escape(s.strip("\n")) + "</code></pre>"

CURL = code(f'''curl {API}/v1/rows \\
  -H "X-API-Key: $APEX_KEY" \\
  -H "content-type: application/json" \\
  -d '{{"table":"notes","row":{{"title":"first note","done":false}}}}'

# {{"ok":true,"id":"row_9a1c4f7e2b8d0365a4c1","row":{{"title":"first note","done":false,"_id":"row_9a1c..."}}}}''')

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

HEADERS = code('''x-ratelimit-limit: 120          # requests a minute
x-ratelimit-remaining: 118
x-ratelimit-reset: 1798673520   # Unix seconds
x-quota-reads-remaining: 9981
x-quota-writes-remaining: 1994
x-storage-limit-bytes: 5242880
x-storage-used-bytes: 1536''')

EX1 = code('''import db

let d = db.open("my-project")

fn add(title: String) -> Result<String, DbError>
    return d.insert("notes", {"title": title, "done": false})

match add("buy milk")
    Ok(id) -> say "saved ${id}"
    Err(e) -> say "failed: ${e}"

for row in d.all("notes")
    say "${row["title"]}"''')

EX2 = code('''import db

let d = db.open("my-project")

# every row whose done field is false
let open = d.where("notes", {"done": false})
say "${len(open)} still open, ${d.count("notes")} in the table"

# one row by its id
match d.get("notes", open[0]["_id"])
    Ok(row) -> say row["title"]
    None -> say "gone"''')

EX3 = code(f'''# write
curl {API}/v1/rows \\
  -H "X-API-Key: $APEX_KEY" \\
  -H "content-type: application/json" \\
  -d '{{"table":"notes","row":{{"title":"first note"}}}}'

# read the whole table
curl "{API}/v1/rows/notes?limit=50" -H "X-API-Key: $APEX_KEY"

# read with a condition
curl -X POST "{API}/v1/rows/notes:where" \\
  -H "X-API-Key: $APEX_KEY" -H "content-type: application/json" \\
  -d '{{"match":{{"done":false}}}}'

# how much is left today
curl {API}/v1/usage -H "X-API-Key: $APEX_KEY"''')

EX4 = code(f'''const res = await fetch("{API}/v1/rows", {{
  method: "POST",
  headers: {{ "X-API-Key": process.env.APEX_KEY, "content-type": "application/json" }},
  body: JSON.stringify({{ table: "notes", row: {{ title: "from node" }} }}),
}});
const {{ ok, id, error, detail }} = await res.json();
if (!ok) console.error(error, detail);''')

EX5 = code('''import db

let d = db.open("my-project")

match d.insert("notes", {"title": "the last one today"})
    Ok(id) -> say "saved ${id}"
    Err(e) -> say "no writes left today: ${e}"''')

ERR_EXAMPLE = code('''{
  "ok": false,
  "error": "row_too_large",
  "detail": "One row can hold 4096 bytes. This one is 5120.",
  "limit": { "row_bytes": 4096 }
}''')

ERR_TABLE_EN = '''<table class="lic-table">
<thead><tr><th>Status</th><th>error</th><th>What to do</th></tr></thead>
<tbody>
<tr><td>400</td><td><code>bad_request</code>, <code>bad_json</code></td><td>A field is missing or the body is not JSON. Check the field names.</td></tr>
<tr><td>400</td><td><code>bad_table</code>, <code>bad_field</code></td><td>Fix the table or field name: lowercase, a letter first, up to 40.</td></tr>
<tr><td>401</td><td><code>unauthorized</code></td><td>The key is missing, mistyped or revoked. The session is not valid any more.</td></tr>
<tr><td>403</td><td><code>terms_required</code></td><td>Accept the API terms on the keys page before making a key.</td></tr>
<tr><td>403</td><td><code>otp_required</code></td><td>The 10 minutes are over. Ask for a new code.</td></tr>
<tr><td>400</td><td><code>code_not_accepted</code>, <code>bad_code</code></td><td>Wrong or expired code. Ask for a new one.</td></tr>
<tr><td>429</td><td><code>otp_locked</code></td><td>Too many wrong codes. Wait a few minutes.</td></tr>
<tr><td>403</td><td><code>storage_full</code></td><td>The account is at 5 MB. Delete rows.</td></tr>
<tr><td>403</td><td><code>table_full</code>, <code>table_limit</code></td><td>5,000 rows in that table, or 20 tables in the project.</td></tr>
<tr><td>403</td><td><code>key_limit</code>, <code>project_limit</code></td><td>5 live keys in a project, or 5 projects in an account.</td></tr>
<tr><td>404</td><td><code>not_found</code>, <code>no_project</code></td><td>No such row, table, project or endpoint.</td></tr>
<tr><td>409</td><td><code>name_taken</code></td><td>You already have a project with that name.</td></tr>
<tr><td>413</td><td><code>row_too_large</code>, <code>too_large</code></td><td>The row is over 4 KB, or the body over 64 KB.</td></tr>
<tr><td>429</td><td><code>rate_limited</code></td><td>Over 120 calls in a minute. Wait for the next minute.</td></tr>
<tr><td>429</td><td><code>quota_reached</code></td><td>The day's reads or writes are used up. It starts again at midnight UTC.</td></tr>
<tr><td>500</td><td><code>server_error</code></td><td>Our side. Try again; if it repeats, tell support.</td></tr>
</tbody></table>'''

ERR_TABLE_AR = '''<table class="lic-table">
<thead><tr><th>الحالة</th><th>error</th><th>تعمل إيه</th></tr></thead>
<tbody>
<tr><td>400</td><td><code>bad_request</code>، <code>bad_json</code></td><td>حقل ناقص أو الجسم مش JSON. راجع أسماء الحقول.</td></tr>
<tr><td>400</td><td><code>bad_table</code>، <code>bad_field</code></td><td>صحّح اسم الجدول أو الحقل: حروف صغيرة، حرف الأول، لحد ٤٠.</td></tr>
<tr><td>401</td><td><code>unauthorized</code></td><td>المفتاح ناقص أو غلط أو ملغي، أو الجلسة بقت مش صالحة.</td></tr>
<tr><td>403</td><td><code>terms_required</code></td><td>وافق على شروط الواجهة من صفحة المفاتيح قبل ما تعمل مفتاح.</td></tr>
<tr><td>403</td><td><code>otp_required</code></td><td>العشر دقايق خلصت. اطلب كود جديد.</td></tr>
<tr><td>400</td><td><code>code_not_accepted</code>، <code>bad_code</code></td><td>كود غلط أو منتهي. اطلب كود جديد.</td></tr>
<tr><td>429</td><td><code>otp_locked</code></td><td>محاولات كتير غلط. استنى شوية.</td></tr>
<tr><td>403</td><td><code>storage_full</code></td><td>الحساب وصل ٥ ميجا. امسح صفوف.</td></tr>
<tr><td>403</td><td><code>table_full</code>، <code>table_limit</code></td><td>٥٠٠٠ صف في الجدول، أو ٢٠ جدول في المشروع.</td></tr>
<tr><td>403</td><td><code>key_limit</code>، <code>project_limit</code></td><td>٥ مفاتيح شغالة للمشروع، أو ٥ مشاريع للحساب.</td></tr>
<tr><td>404</td><td><code>not_found</code>، <code>no_project</code></td><td>مفيش صف أو جدول أو مشروع أو نداء بالاسم ده.</td></tr>
<tr><td>409</td><td><code>name_taken</code></td><td>عندك مشروع بنفس الاسم بالفعل.</td></tr>
<tr><td>413</td><td><code>row_too_large</code>، <code>too_large</code></td><td>الصف أكبر من ٤ كيلو، أو الجسم أكبر من ٦٤ كيلو.</td></tr>
<tr><td>429</td><td><code>rate_limited</code></td><td>عدّيت ١٢٠ نداء في الدقيقة. استنى الدقيقة اللي بعدها.</td></tr>
<tr><td>429</td><td><code>quota_reached</code></td><td>قراءات أو كتابات اليوم خلصت. بتبدأ من جديد ١٢ بالليل UTC.</td></tr>
<tr><td>500</td><td><code>server_error</code></td><td>من عندنا. جرّب تاني، ولو اتكرر كلّم الدعم.</td></tr>
</tbody></table>'''

TERMS_VERSION = "2026-12-31"
KEYS_JS = pathlib.Path(__file__).parent.joinpath("qr.js").read_text(encoding="utf-8") + "\n" + pathlib.Path(__file__).parent.joinpath("keys.js").read_text(encoding="utf-8")

PAGES = [
 ("", "Apex API — the student database", "Make a project, get a key, and keep rows on the server from an Orca program or from curl.", "واجهة Apex — قاعدة بيانات الطلبة", "اعمل مشروع، خد مفتاح، وخزّن صفوف على السيرفر من برنامج أوركا أو من curl.", EN.OVERVIEW, AR.OVERVIEW),
 ("keys/", "Keys — Apex API", "Make an Apex API key, keep it out of your code, and revoke it when you need to.", "المفاتيح — واجهة Apex", "اعمل مفتاح، خليه بعيد عن الكود، وألغيه وقت ما تحتاج.", EN.KEYS, AR.KEYS),
 ("reference/", "Reference — Apex API", "Every Apex API call, its fields and its answer.", "المرجع — واجهة Apex", "كل نداء في واجهة Apex وحقوله وشكل رده.", EN.REFERENCE, AR.REFERENCE),
 ("errors/", "Errors and limits — Apex API", "Every error the Apex API returns, and the limits of the free plan.", "الأخطاء والحدود — واجهة Apex", "كل خطأ بترجعه الواجهة، وحدود الخطة المجانية.", EN.ERRORS, AR.ERRORS),
 ("examples/", "Examples — Apex API", "Whole programs in Orca, and the same calls with curl and JavaScript.", "أمثلة — واجهة Apex", "برامج كاملة بأوركا، ونفس النداءات بـcurl وJavaScript.", EN.EXAMPLES, AR.EXAMPLES),
]

def fill(template, lang):
    err = ERR_TABLE_EN if lang == "en" else ERR_TABLE_AR
    return (template.replace("{api}", API).replace("{curl}", CURL).replace("{read}", READ)
            .replace("{send}", SEND).replace("{err}", ERR_EXAMPLE + err).replace("{headers}", HEADERS)
            .replace("{ex1}", EX1).replace("{ex2}", EX2).replace("{ex3}", EX3)
            .replace("{ex4}", EX4).replace("{ex5}", EX5).replace("{terms}", TERMS_VERSION))

out = {}
for slug, ten, den, tar, dar, en_body, ar_body in PAGES:
    for lang, title, desc, body in (("en", ten, den, en_body), ("ar", tar, dar, ar_body)):
        content = fill(body, lang)
        if slug == "keys/":
            content += "\n<script>\n" + KEYS_JS + "\n</script>\n"
        inner = EN.shell(lang, slug, content)
        p = tpl.page(lang, slug, title, desc, inner)
        url = f"/{lang}/docs/api/{slug}"
        out[url.rstrip("/") or url] = p.read_text(encoding="utf-8")
        out[url.rstrip("/") + "/"] = p.read_text(encoding="utf-8")

# root-relative URLs stay relative: the worker proxies /assets and /fonts when it is the host,
# and on orca.tabshark.cv the site's own worker serves them same-origin.
docs = dict(out)
# hand the filled bodies to the Apex site generator
filled = {}
for slug, ten, den, tar, dar, en_body, ar_body in PAGES:
    filled[slug] = {"en": fill(en_body, "en"), "ar": fill(ar_body, "ar")}
pathlib.Path(__file__).resolve().parent.joinpath("filled.json").write_text(
    json.dumps(filled, ensure_ascii=False), encoding="utf-8")
pathlib.Path(__file__).resolve().parent.parent.joinpath("docs.mjs").write_text(
    "/* generated by build/build.py — do not edit by hand */\nexport const DOCS = "
    + json.dumps(docs, ensure_ascii=False) + ";\n", encoding="utf-8")
print("pages:", len(docs), "bytes:", sum(len(v) for v in docs.values()))
