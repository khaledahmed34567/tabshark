/* "Line by line": the program as a film you can stop. The engine runs it once in the sandbox and hands back what every
   name held before each line; this panel only turns the pages. */
import { runner } from "/assets/js/editor.js";
import { highlight } from "/assets/js/hl.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function mountSteps(host, { lang, source, onClose }) {
  const L = (en, ar) => (lang === "ar" ? ar : en);
  let film = null, at = 0, timer = null, code = "";
  const icon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  host.innerHTML = `<div class="st-head"><h2>${L("Line by line", "سطر بسطر")}</h2><p class="st-say" data-say aria-live="polite"></p><button class="pc" type="button" data-close>${L("Close", "اقفل")}</button></div>
    <div class="st-ctl" dir="ltr">
      <button type="button" data-go="first" aria-label="${L("To the start", "للأول")}">${icon('<path d="M18 6l-7 6 7 6zM7 6v12"/>')}</button>
      <button type="button" data-go="back" aria-label="${L("One line back", "سطر لورا")}">${icon('<path d="M15 6l-7 6 7 6"/>')}</button>
      <button type="button" data-go="play" class="st-play" aria-label="${L("Play", "شغّل")}"></button>
      <button type="button" data-go="next" aria-label="${L("One line on", "سطر لقدام")}">${icon('<path d="M9 6l7 6-7 6"/>')}</button>
      <button type="button" data-go="last" aria-label="${L("To the end", "للآخر")}">${icon('<path d="M6 6l7 6-7 6zM17 6v12"/>')}</button>
      <input type="range" min="0" value="0" data-at aria-label="${L("Step", "الخطوة")}"><output data-n></output>
    </div>
    <div class="st-body"><ol class="st-code" dir="ltr" data-code></ol>
      <div class="st-side"><h3>${L("What the names hold", "الأسماء شايلة إيه")}</h3><div class="st-names" dir="ltr" data-names></div><h3>${L("Printed so far", "اتطبع لحد دلوقتي")}</h3><pre class="st-out" dir="ltr" data-printed></pre></div></div>`;
  const $ = (s) => host.querySelector(s), range = $("[data-at]"), play = $("[data-go=play]");
  const PLAY = icon('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'), PAUSE = icon('<path d="M8 5v14M16 5v14"/>');
  const stop = () => { clearInterval(timer); timer = null; play.innerHTML = PLAY; play.setAttribute("aria-label", L("Play", "شغّل")); };

  function paint() {
    if (!film || !film.steps.length) return;
    const s = film.steps[at], was = new Map((film.steps[at - 1] || { vars: [] }).vars.map((v) => [v[0], v[1]]));
    host.querySelectorAll(".st-code li.on").forEach((x) => x.classList.remove("on", "bad"));
    const li = s.line && $(`.st-code li:nth-child(${s.line})`);
    if (li) { li.classList.add("on"); if (s.error) li.classList.add("bad"); const box = $("[data-code]"); if (li.offsetTop < box.scrollTop + 30 || li.offsetTop > box.scrollTop + box.clientHeight - 60) box.scrollTop = li.offsetTop - box.clientHeight / 2; }
    $("[data-names]").innerHTML = s.vars.length ? s.vars.map(([k, v, t]) => `<div class="${was.get(k) === v ? "" : "new"}"><b>${esc(k)}</b><span dir="auto">${esc(v)}</span><i>${esc(t)}</i></div>`).join("") : `<p dir="auto">${L("Nothing yet.", "لسه مفيش.")}</p>`;
    $("[data-printed]").textContent = film.out.slice(0, s.out).join("\n");
    $("[data-printed]").scrollTop = 1e6;
    $("[data-n]").textContent = `${at + 1} / ${film.steps.length}`;
    range.value = String(at);
    const inside = s.in ? L(` inside ${s.in}`, ` جوه ${s.in}`) : "";
    $("[data-say]").textContent = s.error ? L("It stopped here: ", "وقف هنا: ") + film.error.message : s.line ? L(`About to run line ${s.line}${inside}.`, `هيشغّل سطر ${s.line}${inside}.`) : film.cut && at === film.steps.length - 1 ? "" : L("The end.", "النهاية.");
    if (film.cut && at === film.steps.length - 1) $("[data-say]").textContent = L(`Showing the first ${film.steps.length} steps. The program goes on.`, `دي أول ${film.steps.length} خطوة. البرنامج لسه مكمّل.`);
  }
  const go = (n) => { at = Math.max(0, Math.min((film ? film.steps.length : 1) - 1, n)); paint(); };

  async function load() {
    stop(); code = source(); film = null; at = 0;
    $("[data-code]").innerHTML = code.split("\n").map((l) => `<li><code>${highlight(l) || " "}</code></li>`).join("");
    $("[data-say]").textContent = L("Running it once…", "بيشتغل مرة…"); $("[data-names]").innerHTML = ""; $("[data-printed]").textContent = ""; $("[data-n]").textContent = "";
    const r = await runner.run(code, 6000, "steps");
    if (!r.steps || !r.steps.length) { const n = r.error && r.error.line; if (n) $(`.st-code li:nth-child(${n})`)?.classList.add("on", "bad"); $("[data-say]").textContent = r.error ? L("Fix this first: ", "صلّح ده الأول: ") + r.error.message : L("There is no line to run.", "مفيش سطر يشتغل."); return; }
    film = r; range.max = String(film.steps.length - 1); paint();
  }
  host.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (e.target.closest("[data-close]")) { stop(); host.hidden = true; onClose && onClose(); return; }
    if (!b || !film) return;
    const w = b.dataset.go;
    if (w === "play") {
      if (timer) return stop();
      if (at >= film.steps.length - 1) go(0);
      play.innerHTML = PAUSE; play.setAttribute("aria-label", L("Pause", "وقّف"));
      timer = setInterval(() => { if (at >= film.steps.length - 1) return stop(); go(at + 1); }, 750);
      return;
    }
    stop(); go({ first: 0, back: at - 1, next: at + 1, last: film.steps.length - 1 }[w]);
  });
  range.addEventListener("input", () => { stop(); go(Number(range.value)); });
  host.addEventListener("keydown", (e) => { if (e.target === range) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stop(); go(at + (e.key === "ArrowRight" ? 1 : -1)); } });
  stop();
  return { open() { host.hidden = false; load(); host.scrollIntoView({ block: "start", behavior: "smooth" }); play.focus({ preventScroll: true }); }, close() { stop(); host.hidden = true; } };
}
