# Apex API

متولد من `apex-api/definition.mjs` بأمر `npm run build`. ماتعدّلوش بإيدك.

للطلاب والطالبات اللي معاهم باقة الطلاب من تابشارك. Powered by TabShark.

العنوان: https://apex.tabshark.cv

## الصفوف

قلب Apex. الجدول بيتعمل لوحده مع أول صف تحطه فيه.

### ضيف صف

`POST /v1/rows`

بيحط كائن JSON واحد في جدول ويديله رقم. لو الجدول جديد بيتعمل.

محتاج: مفتاحك

في الجسم:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `row` (object، لازم): الحقول بتاعتك. لحد 8 كيلوبايت JSON مع باقة الطلاب.

```bash
curl -X POST "https://apex.tabshark.cv/v1/rows" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"table":"notes","row":{"title":"first note","done":false}}'
```

201:

```json
{
  "ok": true,
  "id": "row_1f9c2a7b4d8e3a6c0b",
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": false,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `row_too_large`, `table_full`, `table_limit`, `storage_full`

### الجدول ملف CSV

`GET /v1/rows/{table}.csv`

الجدول كله في ملف بيفتح في Excel وGoogle Sheets. وبيتحسب قراءة واحدة.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes.csv" \
  -H "x-api-key: YOUR_KEY"
```

200:

```csv
title,done,_id,_created,_updated
first note,false,row_1f9c2a7b4d8e3a6c0b,2026-12-31T10:13:20.000Z,2026-12-31T10:13:20.000Z
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### اقرا جدول

`GET /v1/rows/{table}`

صفوف جدول واحد على صفحات. لو next مش null ابعته في after عشان الصفحة اللي بعدها.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.

بعد الـ ?:

- `limit` (number): عدد الصفوف في الصفحة، 200 لو ماقلتش، ولحد 1000.
- `after` (text): قيمة next من الصفحة اللي قبلها.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ],
  "next": null
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### دوّر على صفوف

`POST /v1/rows/{table}:where`

الصفوف اللي كل حقل بتبعته فيها بيساوي قيمته. limit وafter شغالين هنا كمان.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.

بعد الـ ?:

- `limit` (number): عدد الصفوف في الصفحة.
- `after` (text): قيمة next من الصفحة اللي قبلها.

في الجسم:

- `match` (object، لازم): أزواج حقل وقيمة: نصوص أو أرقام أو true أو false أو null.

```bash
curl -X POST "https://apex.tabshark.cv/v1/rows/notes:where" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"match":{"done":false}}'
```

200:

```json
{
  "ok": true,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ],
  "next": null
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `bad_field`

### عدّ الصفوف

`GET /v1/rows/{table}:count`

الجدول فيه كام صف.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.

```bash
curl "https://apex.tabshark.cv/v1/rows/notes:count" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "table": "notes",
  "count": 12
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`

### اقرا صف واحد

`GET /v1/rows/{table}/{id}`

صف واحد برقمه.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `id` (text، لازم): رقم الصف، row_...

```bash
curl "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": false,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`, `not_found`

### عدّل صف

`PATCH /v1/rows/{table}/{id}`

بيغيّر الحقول اللي بعتها ويسيب الباقي زي ما هو.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `id` (text، لازم): رقم الصف.

في الجسم:

- `patch` (object، لازم): الحقول اللي هتتغيّر.

```bash
curl -X PATCH "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"patch":{"done":true}}'
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": true,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_table`, `not_found`, `row_too_large`, `storage_full`

### امسح صف

`DELETE /v1/rows/{table}/{id}`

بيشيل الصف ويرجّع مساحته. مفيش تراجع.

محتاج: مفتاحك

في العنوان:

- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `id` (text، لازم): رقم الصف.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/rows/notes/row_1f9c2a7b4d8e3a6c0b" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_table`, `not_found`

## الصور

png أو jpeg أو webp أو gif، لحد 512 كيلوبايت للصورة. البيانات بتتبعت base64 جوه JSON.

### ارفع صورة

`POST /v1/files`

النوع بيتراجع على أول بايتات الصورة نفسها، فالملف المتغيّر اسمه بيترفض.

محتاج: مفتاحك

في الجسم:

- `name` (text): اسم الملف، لحد 80 حرف.
- `mime` (text، لازم): image/png أو image/jpeg أو image/webp أو image/gif.
- `data` (text، لازم): الصورة base64.

