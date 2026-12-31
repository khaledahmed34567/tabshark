/* The level exam. The page asks the worker whether this account may start and
   how long the 72-hour window has left; the worker, not this file, decides. */

import { run } from "/assets/js/orca-lang.js";
import { buildPaper as buildPaperLib, scorePaper, norm } from "/assets/js/exam-lib.js";
import { freshToken, readSession } from "/assets/js/auth.js";

const root = document.querySelector("[data-exam]");
if (root) {
  const lang = root.dataset.lang || "en";
  const L = (en, ar) => (lang === "ar" ? ar : en);
  const data = JSON.parse(document.querySelector("[data-exam-data]").textContent || "{}");
  const levelNo = Number(root.dataset.no || data.no || 1);
  const gate = root.querySelector("[data-exam-gate]");
  const gateNote = root.querySelector("[data-exam-gate-note]");
  const startBtn = root.querySelector("[data-exam-start]");
  const runBox = root.querySelector("[data-exam-run]");
  const body = root.querySelector("[data-exam-body]");
  const noEl = root.querySelector("[data-exam-no]");
  const scoreEl = root.querySelector("[data-exam-score]");
  const outEl = root.querySelector("[data-exam-out]");
  const resultBox = root.querySelector("[data-exam-result]");
  const checkBtn = root.querySelector("[data-exam-check]");
  const skipBtn = root.querySelector("[data-exam-skip]");

  const n = (v) => (lang === "ar" ? String(v).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(v));
  const hours = (ms) => {
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return lang === "ar" ? `${n(h)} ساعة و${n(m)} دقيقة` : `${h}h ${m}m`;
  };

  const buildPaper = (seed) => buildPaperLib(data, seed);

  let paper = [], at = 0, correct = 0, answered = [];

  const paintHead = () => {
    noEl.textContent = L(`Question ${at + 1} of ${paper.length}`, `سؤال ${n(at + 1)} من ${n(paper.length)}`);
    scoreEl.textContent = L(`Correct: ${correct}`, `صح: ${n(correct)}`);
  };

  function paintQuestion() {
    const q = paper[at];
    outEl.textContent = "";
    checkBtn.textContent = at === paper.length - 1 ? L("Finish", "خلّص") : L("Check and continue", "تحقّق وكمّل");
    if (q.kind === "mcq") {
      body.innerHTML = `<p class="exam-task">${L("What does this program print?", "البرنامج ده هيطبع إيه؟")}</p>
        <pre class="exam-want">${q.code.replace(/</g, "&lt;")}</pre>
        <div class="exam-opts">${q.options.map((o, i) => `<label class="exam-opt"><input type="radio" name="opt" value="${i}"><span><bdi dir="ltr" style="white-space:pre-wrap">${o.replace(/</g, "&lt;")}</bdi></span></label>`).join("")}</div>`;
    } else {
      body.innerHTML = `<p class="exam-task">${L("Write a program that prints exactly this, line by line:", "اكتب برنامج بيطبع بالظبط ده، سطر سطر:")}</p>
        <pre class="exam-want">${q.expect.replace(/</g, "&lt;")}</pre>
        <textarea class="exam-code" data-code spellcheck="false" dir="ltr" rows="8"></textarea>`;
      const ta = body.querySelector("[data-code]");
      ta.focus();
      ta.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); check(); } });
    }
    paintHead();
  }

  function check() {
    const q = paper[at];
    let ok = false;
    if (q.kind === "mcq") {
      const sel = body.querySelector('input[name="opt"]:checked');
      if (!sel) { outEl.textContent = L("Pick one first.", "اختار واحدة الأول."); return; }
      ok = Number(sel.value) === q.answer;
      const right = q.options[q.answer];
      outEl.innerHTML = ok
        ? `<div class="exam-good">${L("Correct.", "صح.")}</div>`
        : `<div class="exam-bad">${L("Not this one. The engine prints:", "مش دي. المحرك بيطبع:")}</div><pre>${right.replace(/</g, "&lt;")}</pre>`;
    } else {
      const src = body.querySelector("[data-code]").value;
      if (!src.trim()) { outEl.textContent = L("Write something first.", "اكتب حاجة الأول."); return; }
      let r;
      try { r = run(src, { lang }); } catch (e) { r = { error: String((e && e.message) || e) }; }
      if (r && r.error) { outEl.innerHTML = `<div class="exam-bad">${L("The program stopped with an error:", "البرنامج وقف بخطأ:")}</div><pre>${String(r.error).replace(/</g, "&lt;")}</pre>`; return; }
      const got = (r.out || []).join("\n");
      ok = norm(got) === norm(q.expect);
      outEl.innerHTML = ok
        ? `<div class="exam-good">${L("Correct. The output matches.", "صح. المخرج مطابق.")}</div><pre>${got.replace(/</g, "&lt;")}</pre>`
        : `<div class="exam-bad">${L("Not yet. What the engine printed:", "لسه. اللي المحرك طبعه:")}</div><pre>${(got.replace(/</g, "&lt;") || L("(nothing)", "(ولا حاجة)"))}</pre>`;
    }
    if (answered[at] === undefined) { answered[at] = ok; if (ok) correct++; }
    paintHead();
    if (at === paper.length - 1) return finish();
    at++; paintQuestion();
  }

  async function finish() {
    runBox.hidden = true;
    if (!paper.length) return;   /* nothing was asked: never render a 0 of 0 result */
    const total = paper.length;
    const score = scorePaper(answered);
    resultBox.hidden = false;
    resultBox.innerHTML = `<p class="exam-note">${L("Sending the result…", "بنسجّل النتيجة…")}</p>`;
    let res = null;
    try {
      const token = await freshToken();
      const r = await fetch("/api/exam?level=" + levelNo, { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ level: levelNo, score, total }) });
      res = await r.json().catch(() => null);
    } catch { res = null; }
    const pass = res && res.ok ? res.scored : score / total >= (data.pass || 0.75);
    resultBox.innerHTML = `<h2 style="margin:0 0 8px">${pass ? L("Passed", "نجحت") : L("Not this time", "مش المرة دي")}</h2>
      <p style="margin:0 0 8px">${L(`${score} of ${total} correct.`, `${n(score)} من ${n(total)} صح.`)}</p>
      <p class="fine" style="margin:0 0 12px">${pass
        ? L("The badge for this level is yours, and the next level is open.", "شارة المستوى ده بقت لك، والمستوى اللي بعده مفتوح.")
        : L("You can try again after the 72-hour window.", "تقدر تجرب تاني بعد نافذة الـ٧٢ ساعة.")}</p>
      ${res && res.cert ? `<p class="fine" style="margin:0 0 8px">${L("Your certificate:", "شهادتك:")} <bdi dir="ltr"><b>${res.cert}</b></bdi> · <a href="/${lang}/verify/${encodeURIComponent(res.cert)}">${L("check it", "تحقّق منها")}</a></p>` : ""}
      ${res && res.nextAt && res.nextAt[levelNo] ? `<p class="fine">${L("Next attempt in", "المحاولة الجاية بعد")} ${hours(res.nextAt[levelNo])}</p>` : ""}
      <a class="btn ghost" href="/${lang}/exams/">${L("Back to the exams", "رجوع للامتحانات")}</a>`;
    /* the track is finished but the account carries no name: ask for it here,
       once, and put it on the account and on the certificate */
    if (res && res.needName) {
      const box = document.createElement("div");
      box.style.cssText = "margin:14px 0 0;padding:14px;border:2px solid var(--ink);border-radius:12px;background:#fff";
      box.innerHTML = `<p class="fine" style="margin:0 0 8px">${L("Your certificate needs the name printed on it.", "الشهادة محتاجة الاسم اللي هيتطبع عليها.")}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <input name="certName" type="text" maxlength="80" autocomplete="name" placeholder="${L("Your full name", "اسمك الكامل")}" style="flex:1 1 200px;min-width:170px;padding:10px 12px;border:2px solid var(--ink);border-radius:10px;font:inherit">
          <button class="btn" type="button" data-cert-go>${L("Put my name on it", "اكتب اسمي عليها")}</button>
        </div>
        <p class="fine" data-cert-err hidden style="margin:8px 0 0;color:#b42318"></p>`;
      resultBox.appendChild(box);
      const input = box.querySelector("input"), err = box.querySelector("[data-cert-err]"), go = box.querySelector("[data-cert-go]");
      const bad = () => { go.disabled = false; go.textContent = L("Put my name on it", "اكتب اسمي عليها"); err.textContent = L("Couldn't save it. Try again.", "مقدرتش أحفظه. جرّب تاني."); err.hidden = false; };
      go.addEventListener("click", async () => {
        const name = (input.value || "").trim().replace(/\s+/g, " ");
        if (name.length < 2) { err.textContent = L("Write your name first.", "اكتب اسمك الأول."); err.hidden = false; return; }
        go.disabled = true; go.textContent = L("Saving…", "بنسجّل…");
        try {
          const token = await freshToken();
          const r = await fetch("/api/cert", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify({ name }) });
          const j = await r.json().catch(() => null);
          if (j && j.cert) {
            box.innerHTML = `<p class="fine" style="margin:0">${L("Your certificate:", "شهادتك:")} <bdi dir="ltr"><b>${j.cert}</b></bdi> · <a href="/${lang}/verify/${encodeURIComponent(j.cert)}">${L("check it", "تحقّق منها")}</a></p>`;
          } else bad();
        } catch (e) { bad(); }
      });
    }
  }

  async function gateCheck() {
    gate.hidden = false;
    runBox.hidden = true;
    resultBox.hidden = true;
    if (!readSession()) {
      gateNote.innerHTML = L("Sign in first: the exam is tied to your account.", "سجّل الدخول الأول: الامتحان مربوط بحسابك.");
      startBtn.hidden = true;
      return;
    }
    gateNote.textContent = L("Checking your account…", "بنتحقق من حسابك…");
    let st = null;
    try {
      const token = await freshToken();
      const r = await fetch("/api/exam?level=" + levelNo, { headers: { authorization: "Bearer " + token } });
      st = await r.json().catch(() => null);
    } catch { st = null; }
    if (!st || !st.ok) {
      gateNote.textContent = L("Could not reach the exam service. Try again.", "مش قادر أوصل لخدمة الامتحانات. جرّب تاني.");
      startBtn.hidden = true;
      return;
    }
    if (!st.unlockAt[levelNo]) {
      gateNote.innerHTML = L(
        `This level opens when you pass level ${levelNo - 1}.`,
        `المستوى ده بيفتح لما تنجح في المستوى ${n(levelNo - 1)}.`);
      startBtn.hidden = true;
      return;
    }
    const wait = st.nextAt[levelNo] || 0;
    if (wait > 0) {
      gateNote.innerHTML = L(`You already tried this level. Next attempt in ${hours(wait)}.`, `جرّبت المستوى ده. المحاولة الجاية بعد ${hours(wait)}.`);
      startBtn.hidden = true;
      return;
    }
    gateNote.textContent = L(`${data.mcq} multiple choice and ${data.codeCount} programs. ${Math.round((data.pass || 0.75) * 100)}% passes.`, `${n(data.mcq)} سؤال اختيار و${n(data.codeCount)} برامج. النجاح ${n(Math.round((data.pass || 0.75) * 100))}٪.`);
    startBtn.hidden = false;
    startBtn.onclick = () => {
      /* the attempt number seeds the paper: a new window means a new paper */
      const seed = Math.floor(Date.now() / 1000) + levelNo * 7919;
      paper = buildPaper(seed);
      at = 0; correct = 0; answered = [];
      gate.hidden = true;
      runBox.hidden = false;
      paintQuestion();
    };
  }

  checkBtn.addEventListener("click", check);
  skipBtn.addEventListener("click", () => { if (at < paper.length - 1) { at++; paintQuestion(); } else finish(); });
  gateCheck();
}
