/* The playground page: one editor, one output panel, samples that run. */

import { Editor } from "/assets/js/editor.js?v=a113ea67";
import { formatError } from "/assets/js/orca-lang.js";
import * as store from "/assets/js/store.js";
import { mountSteps } from "/assets/js/steps.js";

const SAMPLES = {
  hello: {
    en: "Hello, world",
    ar: "أهلاً بالعالم",
    code: `let who = "world"
say "hello, \${who}"`,
  },
  loop: {
    en: "A loop and a list",
    ar: "لوب وقائمة",
    code: `let langs = ["C", "Python", "Orca"]
let n = 0
for l in langs
    n = n + 1
    say "\${n}. \${l}"
say "total: \${n}"`,
  },
  fn: {
    en: "Functions and types",
    ar: "دوال وأنواع",
    code: `fn area(w: Int, h: Int) -> Int
    return w * h

fn label(n: Int) -> Str
    if n > 100
        return "big"
    return "small"

say area(3, 4)
say label(area(20, 20))`,
  },
  ar: {
    en: "Arabic text and numbers",
    ar: "نص عربي وأرقام",
    code: `let name = "سارة"
let city = "القاهرة"
say "أهلاً \${name}"
say "من \${city}"
say 3 * 7`,
  },
  ds: {
    en: "Data structures",
    ar: "هياكل البيانات",
    code: `let stack = Stack.new()
stack.push(1)
stack.push(2)
say "peek: \${stack.peek()}"

let q = Queue.new()
q.enqueue("a")
q.enqueue("b")
say "first out: \${q.dequeue()}"

let h = MinHeap.new()
h.push(5)
h.push(1)
say "smallest: \${h.pop()}"

let t = Tree.new()
t.insert(5)
t.insert(3)
t.insert(8)
say "sorted: \${t.in_order()}"

let g = Graph.new()
g.add_edge("a", "b")
g.add_edge("b", "c")
let order = g.bfs("a")
say "from a: \${order}"`,
  },
  interop: {
    en: "Calling another language",
    ar: "نداء لغة تانية",
    code: `extern fn upper(s: String) -> String from "js"
extern fn greet(name: String) -> String from "go"

say upper("sara")
say greet("Sara")`,
  },
  db: {
    en: "Database tables",
    ar: "جداول قاعدة بيانات",
    code: `use apex

let d = apex.open("library-demo")
d.insert("books", {"title": "Orca in Practice", "copies": 2})
d.insert("books", {"title": "Data Structures", "copies": 0})

say d.count("books")
say d.get("books", 1)
say d.where("books", {"copies": 0})
d.update("books", 2, {"copies": 3})
say d.all("books")`,
  },
  library: {
    en: "Library system (project)",
    ar: "نظام مكتبة (مشروع)",
    load: "/assets/data/library.orca",
    code: `say "loading the library project…"`,
  },
  map: {
    en: "Map and Set",
    ar: "خريطة ومجموعة",
    code: `let scores = Map2.new()
scores.set("Sara", 10)
scores.set("Omar", 7)
let top = scores.get("Sara")
say "Sara: \${top}"
say "keys: \${scores.keys()}"

let seen = Set.new()
seen.add(1)
seen.add(1)
seen.add(2)
say "unique: \${seen.len()}"
say "union: \${seen.union(Set.from([3])).to_list()}"`,
  },
};