```bash
curl -X POST "https://apex.tabshark.cv/v1/files" \
  -H "x-api-key: YOUR_KEY" \
  -H "content-type: application/json" \
  -d '{"name":"logo.png","mime":"image/png","data":"iVBORw0KGgo..."}'
```

201:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`, `quota_reached`, `bad_request`, `bad_json`, `too_large`, `bad_type`, `bad_image`, `image_too_large`, `storage_full`

### اعرض الصور

`GET /v1/files`

أحدث 200 صورة في المشروع.

محتاج: مفتاحك

```bash
curl "https://apex.tabshark.cv/v1/files" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "files": [
    {
      "id": "file_5b1d0c9e7a42",
      "name": "logo.png",
      "mime": "image/png",
      "bytes": 20480,
      "created_at": 1798700000000
    }
  ],
  "limit_bytes": 524288
}
```

الأخطاء: `unauthorized`, `rate_limited`

### بيانات صورة

`GET /v1/files/{id}`

اسمها ونوعها وحجمها وتاريخها. مش الصورة نفسها.

محتاج: مفتاحك

في العنوان:

- `id` (text، لازم): رقم الصورة، file_...

```bash
curl "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`, `not_found`

### هات لينك للعرض

`POST /v1/files/{id}:link`

لينك موقّع شغال 15 دقيقة من غير مفتاح. حطه في وسم img. أي حد معاه اللينك بيشوف الصورة لحد ما يخلص.

محتاج: مفتاحك

في العنوان:

- `id` (text، لازم): رقم الصورة.

```bash
curl -X POST "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42:link" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "url": "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...",
  "expires_at": 1798700900000
}
```

الأخطاء: `unauthorized`, `rate_limited`, `not_found`

### امسح صورة

`DELETE /v1/files/{id}`

بيشيلها ويرجّع مساحتها.

محتاج: مفتاحك

في العنوان:

- `id` (text، لازم): رقم الصورة.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

الأخطاء: `unauthorized`, `rate_limited`, `not_found`

## مفتاحك

المفتاح بيفتح إيه، وفاضل قد إيه من اليوم.

### المفتاح ده بتاع مين

`GET /v1/me`

المشروع واسم المفتاح والحدود اللي بتمشي عليه فعلًا.

محتاج: مفتاحك

```bash
curl "https://apex.tabshark.cv/v1/me" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "key": {
    "id": "key_77b0",
    "name": "default",
    "prefix": "apex_live_3k9x0a"
  },
  "plan": "plus",
  "tier": "plus",
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  }
}
```

الأخطاء: `unauthorized`, `rate_limited`

### استخدام النهارده

`GET /v1/usage`

القراءات والكتابات والمساحة لحد دلوقتي. اليوم بيتقفل نص الليل بتوقيت UTC.

محتاج: مفتاحك

```bash
curl "https://apex.tabshark.cv/v1/usage" \
  -H "x-api-key: YOUR_KEY"
```

200:

```json
{
  "ok": true,
  "day": "2027-01-01",
  "reads_today": 120,
  "writes_today": 14,
  "reads_limit": 50000,
  "writes_limit": 10000,
  "storage_used_bytes": 20480,
  "storage_limit_bytes": 52428800,
  "plan": "plus",
  "tier": "plus",
  "tables": 3,
  "rows": 210
}
```

الأخطاء: `unauthorized`, `rate_limited`

## مفتوح للكل

من غير مفتاح ومن غير دخول.

### الحدود

`GET /v1/plans`

أرقام باقة الطلاب، والأرقام اللي بتفضل بعد ما تخلص.

محتاج: ولا حاجة

```bash
curl "https://apex.tabshark.cv/v1/plans"
```

200:

```json
{
  "ok": true,
  "plans": [
    {
      "id": "student",
      "name": "Student pass",
      "for": "students",
      "limits": {
        "per_minute": 300,
        "reads_per_day": 50000,
        "writes_per_day": 10000,
        "row_bytes": 8192,
        "rows_per_table": 20000,
        "tables_per_project": 50,
        "projects_per_account": 10,
        "keys_per_project": 10,
        "storage_bytes_per_account": 52428800
      }
    }
  ],
  "note": "..."
}
```

### اتأكد من شهادة

`GET /v1/certificates/{id}`

الاسم والدورة والتاريخ، وهل لسه سارية.

محتاج: ولا حاجة

في العنوان:

