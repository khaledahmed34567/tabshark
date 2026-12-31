# Apex

<img src="docs/poster-ar.jpg" width="380" alt="بوستر Apex: وعل على صخرة قدام قمة فوق السحاب"> <img src="docs/poster-en.jpg" width="380" alt="Apex poster: an ibex on a ledge before a summit above the clouds">

**للطلاب والطالبات اللي معاهم باقة الطلاب من تابشارك. Powered by [TabShark](https://tabshark.cv).**
<https://apex.tabshark.cv>

[English below](#in-english)

Apex قاعدة بيانات لمشاريع الطلاب: جداول وصور، ومفاتيح تنادي بيها من أي لغة، وداش بورد. الدخول بحساب GitHub أو Google أو LinkedIn أو Discord بس.

## فين كل حاجة

| المكان | فيه إيه |
|---|---|
| `apex-api/` | الوركر. `definition.mjs` فيه كل نداء مكتوب مرة واحدة، و`router.mjs` بيشتغل منه |
| `apex-site/` | الموقع والداش بورد: `src/` الصفحات، `assets/` الصور، `art/` مصدر رسم الجبال |
| `schema.sql` | قاعدة البيانات كلها زي ما هي دلوقتي |
| `migrations/` | كل تعديل عليها في ملف لوحده، بالترتيب |
| `docs/` | الدوكس متولدة من `definition.mjs`: عربي وإنجليزي و`openapi.json`. ماتتعدّلش بالإيد |
| `tools/` | البناء والرفع وقاعدة البيانات وفحص الأسرار |
| `tests/` | الاختبارات |

الوركر واحد وبيشيل الـAPI والموقع مع بعض، فأي جزء تعدّل فيه بيترفع بنفس الأوامر.

## ترفع أي جزء في 3 أوامر

محتاج Node 22 أو أحدث، و`CLOUDFLARE_API_TOKEN` و`CLOUDFLARE_ACCOUNT_ID` متسجلين في جهازك. مفيش `npm install`.

```bash
npm test
```

```bash
npm run ship -- --dry
```

```bash
npm run ship
```

| عدّلت في | قبل الأوامر |
|---|---|
| `apex-site/` | ولا حاجة. `npm run dev` بيفتحه على جهازك |
| `apex-api/` | لو غيّرت نداء، عدّله في `definition.mjs` والدوكس بتتولد لوحدها |
| قاعدة البيانات | ملف جديد في `migrations/`، ونفس التعديل في `schema.sql`، وبعد مراجعته `npm run db -- apply migrations/<file>.sql` |

الرفع بيشغّل الاختبارات الأول، ومابيلمسش الأسرار المتسجلة، وبيحفظ النسخة اللي كانت شغالة في `.worker.before`.

**ارفع من هنا بس.** الوركر `orca-api` واحد، وأي رفع من نسخة أقدم أو من فولدر تاني بيمسح الموقع كله ويرجّع القديم.

## قاعدة جديدة من الصفر

1. اعمل قاعدة فاضية في [Turso](https://turso.tech) وخد عنوانها ومفتاحها، وحطهم في `TURSO_URL` و`TURSO_TOKEN` في جهازك.
2. اعمل الجداول. الأمر بيرفض يشتغل على قاعدة فيها جداول:

```bash
npm run db -- new
```

3. اتأكد إنها مطابقة:

```bash
npm run db -- check
```

بعدها سجّل العنوان والمفتاح على الوركر زي اللي تحت.

## الأسرار

مفيش ولا سر في الريبو. `npm test` بيقف لو لقى واحد. كلها على كلاودفلير، وكل أمر بيسألك عن القيمة:

```bash
npx wrangler secret put TURSO_URL --name orca-api
```

```bash
npx wrangler secret put TURSO_TOKEN --name orca-api
```

```bash
npx wrangler secret put ELEVATE_KEY --name orca-api
```

```bash
npx wrangler secret put CERT_ADMIN --name orca-api
```

| السر | بيعمل إيه |
|---|---|
| `TURSO_URL`, `TURSO_TOKEN` | قاعدة البيانات |
| `ELEVATE_KEY` | بيوقّع إذن الداش بورد ولينكات الصور، وبيشفّر سر التحقق بخطوتين. لو اتغيّر، كل واحد لازم يربط موبايله من جديد |
| `CERT_ADMIN` | بيضيف الشهادات ويشيلها |

`PAID_PLANS=on` متغيّر عادي مش سر: من غيره الكل بياخد الأرقام الأصغر.

خطوط تابشارك مرخّصة ومش هنا. الوركر بيجيبها من `tabshark.cv` وقت العرض.

## In English

Apex is a database for students' projects: tables, images, keys you can call from any language, and a dashboard. For students who hold the TabShark student pass; sign-in is by GitHub, Google, LinkedIn or Discord only.

- `apex-api/` is the Worker. `definition.mjs` writes each call once; the router, the docs pages, `docs/*.md` and `openapi.json` all come from it, and a test fails if they differ.
- `apex-site/` is the site and the dashboard. `schema.sql` is the whole database and `migrations/` its changes, in order.
- To put any part live: `npm test`, then `npm run ship -- --dry`, then `npm run ship`. One Worker carries the API and the site.
- A new database: set `TURSO_URL` and `TURSO_TOKEN`, then `npm run db -- new` and `npm run db -- check`.
- No secret is kept here. They live on Cloudflare: `wrangler secret put` for `TURSO_URL`, `TURSO_TOKEN`, `ELEVATE_KEY` and `CERT_ADMIN`.
- `npm run dev` runs everything on your machine with an in-memory database.

**Ship from here only.** There is one Worker, `orca-api`: a deploy from an older copy or another folder replaces the whole site with the old one.
