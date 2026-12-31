/* The contents page: one search box filters lessons, chapters and links. */
(function () {
  const input = document.querySelector("[data-ix-search]");
  if (!input) return;
  const rows = [...document.querySelectorAll(".ix-row")];
  const secs = [...document.querySelectorAll(".ixsec")];
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const r of rows) {
      const hit = !q || (r.dataset.q || "").includes(q);
      r.hidden = !hit;
      if (hit) shown++;
    }
    for (const s of secs) {
      const any = [...s.querySelectorAll(".ix-row")].some((r) => !r.hidden);
      s.classList.toggle("dim", q.length > 0 && !any);
    }
    document.body.classList.toggle("ix-empty", q.length > 0 && shown === 0);
  });
})();
