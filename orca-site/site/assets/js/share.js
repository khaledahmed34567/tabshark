/* /s/<id>: a shared project, readable by anyone with the link and by nobody
   else. It is a snapshot of the code, not a way into a repo or an account. */

const root = document.querySelector("[data-sh-tabs]");
if (root) {
  const ar = document.documentElement.lang === "ar";
  const nameEl = document.querySelector("[data-sh-name]");
  const metaEl = document.querySelector("[data-sh-meta]");
  const codeEl = document.querySelector("[data-sh-code]");
  const fileEl = document.querySelector("[data-sh-file]");
  const errEl = document.querySelector("[data-sh-err]");
  const copyBtn = document.querySelector("[data-sh-copy]");
  const openBtn = document.querySelector("[data-sh-open]");

  const idFromPath = () => {
    const m = /^\/s\/([A-Za-z0-9]+)/.exec(location.pathname);
    return m ? m[1] : "";
  };

  let project = null;
  let active = 0;

  const paint = () => {
    [...root.querySelectorAll("[data-sh-tab]")].forEach((b) => b.remove());
    project.files.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pg-tab" + (i === active ? " is-on" : "");
      b.dataset.shTab = String(i);
      b.textContent = f.name;
      b.addEventListener("click", () => { active = i; paint(); });
      root.appendChild(b);
    });
    const f = project.files[active] || { name: "main.orca", code: "" };
    fileEl.textContent = f.name;
    codeEl.textContent = f.code;
  };

  copyBtn?.addEventListener("click", async () => {
    const f = project && project.files[active];
    if (!f) return;
    try { await navigator.clipboard.writeText(f.code); copyBtn.textContent = ar ? "اتنسخ" : "Copied"; } catch {}
  });

  openBtn?.addEventListener("click", () => {
    if (!project) return;
    try {
      localStorage.setItem("orca.pg.files.v1", JSON.stringify({
        files: project.files.map((f) => ({ name: f.name, code: f.code })),
        active: 0,
      }));
    } catch {}
    location.href = `/${ar ? "ar" : "en"}/playground/`;
  });

  (async () => {
    const id = idFromPath();
    if (!id) { errEl.textContent = ar ? "اللينك مش مكتمل." : "That link is incomplete."; return; }
    try {
      const r = await fetch(`/api/share?id=${encodeURIComponent(id)}`, { headers: { accept: "application/json" } });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.project) {
        metaEl.textContent = "";
        errEl.textContent = ar
          ? "اللينك ده مش موجود أو المالك لغاه."
          : "This link does not exist, or the owner turned it off.";
        return;
      }
      project = j.project;
      nameEl.textContent = project.name || (ar ? "مشروع مشترك" : "A shared project");
      const when = project.at ? new Date(project.at).toLocaleDateString(ar ? "ar-EG" : "en-GB", { year: "numeric", month: "long", day: "numeric" }) : "";
      metaEl.textContent = ar
        ? `${project.files.length} ملف · ${when} · للقراءة بس`
        : `${project.files.length} file${project.files.length === 1 ? "" : "s"} · ${when} · read-only`;
      paint();
    } catch {
      errEl.textContent = ar ? "مشكلة في الشبكة. جرّب تاني." : "Network problem. Try again.";
    }
  })();
}
