/* The Orca assistant: a panel on every lesson and exercise, a full page on
   /assistant/. Everything goes through /api/assistant on this site's worker;
   the model key never reaches the browser. */
const API = "/api/assistant";
const isAR = () => document.documentElement.lang === "ar";
const L = (en, ar) => (isAR() ? ar : en);

const SUGGEST = [
  ["اشرحلي الدرس ده", "Explain this lesson"],
  ["اكتب مثال تاني", "Write another example"],
  ["إيه الفرق بين let و const؟", "What is the difference between let and const?"],
  ["صحّح الكود ده", "Fix this code"],
];

let picked = null; // {title, text} chosen from an exercise row

function contextNow() {
  /* Cheap by design: the lesson title, the step the learner is standing on, and
     the list of step names. Capped at 1200 characters so one question stays
     small on the model's bill. */
  const cut = (t, n) => String(t || "").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim().slice(0, n);
  const host = document.querySelector("[data-lesson-embed]");
  const h = document.querySelector("h2");
  const title = h ? cut(h.innerText, 90) : cut(document.title, 90);
  if (host) {
    const stepTitle = cut((document.querySelector("[data-step-title]") || {}).innerText, 80);
    const say = cut((document.querySelector("[data-say]") || {}).innerText, 500);
    const code = cut((host.querySelector("textarea") || {}).value, 400);
    const names = [...host.querySelectorAll("[data-step-title]")].map((x) => cut(x.innerText, 40)).filter(Boolean);
    const parts = [`Lesson: ${title}`];
    if (stepTitle) parts.push(`Step: ${stepTitle}`);
    if (say) parts.push(say);
    if (code) parts.push(`Code in the editor:\n${code}`);
    if (names.length > 1) parts.push(`Steps: ${names.slice(0, 12).join(" | ")}`);
    return { title, text: cut(parts.join("\n"), 1200) };
  }
  const row = document.querySelector(".exrow.is-picked");
  if (row) return { title: L("Exercise", "تمرين"), text: cut(row.innerText, 1200) };
  const main = document.querySelector("main") || document.body;
  return { title, text: cut(main.innerText, 1200) };
}

function clock(ms) {
  const d = new Date(ms);
  return d.toLocaleTimeString(isAR() ? "ar-EG" : "en-GB", { hour: "2-digit", minute: "2-digit" });
}


/* Latin runs inside Arabic text flip when the paragraph is RTL. Wrap each run
   in an isolated LTR element so code reads left to right, and the Arabic around
   it keeps its own direction. */
