/* The shell of every Orca page: theme, language, the copy lock, copy buttons,
   the hero demo, and the account gate. */

import { mountLessons } from "/assets/js/player.js?v=64afae72";
import { mountPlayground } from "/assets/js/playground.js?v=64afae72";
import { highlight } from "/assets/js/hl.js?v=64afae72";

/* The site is light only: no theme switch, no stored preference. */
if (document.documentElement.dataset.theme) delete document.documentElement.dataset.theme;

/* ---------------- language memory ---------------- */
document.querySelector("[data-lang]")?.addEventListener("click", () => {
  const href = document.querySelector("[data-lang]").getAttribute("href") || "";
  localStorage.setItem("orca.lang", href.startsWith("/ar") ? "ar" : "en");
});

/* ---------------- toast ---------------- */
let toastTimer;
function toast(msg) {
  const host = document.getElementById("toast");
  if (!host) return;
  host.querySelector("b").textContent = msg;
  host.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => host.classList.remove("on"), 1600);
}
const L = (en, ar) => (document.documentElement.lang === "ar" ? ar : en);

/* ---------------- copy buttons ---------------- */
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-copy]");
  if (!btn) return;
  const sel = btn.getAttribute("data-copy");
  const node = sel === "self" ? btn : document.querySelector(sel);
  const text = (node?.textContent || "").trim();
  try {
    await navigator.clipboard.writeText(text);
    toast(L("Copied", "اتنسخ"));
  } catch {
    const r = document.createRange();
    r.selectNodeContents(node);
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(r);
    toast(L("Press Ctrl+C", "اضغط Ctrl+C"));
  }
});

/* ---------------- the copy lock ----------------
   Selection, right-click, drag and the copy shortcuts are off for page text.
   Fields, the editor and anything marked .allow-select keep working. Nothing
   here touches the HTML, so crawlers and screen readers read the page normally. */
function isFree(el) {
  return !!el && !!el.closest("input,textarea,select,[contenteditable],.allow-select,.ed,.ex");
}
document.addEventListener("contextmenu", (e) => { if (!isFree(e.target)) e.preventDefault(); });
document.addEventListener("dragstart", (e) => { if (!isFree(e.target)) e.preventDefault(); });
document.addEventListener("copy", (e) => { if (!isFree(e.target)) e.preventDefault(); });
document.addEventListener("cut", (e) => { if (!isFree(e.target)) e.preventDefault(); });
document.addEventListener("selectstart", (e) => { if (!isFree(e.target)) e.preventDefault(); });
document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return;
  if (isFree(e.target)) return;
  if (k === "c" || k === "x" || k === "a" || k === "s" || k === "u" || k === "p") e.preventDefault();
});

/* ---------------- the hero demo: the program types itself ---------------- */
const HERO = `let who = "world"
say "hello, \${who}"
say 2 + 3 * 4`;
const HERO_OUT = ["hello, world", "14"];

function heroDemo() {
  const code = document.getElementById("hero-code");
  const out = document.getElementById("hero-out");
  if (!code || !out) return;
  let i = 0;
  let stopped = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const paint = (n) => { code.innerHTML = highlight(HERO.slice(0, n)) + '<span class="caret"></span>'; };

  const finish = () => {
    code.innerHTML = highlight(HERO);
    out.innerHTML = "";
    HERO_OUT.forEach((line, k) => {
      setTimeout(() => {
        const d = document.createElement("div");
        d.textContent = line;
        out.appendChild(d);
      }, k * 260);
    });
    if (location.search.includes("shot")) return;
    setTimeout(() => { if (!stopped) { stopped = true; setTimeout(restart, 4200); } }, HERO_OUT.length * 260 + 1200);
  };

  const step = () => {
    if (stopped) return;
    i++;
    paint(i);
    if (i >= HERO.length) return finish();
    const ch = HERO[i - 1];
    setTimeout(step, ch === "\n" ? 150 : 22 + Math.random() * 26);
  };

  const restart = () => {
    stopped = false;
    i = 0;
    out.innerHTML = "";
    paint(0);
    setTimeout(step, 700);
  };

  if (reduced || location.search.includes("shot")) return finish();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { step(); io.disconnect(); } });
  }, { threshold: 0.3 });
  io.observe(code);
}

