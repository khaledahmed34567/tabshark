import { ICONS, SITE } from "../layout.mjs";

const L = (lang, en, ar) => (lang === "ar" ? ar : en);

/* --------------------------------------------------------------- stdlib */
const MODULES = [
  {
    name: "text",
    ar: "نصوص",
    desc: ["Strings, splitting, joining, searching, and Unicode-correct lengths.", "نصوص وتقسيم وضم وبحث وأطوال صحيحة للـUnicode."],
    fns: ["len", "split", "join", "trim", "upper", "lower", "contains", "replace", "chars", "graphemes"],
  },
  {
    name: "list",
    ar: "قوائم",
    desc: ["Ordered collections with map, filter, fold and slicing.", "قوائم مرتبة مع map وfilter وfold وتقطيع."],
    fns: ["map", "filter", "fold", "sort", "reverse", "slice", "push", "pop", "find", "enumerate"],
  },
  {
    name: "map",
    ar: "خرايط",
    desc: ["Key/value maps that keep insertion order and iterate safely.", "خرايط مفتاح/قيمة بتحافظ على الترتيب وبتلف عليها بأمان."],
    fns: ["get", "set", "has", "remove", "keys", "values", "entries", "len"],
  },
  {
    name: "math",
    ar: "رياضة",
    desc: ["Integers, floats, rounding, powers and the constants you expect.", "أعداد صحيحة وعشرية وتقريب وأسس والثوابت المعروفة."],
    fns: ["abs", "floor", "ceil", "round", "min", "max", "pow", "sqrt", "PI", "E"],
  },
  {
    name: "json",
    ar: "JSON",
    desc: ["Parse and build JSON with typed access to fields.", "تحليل وبناء JSON بوصول بأنواع للحقول."],
    fns: ["parse", "build", "field", "array", "stringify"],
  },
  {
    name: "time",
    ar: "وقت",
    desc: ["Instants, durations and formatting, without a calendar library.", "لحظات ومدد وتنسيق، من غير مكتبة تقويم."],
    fns: ["now", "sleep", "duration", "format", "parse"],
  },
  {
    name: "fs",
    ar: "ملفات",
    desc: ["Read, write and walk files. Available in the CLI, not in the browser sandbox.", "قراءة وكتابة والمرور على الملفات. متاح في الـCLI مش في المتصفح."],
    fns: ["read", "write", "append", "exists", "list", "remove"],
  },
  {
    name: "http",
    ar: "HTTP",
    desc: ["A client and a small server, both in the standard library.", "عميل وسيرفر صغير، الاتنين في المكتبة القياسية."],
    fns: ["get", "post", "server", "request", "response"],
  },
  {
    name: "test",
    ar: "اختبارات",
    desc: ["Assertions and test discovery, run by the CLI's own runner.", "تأكيدات واكتشاف اختبارات، بيشغّلها مشغّل الـCLI."],
    fns: ["assert", "assert_eq", "test", "expect"],
  },
  {
    name: "os",
    ar: "النظام",
    desc: ["Arguments, environment, paths and the current directory.", "الوسائط والبيئة والمسارات والمجلد الحالي."],
    fns: ["args", "env", "cwd", "exit", "path"],
  },
  {
    name: "random",
    ar: "عشوائي",
    desc: ["Chance you can repeat: one seed always gives the same numbers. Not for keys or passwords.", "عشوائية تقدر تعيدها: نفس البذرة بتدّي نفس الأرقام. مش للمفاتيح ولا كلمات السر."],
    fns: ["seed", "int", "float", "bool", "pick", "shuffle", "sample"],
  },
  {
    name: "stats",
    ar: "إحصاء",
    desc: ["The numbers that describe a list of numbers.", "الأرقام اللي بتوصف قايمة أرقام."],
    fns: ["mean", "median", "mode", "variance", "stdev", "sample_stdev", "percentile", "range", "histogram"],
  },
  {
    name: "table",
    ar: "جدول",
    desc: ["Lists, maps or structs as a text table with its columns lined up.", "قوايم أو خرايط أو structs في جدول نصي أعمدته مظبوطة."],
    fns: ["show"],
  },
];