- `id` (text، لازم): الرقم المكتوب على الشهادة.

```bash
curl "https://apex.tabshark.cv/v1/certificates/ORCA-2026-XXXXXXXX"
```

200:

```json
{
  "ok": true,
  "certificate": {
    "name": "Student Name",
    "course": "Orca",
    "issued_on": "2026-06-18",
    "status": "valid",
    "issuer": "Orca — TabShark"
  }
}
```

الأخطاء: `not_found`, `rate_limited`

### شغالة ولا لأ

`GET /health`

بترد طول ما الخدمة شغالة.

محتاج: ولا حاجة

```bash
curl "https://apex.tabshark.cv/health"
```

200:

```json
{
  "ok": true,
  "version": "2.0.0"
}
```

## الدخول

اللي صفحة الدخول بتناديه. الجلسة هي دخولك في تابشارك، وبتتبعت في Authorization: Bearer.

### كمّل الدخول

`POST /v1/signin`

بيبدّل التذكرة اللي رجعت من GitHub أو Google أو LinkedIn أو Discord بجلسة. مفيش كلمة سر في Apex.

محتاج: ولا حاجة

في الجسم:

- `ticket` (text، لازم): التذكرة اللي في العنوان. بتشتغل مرة واحدة ولمدة دقيقتين.
- `device` (text): اسم المتصفح بيعمله لنفسه، من 16 لـ64 حرف أو رقم. الرد ساعتها بيجي معاه device_token.
- `proof` (text): للتذكرة اللي عملها تطبيق تابشارك بس: السر اللي اتعملت علشانه.

```bash
curl -X POST "https://apex.tabshark.cv/v1/signin" \
  -H "content-type: application/json" \
  -d '{"ticket":"..."}'
```

200:

```json
{
  "ok": true,
  "session": {
    "idToken": "...",
    "refreshToken": "...",
    "expires_in": 3600,
    "email": "student@example.com",
    "name": "Student",
    "device_token": "..."
  },
  "elevated": "...",
  "scope": "signin",
  "expires_in": 600
}
```

الأخطاء: `bad_request`, `bad_json`, `too_large`, `signin_expired`, `rate_limited`, `accounts_unavailable`

### الحساب ده فين دلوقتي

`GET /v1/session`

باقة الطلاب سارية؟ الشروط اتقبلت؟ التحقق بخطوتين شغال؟

محتاج: جلستك

```bash
curl "https://apex.tabshark.cv/v1/session" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "email": "student@example.com",
  "student": true,
  "student_until": "2027-05-01T00:00:00.000Z",
  "plan_unavailable": false,
  "terms_accepted": true,
  "terms_version": "2027-01-01",
  "two_factor": true,
  "scope": "view",
  "projects": 2,
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  }
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`

### الشروط

`GET /v1/terms`

الحساب وافق عليها ولا لأ، وإمتى.

محتاج: جلستك

```bash
curl "https://apex.tabshark.cv/v1/terms" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "terms_version": "2027-01-01",
  "accepted": true,
  "accepted_at": 1798700000000
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`

### وافق على الشروط

`POST /v1/terms`

بيسجّل الحساب والنسخة والوقت.

محتاج: جلستك

في الجسم:

- `accept` (true، لازم): لازم تكون true.

```bash
curl -X POST "https://apex.tabshark.cv/v1/terms" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"accept":true}'
```

200:

```json
{
  "ok": true,
  "terms_version": "2027-01-01",
  "accepted": true,
  "accepted_at": 1798700000000
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_accepted`

### حالة التحقق بخطوتين

`GET /v1/totp`

شغال ولا لأ، وفاضل كام كود استرجاع.

محتاج: جلستك

```bash
curl "https://apex.tabshark.cv/v1/totp" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "enrolled": true,
  "recovery_codes_left": 9
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`

### اربط تطبيق المصادقة

`POST /v1/totp:start`

سر جديد لتطبيق المصادقة. محتاج دخول من آخر عشر دقايق.

محتاج: جلستك

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:start" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "secret": "JBSWY3DPEHPK3PXP",
  "otpauth_uri": "otpauth://totp/...",
  "digits": 6,
  "period": 30,
  "algorithm": "SHA1"
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`, `terms_required`, `signin_required`, `already_enrolled`

### شغّله

`POST /v1/totp:confirm`

أول ستة أرقام بيشغّلوه. أكواد الاسترجاع بتظهر المرة دي بس.

محتاج: جلستك

في الجسم:

- `code` (text، لازم): الأرقام الستة.

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:confirm" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"code":"123456"}'
```