/* ---------------- the account gate ----------------
   A visitor signs in with a TabShark account. The session is read from the
   shared cookie if the TabShark account service sets one on .tabshark.cv, from
   the handoff token in the URL, or from this origin's own storage. Until a
   session is found, gated pages show the sign-in panel over the content. */
export const Session = {
  key: "orca.session",
  get() {
    /* the account session first: that is what signing in on this site writes */
    try {
      const raw = localStorage.getItem("orca.session");
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.idToken) return s;
      }
    } catch {}
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.id && (!s.exp || s.exp * 1000 > Date.now())) return s;
      }
    } catch {}
    const m = document.cookie.match(/(?:^|;\s*)ts_sso=([^;]+)/);
    if (m) {
      try { const s = JSON.parse(decodeURIComponent(m[1])); if (s && s.id) return s; } catch {}
    }
    return null;
  },
  set(s) { try { localStorage.setItem(this.key, JSON.stringify(s)); } catch {} },
  clear() { try { localStorage.removeItem(this.key); } catch {} },
};

/* the header chip: sign in when signed out, your account when signed in */
function chipHref() {
  const s = Session.get();
  const lg = document.documentElement.lang === "ar" ? "ar" : "en";
  document.querySelectorAll("[data-account-chip]").forEach((c) => {
    if (c.tagName !== "A") return;
    c.setAttribute("href", s ? `/${lg}/account/` : `/${lg}/auth/`);
    c.dataset.chipHref = "1";
    const label = c.querySelector("span");
    if (label) {
      if (!s) label.textContent = c.dataset.label || label.textContent;
      else {
        const who = String(s.name || s.email || "").split("@")[0].split(" ")[0].slice(0, 14);
        if (who) label.textContent = who;
      }
    }
  });
}

function gate() {
  const hosts = document.querySelectorAll("[data-gate]");
  if (!hosts.length) return;
  const s = Session.get();
  const lang = document.documentElement.lang === "ar" ? "ar" : "en";
  const what = (h) => h.dataset.gate === "book"
    ? (lang === "ar" ? "الكتاب" : "the book")
    : (lang === "ar" ? "الدروس" : "the lessons");
  for (const host of hosts) {
    const existing = host.previousElementSibling && host.previousElementSibling.classList.contains("gate");
    if (s) {
      host.hidden = false;
      if (existing) host.previousElementSibling.remove();
      continue;
    }
    host.hidden = true;
    if (existing) continue;
    const card = document.createElement("div");
    card.className = "gate";
    card.innerHTML = `<div class="gate-card">
      <span class="gate-tag">${lang === "ar" ? "محتاج حساب" : "Account needed"}</span>
      <h2>${lang === "ar" ? `عشان تفتح ${what(host)}، سجّل دخولك` : `Sign in to open ${what(host)}`}</h2>
      <p>${lang === "ar"
        ? "الحساب مجاني، وبيحفظ تقدمك في الدروس وكتبك. الدخول بيتم هنا على نفس الصفحة."
        : "The account is free and keeps your lesson progress and your books. You sign in right here on this site."}</p>
      <a class="btn" href="/${lang}/auth/">${lang === "ar" ? "سجّل دخول أو اعمل حساب" : "Sign in or create an account"}</a>
    </div>`;
    host.parentNode.insertBefore(card, host.nextSibling);
  }
  /* a download link anywhere still asks for the account */
  for (const a of document.querySelectorAll('a[href*="/book/download/"]')) {
    if (a.dataset.gated === "1") continue;
    a.dataset.gated = "1";
    a.addEventListener("click", (e) => {
      if (Session.get()) return;
      e.preventDefault();
      location.href = `/${lang}/auth/`;
    });
  }
}

