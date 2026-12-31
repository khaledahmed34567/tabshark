/* The book reader: chapters in a sidebar, one lesson in the pane, progress kept
   on this device. Exercises link into the lesson player with the same data. */
(function () {
  const tree = document.querySelector("[data-readtree]");
  const main = document.querySelector("[data-readmain]");
  const search = document.querySelector("[data-read-search]");
  if (!tree || !main) return;
  const lang = document.documentElement.lang === "ar" ? "ar" : "en";
  const T = (en, ar) => (lang === "ar" ? ar : en);
  const LS = "orca.read." + lang;
  const DIGITS = (n) => (lang === "ar" ? String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]) : String(n));
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  let data = null;
  const byId = new Map();

  const renderTree = () => {
    const q = (search.value || "").trim().toLowerCase();
    const groups = [
      { title: T("Start here", "ابدأ من هنا"), lessons: data.course.flatMap((c) => c.lessons) },
      ...data.chapters.map((c) => ({ title: c.title[lang], lessons: c.lessons })),
    ];
    tree.innerHTML = groups
      .map((g) => {
        const items = g.lessons
          .map((id) => byId.get(id))
          .filter(Boolean)
          .filter((l) => !q || l.title[lang].toLowerCase().includes(q));
        if (!items.length) return "";
        const here = g.lessons.includes(now), read = items.filter((l) => done.has(l.id)).length;
        return `<details class="rt-group"${here || q ? " open" : ""}><summary class="rt-g"><b>${esc(g.title.replace(/`/g, ""))}</b><small>${DIGITS(read)}/${DIGITS(items.length)}</small></summary>${items
          .map((l) => `<a class="rt-i${done.has(l.id) ? " ok" : ""}" href="#${l.id}" data-open="${l.id}"${l.id === now ? ' aria-current="true"' : ""}>${esc(l.title[lang])}</a>`)
          .join("")}</details>`;
      })
      .join("");
  };

  /* what was read stays on this device */
  let now = "", order = [];
  const done = new Set();
  try { JSON.parse(localStorage.getItem(LS + ".done") || "[]").forEach((x) => done.add(x)); } catch (e) {}

  const renderLesson = (id) => {
    const l = byId.get(id);
    if (!l) return;
    now = id; done.add(id);
    try { localStorage.setItem(LS + ".done", JSON.stringify([...done])); } catch (e) {}
    const at = order.indexOf(id), near = (k, t, c) => { const x = byId.get(order[at + k]); return at >= 0 && x ? `<a class="rd-step ${c}" href="#${x.id}" data-open="${x.id}"><small>${t}</small><b>${esc(x.title[lang].replace(/`/g, ""))}</b></a>` : "<span></span>"; };
    const blocks = l.steps
      .map((s, i) => {
        if (s.kind === "code") {
          return `<figure class="rd-code"><figcaption>${esc(l.file || "")}</figcaption><pre>${esc(s.code)}</pre>${
            (s.expect || []).filter(Boolean).length ? `<div class="rd-out">${esc((s.expect || []).join("\n"))}</div>` : ""
          }</figure>`;
        }
        if (s.kind === "exercise") {
          const wantRaw = s.ex && s.ex.want;
          const want = wantRaw && typeof wantRaw === "object" ? (wantRaw[lang] || wantRaw.en || "") : (wantRaw || "");
          return `<div class="rd-ex"><span class="ex-tag">${T("Exercise", "تمرين")}</span>
            <div class="rd-ex-t">${s.say[lang] || s.say.en || ""}</div>
            ${want ? `<div class="rd-want"><span>${T("Expected output", "المخرج المتوقع")}</span><pre>${esc(want)}</pre></div>` : ""}
            ${!want && s.ex && s.ex.lineCount ? `<div class="rd-want"><span>${T("What it should print", "المطلوب في المخرج")}</span><pre>${esc(T(`${s.ex.lineCount} line(s) of output — content is yours`, `${s.ex.lineCount} سطر في المخرج — المحتوى بتاعك`))}</pre></div>` : ""}
            <a class="btn sm" href="/${lang}/learn/${l.id}/?step=${i + 1}">${T("Open it in the player", "افتحه في المشغّل")}</a></div>`;
        }
        return `<p class="rd-p">${s.say[lang] || s.say.en || ""}</p>`;
      })
      .join("");
    const chap = (data.chapters || []).find((c) => (c.lessons || []).includes(id));
    const isFirst = chap && chap.lessons[0] === id;
    const gloss = isFirst && chap.summary ? String(chap.summary[lang] || chap.summary.en || "").replace(/\*\*/g, "") : "";
    const isLast = chap && chap.lessons[chap.lessons.length - 1] === id;
    const chMistake = isLast && chap.mistake ? String(chap.mistake[lang] || chap.mistake.en || "") : "";
    const chTake = isLast && chap.takeaways ? (chap.takeaways[lang] || chap.takeaways.en || []) : [];
    const chapterEnd = (chMistake || chTake.length)
      ? `${chMistake ? `<div class="rd-mistake"><b>${T("Common mistake", "خطأ شائع")}</b><p>${esc(chMistake)}</p></div>` : ""}${chTake.length ? `<div class="rd-take"><b>${T("Summary", "الخلاصة")}</b><ol>${chTake.map((t) => `<li>${esc(t)}</li>`).join("")}</ol></div>` : ""}`
      : "";
    const cover = isFirst ? `<header class="rd-open"><span>${T("Chapter", "الفصل")} ${DIGITS(chap.no)}</span><h2>${esc(chap.title[lang].replace(/^Chapter \d+ — |^الفصل [^—]+— |`/g, ""))}</h2></header><div class="mm-stage" data-rd-map></div>` : "";
    main.innerHTML = `<article class="rd-article">${cover}<p class="crumb">${esc(l.level[lang])} · ${esc(l.no)}</p>
      <h1>${esc(l.title[lang])}</h1>
      ${gloss ? `<p class="rd-gloss"><b>${T("Terms", "مصطلحات")}</b> ${esc(gloss.replace(/^\s*مصطلحات\s*[:：]\s*/, "").replace(/^\s*Terms\s*:\s*/i, ""))}</p>` : ""}${blocks}
      ${chapterEnd}
      <div class="rd-nav"><a class="btn ghost sm" href="/${lang}/learn/${l.id}/">${T("Lesson page", "صفحة الدرس")}</a>${chap ? ` <a class="btn ghost sm" href="/${lang}/mindmaps/#${chap.id}">${T("The chapter's mind map", "خريطة الفصل")}</a>` : ""}</div><nav class="rd-steps" aria-label="${T("Pages", "الصفحات")}">${near(-1, T("Before", "اللي قبله"), "back")}${near(1, T("Next", "اللي بعده"), "fwd")}</nav></article>`;
    const slot = main.querySelector("[data-rd-map]");
    if (slot) fetch(`/assets/mindmap/${lang}/${chap.id}.svg`).then((r) => (r.ok ? r.text() : Promise.reject())).then((s) => { slot.innerHTML = s; }, () => slot.remove());
    renderTree();
    const cur = tree.querySelector("[aria-current]");
    if (cur) cur.scrollIntoView({ block: "nearest" });
    try { localStorage.setItem(LS, id); } catch (e) {}
    main.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  };

  fetch(`/assets/data/book.${lang}.json`)
    .then((r) => r.json())
    .then((d) => {
      data = d;
      d.lessons.forEach((l) => byId.set(l.id, l));
      order = [...d.course.flatMap((c) => c.lessons), ...d.chapters.flatMap((c) => c.lessons)].filter((x) => byId.has(x));
      const wanted = decodeURIComponent((location.hash || "").slice(1)) || localStorage.getItem(LS) || d.lessons[0].id;
      renderLesson(wanted);
    });

  const pick = (e) => {
    const a = e.target.closest("[data-open]");
    if (!a) return;
    e.preventDefault();
    history.replaceState(null, "", "#" + a.dataset.open);
    renderLesson(a.dataset.open);
  };
  tree.addEventListener("click", pick);
  main.addEventListener("click", pick);
  if (search) search.addEventListener("input", renderTree);
  window.addEventListener("hashchange", () => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) renderLesson(id);
  });
})();