const LATIN = /([A-Za-z][A-Za-z0-9_$]*(?:[ .,:;=+\-*/<>()\[\]{}"'!?@#%&|^~`]*[A-Za-z0-9_$)"'\]}])*)/g;
function bidiText(text) {
  const frag = document.createDocumentFragment();
  let last = 0, m;
  LATIN.lastIndex = 0;
  while ((m = LATIN.exec(text))) {
    if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
    const run = m[0];
    if (/[A-Za-z]/.test(run)) {
      const b = document.createElement("bdi");
      b.setAttribute("dir", "ltr");
      b.textContent = run;
      frag.appendChild(b);
    } else {
      frag.appendChild(document.createTextNode(run));
    }
    last = m.index + run.length;
  }
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  return frag;
}


/* Site paths in an answer become real links, so "the book is at /ar/book/"
   is one tap away. */
const PATH_RE = /(\/(?:ar|en)\/[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?)/gi;
function linked(text) {
  const frag = document.createDocumentFragment();
  let last = 0, m;
  PATH_RE.lastIndex = 0;
  while ((m = PATH_RE.exec(text))) {
    if (m.index > last) frag.appendChild(bidiText(text.slice(last, m.index)));
    const a = document.createElement("a");
    a.href = m[0];
    a.textContent = m[0];
    a.setAttribute("dir", "ltr");
    frag.appendChild(a);
    last = m.index + m[0].length;
  }
  if (last < text.length) frag.appendChild(bidiText(text.slice(last)));
  return frag;
}

function render(text) {
  const body = document.createElement("div");
  body.className = "asst-body";
  String(text).split(/```[a-zA-Z]*\n?/).forEach((part, i) => {
    if (i % 2 === 1) {
      const pre = document.createElement("pre");
      pre.className = "asst-code";
      pre.textContent = part.replace(/\s+$/, "");
      body.appendChild(pre);
    } else if (part.trim()) {
      const p = document.createElement("p");
      p.appendChild(linked(part.trim()));
      body.appendChild(p);
    }
  });
  return body;
}

function panel(root) {
  const log = root.querySelector("[data-asst-log]");
  const form = root.querySelector("[data-asst-form]");
  const note = root.querySelector("[data-asst-note]");
  const ta = form.querySelector("textarea");
  let busy = false;

  const sugg = document.createElement("div");
  sugg.className = "asst-sugg";
  SUGGEST.forEach(([ar, en]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "asst-chip";
    b.appendChild(bidiText(isAR() ? ar : en));
    b.addEventListener("click", () => {
      ta.value = isAR() ? ar : en;
      form.requestSubmit();
    });
    sugg.appendChild(b);
  });
  const hint = log.querySelector("[data-asst-hint]");
  if (hint) hint.after(sugg);

  function add(who, node) {
    const row = document.createElement("div");
    row.className = "asst-msg " + who;
    row.appendChild(node);
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  /* The user never sees a number: a thin bar shows how much is left, and only
     when it is gone does the renewal time appear. */
  function meter(left, reset) {
    const bar = root.querySelector("[data-asst-meter] i");
    const wrap = root.querySelector("[data-asst-meter]");
    if (!bar || !wrap) return;
    const pct = Math.max(0, Math.min(1, (Number(left) || 0) / 20));
    bar.style.width = (pct * 100).toFixed(1) + "%";
    bar.style.background = pct > 0.5 ? "#1F9D55" : pct > 0.2 ? "#F59E0B" : "#DC2626";
    wrap.setAttribute("aria-hidden", "true");
    if (pct <= 0) {
      note.textContent = L(`It comes back at ${clock(reset)}`, `هيرجع لك ${clock(reset)}`);
    } else {
      note.textContent = "";
    }
  }
  const counter = meter;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const message = ta.value.trim();
    if (!message || busy) return;
    busy = true;
    ta.value = "";
    add("me", render(message));
    const dots = document.createElement("div");
    dots.className = "asst-body asst-dots";
    dots.innerHTML = "<i></i><i></i><i></i>";
    const pending = add("bot pending", dots);
    const ctx = contextNow();
    try {
      const r = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lang: isAR() ? "ar" : "en",
          message,
          lesson: root.dataset.lessonTitle || ctx.title,
          context: ctx.text,
        }),
      });
      const data = await r.json().catch(() => ({}));
      pending.remove();
      if (r.ok && data.reply) {
        add("bot", render(data.reply));
        counter(data.left, data.reset);
      } else if (data.error === "limit") {
        add("bot", render(L(
          `That is all for now. The assistant comes back at ${clock(data.reset)}. The lessons and the book stay open.`,
          `ده كل اللي عندي دلوقتي. المساعد هيرجع لك ${clock(data.reset)}. الدروس والكتاب مفتوحين عادي.`
        )));
        counter(0, data.reset);
      } else if (data.error === "busy") {
        add("bot", render(L("The assistant is at its limit for the whole site today. Try again tomorrow.",
          "المساعد وصل حده اليومي للموقع كله. جرّب بكره.")));
      } else {
        add("bot", render(L("The assistant is not answering right now. Try again in a bit.",
          "المساعد مش بيرد دلوقتي. جرّب تاني بعد شوية.")));
      }
    } catch {
      pending.remove();
      add("bot", render(L("No connection. Check your network and try again.", "مفيش اتصال. اتأكد من الشبكة وجرّب تاني.")));
    }
    busy = false;
    ta.focus();
  });

  /* show the counter before the first question, so it is never a blank line */
  fetch(API, { method: "GET" })
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => { if (d && typeof d.left === "number") counter(d.left, d.reset); })
    .catch(() => {});

  ta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); }
  });
  return { openWith(title, text) { picked = { title, text }; ta.focus(); } };
}

function shell(cls, inner) {
  const box = document.createElement("div");
  box.className = "asst " + cls;
  box.dataset.assistant = "1";
  box.innerHTML = inner;
  return box;
}

function floating() {
  const btn = document.createElement("button");
  btn.className = "asst-fab";
  btn.type = "button";
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = L("Ask about this page", "اسأل عن الصفحة دي");

  const box = shell("asst-float", `
    <div class="asst-head">
      <strong>${L("Orca assistant", "مساعد أوركا")}</strong>
      <button type="button" class="asst-x" aria-label="${L("Close", "إغلاق")}">×</button>
    </div>
    <div class="asst-log" data-asst-log>
      <div class="asst-hint" data-asst-hint>${L("Ask about anything on this page.", "اسأل عن أي حاجة في الصفحة دي.")}</div>
    </div>
    <form class="asst-form" data-asst-form>
      <textarea name="message" rows="2" placeholder="${L("Your question", "سؤالك")}"></textarea>
      <button class="btn sm" type="submit">${L("Ask", "اسأل")}</button>
    </form>
    <div class="asst-meter" data-asst-meter><i style="width:100%;background:#1F9D55"></i></div>
    <p class="fine asst-note" data-asst-note></p>`);
  box.hidden = true;
  document.body.appendChild(btn);
  document.body.appendChild(box);
  const api = panel(box);
  const open = (state) => {
    box.hidden = !state;
    btn.setAttribute("aria-expanded", String(state));
    if (state) box.querySelector("textarea").focus();
  };
  btn.addEventListener("click", () => open(box.hidden));
  box.querySelector(".asst-x").addEventListener("click", () => open(false));

  /* per-exercise buttons on the exercises page */
  document.querySelectorAll(".exrow").forEach((row) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "asst-ex";
    b.textContent = L("Ask", "اسأل");
    b.addEventListener("click", (e) => {
      e.preventDefault();
      document.querySelectorAll(".exrow.is-picked").forEach((r) => r.classList.remove("is-picked"));
      row.classList.add("is-picked");
      picked = { title: L("Exercise", "تمرين"), text: (row.innerText || "").slice(0, 6000) };
      open(true);
    });
    row.appendChild(b);
  });
  return { open };
}

const root = document.querySelector("[data-assistant]");
if (root && root.dataset.page) panel(root);
if (!document.querySelector(".asst-fab") && (document.querySelector("[data-lesson-embed]") || document.querySelector(".exrow"))) floating();