export function mountPlayground(lang) {
  const root = document.querySelector("[data-playground]");
  if (!root) return;
  const L = (en, ar) => (lang === "ar" ? ar : en);

  root.innerHTML = `
    <div class="pg-proj">
      <div class="pg-proj-row">
        <label class="pg-proj-l" for="pg-proj-sel">${L("Project", "المشروع")}</label>
        <select class="pc" id="pg-proj-sel" data-proj aria-label="${L("Project", "المشروع")}"></select>
        <button class="pc" type="button" data-proj-new>${L("New", "جديد")}</button>
        <button class="pc" type="button" data-proj-rename>${L("Rename", "غيّر الاسم")}</button>
        <button class="pc" type="button" data-proj-del>${L("Delete", "امسح")}</button>
        <span class="pg-io"><button class="pc" type="button" data-proj-save>${L("Save as a file", "احفظه ملف")}</button><label class="pc" tabindex="0">${L("Open a file", "افتح ملف")}<input type="file" data-proj-open accept=".orca,.json,.txt" multiple hidden></label></span>
      </div>
      <p class="pg-linknote" data-linknote></p>
    </div>
    <div class="pg-tabs" data-tabs>
      <button class="pg-tab is-on" type="button" data-tab="0">playground.orca</button>
      <button class="pg-add" type="button" data-add>${L("New file", "ملف جديد")}</button>
      <button class="pg-findbtn" type="button" data-findbtn title="${L("Find (Ctrl+F)", "بحث (Ctrl+F)")}">${L("Find", "بحث")}</button>
      <span class="pg-save" data-saved>${L("saved in this browser", "محفوظ في المتصفح")}</span>
    </div>
    <div class="pg-find" data-findbar hidden>
      <input type="text" data-findinput placeholder="${L("Find in this file", "دوّر في الملف ده")}" dir="auto">
      <span data-findcount class="pg-findcount"></span>
      <button class="pc" type="button" data-findnext>${L("Next", "التالي")}</button>
      <button class="pc" type="button" data-findclose>${L("Close", "إغلاق")}</button>
    </div>
    <div class="pg">
      <div class="pg-ed"><div data-ed></div></div>
      <div class="pg-out">
        <div class="h">${L("Output", "المخرجات")}<span class="st" data-status>${L("ready", "جاهز")}</span>
          <button class="pc pg-fix" type="button" data-fix hidden>${L("Fix it with the assistant", "صلّحلي بالمساعد")}</button>
        </div>
        <div class="body" data-out><span class="m">${L("Press Run to see the output.", "اضغط شغّل عشان تشوف المخرجات.")}</span></div>
      </div>
    </div>
    <div class="pg-bar">
      <select class="pc" data-sample aria-label="${L("Sample", "مثال")}">
        ${Object.entries(SAMPLES).map(([k, v]) => `<option value="${k}">${L(v.en, v.ar)}</option>`).join("")}
      </select>
      <button class="pc pg-steps" data-steps type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h9M4 12h6M4 18h9M17 8l4 4-4 4"/></svg>${L("Line by line", "سطر بسطر")}</button>
      <button class="pc" data-copy-self type="button">${L("Copy code", "انسخ الكود")}</button>
      <button class="pc" data-share type="button">${L("Share a link", "شارك بلينك")}</button>
      <span class="sp">${L("Ctrl + Enter runs", "Ctrl + Enter بيشغّل")}</span>
    </div>
    <section class="film" data-stepsbox hidden></section>`;

  const edHost = root.querySelector("[data-ed]");
  const out = root.querySelector("[data-out]");
  const status = root.querySelector("[data-status]");

  const editor = new Editor(edHost, {
    lang,
    file: "playground.orca",
    value: SAMPLES.hello.code,
    onRun: (r) => {
      const lines = r.out || [];
      out.innerHTML = lines.length
        ? lines.map((l) => `<div>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`).join("")
        : (r.error ? "" : `<span class="m">${L("No output. Add a say line.", "مفيش مخرجات. ضيف سطر say.")}</span>`);
      if (r.error) {
        /* the engine formats the error: line, column, the code line with a
           caret under the place that went wrong, what happened, what to do */
        const text = formatError(r.error, editor.ta.value, { lang, file: "playground.orca" });
        const lines = text.split("\n");
        /* the last two lines are "what happened" and "what to do": they are prose,
           so they wrap instead of scrolling off the panel */
        const tail = lines.length > 2 ? lines.slice(-2) : [];
        const head = lines.length > 2 ? lines.slice(0, -2) : lines;
        const wrap = document.createElement("div");
        wrap.className = "e err-box";
        const code = document.createElement("pre");
        code.className = "err-code";
        code.textContent = head.join("\n");
        wrap.appendChild(code);
        for (const t of tail) {
          const row = document.createElement("div");
          row.className = "err-line";
          row.setAttribute("dir", "auto");
          row.textContent = t.trim();
          wrap.appendChild(row);
        }
        out.appendChild(wrap);
      }
      lastError = r.error || null;
      if (fixBtn) fixBtn.hidden = !r.error;
      status.textContent = r.error ? L("error", "خطأ") : `${lines.length} ${L("lines", "سطر")} · ${r.ms ?? 0}ms`;
    },
  });

  // the playground has its own output panel; the editor's console would print the same run twice
  edHost.querySelector(".ed-console")?.remove();

  /* ---- files: tabs, saved through the one storage adapter ---- */
  const state = store.current();
  if (!state.files.length) state.files = [{ name: "main.orca", code: "" }];
  if (!state.files[state.active]) state.active = 0;
  const tabsBar = root.querySelector("[data-tabs]");
  const savedTag = root.querySelector("[data-saved]");
  const persist = () => { const ok = store.save(state); if (savedTag) savedTag.textContent = ok ? L("saved in this browser", "محفوظ في المتصفح") : L("could not save here", "مش قادر أحفظ هنا"); };
  const current = () => state.files[state.active];
  /* the label above the code follows the file the tab shows */
  const setFileLabel = (name) => { const el = edHost.querySelector(".ed-file"); if (el && name) el.textContent = name; };
  /* the editor opens on the sample; a project that already has code wins */
  if (current().code) editor.setValue(current().code);
  else { current().code = SAMPLES.hello.code; editor.setValue(current().code); persist(); }
  setFileLabel(current().name);
  const stash = () => { if (current()) current().code = editor.ta.value; };
  const paintTabs = () => {
    [...tabsBar.querySelectorAll("[data-tab]")].forEach((b) => b.remove());
    const add = tabsBar.querySelector("[data-add]");
    state.files.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pg-tab" + (i === state.active ? " is-on" : "");
      b.dataset.tab = String(i);
      b.textContent = f.name;
      b.addEventListener("click", () => { stash(); state.active = i; editor.setValue(current().code); setFileLabel(current().name); paintTabs(); persist(); });
      tabsBar.insertBefore(b, add);
    });
  };
  root.querySelector("[data-add]").addEventListener("click", () => {
    stash();
    const name = prompt(L("File name", "اسم الملف"), `file${state.files.length + 1}.orca`);
    if (!name) return;
    const clean = String(name).replace(/[^A-Za-z0-9._-]/g, "-").slice(0, 40) || "file.orca";
    if (state.files.some((f) => f.name === clean)) return;
    state.files.push({ name: clean, code: "" });
    state.active = state.files.length - 1;
    editor.setValue("");
    paintTabs(); persist();
  });
  paintTabs();

  /* ---- projects: several of them, all in this browser ---- */
  const projSel = root.querySelector("[data-proj]");
  const linkNote = root.querySelector("[data-linknote]");
  const paintProjects = () => {
    const list = store.list();
    projSel.innerHTML = list.map((p) => `<option value="${p.id}">${p.name.replace(/[<>&]/g, "")}</option>`).join("");
    projSel.value = state.id;
  };
  const openProject = (p) => {
    if (!p) return;
    state.id = p.id; state.name = p.name; state.files = p.files; state.active = p.active || 0;
    if (!state.files[state.active]) state.active = 0;
    if (!state.files[state.active].code) state.files[state.active].code = SAMPLES.hello.code;
    editor.setValue(state.files[state.active].code);
    setFileLabel(state.files[state.active].name);
    out.innerHTML = `<span class="m">${L("Press Run to see the output.", "اضغط شغّل عشان تشوف المخرجات.")}</span>`;
    status.textContent = L("ready", "جاهز");
    if (fixBtn) fixBtn.hidden = true;
    store.save(state);
    paintProjects(); paintTabs();
  };
  paintProjects();

  /* The one thing a browser-stored project cannot do is follow the person to
     another machine. Say it plainly, and show the way out when it exists. */
  const paintLink = () => {
    linkNote.hidden = false;
    linkNote.textContent = L("Projects stay in this browser. Save one as a file to keep it or to open it on another computer.", "المشاريع محفوظة في المتصفح ده. احفظ المشروع ملف عشان يفضل معاك أو تفتحه على جهاز تاني.");
  };
  paintLink();

  projSel.addEventListener("change", () => {
    stash();
    store.save(state);
    openProject(store.open(projSel.value));
  });
  root.querySelector("[data-proj-new]").addEventListener("click", () => {
    stash(); store.save(state);
    const name = prompt(L("Project name", "اسم المشروع"), L(`Project ${store.list().length + 1}`, `مشروع ${store.list().length + 1}`));
    if (name === null) return;
    const p = store.create(String(name).trim().slice(0, 60) || undefined);
    if (!p) { alert(L("You can keep 20 projects in this browser.", "تقدر تحفظ ٢٠ مشروع في المتصفح ده.")); return; }
    openProject(p);
  });
  root.querySelector("[data-proj-save]").addEventListener("click", () => {
    stash(); store.save(state);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([store.pack(state)], { type: "application/json" }));
    a.download = (state.name.replace(/[\\/:*?"<>|\s]+/g, "-") || "project") + ".orca.json";
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });
  root.querySelector("[data-proj-open]").addEventListener("change", async (e) => {
    const picked = await Promise.all([...e.target.files].slice(0, 30).map(async (f) => ({ name: f.name, text: f.size < 1e6 ? await f.text() : "" })));
    e.target.value = "";
    const got = store.unpack(picked);
    if (!got) { alert(L("That is not an Orca project or an .orca file.", "ده مش مشروع أوركا ولا ملف .orca.")); return; }
    stash(); store.save(state);
    const p = store.create(got.name);
    if (!p) { alert(L("You can keep 20 projects in this browser.", "تقدر تحفظ ٢٠ مشروع في المتصفح ده.")); return; }
    p.files = got.files; p.active = 0; openProject(p);
  });
  const film = mountSteps(root.querySelector("[data-stepsbox]"), { lang, source: () => editor.ta.value });
  root.querySelector("[data-steps]").addEventListener("click", () => film.open());
  root.querySelector("[data-proj-rename]").addEventListener("click", () => {
    const name = prompt(L("Project name", "اسم المشروع"), state.name);
    if (name === null || !String(name).trim()) return;
    state.name = String(name).trim().slice(0, 60);
    store.rename(state.id, state.name);
    paintProjects();
  });
  root.querySelector("[data-proj-del]").addEventListener("click", () => {
    if (store.list().length <= 1) { alert(L("This is your only project.", "ده مشروعك الوحيد.")); return; }
    if (!confirm(L(`Delete "${state.name}"? This cannot be undone.`, `تمسح "${state.name}"؟ مش هينفع ترجع.`))) return;
    store.remove(state.id);
    openProject(store.current());
  });

  /* keep the file in step with the editor, without a write per keystroke */
  let saveTimer = null;
  editor.ta.addEventListener("input", () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { stash(); persist(); }, 700);
  });

  root.querySelector("[data-copy-self]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(editor.ta.value);
      const t = document.getElementById("toast");
      if (t) { t.querySelector("b").textContent = L("Copied", "اتنسخ"); t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 1600); }
    } catch {}
  });

  /* ---- autocomplete: words of the language plus names already in the files ---- */
  const KEYWORDS = ["let", "say", "if", "else", "for", "in", "while", "match", "fn", "return",
    "struct", "trait", "impl", "test", "import", "from", "catch", "panic", "none", "true", "false",
    "List", "Map", "Set", "Stack", "Queue", "MinHeap", "MaxHeap", "Tree", "Graph", "Result", "Task"];
  const acBox = document.createElement("div");
  acBox.className = "pg-ac";
  acBox.hidden = true;
  root.querySelector(".pg-ed").appendChild(acBox);
  let acItems = [];
  let acAt = -1;

  const namesInFiles = () => {
    const set = new Set(KEYWORDS);
    const texts = state.files.map((f, i) => (i === state.active ? editor.ta.value : f.code));
    for (const t of texts) {
      for (const m of String(t || "").matchAll(/\b(let|fn|struct)\s+([A-Za-z_][A-Za-z0-9_]*)/g)) set.add(m[2]);
    }
    return [...set];
  };
  const closeAc = () => { acBox.hidden = true; acItems = []; acAt = -1; };
  const applyAc = (word, pick) => {
    const ta = editor.ta;
    const at = ta.selectionStart;
    ta.setRangeText(pick, at - word.length, at, "end");
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    closeAc();
    ta.focus();
  };
  const paintAc = (items, word) => {
    acItems = items;
    acAt = 0;
    acBox.innerHTML = items.map((t, i) => `<button type="button" class="pg-ac-i${i === 0 ? " is-on" : ""}" data-ac="${i}">${t}</button>`).join("");
    acBox.hidden = !items.length;
    acBox.querySelectorAll("[data-ac]").forEach((b) => {
      b.addEventListener("mousedown", (e) => { e.preventDefault(); applyAc(word, items[Number(b.dataset.ac)]); });
    });
  };
  editor.ta.addEventListener("input", () => {
    const ta = editor.ta;
    const before = ta.value.slice(0, ta.selectionStart);
    const m = /[A-Za-z_][A-Za-z0-9_]*$/.exec(before);
    if (!m || m[0].length < 2) { closeAc(); return; }
    const word = m[0];
    const hits = namesInFiles().filter((n) => n.toLowerCase().startsWith(word.toLowerCase()) && n !== word).slice(0, 6);
    if (!hits.length) { closeAc(); return; }
    paintAc(hits, word);
  });
  editor.ta.addEventListener("keydown", (e) => {
    if (acBox.hidden) return;
    if (e.key === "Escape") { closeAc(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      acAt = (acAt + (e.key === "ArrowDown" ? 1 : -1) + acItems.length) % acItems.length;
      [...acBox.querySelectorAll("[data-ac]")].forEach((b, i) => b.classList.toggle("is-on", i === acAt));
      return;
    }
    if (e.key === "Tab" || e.key === "Enter") {
      e.preventDefault();
      const before = editor.ta.value.slice(0, editor.ta.selectionStart);
      const word = (/[A-Za-z_][A-Za-z0-9_]*$/.exec(before) || [""])[0];
      applyAc(word, acItems[acAt]);
    }
  }, true);
  editor.ta.addEventListener("blur", () => setTimeout(closeAc, 120));

  /* ---- find in this file ---- */
  const findBar = root.querySelector("[data-findbar]");
  const findInput = root.querySelector("[data-findinput]");
  const findCount = root.querySelector("[data-findcount]");
  const openFind = () => { findBar.hidden = false; findInput.focus(); findInput.select(); };
  root.querySelector("[data-findbtn]").addEventListener("click", openFind);
  root.querySelector("[data-findclose]").addEventListener("click", () => { findBar.hidden = true; editor.ta.focus(); });
  const findNext = (back) => {
    const q = findInput.value;
    if (!q) { findCount.textContent = ""; return; }
    const text = editor.ta.value;
    const from = back ? Math.max(0, editor.ta.selectionStart - 1) : editor.ta.selectionEnd;
    let idx = back ? text.lastIndexOf(q, from) : text.indexOf(q, from);
    if (idx < 0) idx = back ? text.lastIndexOf(q) : text.indexOf(q);
    const total = text.split(q).length - 1;
    if (idx < 0) { findCount.textContent = L("not found", "مش موجود"); return; }
    editor.ta.focus();
    editor.ta.setSelectionRange(idx, idx + q.length);
    findCount.textContent = `${total} ${L("matches", "نتيجة")}`;
  };
  root.querySelector("[data-findnext]").addEventListener("click", () => findNext(false));
  findInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); findNext(e.shiftKey); }
    if (e.key === "Escape") { findBar.hidden = true; editor.ta.focus(); }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); openFind(); }
  });

  /* ---- fix it: hand the error and the code to the same assistant ---- */
  const fixBtn = root.querySelector("[data-fix]");
  let lastError = null;
  const askAssistant = async () => {
    if (!lastError) return;
    fixBtn.disabled = true;
    const before = fixBtn.textContent;
    fixBtn.textContent = L("Asking…", "بيسأل…");
    const errText = formatError(lastError, editor.ta.value, { lang, file: current() ? current().name : "playground.orca" });
    const question = L(
      "This program failed. Explain the mistake in one or two sentences and give me the corrected code.",
      "البرنامج ده وقف بخطأ. اشرح الغلط في سطر أو اتنين وادّيني الكود المصحّح."
    );
    try {
      const r = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: question, lang, code: editor.ta.value, context: errText }),
      });
      const j = await r.json().catch(() => null);
      const box = document.createElement("div");
      box.className = "pg-ai";
      box.setAttribute("dir", "auto");
      box.textContent = (j && j.reply) || L("The assistant did not answer. Try again.", "المساعد مردّش. جرّب تاني.");
      out.appendChild(box);
    } catch {
      const box = document.createElement("div");
      box.className = "pg-ai";
      box.textContent = L("Network problem.", "مشكلة في الشبكة.");
      out.appendChild(box);
    } finally {
      fixBtn.disabled = false;
      fixBtn.textContent = before;
    }
  };
  fixBtn.addEventListener("click", askAssistant);

  /* ---- share: a snapshot of the code behind a link anyone can open ---- */
  root.querySelector("[data-share]")?.addEventListener("click", async () => {
    stash();
    const btn = root.querySelector("[data-share]");
    const before = btn.textContent;
    btn.disabled = true;
    btn.textContent = L("Making the link…", "بنجهّز اللينك…");
    try {
      const r = await fetch("/api/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: current() ? current().name.replace(/\.orca$/, "") : "project", files: state.files }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) {
        const why = j && j.error === "too_big"
          ? L("That project is too big to share (64 KB).", "المشروع أكبر من حد المشاركة (٦٤ كيلوبايت).")
          : L("Could not make the link. Try again.", "مش قادر أجهّز اللينك. جرّب تاني.");
        say(out, why, true);
        return;
      }
      try { localStorage.setItem("orca.share.keys", JSON.stringify({ ...(JSON.parse(localStorage.getItem("orca.share.keys") || "{}")), [j.id]: j.key })); } catch {}
      const url = location.origin + j.path;
      const box = document.createElement("div");
      box.className = "pg-ai";
      box.setAttribute("dir", "ltr");
      box.textContent = url;
      out.appendChild(box);
      try { await navigator.clipboard.writeText(url); } catch {}
      status.textContent = L("link copied", "اللينك اتنسخ");
    } catch {
      say(out, L("Network problem.", "مشكلة في الشبكة."), true);
    } finally {
      btn.disabled = false;
      btn.textContent = before;
    }
  });

  /* a sample may load its code from a file, and ?sample=name picks one */
  const loadSample = async (name) => {
    const sample = SAMPLES[name];
    if (!sample) return;
    let code = sample.code;
    if (sample.load) {
      try {
        const res = await fetch(sample.load, { cache: "no-store" });
        if (res.ok) code = await res.text();
      } catch { /* keep the placeholder */ }
    }
    editor.setValue(code);
    editor.run();
  };

  const asked = new URLSearchParams(location.search).get("project");
  if (asked && asked !== state.id && store.list().some((p) => p.id === asked)) openProject(store.open(asked));
  const wanted = new URLSearchParams(location.search).get("sample");
  let sent = null;
  if (new URLSearchParams(location.search).get("open")) try { sent = sessionStorage.getItem("orca.open"); sessionStorage.removeItem("orca.open"); } catch { sent = null; }
  if (sent) {
    setTimeout(() => { editor.setValue(sent); editor.run(); }, 60);
  } else if (wanted && SAMPLES[wanted]) {
    const sel = root.querySelector("[data-sample]");
    if (sel) sel.value = wanted;
    setTimeout(() => loadSample(wanted), 60);
  } else {
    setTimeout(() => editor.run(), 300);
  }

  root.querySelector("[data-sample]").addEventListener("change", (e) => loadSample(e.target.value));
}
