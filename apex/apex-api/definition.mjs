/* The API, written once. The router runs from this list, and the docs pages, docs/*.md and openapi.json are made from it,
   so the words and the code cannot drift apart. A test fails if a call here has no handler, or an error code has no entry.

   auth: public | session (signed in) | view (dashboard open) | full (fresh authenticator code) | key | admin
   student: true  asks for a live student pass.   cost: read | write  counts against the day.   hidden: not in the docs. */
const T = (en, ar) => ({ en, ar });
const f = (name, type, en, ar, more) => ({ name, type, about: T(en, ar), ...more });
const need = { required: true };
const ROW = { _id: "row_1f9c2a7b4d8e3a6c0b", title: "first note", done: false, _created: 1798700000000, _updated: 1798700000000 };
const { _id, ...ROWDATA } = ROW;
const FILE = { id: "file_5b1d0c9e7a42", name: "logo.png", mime: "image/png", bytes: 20480, created_at: 1798700000000 };
const LIMIT = { per_minute: 300, reads_per_day: 50000, writes_per_day: 10000, row_bytes: 8192, rows_per_table: 20000, tables_per_project: 50, projects_per_account: 10, keys_per_project: 10, storage_bytes_per_account: 52428800 };
const TABLE = f("table", "text", "The table's name: a lowercase letter, then letters, digits or _, up to 40.", "اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.", need);
const ID = (en, ar) => f("id", "text", en, ar, need);

export const GROUPS = [
  { id: "rows", ...T("Rows", "الصفوف"), about: T("The heart of Apex. A table is made by the first row you put in it.", "قلب Apex. الجدول بيتعمل لوحده مع أول صف تحطه فيه.") },
  { id: "files", ...T("Images", "الصور"), about: T("png, jpeg, webp or gif, up to 512 KB each. The bytes travel as base64 inside JSON.", "png أو jpeg أو webp أو gif، لحد 512 كيلوبايت للصورة. البيانات بتتبعت base64 جوه JSON.") },
  { id: "key", ...T("Your key", "مفتاحك"), about: T("What the key opens and how much of the day is left.", "المفتاح بيفتح إيه، وفاضل قد إيه من اليوم.") },
  { id: "public", ...T("Open to everyone", "مفتوح للكل"), about: T("No key and no sign-in.", "من غير مفتاح ومن غير دخول.") },
  { id: "account", ...T("Signing in", "الدخول"), about: T("What the sign-in page calls. The session is your TabShark sign-in, sent as Authorization: Bearer.", "اللي صفحة الدخول بتناديه. الجلسة هي دخولك في تابشارك، وبتتبعت في Authorization: Bearer.") },
  { id: "projects", ...T("Projects and keys", "المشاريع والمفاتيح"), about: T("The dashboard's own calls. Making and deleting ask for a fresh authenticator code.", "نداءات الداش بورد. العمل والمسح بيطلبوا كود جديد من تطبيق المصادقة.") },
  { id: "console", ...T("Dashboard data", "بيانات الداش بورد"), about: T("The same rows and images, seen by the signed-in student who owns them.", "نفس الصفوف والصور، بيشوفها الطالب صاحبها وهو مسجّل دخول.") },
];

