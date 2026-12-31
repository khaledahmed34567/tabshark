/* The course index: progress from this device, a search box and three filters.
   Everything is client-side; the page works without it (rows are plain links). */
(function () {
  const root = document.querySelector("[data-chapters]");
  const root2 = document.querySelector("[data-chapters2]");
  if (!root) return;
  const DONE = "orca.done.";
  const isDone = (id) => { try { return localStorage.getItem(DONE + id) === "1"; } catch (e) { return false; } };

  const cards = [...document.querySelectorAll(".chcard")];
  const rows = [...document.querySelectorAll(".lrow")];
  const doneCount = document.querySelector("[data-done-count]");
  const noRes = document.querySelector("[data-noresults]");

  const paint = () => {
    let done = 0;
    for (const row of rows) {
      const d = isDone(row.dataset.lesson);
      row.classList.toggle("done", d);
      const st = row.querySelector("[data-state]");
      if (st) st.textContent = d ? "✓" : "";
      if (d) done++;
    }
    for (const card of cards) {
      const list = [...card.querySelectorAll(".lrow")];
      const n = list.filter((r) => isDone(r.dataset.lesson)).length;
      const bar = card.querySelector("[data-chbar]");
      const prog = card.querySelector(".chprog");
      const pct = list.length ? (n / list.length) * 100 : 0;
      if (bar) bar.style.width = pct + "%";
      if (prog) prog.setAttribute("aria-valuenow", String(n));
      const state = card.querySelector("[data-chstate]");
      const complete = n === list.length && list.length > 0;
      card.classList.toggle("complete", complete);
      card.classList.toggle("started", n > 0 && !complete);
      if (state) state.textContent = complete
        ? (document.documentElement.lang === "ar" ? "خلصت" : "Done")
        : n > 0 ? (document.documentElement.lang === "ar" ? "شغّال" : "In progress")
                : (document.documentElement.lang === "ar" ? "مفتوح" : "Open");
    }
    if (doneCount) doneCount.textContent = String(done);
  };

  let filter = "all";
  let q = "";
  const apply = () => {
    let shown = 0;
    for (const row of rows) {
      const d = isDone(row.dataset.lesson);
      const okFilter = filter === "all" || (filter === "done" ? d : !d);
      const okText = !q || row.dataset.title.toLowerCase().includes(q) || row.dataset.lesson.includes(q);
      const show = okFilter && okText;
      row.hidden = !show;
      if (show) shown++;
    }
    for (const card of cards) {
      const list = [...card.querySelectorAll(".lrow")];
      card.hidden = list.every((r) => r.hidden);
    }
    if (noRes) noRes.hidden = shown > 0;
  };

  document.querySelectorAll("[data-filter]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-filter]").forEach((x) => x.classList.toggle("on", x === b));
      filter = b.dataset.filter;
      apply();
    });
  });
  const input = document.querySelector("[data-search]");
  if (input) input.addEventListener("input", () => { q = input.value.trim().toLowerCase(); apply(); });

  paint();
  apply();
})();
