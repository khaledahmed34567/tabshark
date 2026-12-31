/* The connect guide. Each finished step lays planks on the bridge; the last one is not a button:
   Apex itself notices the first call the student's own program makes. */
const BRIDGE = (() => {
  const at = (i) => { const x = 236 + i * 26.4, k = (x - 236) / 528; return [x, 176 + 4 * 46 * k * (1 - k) - 14 * k]; }, rope = (lift) => "M222 " + (174 - lift) + "C400 " + (236 - lift) + " 610 " + (232 - lift) + " 782 " + (160 - lift);
  const planks = Array.from({ length: 21 }, (_, i) => { const [x, y] = at(i); return `<path class="pl" data-i="${i}" style="--d:${(i % 5) * 70}ms" d="M${x - 11} ${y + 2}C${x - 4} ${y - 1} ${x + 5} ${y} ${x + 11} ${y - 1}L${x + 10} ${y + 9}C${x + 3} ${y + 11} ${x - 5} ${y + 10} ${x - 10} ${y + 11}Z"/><path class="ho" d="M${x} ${y}L${x + 1} ${y - 44}"/>`; }).join("");
  return `<svg class="bridge" viewBox="0 0 1000 330" role="img" aria-label="${T("A rope bridge between your laptop and Apex", "كوبري حبال بين اللابتوب بتاعك وApex")}"><defs><linearGradient id="bs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33415f"/><stop offset=".7" stop-color="#b98f7c"/><stop offset="1" stop-color="#f0cf96"/></linearGradient></defs><path fill="url(#bs)" d="M8 9C330 3 680 4 992 10C997 120 996 220 991 322C660 328 330 327 9 321C3 220 4 110 8 9Z"/>
<g class="st"><path d="M120 44l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM420 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM620 66l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM330 78l2 4 4 2-4 2-2 4-2-4-4-2 4-2Z"/></g>
<path fill="#8a7c90" d="M6 250C120 214 190 236 270 214C340 194 380 150 440 140C500 156 540 214 610 220C690 214 760 176 840 170C900 186 950 214 994 220L991 322C660 328 330 327 9 321Z" opacity=".55"/><path fill="#f7ead0" opacity=".8" d="M200 300C300 268 380 286 470 276C570 266 650 290 800 272C800 300 800 316 790 324C600 328 380 328 210 326Z"/>
<path fill="#2a2430" d="M5 176C60 168 140 172 226 172C240 190 226 214 238 240C250 270 230 296 240 325L9 321C4 270 3 220 5 176Z"/><path fill="#2a2430" d="M776 158C850 150 930 154 995 150C998 210 996 270 991 322L752 326C764 292 748 268 760 238C770 210 758 186 776 158Z"/>
<path class="rp" d="${rope(-4)}"/>${planks}<path class="rp" d="${rope(42)}"/><path class="rp" d="M222 174L220 122M782 160L784 110" stroke-width="7"/>
<g class="lap"><path fill="#1d1a15" d="M58 118C88 115 124 115 152 118C154 134 153 146 152 158C122 160 88 160 59 158C57 146 56 132 58 118Z"/><path class="scr" d="M65 124C90 122 120 122 145 124L145 151C120 153 90 153 65 151Z"/><path class="cur" d="M74 134L84 139L74 144M90 145H108"/><path fill="#4b4452" d="M44 160C90 156 126 156 168 160L172 171C130 174 84 174 40 171Z"/></g>
<g class="ibx" transform="translate(800 34) scale(.92)"><svg viewBox="112 8 160 176" width="130" height="136" y="-6" x="10">${$(".foot .mark path").outerHTML}</svg></g><g class="flg"><path d="M944 152L942 70" stroke="#f7ead0" stroke-width="4"/><path fill="#E3A72F" d="M942 72C958 64 968 82 988 74C984 86 986 94 990 104C972 112 960 94 943 104Z"/></g><circle class="lit" r="9"/></svg>`;
})();

