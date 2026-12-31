/* The Orca editor: line numbers, TabShark fonts, syntax highlighting, and a
   sandboxed runner with a hard time limit. Used by the lesson player and the
   playground, so both behave exactly the same. */

const WORKER_URL = "/assets/js/orca-worker.js";

export class Runner {
  constructor() {
    this.seq = 0;
    this.pending = new Map();
    this.spawn();
  }
  spawn() {
    if (this.worker) this.worker.terminate();
    this.ready = false;
    this.worker = new Worker(WORKER_URL, { type: "module" });
    this.worker.onmessage = (e) => {
      /* the worker says hello once its module has loaded */
      if (e.data && e.data.ready) { this.ready = true; for (const q of this.queued || []) this.worker.postMessage(q); this.queued = []; return; }
      const { id, result } = e.data || {};
      const job = this.pending.get(id);
      if (!job) return;
      this.pending.delete(id);
      clearTimeout(job.timer);
      job.resolve(result);
    };
    this.worker.onerror = () => {
      for (const [id, job] of this.pending) {
        clearTimeout(job.timer);
        job.resolve({ ok: false, out: [], error: { message: "the runner stopped unexpectedly", line: null } });
        this.pending.delete(id);
      }
      this.spawn();
    };
  }
  run(src, timeoutMs = 6000, how = "") {
    const id = ++this.seq;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.spawn();
        resolve({ ok: false, out: [], timedOut: true, error: { message: "the program did not finish in time", line: null } });
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
      /* a worker whose module is still loading gets the message when it says hello */
      if (this.ready) this.worker.postMessage({ id, src, how });
      else (this.queued = this.queued || []).push({ id, src, how });
    });
  }
}

export const runner = new Runner();

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function hl(src) {
  if (window.OrcaHL) return window.OrcaHL.highlight(src);
  return escapeHtml(src);
}

export class Editor {
  constructor(root, opts = {}) {
    this.root = root;
    this.opts = opts;
    this.value = opts.value || "";
    this.typing = false;
    this.onEdit = opts.onEdit || null;
    this.build();
    this.setValue(this.value);
  }

  build() {
    const lang = this.opts.lang || "en";
    const L = (en, ar) => (lang === "ar" ? ar : en);
    this.root.classList.add("ed");
    this.root.innerHTML = `
      <div class="ed-bar">
        <span class="ed-file">${this.opts.file || "main.orca"}</span>
        <span class="ed-status" aria-live="polite"></span>
        <button class="ed-run" type="button" title="${L("Run the code", "شغّل الكود")}">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
          <span>${L("Run", "شغّل")}</span>
        </button>
      </div>
      <div class="ed-body">
        <div class="ed-gutter" aria-hidden="true"><i>1</i></div>
        <div class="ed-code">
          <pre class="ed-hl" aria-hidden="true"></pre>
          <textarea class="ed-ta" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
            aria-label="${L("Code", "الكود")}" dir="ltr"></textarea>
        </div>
      </div>
      <div class="ed-console" role="log" aria-live="polite" aria-label="${L("Output", "المخرجات")}"></div>`;
    this.ta = this.root.querySelector(".ed-ta");
    this.pre = this.root.querySelector(".ed-hl");
    this.gutter = this.root.querySelector(".ed-gutter");
    this.console = this.root.querySelector(".ed-console");
    this.status = this.root.querySelector(".ed-status");
    this.runBtn = this.root.querySelector(".ed-run");

    this.ta.addEventListener("input", () => {
      this.typing = false;
      this.value = this.ta.value;
      this.paint();
      if (this.onEdit) this.onEdit(this.value);
    });
    this.ta.addEventListener("scroll", () => { this.pre.scrollTop = this.ta.scrollTop; this.pre.scrollLeft = this.ta.scrollLeft; });
    this.ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        const s = this.ta.selectionStart, en = this.ta.selectionEnd;
        this.ta.value = this.ta.value.slice(0, s) + "  " + this.ta.value.slice(en);
        this.ta.selectionStart = this.ta.selectionEnd = s + 2;
        this.value = this.ta.value;
        this.paint();
        if (this.onEdit) this.onEdit(this.value);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); this.run(); }
    });
    this.runBtn.addEventListener("click", () => this.run());
  }

  setValue(v) {
    this.value = v;
    this.ta.value = v;
    this.paint();
  }

  paint() {
    const v = this.ta.value;
    this.pre.innerHTML = hl(v) + "\n";
    const lines = v.split("\n").length;
    const cur = this.gutter.children.length;
    if (lines !== cur) {
      this.gutter.innerHTML = Array.from({ length: lines }, (_, i) => `<i>${i + 1}</i>`).join("");
    }
    this.pre.scrollTop = this.ta.scrollTop;
  }

  async typeOut(text, done) {
    this.typing = true;
    this.setValue("");
    let i = 0;
    const step = () => {
      if (!this.typing) return;
      const chunk = text.slice(0, ++i);
      this.ta.value = chunk;
      this.value = chunk;
      this.paint();
      if (i < text.length) {
        const ch = text[i - 1];
        const delay = ch === "\n" ? 110 : ch === " " ? 26 : 34;
        this.timer = setTimeout(step, delay);
      } else {
        this.typing = false;
        if (done) done();
      }
    };
    step();
  }

  stopTyping() { this.typing = false; clearTimeout(this.timer); }

  writeOut(result) {
    const { out = [], error } = result;
    const rows = out.map((l) => `<div>${escapeHtml(l)}</div>`).join("");
    const err = error
      ? `<div class="e">${error.line ? `line ${error.line}: ` : ""}${escapeHtml(error.message)}</div>`
      : "";
    this.console.innerHTML = rows + err || `<div class="muted">—</div>`;
    this.console.scrollTop = this.console.scrollHeight;
  }

  async run() {
    this.stopTyping();
    const src = this.ta.value;
    const ar = this.opts.lang === "ar";
    this.status.textContent = ar ? "بيشتغل…" : "running…";
    this.status.dataset.state = "run";
    document.documentElement.classList.add("orca-busy");
    let r;
    try {
      r = await runner.run(src);
    } finally {
      document.documentElement.classList.remove("orca-busy");
    }
    this.writeOut(r);
    const n = (r.out || []).length;
    const digits = (x) => (ar ? String(x).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]) : String(x));
    this.status.textContent = r.error
      ? (ar ? "خطأ" : "error")
      : ar ? `جاهز · ${digits(n)} ${n === 1 ? "سطر" : "سطور"}` : `done · ${n} line${n === 1 ? "" : "s"}`;
    this.status.dataset.state = r.error ? "err" : "ok";
    if (this.opts.onRun) this.opts.onRun(r);
    return r;
  }
}