export const API = [
  /* rows */
  { id: "rows.insert", group: "rows", method: "POST", path: "/v1/rows", auth: "key", cost: "write", ...T("Add a row", "ضيف صف"),
    about: T("Puts one JSON object in a table and gives it an id. The table is made if it is new.", "بيحط كائن JSON واحد في جدول ويديله رقم. لو الجدول جديد بيتعمل."),
    body: [TABLE, f("row", "object", "Your fields. Up to 8 KB as JSON with the student pass.", "الحقول بتاعتك. لحد 8 كيلوبايت JSON مع باقة الطلاب.", need)],
    send: { table: "notes", row: { title: "first note", done: false } }, status: 201, answer: { ok: true, id: ROW._id, row: ROW }, errors: ["bad_table", "row_too_large", "table_full", "table_limit", "storage_full"] },
  { id: "rows.csv", group: "rows", method: "GET", path: "/v1/rows/{table}.csv", auth: "key", cost: "read", type: "text/csv", ...T("A table as a CSV file", "الجدول ملف CSV"),
    about: T("The whole table as a file that opens in Excel and Google Sheets. It counts as one read.", "الجدول كله في ملف بيفتح في Excel وGoogle Sheets. وبيتحسب قراءة واحدة."), params: [TABLE], answer: "title,done,_id,_created,_updated\r\nfirst note,false," + _id + ",2026-12-31T10:13:20.000Z,2026-12-31T10:13:20.000Z\r\n", errors: ["bad_table"] },
  { id: "rows.list", group: "rows", method: "GET", path: "/v1/rows/{table}", auth: "key", cost: "read", ...T("Read a table", "اقرا جدول"),
    about: T("Rows of one table, in pages. When next is not null, send it back as after for the next page.", "صفوف جدول واحد على صفحات. لو next مش null ابعته في after عشان الصفحة اللي بعدها."),
    params: [TABLE], query: [f("limit", "number", "Rows in one page, 200 unless you say, up to 1000.", "عدد الصفوف في الصفحة، 200 لو ماقلتش، ولحد 1000."), f("after", "text", "The next you got from the page before.", "قيمة next من الصفحة اللي قبلها.")],
    answer: { ok: true, rows: [ROW], next: null }, errors: ["bad_table"] },
  { id: "rows.where", group: "rows", method: "POST", path: "/v1/rows/{table}:where", auth: "key", cost: "read", ...T("Find rows", "دوّر على صفوف"),
    about: T("Rows where every field you send is equal to its value. limit and after work here too.", "الصفوف اللي كل حقل بتبعته فيها بيساوي قيمته. limit وafter شغالين هنا كمان."),
    params: [TABLE], query: [f("limit", "number", "Rows in one page.", "عدد الصفوف في الصفحة."), f("after", "text", "The next you got from the page before.", "قيمة next من الصفحة اللي قبلها.")],
    body: [f("match", "object", "Field and value pairs: texts, numbers, true, false or null.", "أزواج حقل وقيمة: نصوص أو أرقام أو true أو false أو null.", need)],
    send: { match: { done: false } }, answer: { ok: true, rows: [ROW], next: null }, errors: ["bad_table", "bad_field"] },
  { id: "rows.count", group: "rows", method: "GET", path: "/v1/rows/{table}:count", auth: "key", cost: "read", ...T("Count rows", "عدّ الصفوف"),
    about: T("How many rows the table holds.", "الجدول فيه كام صف."), params: [TABLE], answer: { ok: true, table: "notes", count: 12 }, errors: ["bad_table"] },
  { id: "rows.get", group: "rows", method: "GET", path: "/v1/rows/{table}/{id}", auth: "key", cost: "read", ...T("Read one row", "اقرا صف واحد"),
    about: T("One row by its id.", "صف واحد برقمه."), params: [TABLE, ID("The row's id, row_...", "رقم الصف، row_...")], answer: { ok: true, row: ROW }, errors: ["bad_table", "not_found"] },
  { id: "rows.patch", group: "rows", method: "PATCH", also: ["PUT"], path: "/v1/rows/{table}/{id}", auth: "key", cost: "write", ...T("Change a row", "عدّل صف"),
    about: T("Changes the fields you send and keeps the rest.", "بيغيّر الحقول اللي بعتها ويسيب الباقي زي ما هو."), params: [TABLE, ID("The row's id.", "رقم الصف.")],
    body: [f("patch", "object", "The fields to change.", "الحقول اللي هتتغيّر.", need)], send: { patch: { done: true } }, answer: { ok: true, row: { ...ROW, done: true } }, errors: ["bad_table", "not_found", "row_too_large", "storage_full"] },
  { id: "rows.delete", group: "rows", method: "DELETE", path: "/v1/rows/{table}/{id}", auth: "key", cost: "write", ...T("Delete a row", "امسح صف"),
    about: T("Removes the row and gives its storage back. There is no undo.", "بيشيل الصف ويرجّع مساحته. مفيش تراجع."), params: [TABLE, ID("The row's id.", "رقم الصف.")], answer: { ok: true, deleted: true }, errors: ["bad_table", "not_found"] },
  /* images */
  { id: "files.upload", group: "files", method: "POST", path: "/v1/files", auth: "key", cost: "write", big: true, ...T("Upload an image", "ارفع صورة"),
    about: T("The type is checked against the image's own first bytes, so a renamed file is refused.", "النوع بيتراجع على أول بايتات الصورة نفسها، فالملف المتغيّر اسمه بيترفض."),
    body: [f("name", "text", "A file name, up to 80 letters.", "اسم الملف، لحد 80 حرف."), f("mime", "text", "image/png, image/jpeg, image/webp or image/gif.", "image/png أو image/jpeg أو image/webp أو image/gif.", need), f("data", "text", "The image as base64.", "الصورة base64.", need)],
    send: { name: "logo.png", mime: "image/png", data: "iVBORw0KGgo..." }, status: 201, answer: { ok: true, file: FILE }, errors: ["bad_type", "bad_image", "image_too_large", "storage_full"] },
  { id: "files.list", group: "files", method: "GET", path: "/v1/files", auth: "key", ...T("List images", "اعرض الصور"), about: T("The newest 200 images of the project.", "أحدث 200 صورة في المشروع."), answer: { ok: true, files: [FILE], limit_bytes: 524288 }, errors: [] },
  { id: "files.get", group: "files", method: "GET", path: "/v1/files/{id}", auth: "key", ...T("One image's details", "بيانات صورة"), about: T("Its name, type, size and date. Not the picture itself.", "اسمها ونوعها وحجمها وتاريخها. مش الصورة نفسها."), params: [ID("The image's id, file_...", "رقم الصورة، file_...")], answer: { ok: true, file: FILE }, errors: ["not_found"] },
  { id: "files.link", group: "files", method: "POST", path: "/v1/files/{id}:link", auth: "key", ...T("Get a link to show it", "هات لينك للعرض"),
    about: T("A signed link that works for 15 minutes without a key. Put it in an img tag. Whoever holds it sees the image until it ends.", "لينك موقّع شغال 15 دقيقة من غير مفتاح. حطه في وسم img. أي حد معاه اللينك بيشوف الصورة لحد ما يخلص."),
    params: [ID("The image's id.", "رقم الصورة.")], answer: { ok: true, url: "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...", expires_at: 1798700900000 }, errors: ["not_found"] },
  { id: "files.delete", group: "files", method: "DELETE", path: "/v1/files/{id}", auth: "key", ...T("Delete an image", "امسح صورة"), about: T("Removes it and gives its storage back.", "بيشيلها ويرجّع مساحتها."), params: [ID("The image's id.", "رقم الصورة.")], answer: { ok: true, deleted: true }, errors: ["not_found"] },
  /* the key */
  { id: "key.me", group: "key", method: "GET", path: "/v1/me", auth: "key", ...T("Who is this key", "المفتاح ده بتاع مين"), about: T("The project, the key's name and the limits that really apply to it.", "المشروع واسم المفتاح والحدود اللي بتمشي عليه فعلًا."),
    answer: { ok: true, project: { id: "prj_9a1c", name: "my-project" }, key: { id: "key_77b0", name: "default", prefix: "apex_live_3k9x0a" }, plan: "plus", tier: "plus", limits: LIMIT }, errors: [] },
  { id: "key.usage", group: "key", method: "GET", path: "/v1/usage", auth: "key", ...T("Today's usage", "استخدام النهارده"), about: T("Reads, writes and storage so far. The day turns at midnight UTC.", "القراءات والكتابات والمساحة لحد دلوقتي. اليوم بيتقفل نص الليل بتوقيت UTC."),
    answer: { ok: true, day: "2027-01-01", reads_today: 120, writes_today: 14, reads_limit: 50000, writes_limit: 10000, storage_used_bytes: 20480, storage_limit_bytes: 52428800, plan: "plus", tier: "plus", tables: 3, rows: 210 }, errors: [] },
  /* public */
  { id: "public.plans", group: "public", method: "GET", path: "/v1/plans", auth: "public", ...T("The limits", "الحدود"), about: T("The numbers of the student pass, and the ones that stay after it ends.", "أرقام باقة الطلاب، والأرقام اللي بتفضل بعد ما تخلص."), answer: { ok: true, plans: [{ id: "student", name: "Student pass", for: "students", limits: LIMIT }], note: "..." }, errors: [] },
  { id: "public.certificate", group: "public", method: "GET", path: "/v1/certificates/{id}", auth: "public", ...T("Check a certificate", "اتأكد من شهادة"), about: T("The name, the course, the date and whether it still stands.", "الاسم والدورة والتاريخ، وهل لسه سارية."), params: [ID("The number printed on the certificate.", "الرقم المكتوب على الشهادة.")],
    answer: { ok: true, certificate: { name: "Student Name", course: "Orca", issued_on: "2026-06-18", status: "valid", issuer: "Orca — TabShark" } }, errors: ["not_found", "rate_limited"] },
  { id: "public.health", group: "public", method: "GET", path: "/health", auth: "public", bare: true, ...T("Is it up", "شغالة ولا لأ"), about: T("Answers when the service answers.", "بترد طول ما الخدمة شغالة."), answer: { ok: true, version: "2.0.0" }, errors: [] },
  { id: "public.rate", method: "POST", path: "/v1/feedback", auth: "public", hidden: true, body: [], errors: ["rate_limited", "feedback_off"] },
  { id: "public.check", method: "POST", path: "/v1/check", auth: "public", hidden: true, body: [], errors: ["rate_limited", "feedback_off"] },
  { id: "public.info", method: "GET", path: "/v1", auth: "public", bare: true, hidden: true },
  { id: "public.raw", method: "GET", path: "/v1/files/{id}/raw", auth: "public", hidden: true },
  { id: "admin.certificate.add", method: "POST", path: "/v1/certificates", auth: "public", hidden: true },
  { id: "admin.certificate.remove", method: "DELETE", path: "/v1/certificates/{id}", auth: "public", hidden: true },
  /* signing in */
  { id: "account.signin", group: "account", method: "POST", path: "/v1/signin", auth: "public", ...T("Finish a sign-in", "كمّل الدخول"),
    about: T("Trades the one-time ticket that GitHub, Google, LinkedIn or Discord brought back for a session. There is no password on Apex.", "بيبدّل التذكرة اللي رجعت من GitHub أو Google أو LinkedIn أو Discord بجلسة. مفيش كلمة سر في Apex."),
    body: [f("ticket", "text", "The ticket from the address. It works once, for two minutes.", "التذكرة اللي في العنوان. بتشتغل مرة واحدة ولمدة دقيقتين.", need), f("device", "text", "A name your browser made for itself, 16 to 64 letters or digits. The answer then carries its device_token.", "اسم المتصفح بيعمله لنفسه، من 16 لـ64 حرف أو رقم. الرد ساعتها بيجي معاه device_token."), f("proof", "text", "Only for a ticket the TabShark app made: the secret it was made for.", "للتذكرة اللي عملها تطبيق تابشارك بس: السر اللي اتعملت علشانه.")], send: { ticket: "..." },
    answer: { ok: true, session: { idToken: "...", refreshToken: "...", expires_in: 3600, email: "student@example.com", name: "Student", device_token: "..." }, elevated: "...", scope: "signin", expires_in: 600 }, errors: ["signin_expired", "rate_limited", "accounts_unavailable"] },
  { id: "account.session", group: "account", method: "GET", path: "/v1/session", auth: "session", ...T("Where this account stands", "الحساب ده فين دلوقتي"), about: T("Whether the student pass is live, the terms are accepted and two-factor is on.", "باقة الطلاب سارية؟ الشروط اتقبلت؟ التحقق بخطوتين شغال؟"),
    answer: { ok: true, email: "student@example.com", student: true, student_until: "2027-05-01T00:00:00.000Z", plan_unavailable: false, terms_accepted: true, terms_version: "2027-01-01", two_factor: true, scope: "view", projects: 2, limits: LIMIT }, errors: [] },
  { id: "account.terms", group: "account", method: "GET", path: "/v1/terms", auth: "session", ...T("The terms", "الشروط"), about: T("Whether this account accepted them, and when.", "الحساب وافق عليها ولا لأ، وإمتى."), answer: { ok: true, terms_version: "2027-01-01", accepted: true, accepted_at: 1798700000000 }, errors: [] },
  { id: "account.accept", group: "account", method: "POST", path: "/v1/terms", auth: "session", ...T("Accept the terms", "وافق على الشروط"), about: T("Records the account, the version and the time.", "بيسجّل الحساب والنسخة والوقت."), body: [f("accept", "true", "Must be true.", "لازم تكون true.", need)], send: { accept: true }, answer: { ok: true, terms_version: "2027-01-01", accepted: true, accepted_at: 1798700000000 }, errors: ["not_accepted"] },
  { id: "account.totp", group: "account", method: "GET", path: "/v1/totp", auth: "session", ...T("Two-factor state", "حالة التحقق بخطوتين"), about: T("Whether it is on, and how many recovery codes are left.", "شغال ولا لأ، وفاضل كام كود استرجاع."), answer: { ok: true, enrolled: true, recovery_codes_left: 9 }, errors: [] },
  { id: "account.totp.start", group: "account", method: "POST", path: "/v1/totp:start", auth: "session", ...T("Pair an authenticator", "اربط تطبيق المصادقة"), about: T("A new secret for the authenticator app. Needs a sign-in from the last ten minutes.", "سر جديد لتطبيق المصادقة. محتاج دخول من آخر عشر دقايق."), answer: { ok: true, secret: "JBSWY3DPEHPK3PXP", otpauth_uri: "otpauth://totp/...", digits: 6, period: 30, algorithm: "SHA1" }, errors: ["terms_required", "signin_required", "already_enrolled"] },
  { id: "account.totp.confirm", group: "account", method: "POST", path: "/v1/totp:confirm", auth: "session", ...T("Turn it on", "شغّله"), about: T("The first six digits turn it on. The recovery codes are shown this once.", "أول ستة أرقام بيشغّلوه. أكواد الاسترجاع بتظهر المرة دي بس."), body: [f("code", "text", "The six digits.", "الأرقام الستة.", need)], send: { code: "123456" }, answer: { ok: true, recovery_codes: ["ABCD-EFGH"], elevated: "...", scope: "full", expires_in: 600, expires_at: 1798700600000, view: "...", view_expires_in: 43200 }, errors: ["not_started", "already_enrolled", "signin_required", "code_not_accepted", "otp_locked"] },
  { id: "account.totp.verify", group: "account", method: "POST", path: "/v1/totp:verify", auth: "session", ...T("Open the dashboard", "افتح الداش بورد"), about: T("Opens the dashboard for twelve hours, and keys and deletes for ten minutes.", "بيفتح الداش بورد اتناشر ساعة، والمفاتيح والمسح عشر دقايق."), body: [f("code", "text", "The six digits.", "الأرقام الستة."), f("recovery_code", "text", "Or a recovery code. Each works once.", "أو كود استرجاع. كل كود بيشتغل مرة.")], send: { code: "123456" }, answer: { ok: true, recovery_codes_left: 9, elevated: "...", scope: "full", expires_in: 600, expires_at: 1798700600000, view: "...", view_expires_in: 43200 }, errors: ["terms_required", "totp_not_set_up", "code_not_accepted", "otp_locked"] },
  /* projects and keys */
  { id: "projects.list", group: "projects", method: "GET", path: "/v1/projects", auth: "view", ...T("Your projects", "مشاريعك"), about: T("Each project with its keys, tables, rows and bytes.", "كل مشروع بمفاتيحه وجداوله وصفوفه ومساحته."), answer: { ok: true, projects: [{ id: "prj_9a1c", name: "my-project", created_at: 1798700000000, storage_bytes: 2048, keys: 1, tables: 2, rows: 40 }], storage_used_bytes: 2048, storage_limit_bytes: 52428800 }, errors: [] },
  { id: "projects.create", group: "projects", method: "POST", path: "/v1/projects", auth: "full", student: true, ...T("Make a project", "اعمل مشروع"), about: T("Comes with its first key. The key is shown once.", "بييجي معاه أول مفتاح. المفتاح بيظهر مرة واحدة."), body: [f("name", "text", "A letter, then letters, digits, spaces, _ or -, up to 40.", "حرف إنجليزي وبعده حروف أو أرقام أو مسافات أو _ أو -، لحد 40.", need)], send: { name: "my-project" }, status: 201,
    answer: { ok: true, project: { id: "prj_9a1c", name: "my-project", created_at: 1798700000000, storage_bytes: 0 }, key: { id: "key_77b0", key: "apex_live_...", prefix: "apex_live_3k9x0a", name: "default", created_at: 1798700000000 }, note: "The key is shown once. Save it now; only its prefix is kept." }, errors: ["project_limit", "name_taken"] },
  { id: "projects.delete", group: "projects", method: "DELETE", path: "/v1/projects/{id}", auth: "full", ...T("Delete a project", "امسح مشروع"), about: T("Its rows, images and keys go with it. There is no undo.", "صفوفه وصوره ومفاتيحه بيتمسحوا معاه. مفيش تراجع."), params: [ID("The project's id, prj_...", "رقم المشروع، prj_...")], answer: { ok: true, deleted: true, project: { id: "prj_9a1c", name: "my-project" } }, errors: ["not_found"] },
  { id: "keys.list", group: "projects", method: "GET", path: "/v1/keys", auth: "view", ...T("Your keys", "مفاتيحك"), about: T("Only the first letters of a key are kept, with its dates.", "من المفتاح بيتحفظ أول حروفه بس، مع تواريخه."), query: [f("project", "text", "Only this project's keys.", "مفاتيح المشروع ده بس.")], answer: { ok: true, keys: [{ id: "key_77b0", name: "default", prefix: "apex_live_3k9x0a", created_at: 1798700000000, last_used_at: null, revoked_at: null, project_id: "prj_9a1c", project_name: "my-project" }] }, errors: [] },
  { id: "keys.create", group: "projects", method: "POST", path: "/v1/keys", auth: "full", student: true, ...T("Make a key", "اعمل مفتاح"), about: T("Another key for the same project: one for each place that uses it.", "مفتاح تاني لنفس المشروع: واحد لكل مكان بيستخدمه."), body: [f("project", "text", "The project's id. Your first project if you leave it out.", "رقم المشروع. أول مشروع عندك لو سبته."), f("name", "text", "Where the key lives, like laptop.", "المفتاح فين، زي laptop.")], send: { project: "prj_9a1c", name: "laptop" }, status: 201, answer: { ok: true, project: { id: "prj_9a1c", name: "my-project" }, key: { id: "key_78c1", key: "apex_live_...", prefix: "apex_live_8d2k1m", name: "laptop", created_at: 1798700000000 }, note: "The key is shown once. Save it now; only its prefix is kept." }, errors: ["not_found", "no_project", "key_limit"] },
  { id: "keys.revoke", group: "projects", method: "DELETE", path: "/v1/keys/{id}", auth: "full", ...T("Stop a key", "وقّف مفتاح"), about: T("It stops on the next call. The rows stay.", "بيقف من النداء اللي بعده. الصفوف بتفضل."), params: [ID("The key's id, key_...", "رقم المفتاح، key_...")], answer: { ok: true, revoked: true, already: false, key: { id: "key_77b0", name: "default", project_id: "prj_9a1c" } }, errors: ["not_found"] },
  /* the dashboard */
  { id: "console.overview", group: "console", method: "GET", path: "/v1/console", auth: "view", ...T("Everything at a glance", "كل حاجة في نظرة"), about: T("Projects, tables, storage, and fourteen days of reads and writes.", "المشاريع والجداول والمساحة، و14 يوم قراءات وكتابات."),
    answer: { ok: true, email: "student@example.com", student: true, limits: LIMIT, plan: "plus", days: ["2027-01-01"], storage: { used: 2048, limit: 52428800 }, projects: [{ id: "prj_9a1c", name: "my-project", storage_bytes: 2048, created_at: 1798700000000, keys: 1, last_used_at: null, files: 0, tables: [{ name: "notes", rows: 40, bytes: 2048, updated_at: 1798700000000 }], reads: [120], writes: [14] }] }, errors: [] },
  { id: "console.rows", group: "console", method: "GET", path: "/v1/console/rows", auth: "view", ...T("Look through a table", "اتفرّج على جدول"), about: T("Newest first, with a text search across the row.", "الأحدث الأول، مع بحث بالنص جوه الصف."),
    query: [f("project", "text", "The project's id.", "رقم المشروع.", need), f("table", "text", "The table's name.", "اسم الجدول.", need), f("q", "text", "Text to look for.", "نص بتدوّر عليه."), f("order", "text", "newest or oldest.", "newest أو oldest."), f("limit", "number", "Up to 200, 50 unless you say.", "لحد 200، و50 لو ماقلتش."), f("offset", "number", "How many to skip.", "تتخطى كام صف.")],
    answer: { ok: true, project: { id: "prj_9a1c", name: "my-project" }, table: "notes", total: 40, limit: 50, offset: 0, rows: [ROW] }, errors: ["not_found", "bad_table"] },
  { id: "console.rows.add", group: "console", method: "POST", path: "/v1/console/rows", auth: "view", student: true, big: true, ...T("Add rows", "ضيف صفوف"), about: T("One to a hundred rows at once. This is how a CSV file goes in.", "من صف لميت صف مرة واحدة. ملف CSV بيدخل من هنا."), body: [f("project", "text", "The project's id.", "رقم المشروع.", need), TABLE, f("rows", "list", "1 to 100 objects.", "من 1 لـ 100 كائن.", need)], send: { project: "prj_9a1c", table: "notes", rows: [{ title: "one" }, { title: "two" }] }, status: 201, answer: { ok: true, added: 2, ids: ["row_1f9c2a7b4d8e3a6c0b", "row_2a0d3b8c5e9f4b7d1c"] }, errors: ["not_found", "bad_table", "row_too_large", "table_full", "table_limit", "storage_full", "quota_reached"] },
  { id: "console.row.change", group: "console", method: "PATCH", path: "/v1/console/rows/{id}", auth: "view", student: true, ...T("Edit a row", "عدّل صف"), about: T("The same as changing a row with a key.", "زي تعديل صف بمفتاح."), params: [ID("The row's id.", "رقم الصف.")], body: [f("project", "text", "The project's id.", "رقم المشروع.", need), TABLE, f("patch", "object", "The fields to change.", "الحقول اللي هتتغيّر.", need)], send: { project: "prj_9a1c", table: "notes", patch: { done: true } }, answer: { ok: true, row: { ...ROW, done: true } }, errors: ["not_found", "row_too_large", "storage_full", "quota_reached"] },
  { id: "console.row.delete", group: "console", method: "DELETE", path: "/v1/console/rows/{id}", auth: "view", ...T("Delete a row", "امسح صف"), about: T("Removes one row.", "بيشيل صف واحد."), params: [ID("The row's id.", "رقم الصف.")], query: [f("project", "text", "The project's id.", "رقم المشروع.", need), f("table", "text", "The table's name.", "اسم الجدول.", need)], answer: { ok: true, deleted: true }, errors: ["not_found", "quota_reached"] },
  { id: "console.columns", group: "console", method: "GET", path: "/v1/console/columns", auth: "view", ...T("The shape of the data", "شكل البيانات"), about: T("The fields and types of every table, read from its newest rows, and which field points at another table.", "حقول وأنواع كل جدول من أحدث صفوفه، وأنهي حقل بيشاور على جدول تاني."), query: [f("project", "text", "The project's id.", "رقم المشروع.", need)], answer: { ok: true, project: { id: "prj_9a1c", name: "my-project" }, tables: [{ name: "notes", sampled: 40, columns: [{ name: "title", types: ["text"], filled: 40, example: "first note" }] }] }, errors: ["not_found"] },
  { id: "console.files", group: "console", method: "GET", path: "/v1/console/files", auth: "view", ...T("The project's images", "صور المشروع"), about: T("The newest 200.", "أحدث 200."), query: [f("project", "text", "The project's id.", "رقم المشروع.", need)], answer: { ok: true, files: [FILE], limit_bytes: 524288 }, errors: ["not_found"] },
  { id: "console.file.add", group: "console", method: "POST", path: "/v1/console/files", auth: "view", student: true, big: true, ...T("Upload an image", "ارفع صورة"), about: T("The same checks as uploading with a key.", "نفس فحوص الرفع بمفتاح."), body: [f("project", "text", "The project's id.", "رقم المشروع.", need), f("name", "text", "A file name.", "اسم الملف."), f("mime", "text", "The image type.", "نوع الصورة.", need), f("data", "text", "The image as base64.", "الصورة base64.", need)], send: { project: "prj_9a1c", name: "logo.png", mime: "image/png", data: "iVBORw0KGgo..." }, status: 201, answer: { ok: true, file: FILE }, errors: ["not_found", "bad_type", "bad_image", "image_too_large", "storage_full", "quota_reached"] },
  { id: "console.file.link", group: "console", method: "POST", path: "/v1/console/files/{id}:link", auth: "view", ...T("Get a link to show it", "هات لينك للعرض"), about: T("Works for 15 minutes.", "شغال 15 دقيقة."), params: [ID("The image's id.", "رقم الصورة.")], answer: { ok: true, url: "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...", expires_at: 1798700900000 }, errors: ["not_found"] },
  { id: "console.file.delete", group: "console", method: "DELETE", path: "/v1/console/files/{id}", auth: "view", ...T("Delete an image", "امسح صورة"), about: T("Removes it and gives its storage back.", "بيشيلها ويرجّع مساحتها."), params: [ID("The image's id.", "رقم الصورة.")], answer: { ok: true, deleted: true }, errors: ["not_found"] },
];