/* ---------------- font check (QA): /en/?fontcheck=1 ---------------- */
if (location.search.includes("fontcheck")) {
  document.fonts.ready.then(() => {
    const h1 = document.querySelector("h1");
    const body = document.querySelector(".lead") || document.body;
    const fam = (el) => getComputedStyle(el).fontFamily;
    document.title = JSON.stringify({
      h1: fam(h1), body: fam(body),
      w: h1 ? getComputedStyle(h1).fontWeight : null,
      azer700: document.fonts.check("700 40px Azer"),
      azer400: document.fonts.check("400 40px Azer"),
      rb700: document.fonts.check("700 16px RB"),
      khalaya: document.fonts.check("400 40px Khalaya"),
    });
  });
}

/* ---------------- boot ---------------- */
/* One broken widget must never stop the others: each boots on its own. */
for (const start of [heroDemo, chipHref, gate,
  () => mountLessons(document.documentElement.lang),
  () => mountPlayground(document.documentElement.lang)]) {
  try { start(); } catch (e) { console.error("orca boot:", e); }
}

/* beta bar: dismissible, remembered on this device */
try {
  const bar = document.querySelector("[data-beta]");
  if (bar) {
    if (localStorage.getItem("orca.beta.hide") === "1") bar.hidden = true;
    const x = bar.querySelector("[data-beta-close]");
    if (x) x.addEventListener("click", () => { bar.hidden = true; try { localStorage.setItem("orca.beta.hide", "1"); } catch (e) {} });
  }
} catch (e) {}

/* ---- header search: one box, every page -------------------------------- */
(() => {
  const form = document.querySelector("form[data-search][data-lang]");
  if (!form) return;
  const lang = form.dataset.lang;
  const input = form.querySelector("input");
  const box = form.querySelector("[data-hs-res]");
  let index = null;
  let loading = null;

  const load = () => {
    if (index) return Promise.resolve(index);
    loading = loading || fetch(`/assets/data/search.${lang}.json`).then((r) => r.json()).then((d) => (index = d));
    return loading;
  };
  const norm = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي");
  const render = (items) => {
    if (!items.length) {
      box.hidden = false;
      box.innerHTML = `<p class="hs-empty">${lang === "ar" ? "مفيش نتيجة" : "Nothing found"}</p>`;
      return;
    }
    box.hidden = false;
    box.innerHTML = items.map((it) => `<a href="${it.href}"><span class="hs-no">${it.no}</span><b>${it.t}</b>${it.c ? `<span class="hs-c">${it.c}</span>` : ""}</a>`).join("");
  };
  const search = () => {
    const q = norm(input.value.trim());
    if (!q) { box.hidden = true; return; }
    const all = [...(index.chapters || []).map((c) => ({ ...c, href: c.href })), ...(index.lessons || [])];
    const hits = all.filter((it) => norm(it.t).includes(q) || norm(it.c).includes(q)).slice(0, 8);
    render(hits);
  };
  input.addEventListener("focus", () => { load().then(search); });
  input.addEventListener("input", () => { load().then(search); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const first = box.querySelector("a");
    if (first) location.href = first.href;
    else location.href = form.action + "?q=" + encodeURIComponent(input.value.trim());
  });
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { box.hidden = true; input.blur(); } });
  document.addEventListener("click", (e) => { if (!form.contains(e.target)) box.hidden = true; });
})();

/* a long menu on a narrow screen opens at the page the reader is on */
document.querySelectorAll(".top .nav, .subnav .wrap").forEach((n) => { const a = n.querySelector('[aria-current="page"]'); if (a && n.scrollWidth > n.clientWidth) a.scrollIntoView({ block: "nearest", inline: "center" }); });
