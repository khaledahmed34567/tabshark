/* The lesson player: a video player that is also a code editor.
   The code types itself, the output appears, and at any moment the visitor can
   take the keyboard, change the code and run it for real. */

import { Editor, runner } from "/assets/js/editor.js?v=ac07e683";
import { formatError } from "/assets/js/orca-lang.js";
import { record as progressRecord } from "/assets/js/progress.js?v=ac07e683";

/* Learners type Arabic digits, NBSP, bidi marks and curly quotes; the expected
   output is plain ASCII. Compare what a person sees, not the exact code points. */
const BIDI = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\u061c]/g;
const SPACES = /[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000\t]/g;
const AR_DIGITS = /[\u0660-\u0669]/g;
const FA_DIGITS = /[\u06f0-\u06f9]/g;
const QUOTES = /[\u2018\u2019\u201a\u201b\u201c\u201d\u201e\u00ab\u00bb\u2032\u2033]/g;
export function norm(s) {
  return String(s == null ? "" : s)
    .replace(BIDI, "")
    .replace(SPACES, " ")
    .replace(AR_DIGITS, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(FA_DIGITS, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(QUOTES, '"')
    .split("\n")
    .map((l) => l.replace(/ +/g, " ").trim())
    .join("\n")
    .replace(/\n+$/, "")
    .trim()
    .toLowerCase();
}

const LS = "orca.lesson.";

/* The label under the player says where the progress is kept. */
function readSessionForLabel() {
  try {
    const s = JSON.parse(localStorage.getItem("orca.session") || "null");
    return !!(s && s.idToken);
  } catch { return false; }
}

export class Player {
  constructor(root, lesson, lang) {
    this.root = root;
    this.lesson = lesson;
    this.lang = lang;
    this.i = 0;
    this.playing = false;
    this.answered = new Set();
    this.build();
    // ?step=N wins over the saved position: the book reader links straight to a step.
    const q = Number(new URLSearchParams(location.search).get("step"));
    const saved = Number.isFinite(q) && q >= 1 ? q - 1 : Number(localStorage.getItem(LS + lesson.id) || 0);
    this.go(Math.min(saved, lesson.steps.length - 1), false);
  }

  t(o) { return o && typeof o === "object" ? (this.lang === "ar" ? o.ar : o.en) : o; }
  codeOf(step) { return typeof step.code === "string" ? step.code : (step.code && (step.code[this.lang] || step.code.en)) || ""; }
  L(en, ar) { return this.lang === "ar" ? ar : en; }

  build() {
    const s = this.lesson.steps;
    this.root.innerHTML = `
      <div class="lesson">
        <div class="lesson-head">
          <span class="badge">${this.lesson.no}</span>
          <span class="t">${this.t(this.lesson.title)}</span>
          <span class="c"><b data-cur>1</b> / <span data-total>${s.length}</span></span>
        </div>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${s.length}" aria-valuenow="1"><i></i></div>
        <div class="lesson-body">
          <div class="lesson-stage">
            <h3 data-step-title></h3>
            <p class="say" data-say></p>
            <div data-ex></div>
          </div>
          <div class="lesson-code"><div data-ed></div></div>
        </div>
        <div class="lesson-controls">
          <button class="pc" data-prev type="button" aria-label="${this.L("Previous step", "الخطوة السابقة")}">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 5l-9 7 9 7zM5 5h2v14H5z"/></svg></button>
          <button class="pc primary" data-play type="button" aria-label="${this.L("Play", "تشغيل")}">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
            <span data-play-label>${this.L("Play", "تشغيل")}</span></button>
          <button class="pc" data-next type="button" aria-label="${this.L("Next step", "الخطوة اللي بعدها")}">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5l9 7-9 7zM17 5h2v14h-2z"/></svg></button>
          <button class="pc" data-restart type="button" aria-label="${this.L("Restart", "من الأول")}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>
          <span class="sp" data-save></span>
        </div>
        <div class="done-panel" data-done hidden>
          <div class="dp-t"><b>${this.L("Lesson done.", "خلصت الدرس.")}</b>
            <span>${this.L("Your progress is saved on this device.", "تقدمك محفوظ على الجهاز ده.")}</span></div>
          <div class="dp-a">
            ${this.root.dataset.next
              ? `<a class="btn sm" href="/${this.lang}/learn/${this.root.dataset.next}/">${this.L("Next lesson", "الدرس الجاي")}: ${this.root.dataset.nextTitle} →</a>`
              : `<a class="btn sm" href="/${this.lang}/learn/">${this.L("All lessons", "كل الدروس")} →</a>`}
            <a class="btn ghost sm" href="/${this.lang}/learn/">${this.L("Lesson list", "قائمة الدروس")}</a>
          </div>
        </div>
      </div>`;

    this.edRoot = this.root.querySelector("[data-ed]");
    this.editor = new Editor(this.edRoot, {
      lang: this.lang,
      file: this.lesson.file || "main.orca",
      onEdit: () => { this.stop(); },
    });

    this.root.querySelector("[data-prev]").addEventListener("click", () => this.go(this.i - 1));
    this.root.querySelector("[data-next]").addEventListener("click", () => this.go(this.i + 1));
    this.root.querySelector("[data-restart]").addEventListener("click", () => { this.answered.clear(); this.go(0, true); });
    this.root.querySelector("[data-play]").addEventListener("click", () => (this.playing ? this.stop() : this.play()));
  }

  go(i, autoplay = false) {
    clearTimeout(this.advanceTimer);
    const s = this.lesson.steps;
    this.i = Math.max(0, Math.min(Number.isFinite(i) ? i : 0, s.length - 1));
    const step = s[this.i];
    localStorage.setItem(LS + this.lesson.id, String(this.i));
    progressRecord(this.lesson.id, this.i, this.i === s.length - 1);

    this.root.querySelector("[data-cur]").textContent = String(this.i + 1);
    this.root.querySelector(".prog").setAttribute("aria-valuenow", String(this.i + 1));
    this.root.querySelector(".prog i").style.width = `${((this.i + 1) / s.length) * 100}%`;
    this.root.querySelector("[data-step-title]").textContent = this.t(step.title);
    this.root.querySelector("[data-say]").innerHTML = this.t(step.say);
    this.root.querySelector("[data-prev]").disabled = this.i === 0;
    this.root.querySelector("[data-next]").disabled = this.i === s.length - 1;
    const synced = !!readSessionForLabel();
    this.root.querySelector("[data-save]").textContent = synced
      ? this.L("progress saved to your account", "التقدم محفوظ على حسابك")
      : this.L("progress saved on this device", "التقدم محفوظ على الجهاز ده");

    const last = this.i === s.length - 1;
    const panel = this.root.querySelector("[data-done]");
    if (panel) panel.hidden = !last;
    if (last) {
      try { localStorage.setItem("orca.done." + this.lesson.id, "1"); } catch (e) {}
      progressRecord(this.lesson.id, this.i, true);
    }

    const sayEl = this.root.querySelector("[data-say]");
    if (sayEl && step.kind === "exercise") sayEl.innerHTML = "";

    /* A code step with nothing to read would leave an empty white column. Show
       what the code should print when the source has it; otherwise give the
       editor the whole width. */
    const stage = this.root.querySelector(".lesson-stage");
    const body = this.root.querySelector(".lesson-body");
    let prose = (sayEl ? sayEl.innerHTML : "").trim();
    if (!prose && step.kind === "code" && (step.expect || step.expected)) {
      const e = step.expect !== undefined ? step.expect : step.expected;
      const exp = Array.isArray(e) ? e.join("\n")
        : (typeof e === "string" ? e : (e && (e[this.lang] || e.en)) || "");
      if (String(exp).trim()) {
        const esc = String(exp).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
        sayEl.innerHTML = `<p class="fine" style="margin:0 0 6px">${this.L("What this prints", "اللي بيطبعه ده")}</p><pre class="exp-out" dir="ltr">${esc}</pre>`;
        prose = "x";
      }
    }
    /* Steps the engine cannot run yet: show the code and its output, and take
       the Run button away instead of letting it fail in front of a learner. */
    if (step.noRun && sayEl) {
      const note = document.createElement("p");
      note.className = "fine no-run-note";
      note.textContent = this.L(
        "This step is shown, not run: the engine does not cover it yet. Read the code with the output above.",
        "الخطوة دي للعرض مش للتشغيل: المحرك لسه مش بيغطيها. اقرا الكود مع المخرج اللي فوق."
      );
      sayEl.appendChild(note);
      prose = "x";
      const runBtn = this.root.querySelector(".ed-run");
      if (runBtn) runBtn.style.display = "none";
    } else {
      const runBtn = this.root.querySelector(".ed-run");
      if (runBtn) runBtn.style.display = "";
    }
    if (stage) stage.hidden = !prose;
    if (body) body.classList.toggle("no-stage", !prose);
    this.renderExercise(step);
    this.editor.writeOut({ out: [], error: null });

    if (step.noRun) {
      this.playing = false;
      this.syncPlayButton();
      this.editor.stopTyping();
      this.editor.setValue(this.codeOf(step) || (this.lang === "ar" ? "# اكتب الكود هنا، وبعدين دوس «شغّل الكود»" : "# Write your code here, then press \u201cRun my code\u201d"));
      this.editor.writeOut({ out: [], error: null });
      if (step.kind === "exercise") this.editor.focus?.();
      if (autoplay) {
        this.advanceTimer = setTimeout(() => {
          if (this.i < s.length - 1) this.go(this.i + 1, false);
        }, 3000);
      }
      return;
    }
    if (autoplay || this.playing) {
      this.playing = true;
      this.syncPlayButton();
      this.typeStep(step);
    } else {
      this.playing = false;
      this.syncPlayButton();
      this.editor.stopTyping();
      this.editor.setValue(step.code);
    }
  }

  typeStep(step) {
    this.editor.typeOut(step.code, async () => {
      const r = await this.editor.run();
      this.afterRun(step, r);
    });
  }

  afterRun(step, r) {
    if (!this.playing) return;
    const ex = step.ex;
    const ready = !ex || this.answered.has(this.i);
    if (ready) {
      this.advanceTimer = setTimeout(() => {
        if (!this.playing) return;
        if (this.i < this.lesson.steps.length - 1) this.go(this.i + 1, true);
        else this.stop();
      }, 2600);
    }
  }

  play() {
    this.playing = true;
    this.syncPlayButton();
    const step = this.lesson.steps[this.i];
    if (this.editor.ta.value.trim() !== step.code.trim()) this.typeStep(step);
    else this.editor.run().then((r) => this.afterRun(step, r));
  }

  stop() {
    this.playing = false;
    clearTimeout(this.advanceTimer);
    this.editor.stopTyping();
    this.syncPlayButton();
  }

  syncPlayButton() {
    const btn = this.root.querySelector("[data-play]");
    const label = btn.querySelector("[data-play-label]");
    btn.querySelector("svg").innerHTML = this.playing
      ? '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'
      : '<path d="M8 5v14l11-7z"/>';
    label.textContent = this.playing ? this.L("Pause", "إيقاف") : this.L("Play", "تشغيل");
  }

  renderExercise(step) {
    const host = this.root.querySelector("[data-ex]");
    if (!step.ex) { host.innerHTML = ""; return; }
    const ex = step.ex;
    if (ex.kind === "code" || ex.kind === "any") return this.renderCodeExercise(step, host, ex);
    const n = this.lesson.steps.indexOf(step) + 1;
    host.innerHTML = `<div class="ex">
      <div class="ex-head">
        <span class="ex-tag">${this.L("Exercise", "تمرين")} ${n}</span>
        <span class="ex-hint">${this.L("Pick one answer, then confirm.", "اختار إجابة واحدة وبعدين أكّد.")}</span>
      </div>
      <p class="q">${this.t(ex.q)}</p>
      <div class="opts" role="radiogroup">${ex.opts
        .map((o, k) => `<button class="opt" type="button" role="radio" aria-checked="false" data-k="${k}">
          <span class="box" aria-hidden="true"></span>
          <span class="txt">${this.t(o)}</span></button>`)
        .join("")}</div>
      <div class="ex-foot">
        <button class="pc primary" type="button" data-check disabled>${this.L("Confirm", "أكّد الإجابة")}</button>
        <span class="fb" role="status"></span>
      </div>
    </div>`;
    const fb = host.querySelector(".fb");
    const check = host.querySelector("[data-check]");
    let picked = null;

    host.querySelectorAll(".opt").forEach((b) => {
      b.addEventListener("click", () => {
        host.querySelectorAll(".opt").forEach((x) => { x.classList.remove("on"); x.setAttribute("aria-checked", "false"); });
        b.classList.add("on");
        b.setAttribute("aria-checked", "true");
        picked = Number(b.dataset.k);
        check.disabled = false;
      });
    });

    check.addEventListener("click", () => {
      if (picked === null) return;
      const ok = picked === ex.a;
      host.querySelectorAll(".opt").forEach((x) => {
        x.classList.remove("ok", "no");
        if (Number(x.dataset.k) === ex.a) x.classList.add("ok");
        else if (Number(x.dataset.k) === picked) x.classList.add("no");
      });
      fb.className = "fb " + (ok ? "ok" : "no");
      fb.textContent = ok ? this.L("Right.", "صح.") : this.L("Not yet.", "مش صح.");
      if (ex.why) fb.textContent += " " + this.t(ex.why);
      if (ok) {
        this.answered.add(this.i);
        if (this.playing) { clearTimeout(this.advanceTimer); this.afterRun(step, { ok: true, out: [] }); }
      }
    });
  }

  renderCodeExercise(step, host, ex) {
    const n = this.lesson.steps.indexOf(step) + 1;
    const wantRaw = typeof ex.want === "object" && ex.want ? (ex.want[this.lang] || ex.want.en || "") : (ex.want || "");
    const want = String(wantRaw).split("\n").filter((l) => l.length).join("\n");
    const task = step.say[this.lang] || step.say[this.lang === "ar" ? "en" : "ar"] || "";
    const mode = ex.kind || "code";
    const lineCount = Number(ex.lineCount || (ex.check && /lines:\s*(\d+)/.exec(String(ex.check)) || [])[1] || 0);
    const solText = typeof ex.solution === "object" && ex.solution ? (ex.solution[this.lang] || ex.solution.en || "") : (ex.solution || "");
    const thin = !want && !solText && task.trim().length < 12;
    if (thin) {
      host.innerHTML = `<div class="ex ex-code ex-thin">
        <div class="ex-head"><span class="ex-tag">${this.L("Exercise", "تمرين")} ${n}</span></div>
        <p class="q">${this.L("This step is still being written: it has no task or expected output yet.", "الخطوة دي لسه بتتكتب: مفيهاش المطلوب ولا المخرج المتوقع.")}</p>
        <p class="fine">${this.L("Skip it and continue — the rest of the lesson works.", "عدّيها وكمّل — باقي الدرس شغال.")}</p>
      </div>`;
      return;
    }
    const starter = this.lang === "ar" ? "# اكتب الكود هنا، وبعدين دوس «شغّل الكود»" : "# Write your code here, then press \u201cRun my code\u201d";
    host.innerHTML = `<div class="ex ex-code">
      <div class="ex-head">
        <span class="ex-tag">${this.L("Exercise", "تمرين")} ${n}</span>
        <span class="ex-hint">${this.L("Read the task, write it in the editor, run it, then confirm.", "اقرا المطلوب، اكتبه في المحرر، شغّله، وبعدين أكّد.")}</span>
      </div>
      <p class="q">${task || this.L("Write a program that does what this step describes.", "اكتب برنامج بيعمل اللي الخطوة بتقوله.")}</p>
      ${want ? `<div class="want"><span>${this.L("Output it should print", "المخرج المطلوب")}</span><pre>${want.replace(/</g, "&lt;")}</pre></div>` : ""}
      ${mode === "any" && lineCount ? `<div class="want"><span>${this.L("What it should print", "المطلوب في المخرج")}</span><pre>${this.L(
        `${lineCount} line${lineCount === 1 ? "" : "s"} of output — the content is yours, we only count the lines.`,
        `${lineCount} ${lineCount === 1 ? "سطر" : "سطور"} في المخرج — المحتوى بتاعك، إحنا بنعدّ السطور بس.`
      )}</pre></div>` : ""}
      <div class="ex-foot">
        ${mode === "written" ? "" : `<button class="pc primary" type="button" data-run>${this.L("Run my code", "شغّل الكود")}</button>`}
        <button class="pc ghost" type="button" data-hint>${this.L("Show a hint", "ورّيني تلميح")}</button>
        <button class="pc" type="button" data-sol>${this.L("Show the solution", "ورّيني الحل")}</button>
        ${mode === "code" || mode === "any" ? `<button class="pc" type="button" data-check disabled>${this.L("Confirm", "أكّد")}</button>` : ""}
        <span class="fb" role="status"></span>
      </div>
      <div class="hintbox" data-hintbox hidden></div>
      <div class="solbox" data-solbox hidden></div>
    </div>`;
    const fb = host.querySelector(".fb");
    const check = host.querySelector("[data-check]");
    const hint = host.querySelector("[data-hint]");
    const hintBox = host.querySelector("[data-hintbox]");
    if (!this.editor.ta.value.trim()) {
      this.editor.setValue(starter);
    }
    hint.addEventListener("click", () => {
      hintBox.hidden = false;
      hintBox.innerHTML = `<p><b>${this.L("How to do it", "تعملها إزاي")}</b> ${this.L(
        "Write the code in the editor on the left. Start from the line that is already there.",
        "اكتب الكود في المحرر اللي على الشمال. ابدأ من السطر الموجود أصلاً."
      )}</p>${want ? `<p><b>${this.L("Expected output", "المخرج المتوقع")}</b></p><pre>${want.replace(/</g, "&lt;")}</pre>` : ""}
      <p class="fine">${this.L("You can run it as many times as you like.", "تقدر تشغّله كتير زي ما تحب.")}</p>`;
      hint.disabled = true;
    });
    const solBox = host.querySelector("[data-solbox]");
    const solBtn = host.querySelector("[data-sol]");
    const revealSolution = () => {
      if (!solBox || !solText) { if (solBtn) solBtn.disabled = true; return; }
      solBox.hidden = false;
      const sol = String(solText);
      solBox.innerHTML = `<p class="sol-h"><b>${this.L("Solution", "الحل")}</b></p>
        <pre class="sol-code">${sol.replace(/</g, "&lt;")}</pre>
        ${ex.explain && (ex.explain[this.lang] || ex.explain.en) ? `<p class="sol-x">${ex.explain[this.lang] || ex.explain.en}</p>` : ""}`;
      if (solBtn) solBtn.disabled = true;
    };
    if (solBtn) solBtn.addEventListener("click", revealSolution);
    const runBtn = host.querySelector("[data-run]");
    if (runBtn) runBtn.addEventListener("click", async () => {
      const r = await this.editor.run();
      fb.className = "fb";
      fb.textContent = "";
      const old = host.querySelector(".cmp");
      if (old) old.remove();
      if (r.error) {
        fb.classList.add("no");
        fb.textContent = formatError(r.error, (this.editor && this.editor.ta && this.editor.ta.value) || "", { lang: this.lang, file: "lesson.orca" });
        return;
      }
      if (mode === "any" && lineCount) {
        if (r.error) {
          fb.classList.remove("ok"); fb.classList.add("no");
          fb.textContent = this.L("The program stopped with an error above. Fix it and run again.", "البرنامج وقف بخطأ فوق. صلّحه وشغّله تاني.");
          return;
        }
        const printed = (r.out || []).join("\n").replace(/\n+$/, "");
        const gotLines = printed.trim() ? printed.split("\n").length : 0;
        if (gotLines === lineCount) {
          fb.classList.remove("no"); fb.classList.add("ok");
          fb.textContent = this.L(`Right — ${gotLines} line${gotLines === 1 ? "" : "s"} of output. Press Confirm.`, `مظبوط — ${gotLines} ${gotLines === 1 ? "سطر" : "سطور"} في المخرج. دوس أكّد.`);
          check.disabled = false;
        } else {
          fb.classList.remove("ok"); fb.classList.add("no");
          fb.textContent = this.L(
            `Your program printed ${gotLines} line${gotLines === 1 ? "" : "s"}, and this exercise asks for ${lineCount}.`,
            `برنامجك طبع ${gotLines} ${gotLines === 1 ? "سطر" : "سطور"}، والتمرين بيطلب ${lineCount}.`
          );
        }
        return;
      }
      if (!want) {
        fb.classList.add("ok");
        fb.textContent = this.L("It ran. Compare it with the task above.", "اشتغل. قارنه بالمطلوب فوق.");
        check.disabled = false;
        return;
      }
      const got = (r.out || []).join("\n");
      const ok = norm(got) === norm(want);
      if (ok) {
        fb.classList.add("ok");
        fb.textContent = this.L("Exactly right — press Confirm.", "مظبوط بالظبط — دوس أكّد.");
        check.disabled = false;
        return;
      }
      const wl = want.trim().split("\n"), gl = got.trim() ? got.trim().split("\n") : [];
      const rows = Math.max(wl.length, gl.length);
      const cmp = document.createElement("div");
      cmp.className = "cmp";
      cmp.innerHTML = `<div class="cmp-head">${this.L("What you printed", "اللي طلع عندك")} → ${this.L("what it should print", "المطلوب")}</div>
        ${Array.from({ length: rows }, (_, k) => {
          const a = gl[k] ?? "", b = wl[k] ?? "";
          const same = norm(a) === norm(b);
          return `<div class="cmp-row ${same ? "same" : "diff"}"><code>${a.replace(/</g, "&lt;") || "—"}</code><span>${same ? "✓" : "✗"}</span><code>${b.replace(/</g, "&lt;") || "—"}</code></div>`;
        }).join("")}
        <p class="cmp-why">${this.L(
          "Compare it line by line. The line marked ✗ is the first thing to fix.",
          "قارن سطر بسطر. السطر اللي عليه ✗ هو أول حاجة تصلحها."
        )}</p>`;
      host.appendChild(cmp);
      fb.classList.add("no");
      fb.textContent = this.L("Not the same output yet — the difference is below.", "المخرج لسه مختلف — الفرق تحت.");
      hintBox.hidden = false;
      revealSolution();
    });
    if (check) check.addEventListener("click", () => {
      this.answered.add(this.i);
      fb.className = "fb ok";
      fb.textContent = this.L("Exercise done.", "التمرين خلص.");
      check.disabled = true;
    });
  }
}

export async function mountLessons(lang) {
  const host = document.querySelector("[data-lesson-embed]");
  if (!host) return;
  const id = host.dataset.lessonEmbed;
  const data = window.ORCA_LESSONS && window.ORCA_LESSONS[id];
  if (!data) return;
  try {
    host._player = new Player(host, data, lang);
  } catch (e) {
    console.error("orca player:", e);
    /* a lesson must never open without a player: fall back to the plain one */
    host.innerHTML = `<div class="lesson"><div class="lesson-head"><span class="badge">${data.no || ""}</span>
      <span class="t">${(data.title && (data.title[lang] || data.title.en)) || ""}</span></div>
      <div class="lesson-body" style="padding:18px"><p>${lang === "ar" ? "المشغّل التفاعلي مش متاح دلوقتي — تقدر تقرا الدرس وتنزّل الكتاب." : "The interactive player is unavailable right now — you can still read the lesson and download the book."}</p>
      <p><a class="btn sm" href="/${lang}/book/">${lang === "ar" ? "الكتاب" : "The book"}</a></p></div></div>`;
  }
}