200:

```json
{
  "ok": true,
  "recovery_codes": [
    "ABCD-EFGH"
  ],
  "elevated": "...",
  "scope": "full",
  "expires_in": 600,
  "expires_at": 1798700600000,
  "view": "...",
  "view_expires_in": 43200
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_started`, `already_enrolled`, `signin_required`, `code_not_accepted`, `otp_locked`

### افتح الداش بورد

`POST /v1/totp:verify`

بيفتح الداش بورد اتناشر ساعة، والمفاتيح والمسح عشر دقايق.

محتاج: جلستك

في الجسم:

- `code` (text): الأرقام الستة.
- `recovery_code` (text): أو كود استرجاع. كل كود بيشتغل مرة.

```bash
curl -X POST "https://apex.tabshark.cv/v1/totp:verify" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"code":"123456"}'
```

200:

```json
{
  "ok": true,
  "recovery_codes_left": 9,
  "elevated": "...",
  "scope": "full",
  "expires_in": 600,
  "expires_at": 1798700600000,
  "view": "...",
  "view_expires_in": 43200
}
```

الأخطاء: `unauthorized`, `accounts_unavailable`, `bad_request`, `bad_json`, `too_large`, `terms_required`, `totp_not_set_up`, `code_not_accepted`, `otp_locked`

## المشاريع والمفاتيح

نداءات الداش بورد. العمل والمسح بيطلبوا كود جديد من تطبيق المصادقة.

### مشاريعك

`GET /v1/projects`

كل مشروع بمفاتيحه وجداوله وصفوفه ومساحته.

محتاج: جلستك والداش بورد مفتوح

```bash
curl "https://apex.tabshark.cv/v1/projects" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "projects": [
    {
      "id": "prj_9a1c",
      "name": "my-project",
      "created_at": 1798700000000,
      "storage_bytes": 2048,
      "keys": 1,
      "tables": 2,
      "rows": 40
    }
  ],
  "storage_used_bytes": 2048,
  "storage_limit_bytes": 52428800
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`

### اعمل مشروع

`POST /v1/projects`

بييجي معاه أول مفتاح. المفتاح بيظهر مرة واحدة.

محتاج: جلستك وكود جديد، وباقة طلاب سارية

في الجسم:

- `name` (text، لازم): حرف إنجليزي وبعده حروف أو أرقام أو مسافات أو _ أو -، لحد 40.

```bash
curl -X POST "https://apex.tabshark.cv/v1/projects" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"name":"my-project"}'
```

201:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project",
    "created_at": 1798700000000,
    "storage_bytes": 0
  },
  "key": {
    "id": "key_77b0",
    "key": "apex_live_...",
    "prefix": "apex_live_3k9x0a",
    "name": "default",
    "created_at": 1798700000000
  },
  "note": "The key is shown once. Save it now; only its prefix is kept."
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `project_limit`, `name_taken`

### امسح مشروع

`DELETE /v1/projects/{id}`

صفوفه وصوره ومفاتيحه بيتمسحوا معاه. مفيش تراجع.

محتاج: جلستك وكود جديد

في العنوان:

- `id` (text، لازم): رقم المشروع، prj_...

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/projects/prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  }
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### مفاتيحك

`GET /v1/keys`

من المفتاح بيتحفظ أول حروفه بس، مع تواريخه.

محتاج: جلستك والداش بورد مفتوح

بعد الـ ?:

- `project` (text): مفاتيح المشروع ده بس.

```bash
curl "https://apex.tabshark.cv/v1/keys" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "keys": [
    {
      "id": "key_77b0",
      "name": "default",
      "prefix": "apex_live_3k9x0a",
      "created_at": 1798700000000,
      "last_used_at": null,
      "revoked_at": null,
      "project_id": "prj_9a1c",
      "project_name": "my-project"
    }
  ]
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`

### اعمل مفتاح

`POST /v1/keys`

مفتاح تاني لنفس المشروع: واحد لكل مكان بيستخدمه.

محتاج: جلستك وكود جديد، وباقة طلاب سارية

في الجسم:

- `project` (text): رقم المشروع. أول مشروع عندك لو سبته.
- `name` (text): المفتاح فين، زي laptop.

