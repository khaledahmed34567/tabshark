/* The daily problem, the project filter, the comparison switch, the error search and "open in the editor". */
import { Editor, runner } from "/assets/js/editor.js";
import { formatError } from "/assets/js/orca-lang.js";

const lang = document.documentElement.lang === "ar" ? "ar" : "en", L = (en, ar) => (lang === "ar" ? ar : en);
const n = (v) => (lang === "ar" ? String(v).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(v));
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

if (window.OrcaHL) document.querySelectorAll("pre[data-hl]").forEach((p) => { const b = p.parentNode.querySelector(".win-bar b"); if (!b || !/^(Python|JavaScript|Java)$/.test(b.textContent)) p.innerHTML = window.OrcaHL.highlight(p.textContent); });

/* a program goes to the editor through this tab only */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-open-play]"); if (!b) return;
  try { sessionStorage.setItem("orca.open", b.dataset.openPlay); } catch { /* the editor opens on its sample */ }
  location.href = `/${lang}/playground/?open=1`;
});
document.querySelector("[data-print]")?.addEventListener("click", () => print());

const press = (list, on) => list.forEach((x) => x.setAttribute("aria-pressed", String(x === on)));
const lv = [...document.querySelectorAll("[data-lv]")];
lv.forEach((b) => b.addEventListener("click", () => { press(lv, b); document.querySelectorAll(".pr").forEach((p) => { p.hidden = !!b.dataset.lv && p.dataset.level !== b.dataset.lv; }); }));
const cmp = [...document.querySelectorAll("[data-cmp]")];
cmp.forEach((b) => b.addEventListener("click", () => { press(cmp, b); document.querySelectorAll("[data-lang-code]").forEach((p) => { p.hidden = p.dataset.langCode !== b.dataset.cmp; }); }));
const es = document.querySelector("[data-err-search]");
es?.addEventListener("input", () => { const q = es.value.trim().toLowerCase(); document.querySelectorAll(".err").forEach((x) => { x.hidden = !!q && !x.textContent.toLowerCase().includes(q); }); });

const root = document.querySelector("[data-daily]");
if (root) {
  const all = JSON.parse(document.querySelector("[data-daily-data]").textContent), KEY = "orca.daily";
  const day = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), today = day();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window */ } };
  const streak = () => { const days = new Set(read().days || []); let d = days.has(today) ? today : today - 1, k = 0; while (days.has(d)) { k++; d--; } return k; };
  const level = [["Easy", "سهل"], ["Medium", "متوسط"], ["Hard", "صعب"]];
  const open = (at) => {
    const d = all[at], isToday = at === today % all.length, tries = {};
    root.innerHTML = `<div class="dl-head"><div><span class="lv lv${d.level}">${L(...level[d.level - 1])}</span><h2>${d.t}</h2><p>${d.d}</p></div><div class="dl-streak"><b>${n(streak())}</b><span>${L("days in a row", "يوم ورا بعض")}</span></div></div>
      <div class="dl-ed" data-ed></div>
      <div class="dl-act"><button type="button" class="btn" data-check>${L("Check it", "جرّبها")}</button><button type="button" class="btn ghost" data-sol>${L("Show a solution", "وريني حل")}</button></div>
      <table class="dl-cases"><thead><tr><th>${L("Call", "النداء")}</th><th>${L("Should be", "المفروض")}</th><th>${L("Yours", "بتاعك")}</th></tr></thead><tbody>${d.want.map(([c, w]) => `<tr><td><code dir="ltr">${esc(c)}</code></td><td><code dir="ltr">${esc(w) || '""'}</code></td><td data-got>–</td></tr>`).join("")}</tbody></table><p class="dl-say" role="status" data-say></p>`;
    const ed = new Editor(root.querySelector("[data-ed]"), { lang, value: `${d.head}\n    ` }), say = root.querySelector("[data-say]"), btn = root.querySelector("[data-check]");
    btn.addEventListener("click", async () => {
      btn.disabled = true; say.textContent = L("Running…", "بيشتغل…"); let good = 0, err = "";
      const code = ed.getValue ? ed.getValue() : ed.value;
      for (let k = 0; k < d.want.length; k++) {
        const r = await runner.run(`${code}\nsay ${d.want[k][0]}`), got = (r.out || []).join("\n"), cell = root.querySelectorAll("[data-got]")[k], ok = !r.error && got === d.want[k][1];
        if (r.error && !err) err = r.timedOut ? L("It did not finish in time. Is there a loop that never ends?", "ماخلصش في الوقت. فيه لوب مبيقفش؟") : formatError(r.error, code, { lang });
        cell.innerHTML = `<code dir="ltr">${r.error ? "!" : esc(got) || '""'}</code>`; cell.className = ok ? "ok" : "no"; good += ok;
      }
      btn.disabled = false;
      if (good < d.want.length) { say.innerHTML = err ? `<span class="dl-err" dir="auto">${esc(err)}</span>` : L(`${good} of ${d.want.length} are right.`, `${n(good)} من ${n(d.want.length)} صح.`); return; }
      if (isToday) { const s = read(); s.days = [...new Set([...(s.days || []), today])].slice(-400); save(s); root.querySelector(".dl-streak b").textContent = n(streak()); }
      const s = read(); s.done = [...new Set([...(s.done || []), d.id])]; save(s); marks();
      say.innerHTML = `<b>${L("Solved.", "اتحلت.")}</b> ${isToday ? L("Come back tomorrow for the next one.", "تعالى بكرة للي بعدها.") : L("The day counts only with the problem of the day.", "اليوم بيتحسب بمسألة اليوم بس.")}`;
    });
    root.querySelector("[data-sol]").addEventListener("click", () => { ed.setValue(`${d.head}\n${d.sol.split("\n").map((x) => "    " + x).join("\n")}`); });
  };
  const marks = () => { const done = new Set(read().done || []); document.querySelectorAll(".dl-one").forEach((b) => b.classList.toggle("done", done.has(all[b.dataset.n].id))); };
  document.querySelectorAll(".dl-one").forEach((b) => b.addEventListener("click", () => { open(+b.dataset.n); root.scrollIntoView({ behavior: "smooth", block: "start" }); }));
  open(today % all.length); marks();
}
