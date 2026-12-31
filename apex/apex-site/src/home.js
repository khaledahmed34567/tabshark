/* The front page: a table you can really fill, and a map you can drag. Nothing here leaves the page. */
{
  const SETS = {
    notes: { f: { title: T("study for the exam", "أذاكر للامتحان"), subject: T("Physics", "فيزيا"), done: "false" }, rows: [{ title: T("call the lab", "أكلم المعمل"), subject: T("Chemistry", "كيميا"), done: true }, { title: T("draw the circuit", "أرسم الدايرة"), subject: T("Physics", "فيزيا"), done: true }, { title: T("read chapter three", "أقرا الفصل التالت"), subject: T("Biology", "أحياء"), done: false }] },
    scores: { f: { player: T("Mona", "منى"), level: "4", points: "1250" }, rows: [{ player: T("Ziad", "زياد"), level: 3, points: 980 }, { player: T("Hana", "هنا"), level: 5, points: 1710 }, { player: T("Omar", "عمر"), level: 2, points: 640 }] },
    books: { f: { title: T("The Water Map", "خريطة الميه"), pages: "212", borrowed: "true" }, rows: [{ title: T("Small Machines", "آلات صغيرة"), pages: 148, borrowed: false }, { title: T("Night Sky Guide", "دليل سما الليل"), pages: 96, borrowed: true }, { title: T("Letters to a River", "جوابات للنهر"), pages: 310, borrowed: false }] },
  };
  const uid = () => "row_" + [...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, "0")).join("");
  for (const s of Object.values(SETS)) s.rows.forEach((r) => (r._id = uid()));
  let cur = "notes", tab = "curl", busy = false;
  const typed = (v) => (v === "true" ? true : v === "false" ? false : v === "null" ? null : /^-?\d{1,12}(\.\d+)?$/.test(v) ? Number(v) : v);
  const row = () => Object.fromEntries($$("#d-f input").map((i) => [i.name, typed(i.value.trim())]));
  function code() {
    const b = { method: "POST", url: "https://apex.tabshark.cv/v1/rows", body: { table: cur, row: row() }, orca: { table: cur, row: row() } };
    $("#d-c").innerHTML = `<div class="tabs"><div class="tabrow" dir="ltr">${LANGS.map((x) => `<button type="button" data-l="${x}" aria-selected="${x === tab}" role="tab">${x}</button>`).join("")}</div>${codeBox(snippet(tab, b))}</div>`;
  }
  function table(fresh) {
    const cols = Object.keys(SETS[cur].f);
    $("#d-o").innerHTML = `<table class="grid"><thead><tr><th dir="ltr">_id</th>${cols.map((c) => `<th dir="ltr">${c}</th>`).join("")}</tr></thead><tbody>${SETS[cur].rows.map((r) => `<tr class="${r._id === fresh ? "new" : ""}"><td dir="ltr" style="font-family:TSMono;font-size:13px">${r._id}</td>${cols.map((c) => `<td><bdi>${esc(r[c])}</bdi></td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  function draw() {
    $("#d-t").innerHTML = Object.keys(SETS).map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}" dir="ltr">${k}</button>`).join("");
    $("#d-f").innerHTML = Object.entries(SETS[cur].f).map(([k, v]) => `<div class="fld"><label for="d-${k}">${k}</label><input id="d-${k}" name="${k}" value="${esc(v)}" maxlength="60" autocomplete="off"></div>`).join("") + `<button class="btn gold" style="margin-top:14px">${T("Send it up", "ابعته فوق")}</button>`;
    $("#d-s").textContent = "POST /v1/rows"; table(); code();
  }
  $("#d-t").onclick = (e) => { const b = e.target.closest("[data-k]"); if (b) { cur = b.dataset.k; draw(); } };
  $("#d-f").oninput = code; $("#d-c").onclick = (e) => { const b = e.target.closest("[data-l]"); if (b) { tab = b.dataset.l; code(); } };
  $("#d-f").onsubmit = (e) => {
    e.preventDefault(); if (busy) return; busy = true; const at = cur, r = { _id: uid(), ...row() }, p = $(".trail path"), dot = document.createElementNS("http://www.w3.org/2000/svg", "text"), len = p.getTotalLength(), t0 = performance.now(), slow = matchMedia("(prefers-reduced-motion:reduce)").matches ? 1 : 900;
    const parcel = document.createElement("i"); parcel.style.cssText = "position:absolute;width:26px;height:20px;margin:-14px -13px;background:var(--gold);border:2px solid var(--ink);border-radius:5px 7px 4px 6px"; $(".trail").append(parcel);
    $("#d-s").textContent = `POST /v1/rows  ${JSON.stringify({ table: at }).slice(0, -1)}, ...}`;
    (function go(now) { const k = Math.min(1, (now - t0) / slow), q = p.getPointAtLength(len * (AR ? 1 - k : k)), b = $(".trail").getBoundingClientRect(); parcel.style.left = (q.x / 500) * b.width + "px"; parcel.style.top = (q.y / 74) * b.height + "px"; parcel.style.transform = `rotate(${Math.sin(k * 16) * 9}deg)`;
      if (k < 1) return requestAnimationFrame(go); parcel.remove(); SETS[at].rows.unshift(r); SETS[at].rows.length = Math.min(6, SETS[at].rows.length); if (at === cur) table(r._id); $("#d-s").innerHTML = `<b>201</b> {"ok":true,"id":"${r._id}"}`; busy = false; })(t0);
  };
  draw();

  /* the map */
  const box = $("#map"), W = () => box.clientWidth, H = () => box.clientHeight;
  const camps = [{ n: "members", x: 0.05, y: 0.08, c: [["name", "text"], ["year", "number"]] }, { n: "books", x: 0.6, y: 0.56, c: [["title", "text"], ["pages", "number"], ["borrowed", "true/false"]] }, { n: "loans", x: 0.52, y: 0.07, c: [["book", "books"], ["member", "members"], ["due", "date"]] }];
  let hills = ""; for (let g = 0; g < 3; g++) { const [cx, cy, s] = [[0.2, 0.72, 1], [0.86, 0.32, 0.75], [0.45, 0.42, 0.55]][g]; for (let r = 1; r < 6; r++) { let d = ""; for (let a = 0; a <= 24; a++) { const th = (a / 24) * 6.2832, w = 1 + 0.2 * Math.sin(th * 3 + g * 2) + 0.12 * Math.sin(th * 5 + r * 0.35); d += (a ? "L" : "M") + (cx * 640 + Math.cos(th) * r * 25 * s * w).toFixed(1) + " " + (cy * 500 + Math.sin(th) * r * 18 * s * w).toFixed(1); } hills += `<path class="hill" d="${d}Z"/>`; } }
  box.innerHTML = `<svg viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true" filter="url(#hand)">${hills}</svg><svg id="ties" aria-hidden="true"></svg>` + camps.map((c, i) => `<div class="camp" data-i="${i}"><b>${c.n}</b>${c.c.map(([a, b]) => `<span>${a}<i>${b}</i></span>`).join("")}</div>`).join("");
  const els = $$(".camp", box);
  function ties() {
    let s = ""; const mid = (e) => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2];
    for (const [a, b] of [[2, 1], [2, 0]]) { const [x1, y1] = mid(els[a]), [x2, y2] = mid(els[b]), dx = x2 - x1, dy = y2 - y1; s += `<path class="tie" d="M${x1} ${y1}C${x1 + dx * 0.3 - dy * 0.3} ${y1 + dy * 0.3 + dx * 0.22} ${x1 + dx * 0.7 + dy * 0.2} ${y1 + dy * 0.7 - dx * 0.12} ${x2} ${y2}"/>`; }
    $("#ties").innerHTML = s;
  }
  function place() { camps.forEach((c, i) => { const e = els[i]; e.style.left = Math.max(6, Math.min(c.x * W(), W() - e.offsetWidth - 6)) + "px"; e.style.top = Math.max(6, Math.min(c.y * H(), H() - e.offsetHeight - 6)) + "px"; }); ties(); }
  els.forEach((e, i) => { e.onpointerdown = (p) => { e.setPointerCapture(p.pointerId); const ox = p.clientX - e.offsetLeft, oy = p.clientY - e.offsetTop; e.onpointermove = (m) => { camps[i].x = (m.clientX - ox) / W(); camps[i].y = (m.clientY - oy) / H(); place(); }; e.onpointerup = e.onpointercancel = () => (e.onpointermove = null); }; });
  addEventListener("resize", place); place(); document.fonts && document.fonts.ready.then(place);
}