```bash
curl -X POST "https://apex.tabshark.cv/v1/keys" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","name":"laptop"}'
```

201:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "key": {
    "id": "key_78c1",
    "key": "apex_live_...",
    "prefix": "apex_live_8d2k1m",
    "name": "laptop",
    "created_at": 1798700000000
  },
  "note": "The key is shown once. Save it now; only its prefix is kept."
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `no_project`, `key_limit`

### وقّف مفتاح

`DELETE /v1/keys/{id}`

بيقف من النداء اللي بعده. الصفوف بتفضل.

محتاج: جلستك وكود جديد

في العنوان:

- `id` (text، لازم): رقم المفتاح، key_...

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/keys/key_77b0" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "revoked": true,
  "already": false,
  "key": {
    "id": "key_77b0",
    "name": "default",
    "project_id": "prj_9a1c"
  }
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

## بيانات الداش بورد

نفس الصفوف والصور، بيشوفها الطالب صاحبها وهو مسجّل دخول.

### كل حاجة في نظرة

`GET /v1/console`

المشاريع والجداول والمساحة، و14 يوم قراءات وكتابات.

محتاج: جلستك والداش بورد مفتوح

```bash
curl "https://apex.tabshark.cv/v1/console" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "email": "student@example.com",
  "student": true,
  "limits": {
    "per_minute": 300,
    "reads_per_day": 50000,
    "writes_per_day": 10000,
    "row_bytes": 8192,
    "rows_per_table": 20000,
    "tables_per_project": 50,
    "projects_per_account": 10,
    "keys_per_project": 10,
    "storage_bytes_per_account": 52428800
  },
  "plan": "plus",
  "days": [
    "2027-01-01"
  ],
  "storage": {
    "used": 2048,
    "limit": 52428800
  },
  "projects": [
    {
      "id": "prj_9a1c",
      "name": "my-project",
      "storage_bytes": 2048,
      "created_at": 1798700000000,
      "keys": 1,
      "last_used_at": null,
      "files": 0,
      "tables": [
        {
          "name": "notes",
          "rows": 40,
          "bytes": 2048,
          "updated_at": 1798700000000
        }
      ],
      "reads": [
        120
      ],
      "writes": [
        14
      ]
    }
  ]
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`

### اتفرّج على جدول

`GET /v1/console/rows`

الأحدث الأول، مع بحث بالنص جوه الصف.

محتاج: جلستك والداش بورد مفتوح

بعد الـ ?:

- `project` (text، لازم): رقم المشروع.
- `table` (text، لازم): اسم الجدول.
- `q` (text): نص بتدوّر عليه.
- `order` (text): newest أو oldest.
- `limit` (number): لحد 200، و50 لو ماقلتش.
- `offset` (number): تتخطى كام صف.

```bash
curl "https://apex.tabshark.cv/v1/console/rows?project=prj_9a1c&table=notes" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "table": "notes",
  "total": 40,
  "limit": 50,
  "offset": 0,
  "rows": [
    {
      "_id": "row_1f9c2a7b4d8e3a6c0b",
      "title": "first note",
      "done": false,
      "_created": 1798700000000,
      "_updated": 1798700000000
    }
  ]
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`, `bad_table`

### ضيف صفوف

`POST /v1/console/rows`

من صف لميت صف مرة واحدة. ملف CSV بيدخل من هنا.

محتاج: جلستك والداش بورد مفتوح، وباقة طلاب سارية

في الجسم:

- `project` (text، لازم): رقم المشروع.
- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `rows` (list، لازم): من 1 لـ 100 كائن.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/rows" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","table":"notes","rows":[{"title":"one"},{"title":"two"}]}'
```

201:

```json
{
  "ok": true,
  "added": 2,
  "ids": [
    "row_1f9c2a7b4d8e3a6c0b",
    "row_2a0d3b8c5e9f4b7d1c"
  ]
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `bad_table`, `row_too_large`, `table_full`, `table_limit`, `storage_full`, `quota_reached`

### عدّل صف

`PATCH /v1/console/rows/{id}`

زي تعديل صف بمفتاح.

محتاج: جلستك والداش بورد مفتوح، وباقة طلاب سارية

في العنوان:

- `id` (text، لازم): رقم الصف.

في الجسم:

- `project` (text، لازم): رقم المشروع.
- `table` (text، لازم): اسم الجدول: حرف صغير وبعده حروف أو أرقام أو _، لحد 40.
- `patch` (object، لازم): الحقول اللي هتتغيّر.

```bash
curl -X PATCH "https://apex.tabshark.cv/v1/console/rows/row_1f9c2a7b4d8e3a6c0b" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","table":"notes","patch":{"done":true}}'
```

200:

```json
{
  "ok": true,
  "row": {
    "_id": "row_1f9c2a7b4d8e3a6c0b",
    "title": "first note",
    "done": true,
    "_created": 1798700000000,
    "_updated": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `row_too_large`, `storage_full`, `quota_reached`

### امسح صف

`DELETE /v1/console/rows/{id}`

بيشيل صف واحد.

محتاج: جلستك والداش بورد مفتوح

في العنوان:

- `id` (text، لازم): رقم الصف.

بعد الـ ?:

- `project` (text، لازم): رقم المشروع.
- `table` (text، لازم): اسم الجدول.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/console/rows/row_1f9c2a7b4d8e3a6c0b?project=prj_9a1c&table=notes" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`, `quota_reached`

### شكل البيانات

`GET /v1/console/columns`

حقول وأنواع كل جدول من أحدث صفوفه، وأنهي حقل بيشاور على جدول تاني.

محتاج: جلستك والداش بورد مفتوح

بعد الـ ?:

- `project` (text، لازم): رقم المشروع.

```bash
curl "https://apex.tabshark.cv/v1/console/columns?project=prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "project": {
    "id": "prj_9a1c",
    "name": "my-project"
  },
  "tables": [
    {
      "name": "notes",
      "sampled": 40,
      "columns": [
        {
          "name": "title",
          "types": [
            "text"
          ],
          "filled": 40,
          "example": "first note"
        }
      ]
    }
  ]
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### صور المشروع

`GET /v1/console/files`

أحدث 200.

محتاج: جلستك والداش بورد مفتوح

بعد الـ ?:

- `project` (text، لازم): رقم المشروع.

```bash
curl "https://apex.tabshark.cv/v1/console/files?project=prj_9a1c" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "files": [
    {
      "id": "file_5b1d0c9e7a42",
      "name": "logo.png",
      "mime": "image/png",
      "bytes": 20480,
      "created_at": 1798700000000
    }
  ],
  "limit_bytes": 524288
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### ارفع صورة

`POST /v1/console/files`

نفس فحوص الرفع بمفتاح.

محتاج: جلستك والداش بورد مفتوح، وباقة طلاب سارية

في الجسم:

- `project` (text، لازم): رقم المشروع.
- `name` (text): اسم الملف.
- `mime` (text، لازم): نوع الصورة.
- `data` (text، لازم): الصورة base64.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/files" \
  -H "authorization: Bearer YOUR_SESSION" \
  -H "content-type: application/json" \
  -d '{"project":"prj_9a1c","name":"logo.png","mime":"image/png","data":"iVBORw0KGgo..."}'
```

201:

```json
{
  "ok": true,
  "file": {
    "id": "file_5b1d0c9e7a42",
    "name": "logo.png",
    "mime": "image/png",
    "bytes": 20480,
    "created_at": 1798700000000
  }
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `student_only`, `plan_unavailable`, `bad_request`, `bad_json`, `too_large`, `not_found`, `bad_type`, `bad_image`, `image_too_large`, `storage_full`, `quota_reached`

### هات لينك للعرض

`POST /v1/console/files/{id}:link`

شغال 15 دقيقة.

محتاج: جلستك والداش بورد مفتوح

في العنوان:

- `id` (text، لازم): رقم الصورة.

```bash
curl -X POST "https://apex.tabshark.cv/v1/console/files/file_5b1d0c9e7a42:link" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "url": "https://apex.tabshark.cv/v1/files/file_5b1d0c9e7a42/raw?exp=1798700900&sig=...",
  "expires_at": 1798700900000
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

### امسح صورة

`DELETE /v1/console/files/{id}`

بيشيلها ويرجّع مساحتها.

محتاج: جلستك والداش بورد مفتوح

في العنوان:

- `id` (text، لازم): رقم الصورة.

```bash
curl -X DELETE "https://apex.tabshark.cv/v1/console/files/file_5b1d0c9e7a42" \
  -H "authorization: Bearer YOUR_SESSION"
```

200:

```json
{
  "ok": true,
  "deleted": true
}
```

الأخطاء: `unauthorized`, `terms_required`, `totp_required`, `not_found`

## الأخطاء

| الحالة | error | المعنى |
|---|---|---|
| 401 | `unauthorized` | المفتاح أو الجلسة ناقصين أو غلط أو متوقفين. |
| 401 | `signin_expired` | تذكرة الدخول اتستخدمت أو خلصت. ابدأ الدخول من الأول. |
| 403 | `student_only` | ده محتاج باقة طلاب سارية من تابشارك. |
| 403 | `terms_required` | وافق على الشروط الأول. |
| 403 | `signin_required` | سجّل دخول تاني: ربط تطبيق المصادقة محتاج دخول من آخر عشر دقايق. |
| 403 | `totp_required` | اكتب كود من تطبيق المصادقة. |
| 403 | `totp_not_set_up` | التحقق بخطوتين لسه مش متظبط على الحساب. |
| 403 | `project_limit` | الحساب وصل لأقصى عدد مشاريع. |
| 403 | `key_limit` | المشروع وصل لأقصى عدد مفاتيح شغالة. |
| 403 | `table_limit` | المشروع وصل لأقصى عدد جداول. |
| 403 | `table_full` | الجدول وصل لأقصى عدد صفوف. |
| 403 | `storage_full` | مساحة الحساب خلصت. امسح حاجة الأول. |
| 400 | `bad_request` | حقل ناقص أو شكله غلط. detail بيقول أنهي واحد. |
| 400 | `bad_json` | الجسم مش كائن JSON. |
| 400 | `bad_table` | اسم الجدول مش مسموح. |
| 400 | `bad_field` | اسم حقل أو قيمة ماينفعش يتبحث بيهم. |
| 400 | `bad_image` | الصورة فاضية أو مش base64. |
| 400 | `not_accepted` | accept لازم تكون true. |
| 400 | `not_started` | ابدأ الربط قبل ما تأكده. |
| 400 | `code_not_accepted` | الكود غلط أو قديم أو اتستخدم. |
| 404 | `not_found` | مفيش حاجة بالرقم ده، أو مش بتاعتك. |
| 404 | `no_project` | اعمل مشروع الأول. |
| 405 | `method` | العنوان صح بس الطريقة غلط. هيدر allow فيه الصح. |
| 409 | `name_taken` | عندك مشروع بنفس الاسم. |
| 409 | `already_enrolled` | التحقق بخطوتين شغال بالفعل. |
| 413 | `too_large` | جسم الطلب كبير: 64 كيلوبايت، وأكتر للصور. |
| 413 | `row_too_large` | الصف أكبر من حجمه المسموح. |
| 413 | `image_too_large` | الصورة أكبر من 512 كيلوبايت. |
| 415 | `bad_type` | مش png أو jpeg أو webp أو gif، أو مش النوع اللي قلته. |
| 429 | `rate_limited` | طلبات كتير في دقيقة واحدة. استنى اللي بعدها. |
| 429 | `quota_reached` | قراءات أو كتابات اليوم خلصت. بتبدأ من جديد نص الليل بتوقيت UTC. |
| 429 | `otp_locked` | أكواد غلط كتير. استنى كام دقيقة. |
| 500 | `server_error` | حصلت مشكلة من عندنا. جرّب تاني. |
| 503 | `storage_unavailable` | قاعدة البيانات مردتش. جرّب بعد لحظة. |
| 503 | `accounts_unavailable` | خدمة الحسابات مردتش. جرّب بعد لحظة. |
| 503 | `plan_unavailable` | ماقدرناش نقرا باقتك دلوقتي. جرّب بعد دقيقة. |

## الحدود

| | باقة الطلاب | مع برو | بعد ما تخلص |
|---|---|---|---|
| طلبات في الدقيقة للمفتاح | 300 | 600 | 120 |
| قراءات في اليوم للمشروع | 50,000 | 200,000 | 10,000 |
| كتابات في اليوم للمشروع | 10,000 | 40,000 | 2,000 |
| الصف الواحد بالبايت | 8,192 | 16,384 | 4,096 |
| صفوف في الجدول | 20,000 | 50,000 | 5,000 |
| جداول في المشروع | 50 | 100 | 20 |
| مشاريع | 10 | 20 | 5 |
| مفاتيح شغالة في المشروع | 10 | 20 | 5 |
| مساحة الحساب بالبايت | 52,428,800 | 209,715,200 | 5,242,880 |