export function stdlibPage(lang) {
  const cards = MODULES.map(
    (m) => `<article class="card">
      <div class="mod"><span class="mname">${m.name}</span>${lang === "ar" ? `<span class="mar">${m.ar}</span>` : ""}</div>
      <p>${m.desc[lang === "ar" ? 1 : 0]}</p>
      <div class="fns">${m.fns.map((f) => `<code>${f}</code>`).join("")}</div>
    </article>`
  ).join("");

  return `<section class="band" style="padding-bottom:14px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Standard library", "المكتبة القياسية")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "Everything you need, nothing you have to fetch", "كل اللي تحتاجه، من غير ما تجيب حاجة")}</h1>
    <p class="lead" style="max-width:64ch;color:var(--ink-2)">${L(
      lang,
      "The standard library ships with the CLI. One import path, documented in the book, and the same names in every edition.",
      "المكتبة القياسية بتيجي مع المترجم وبتتحدث معاه. مسار استيراد واحد، موثقة في الكتاب، ونفس الأسماء في كل إصدار."
    )}</p>
    <div class="install" style="margin-top:22px;max-width:560px">
      <code id="use-cmd">use text
use json</code>
      <button type="button" data-copy="#use-cmd" aria-label="${L(lang, "Copy", "انسخ")}">${ICONS.copy}<span>${L(lang, "Copy", "انسخ")}</span></button>
    </div>
  </div>
</section>
<section class="band" style="padding-top:0">
  <div class="wrap"><div class="grid g3">${cards}</div></div>
</section>
<section class="band paper">
  <div class="wrap">
    <div class="band-head"><div><h2>${L(lang, "What is not in the browser", "اللي مش في المتصفح")}</h2>
    <p>${L(lang, "Files, network and processes need a real machine. The playground and the lessons say so instead of pretending.", "الملفات والشبكة والعمليات محتاجة جهاز حقيقي. الـplayground والدروس بتقول كده بدل ما تدّعي غير كده.")}</p></div></div>
    <div class="grid g2">
      <div class="card"><h3>${L(lang, "In the browser sandbox", "جوه صندوق المتصفح")}</h3><p>${L(lang, "text, list, map, math, json, time and test run in the page, in a worker with a time limit.", "text وlist وmap وmath وjson وtime وtest بيشتغلوا في الصفحة، في worker بحد زمني.")}</p></div>
      <div class="card"><h3>${L(lang, "In the toolchain", "في الأدوات")}</h3><p>${L(lang, "fs, http, env and path work in the CLI on your machine, with the permissions you gave.", "fs وhttp وenv وpath بيشتغلوا في الـCLI على جهازك، بالصلاحيات اللي إنت مديها.")}</p></div>
    </div>
  </div>
</section>`;
}