/* what each auth level answers when it is missing, added to every call's own list */
export const AUTH_ERRORS = { public: [], session: ["unauthorized", "accounts_unavailable"], view: ["unauthorized", "terms_required", "totp_required"], full: ["unauthorized", "terms_required", "totp_required"], key: ["unauthorized", "rate_limited"] };
export const AUTH_WORDS = {
  public: T("Nothing", "ولا حاجة"), session: T("Your session", "جلستك"), key: T("Your key", "مفتاحك"),
  view: T("Your session, dashboard open", "جلستك والداش بورد مفتوح"), full: T("Your session and a fresh code", "جلستك وكود جديد"),
};
export function errorsOf(e) {
  return [...new Set([...(AUTH_ERRORS[e.auth] || []), ...(e.student ? ["student_only", "plan_unavailable"] : []), ...(e.cost ? ["quota_reached"] : []), ...(e.body ? ["bad_request", "bad_json", "too_large"] : []), ...(e.errors || [])])];
}

export const ERRORS = {
  feedback_off: { status: 503, hidden: true, ...T("The rating page is off for now.", "صفحة التقييم متوقفة دلوقتي.") },
  unauthorized: { status: 401, ...T("The key or the session is missing, wrong or stopped.", "المفتاح أو الجلسة ناقصين أو غلط أو متوقفين.") },
  signin_expired: { status: 401, ...T("The sign-in ticket was used or ran out. Start the sign-in again.", "تذكرة الدخول اتستخدمت أو خلصت. ابدأ الدخول من الأول.") },
  student_only: { status: 403, ...T("This needs a live TabShark student pass.", "ده محتاج باقة طلاب سارية من تابشارك.") },
  terms_required: { status: 403, ...T("Accept the terms first.", "وافق على الشروط الأول.") },
  signin_required: { status: 403, ...T("Sign in again: pairing an authenticator needs a sign-in from the last ten minutes.", "سجّل دخول تاني: ربط تطبيق المصادقة محتاج دخول من آخر عشر دقايق.") },
  totp_required: { status: 403, ...T("Enter a code from your authenticator app.", "اكتب كود من تطبيق المصادقة.") },
  totp_not_set_up: { status: 403, ...T("Two-factor is not set up on this account yet.", "التحقق بخطوتين لسه مش متظبط على الحساب.") },
  project_limit: { status: 403, ...T("The account holds as many projects as it can.", "الحساب وصل لأقصى عدد مشاريع.") },
  key_limit: { status: 403, ...T("The project holds as many live keys as it can.", "المشروع وصل لأقصى عدد مفاتيح شغالة.") },
  table_limit: { status: 403, ...T("The project holds as many tables as it can.", "المشروع وصل لأقصى عدد جداول.") },
  table_full: { status: 403, ...T("The table holds as many rows as it can.", "الجدول وصل لأقصى عدد صفوف.") },
  storage_full: { status: 403, ...T("The account's storage is full. Delete something first.", "مساحة الحساب خلصت. امسح حاجة الأول.") },
  bad_request: { status: 400, ...T("A field is missing or has the wrong shape. detail says which.", "حقل ناقص أو شكله غلط. detail بيقول أنهي واحد.") },
  bad_json: { status: 400, ...T("The body is not a JSON object.", "الجسم مش كائن JSON.") },
  bad_table: { status: 400, ...T("The table's name is not allowed.", "اسم الجدول مش مسموح.") },
  bad_field: { status: 400, ...T("A field name or value cannot be searched.", "اسم حقل أو قيمة ماينفعش يتبحث بيهم.") },
  bad_image: { status: 400, ...T("The image is empty or is not base64.", "الصورة فاضية أو مش base64.") },
  not_accepted: { status: 400, ...T("accept must be true.", "accept لازم تكون true.") },
  not_started: { status: 400, ...T("Start pairing before confirming it.", "ابدأ الربط قبل ما تأكده.") },
  code_not_accepted: { status: 400, ...T("The code is wrong, old or already used.", "الكود غلط أو قديم أو اتستخدم.") },
  not_found: { status: 404, ...T("Nothing here with that id, or it is not yours.", "مفيش حاجة بالرقم ده، أو مش بتاعتك.") },
  no_project: { status: 404, ...T("Make a project first.", "اعمل مشروع الأول.") },
  method: { status: 405, ...T("The address is right, the method is not. The allow header lists the right ones.", "العنوان صح بس الطريقة غلط. هيدر allow فيه الصح.") },
  name_taken: { status: 409, ...T("You already have a project with that name.", "عندك مشروع بنفس الاسم.") },
  already_enrolled: { status: 409, ...T("Two-factor is already on.", "التحقق بخطوتين شغال بالفعل.") },
  exists: { status: 409, hidden: true, ...T("That id is taken.", "الرقم ده متاخد.") },
  too_large: { status: 413, ...T("The request body is too big: 64 KB, more for images.", "جسم الطلب كبير: 64 كيلوبايت، وأكتر للصور.") },
  row_too_large: { status: 413, ...T("One row is over its size.", "الصف أكبر من حجمه المسموح.") },
  image_too_large: { status: 413, ...T("One image is over 512 KB.", "الصورة أكبر من 512 كيلوبايت.") },
  bad_type: { status: 415, ...T("Not a png, jpeg, webp or gif, or not the type you said.", "مش png أو jpeg أو webp أو gif، أو مش النوع اللي قلته.") },
  rate_limited: { status: 429, ...T("Too many requests in one minute. Wait for the next one.", "طلبات كتير في دقيقة واحدة. استنى اللي بعدها.") },
  quota_reached: { status: 429, ...T("The day's reads or writes are used up. They start again at midnight UTC.", "قراءات أو كتابات اليوم خلصت. بتبدأ من جديد نص الليل بتوقيت UTC.") },
  otp_locked: { status: 429, ...T("Too many wrong codes. Wait a few minutes.", "أكواد غلط كتير. استنى كام دقيقة.") },
  server_error: { status: 500, ...T("Something went wrong on our side. Try again.", "حصلت مشكلة من عندنا. جرّب تاني.") },
  storage_unavailable: { status: 503, ...T("The database did not answer. Try again in a moment.", "قاعدة البيانات مردتش. جرّب بعد لحظة.") },
  accounts_unavailable: { status: 503, ...T("The account service did not answer. Try again in a moment.", "خدمة الحسابات مردتش. جرّب بعد لحظة.") },
  plan_unavailable: { status: 503, ...T("Your plan could not be read just now. Try again in a minute.", "ماقدرناش نقرا باقتك دلوقتي. جرّب بعد دقيقة.") },
};
