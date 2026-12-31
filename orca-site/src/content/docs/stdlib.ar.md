## المكتبة القياسية

عشر موديولات في اللغة نفسها، من غير حزم خارجية. بتستوردها بـ`use`.

| الموديول | بيعمل إيه | أبرز الدوال |
| --- | --- | --- |
| `text` | نصوص وتقسيم وضم وبحث وأطوال صحيحة للـUnicode | `len` `split` `join` `trim` `upper` `lower` `contains` `replace` `chars` `graphemes` |
| `list` | قوائم مرتبة مع تحويل وتصفية وتجميع وتقطيع | `map` `filter` `fold` `sort` `reverse` `slice` `push` `pop` `find` `enumerate` |
| `map` | خرايط مفتاح/قيمة بتحافظ على ترتيب الإدخال | `get` `set` `has` `remove` `keys` `values` `entries` `len` |
| `math` | أعداد وتقريب وأسس والثوابت المعروفة | `abs` `floor` `ceil` `round` `min` `max` `pow` `sqrt` `PI` `E` |
| `json` | تحليل وبناء JSON بوصول بأنواع للحقول | `parse` `build` `field` `array` `stringify` |
| `time` | لحظات ومدد وتنسيق | `now` `sleep` `duration` `format` `parse` |
| `fs` | قراءة وكتابة والمرور على الملفات | `read` `write` `append` `exists` `list` `remove` |
| `http` | عميل HTTP وسيرفر صغير | `get` `post` `server` `request` `response` |
| `test` | تأكيدات واكتشاف اختبارات | `assert` `assert_eq` `test` `expect` |
| `os` | الوسائط والبيئة والمسارات | `args` `env` `cwd` `exit` `path` |

### ملاحظات

- **`fs` و`http.server` في الـCLI بس** — مش متاحين في الـplayground على المتصفح. الكود اللي بيستخدمهم بيشتغل لما تشغّله على جهازك.
- **`text` بيعدّ الـUnicode صح** — `len` بيعدّ الجرافيمات مش البايتات، فالنص العربي مش بيتقطع في النص.
- **`map` بيحافظ على الترتيب** — اللف على المفاتيح بيرجع بنفس ترتيب الإدخال.
- **`test` هو اللي بيشغّله `orca test`** — نفس المشغّل، مش إطار خارجي.

### الصفحة الكاملة

قائمة الموديولات بالتفصيل في [صفحة المكتبة القياسية](/ar/stdlib/)، والحزم الخارجية في [صفحة الحزم](/ar/packages/).