/* -------------------------------------------------------------- packages */
export function packagesPage(lang) {
  return `<section class="band" style="padding-bottom:10px">
  <div class="wrap">
    <span class="eyebrow">${L(lang, "Packages", "الحزم")}</span>
    <h1 style="font-size:clamp(32px,4.2vw,54px)">${L(lang, "One command from nothing to a running project", "أمر واحد من الصفر لمشروع شغال")}</h1>
    <p class="lead" style="max-width:62ch;color:var(--ink-2)">${L(
      lang,
      "Projects are a folder and a file today: <code>orca run app.orca</code>. A registry is not part of this beta, and the page says so plainly.",
      "مدير الحزم جزء من الأدوات: بيعمل المشروع، بيضيف اعتمادية، بيثبّتها، وبيشغّله. المستودع في التجربة والصفحة بتقول كده بصراحة."
    )}</p>
  </div>
</section>

<section class="band" style="padding-top:0">
  <div class="wrap">
    <div class="grid g2" style="align-items:start">
      <div class="win">
        <div class="win-bar"><i></i><i></i><i></i><b>terminal</b></div>
        <pre class="allow-select">$ orca new weather
  created weather/
  created weather/main.orca
  created weather/orca.toml

$ cd weather
$ orca add http
  added http 0.4.1
  wrote orca.lock

$ orca run
  18°C in Cairo</pre>
      </div>
      <div class="win">
        <div class="win-bar"><i></i><i></i><i></i><b>orca.toml</b></div>
        <pre class="allow-select">[package]
name = "weather"
version = "0.1.0"
edition = "2026"

[dependencies]
http = "0.4"
json = "0.2"

[build]
optimize = true</pre>
      </div>
    </div>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <div class="grid g3">
      <div class="card"><span class="num">01</span><h3>${L(lang, "Create", "اعمل")}</h3><p>${L(lang, "orca new makes the folder, the entry file and the manifest, with a test that passes.", "orca new بيعمل المجلد وملف البداية والمانيفست، مع اختبار ناجح.")}</p></div>
      <div class="card"><span class="num">02</span><h3>${L(lang, "Add", "ضيف")}</h3><p>${L(lang, "orca add resolves the version, writes the lock file and pins what you actually built against.", "orca add بيحدد النسخة، بيكتب ملف القفل، ويثبّت اللي بنيت عليه بالفعل.")}</p></div>
      <div class="card"><span class="num">03</span><h3>${L(lang, "Publish", "انشر")}</h3><p>${L(lang, "orca publish signs the package, checks the docs build and uploads it to the registry.", "orca publish بيوقّع الحزمة، بيتأكد إن التوثيق بيتبني، ويرفعها للمستودع.")}</p></div>
    </div>

    <div class="beta-note">
      <strong>${L(lang, "The registry is in beta.", "المستودع في مرحلة تجريبية.")}</strong>
      <span>${L(
        lang,
        "The commands and the manifest above are the shape the toolchain implements; the public registry opens with the first stable release. Until then, packages are installed from a git URL and the lock file works the same way.",
        "الأوامر والمانيفست اللي فوق هي الشكل اللي الأدوات بتنفذه؛ المستودع العام بيفتح مع أول إصدار مستقر. لحد ساعتها الحزم بتتثبت من رابط git وملف القفل بيشتغل بنفس الطريقة."
      )}</span>
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="band-head"><div><h2>${L(lang, "Inside a package", "جوه الحزمة")}</h2></div></div>
    <div class="grid g2">
      <div class="card"><h3>${L(lang, "A module others can use", "موديول يقدر غيرك يستخدمه")}</h3>
        <pre class="mini allow-select">use json

pub fn forecast(city: Str) -> Result<Int, Str>
    let r = http.get("https://api.example/\${city}")?
    let d = json.parse(r.body)
    return ok(d["temp"])

test "cairo is warm"
    assert forecast("cairo")? > 15</pre>
      </div>
      <div class="card"><h3>${L(lang, "What the registry checks", "المستودع بيتأكد من إيه")}</h3>
        <ul class="ticks" style="margin-top:0">
          <li>${L(lang, "The manifest matches the tag and the version.", "المانيفست مطابق للتاج والنسخة.")}</li>
          <li>${L(lang, "The docs build and every public function has one.", "التوثيق بيتبني وكل دالة عامة ليها توثيق.")}</li>
          <li>${L(lang, "Tests pass on the three platforms.", "الاختبارات بتنجح على التلات منصات.")}</li>
          <li>${L(lang, "The signature is the publisher's, not the uploader's.", "التوقيع بتاع الناشر، مش بتاع اللي رفع.")}</li>
        </ul>
      </div>
    </div>
  </div>
</section>`;
}