const OOPS = [
  [/unauthorized|\b401\b|missing, wrong|Send your key/i, T("Apex did not accept the key. Do step 2 again in this same terminal, then run the program there.", "Apex ماقبلش المفتاح. كرر الخطوة 2 في نفس شاشة الأوامر، وشغّل البرنامج فيها.")],
  [/Set APEX_KEY|APEX_KEY/i, T("The program cannot see the key. A key set in one terminal window is not there in another: set it and run in the same window.", "البرنامج مش شايف المفتاح. المفتاح اللي بتحطه في شاشة أوامر مش بيبقى في شاشة تانية: حطه وشغّل في نفس الشاشة.")],
  [/student_only/i, T("The account needs a live student pass.", "الحساب محتاج باقة طلاب سارية.")],
  [/rate_limited|quota_reached|\b429\b/i, T("Too many calls. Wait a minute; if it says the day is used up, it starts again at midnight UTC.", "نداءات كتير. استنى دقيقة، ولو بيقول اليوم خلص فبيبدأ من جديد نص الليل بتوقيت UTC.")],
  [/bad_table|lowercase/i, T("The table's name takes small English letters, digits and _ only.", "اسم الجدول بياخد حروف إنجليزي صغيرة وأرقام و_ بس.")],
  [/not recognized|command not found|No such file or directory: '?(py|node|java|dotnet)|was not found|غير معرف/i, T("The language is not installed, or the terminal was open before you installed it. Install it from step 1, close the terminal and open a new one, then set the key again.", "اللغة مش متسطبة، أو شاشة الأوامر كانت مفتوحة قبل ما تسطبها. سطّبها من الخطوة 1، واقفل الشاشة وافتح واحدة جديدة، وحط المفتاح تاني.")],
  [/can't open file|Cannot find module|could not find or load|No such file|MSB1009|Couldn't find a project/i, T("The terminal is in another folder. Go to the folder that holds the file with cd, then run it.", "شاشة الأوامر واقفة في فولدر تاني. ادخل الفولدر اللي فيه الملف بأمر cd، وبعدها شغّله.")],
  [/fetch is not defined|top-level await|Unexpected (reserved word|token)/i, T("Your Node is old, or the file's name lost its .mjs ending. Get version 18 or newer and keep the name as it is.", "نسخة Node قديمة، أو الملف اسمه ضاع منه .mjs. نزّل 18 أو أحدث وسيب الاسم زي ما هو.")],
  [/getaddrinfo|ENOTFOUND|ECONNREFUSED|Name or service|timed out|No such host|UnknownHost|ConnectException|urlopen error/i, T("The computer could not reach Apex. Check the internet, and that the school network or a VPN does not block it.", "الجهاز ماقدرش يوصل لـ Apex. راجع النت، وإن شبكة المدرسة أو الـVPN مش قافلاه.")],
  [/CERTIFICATE_VERIFY_FAILED|self.signed/i, T("On a Mac with Python, open the Python folder in Applications and run Install Certificates. Also check that the date on the computer is right.", "على ماك مع Python افتح فولدر Python في Applications وشغّل Install Certificates. وراجع إن تاريخ الجهاز مظبوط.")],
];

async function connect(v) {
  const p = P(), id = p.id, KEEP = "connect:" + id, at = Object.assign({ lang: "Python", os: /Win/.test(navigator.platform) ? "win" : "nix", done: [] }, store.get(KEEP)), cols = await shape(); if (!$("#v") || v !== $("#v")) return;
  const names = p.tables.map((t) => t.name); if (!PROGRAMS[at.lang]) at.lang = "Python"; if (!names.includes(at.table)) at.table = names[0] || "notes";
  const key = () => sessionStorage.getItem("apex.try") || "", keepIt = () => store.set(KEEP, at), hid = (k) => (k ? k.slice(0, 14) + "…" : "YOUR_KEY");
  const sampleRow = () => { const t = cols.ok && cols.tables.find((x) => x.name === at.table), r = t ? Object.fromEntries(t.columns.filter((c) => !["object", "list"].includes(c.types[0])).slice(0, 5).map((c) => [c.name, c.example ?? null])) : {}; return Object.keys(r).length ? r : { title: "hello from my program", done: false }; };
  const line = (shown, real = shown) => `<div class="code" dir="ltr"><button class="copy" type="button" data-copy="${esc(real)}" aria-label="${T("Copy", "انسخ")}"></button><pre><code>${esc(shown)}</code></pre></div>`;
  const setKey = (k) => (at.os === "win" ? `$env:APEX_KEY = "${k}"` : `export APEX_KEY="${k}"`);
  const pick = (n, list, cur, words) => `<div class="chips" role="group" aria-label="${words}">${list.map(([k, w]) => `<button type="button" data-${n}="${k}" aria-pressed="${k === cur}">${w}</button>`).join("")}</div>`;
  let live = false, timer;
  const lit = () => (live ? 21 : [0, 5, 10, 16][at.done.length] || 0);
  const scene = () => { $$(".pl", v).forEach((x) => x.classList.toggle("on", Number(x.dataset.i) < lit())); $(".bridge").classList.toggle("won", live); };
  const did = (n) => { if (!at.done.includes(n)) at.done.push(n); keepIt(); scene(); $$(".cn>li", v).forEach((x, i) => x.classList.toggle("ok", at.done.includes(i + 1) || (i === 3 && live))); };

  function steps() {
    const L = PROGRAMS[at.lang], k = key();
    $("#cn").innerHTML = `<li><h2>${T("Get the language ready", "جهّز اللغة")}</h2><p>${T("Open a terminal and ask for the version. A number means it is ready.", "افتح شاشة الأوامر واسأل عن الإصدار. لو ظهر رقم يبقى جاهزة.")}</p>${line(L.check[at.os])}<p class="note">${T("Nothing came back?", "ماطلعش حاجة؟")} <a class="link" href="${L.get}" target="_blank" rel="noopener">${T("Install it from its own site", "سطّبها من موقعها")}</a>${at.lang === "JavaScript" ? " " + T("(18 or newer)", "(18 أو أحدث)") : at.lang === "Java" ? " " + T("(11 or newer)", "(11 أو أحدث)") : ""}</p>${L.before ? `<p>${T("Then make the project's folder:", "وبعدها اعمل فولدر المشروع:")}</p>${line(L.before)}` : ""}<button class="btn line small" data-did="1">${T("It is ready", "جاهزة")}</button></li>
<li><h2>${T("Give the terminal your key", "ادّي مفتاحك لشاشة الأوامر")}</h2>${k ? `<p>${T("The copy button copies the whole key. The page shows its beginning only.", "زر النسخ بينسخ المفتاح كامل. الصفحة بتعرض أوله بس.")}</p>${line(setKey(hid(k)), setKey(k))}<button class="btn line small" data-did="2">${T("I ran it", "شغّلته")}</button>` : `<p>${T("A key shows once, when it is made. Make one for this program, or paste one you kept.", "المفتاح بيظهر مرة واحدة وقت ما يتعمل. اعمل واحد للبرنامج ده، أو الصق واحد عندك.")}</p><div class="keyrow">${can() ? `<button class="btn gold small" id="ck">${T("Make a key", "اعمل مفتاح")}</button>` : ""}<input class="in" id="cp" type="password" dir="ltr" autocomplete="off" placeholder="apex_live_…" aria-label="${T("Paste a key", "الصق مفتاح")}"></div>`}</li>
<li><h2>${T("Take the program", "خد البرنامج")}</h2><p>${T("It adds a row to your table, reads it back and counts.", "بيضيف صف في جدولك، ويقراه، ويعدّ الصفوف.")}</p>${names.length > 1 ? `<label class="lb">${T("Table", "الجدول")}<select class="in" id="ct" dir="ltr">${names.map((n) => `<option${n === at.table ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}<div class="tall">${codeBox(L.code(at.table, sampleRow()))}</div><p><button class="btn gold small" id="cd">${T("Download", "نزّل")} <bdi>${L.file}</bdi></button></p><p>${L.folder ? T(`Put it in the ${L.folder} folder in place of the file there, then run:`, `حطه في فولدر ${L.folder} مكان الملف اللي هناك، وبعدها شغّل:`) : T("From the folder you saved it in, run:", "من الفولدر اللي حفظته فيه، شغّل:")}</p>${line(L.run[at.os])}<button class="btn line small" data-did="3">${T("It is running", "شغّلته")}</button></li>
<li><h2>${T("Apex is listening", "Apex سامعك")}</h2><div id="cl" aria-live="polite"></div></li>`;
    did(0); at.done = at.done.filter(Boolean); hear();
    if ($("#ck")) $("#ck").onclick = async () => { const d = await api("POST", "/v1/keys", { project: id, name: at.lang + " start" }, "full"); if (d.ok) { await showKey(d.key, d.project.name); base = null; load(); steps(); } };
    if ($("#cp")) $("#cp").onchange = (e) => { const x = e.target.value.trim(); if (!/^\w+_live_\w{16,}$/.test(x)) return toast(T("That does not look like an Apex key.", "ده مش شكل مفتاح Apex."), true); sessionStorage.setItem("apex.try", x); steps(); };
    if ($("#ct")) $("#ct").onchange = (e) => { at.table = e.target.value; keepIt(); steps(); };
    $("#cd").onclick = () => save(L.file, L.code(at.table, sampleRow()), "text/plain");
  }

  /* the ear: any key of this project used after the guide opened counts as the first call */
  let base = null, since = 0;
  const wait = () => ($("#cl").innerHTML = `<p class="ear"><i></i>${T("Waiting for your program's first call. This turns by itself.", "مستنيين أول نداء من برنامجك. هتتغيّر لوحدها.")}</p>`);
  const hear = () => { if (live) return won(); wait(); };
  async function won(k) {
    if (!live) { live = true; did(3); if (k) at.by = k.name; await load(); const t = [...(P().tables || [])].sort((x, y) => y.updated_at - x.updated_at)[0]; at.hit = t && t.name; }
    const seen = at.hit || at.table, r = await api("GET", `/v1/console/rows?project=${id}&table=${seen}&limit=1&order=newest`, undefined, "view"); if (!$("#cl")) return; const last = r.ok && r.rows[0];
    $("#cl").innerHTML = `<h3>${T("It answered. You are connected.", "رد عليك. إنت متوصّل.")}</h3>${at.by ? `<p>${T("The call came with the key", "النداء جه بالمفتاح")} <b>${B(at.by)}</b>.</p>` : ""}${last ? `<p>${T("The newest row:", "أحدث صف:")}</p>${codeBox(JSON.stringify(last, null, 2))}` : ""}<p><a class="btn small" href="#tables/${seen}">${T("See it in the table", "شوفه في الجدول")}</a></p>`;
    more(); did(3);
  }
  function more() {
    const t = cols.ok && cols.tables.find((x) => x.name === at.table), fields = t ? t.columns.filter((c) => ["text", "number", "boolean", "date", "link"].includes(c.types[0])).slice(0, 8).map((c) => [c.name, ["number", "boolean"].includes(c.types[0]) ? c.types[0] : "text"]) : [["title", "text"], ["done", "boolean"]], text = WEBAPP.code(at.table, fields, AR);
    $("#cm").innerHTML = `<div class="more">${IC("tent", 110)}<div><h2 class="h">${T("Next: a small site over your table", "بعدها: موقع صغير على جدولك")}</h2><p>${T("One file made from your own fields. It lists, adds and deletes, and the key stays on your computer. Run it with Node 18 or newer.", "ملف واحد معمول من حقولك إنت. بيعرض ويضيف ويمسح، والمفتاح بيفضل على جهازك. شغّله بـ Node 18 أو أحدث.")}</p><button class="btn gold small" id="cw">${T("Download", "نزّل")} <bdi>${WEBAPP.file}</bdi></button>${line(WEBAPP.run)}</div></div>`; $("#cw").onclick = () => save(WEBAPP.file, text, "text/plain");
  }
  async function ear() {
    if (!v.isConnected || !$("#cn")) return; if (!document.hidden && !live && since++ < 300) { const d = await call("GET", "/v1/keys?project=" + id, undefined, "view"); if (!v.isConnected || !$("#cn")) return; if (d.ok) { const now = Object.fromEntries(d.keys.map((k) => [k.id, k.last_used_at || 0])); const hit = base && d.keys.find((k) => now[k.id] > (base[k.id] ?? 0)); if (hit) await won(hit); base = now; } }
    if (!live) timer = setTimeout(ear, 3000);
  }

  v.innerHTML = head(T("Connect your program", "وصّل برنامجك"), T("Four steps across. The last one lights up when your own program calls.", "أربع خطوات وتعدّي. والأخيرة بتنوّر لما برنامجك إنت ينادي.")) + BRIDGE + `<div class="cpick">${pick("lang", Object.keys(PROGRAMS).map((x) => [x, `<bdi>${x}</bdi>`]), at.lang, T("Language", "اللغة"))}${pick("os", [["win", "Windows"], ["nix", T("Mac or Linux", "ماك أو لينكس")]], at.os, T("Computer", "الجهاز"))}</div><ol class="cn" id="cn"></ol><div id="cm"></div><section class="oops"><h2 class="h">${T("It wrote an error?", "طلّع خطأ؟")}</h2><label class="lb">${T("Paste it here. It is read on this page and not sent.", "الصقه هنا. بيتقري في الصفحة دي ومش بيتبعت.")}<textarea class="in mono" id="ce" rows="3" dir="ltr"></textarea></label><div id="co" aria-live="polite"></div></section>`;
  v.onclick = (e) => { const b = e.target.closest("[data-lang],[data-os],[data-did]"); if (!b) return; if (b.dataset.did) { did(Number(b.dataset.did)); const n = $$(".cn>li", v)[Number(b.dataset.did)]; return n && n.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "center" }); } for (const n of ["lang", "os"]) if (b.dataset[n]) { at[n] = b.dataset[n]; $$(`[data-${n}]`, v).forEach((x) => x.setAttribute("aria-pressed", x === b)); } keepIt(); steps(); };
  $("#ce").oninput = (e) => { const x = e.target.value.trim(), hit = x && OOPS.find(([re]) => re.test(x)); $("#co").innerHTML = !x ? "" : hit ? `<p class="msg">${hit[1]}</p>` : `<p class="msg">${T("This one is new to the guide. Compare its words with", "ده مش معروف للدليل. قارن كلامه مع")} <a class="link" href="${BASE}/docs/errors/">${T("the list of errors", "قايمة الأخطاء")}</a>.</p>`; };
  steps(); scene(); ear();
}
