/* The report: a real PDF file, drawn on this page and saved straight away. The browser shapes the Arabic, so it reads right. */
const PDFY = (() => {
  const W = 1240, H = 1754, M = 96, K = 1.6, INK = "#1D1A15", SOFT = "#5E564A", LINE = "#DED3BC", GOLD = "#E3A72F";
  const start = AR ? W - M : M, end = AR ? M : W - M, way = AR ? -1 : 1, inner = W - 2 * M;
  const picture = (src) => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = src; });
  const logo = (color) => picture("data:image/svg+xml," + encodeURIComponent($(".brand svg").outerHTML.replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" color="${color}" width="585"`).replace(/height="\d+"/, 'height="249"')));
  const ready = () => Promise.all([...["Khalaya", "RB", "TSMono"].map((f) => document.fonts.load(`40px ${f}`, "ابج abc")), document.fonts.load("700 40px RB", "ابج abc"), document.fonts.load("700 40px TSMono", "abc")]).catch(() => 0);

  function book() {
    const pages = []; let c, y;
    const add = () => { const e = document.createElement("canvas"); e.width = W * K; e.height = H * K; c = e.getContext("2d"); c.scale(K, K); c.fillStyle = "#FFFDF7"; c.fillRect(0, 0, W, H); c.direction = AR ? "rtl" : "ltr"; pages.push(e); y = M; return c; };
    const face = (size, kind = "") => (c.font = kind === "mono" ? `${size}px TSMono, RB` : kind === "big" && AR ? `${size}px Khalaya, RB` : `${kind ? 700 : 400} ${size}px RB`);
    const lines = (text, width) => String(text).split("\n").flatMap((p) => { const out = [""]; for (let w of p.split(/\s+/)) { while (c.measureText(w).width > width) { let n = w.length; while (c.measureText(w.slice(0, n)).width > width) n--; if (out[out.length - 1]) out.push(""); out[out.length - 1] = w.slice(0, n); out.push(""); w = w.slice(n); } const l = out[out.length - 1], t = l ? l + " " + w : w; if (c.measureText(t).width > width) out.push(w); else out[out.length - 1] = t; } return out; });
    const say = (text, x, at, { size = 22, kind = "", color = INK, align = AR ? "right" : "left", ltr } = {}) => { face(size, kind); c.fillStyle = color; c.textAlign = align; c.direction = ltr ? "ltr" : AR ? "rtl" : "ltr"; c.fillText(text, x, at); c.direction = AR ? "rtl" : "ltr"; };
    const room = (h) => { if (y + h > H - 120) add(); };
    const title = (t, ltr) => { room(130); y += 34; say(t, start, y + 26, { size: 32, kind: ltr ? "mono" : "b", ltr }); y += 50; };
    const words = (text, o = {}) => { face(o.size || 22, o.kind); for (const l of lines(text, inner)) { room(38); say(l, start, y + 24, o); y += (o.size || 22) * 1.65; } };
    /* cols: [heading, share of the width, mono]; a heading repeats on every page the table reaches */
    const table = (cols, rows) => {
      const top = () => { let x = start; for (const [h, s] of cols) { say(h, x, y + 24, { size: 18, kind: "b", color: SOFT }); x += way * inner * s; } y += 38; c.fillStyle = INK; c.fillRect(M, y, inner, 2.5); y += 6; };
      room(110); top();
      for (const r of rows) {
        const cells = r.map((v, i) => { face(20, cols[i][2] ? "mono" : ""); const l = lines(v, inner * cols[i][1] - 22); return l.length > 3 ? [...l.slice(0, 2), l[2].slice(0, -1) + "…"] : l; }), h = Math.max(...cells.map((x) => x.length)) * 31 + 16;
        const was = pages.length; room(h); if (pages.length > was) top();
        let x = start; cells.forEach((l, i) => { l.forEach((t, j) => say(t, x, y + 30 + j * 31, { size: 20, kind: cols[i][2] ? "mono" : "", ltr: cols[i][2] })); x += way * inner * cols[i][1]; });
        y += h; c.fillStyle = LINE; c.fillRect(M, y, inner, 1.5);
      }
      y += 16;
    };
    const chart = (name, days, vals, color) => {
      room(262); say(name, start, y + 24, { size: 22, kind: "b" }); say(fmt(vals.reduce((a, b) => a + b, 0)), end, y + 24, { size: 22, color: SOFT, align: AR ? "left" : "right" }); y += 44;
      const h = 150, max = Math.max(4, ...vals), step = 10 ** Math.floor(Math.log10(max)), top = Math.ceil(max / step) * step, bw = (inner - 70) / vals.length;
      for (const v of [0, top / 2, top]) { const at = y + h - (v / top) * h; c.fillStyle = LINE; c.fillRect(M + 70, at, inner - 70, 1.5); say(fmt(v), M + 56, at + 6, { size: 16, color: SOFT, align: "right", ltr: true }); }
      vals.forEach((v, i) => { const x = M + 70 + i * bw + bw / 2, t = (v / top) * h; if (v) { c.fillStyle = color; c.beginPath(); c.roundRect(x - 15, y + h - t, 30, t, [Math.min(5, t), Math.min(5, t), 0, 0]); c.fill(); } say(days[i].slice(8), x, y + h + 26, { size: 16, color: SOFT, align: "center", ltr: true }); });
      y += h + 48;
    };
    return { pages, add, say, title, words, table, chart, room, face, lines, ctx: () => c, get y() { return y; }, set y(v) { y = v; }, W, H, M, start, end, way, inner };
  }

  /* the smallest honest PDF: one picture on each A4 page */
  async function file(pages, name) {
    const enc = new TextEncoder(), parts = [], at = []; let size = 0; const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); size += b.length; };
    const hex = "FEFF" + [...name].flatMap((ch) => ch.length > 1 ? [ch.charCodeAt(0), ch.charCodeAt(1)] : [ch.charCodeAt(0)]).map((n) => n.toString(16).padStart(4, "0")).join("");
    put("%PDF-1.4\n"); const obj = (n, head, data) => { at[n] = size; put(`${n} 0 obj\n${head}\n`); if (data) { put("stream\n"); put(data); put("\nendstream\n"); } put("endobj\n"); };
    obj(1, `<< /Type /Catalog /Pages 2 0 R /Lang (${AR ? "ar" : "en"}) /ViewerPreferences << /DisplayDocTitle true${AR ? " /Direction /R2L" : ""} >> >>`); obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}] >>`); obj(3, `<< /Title <${hex}> /Producer (Apex, powered by TabShark) >>`);
    for (let i = 0; i < pages.length; i++) {
      const jpg = new Uint8Array(await (await new Promise((r) => pages[i].toBlob(r, "image/jpeg", 0.9))).arrayBuffer()), n = 4 + i * 3, draw = enc.encode("q 595 0 0 842 0 0 cm /P Do Q");
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /P ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
      obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${pages[i].width} /Height ${pages[i].height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg); obj(n + 2, `<< /Length ${draw.length} >>`, draw);
    }
    const from = size; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map((x) => String(x).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${at.length} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${from}\n%%EOF\n`);
    return new Blob(parts, { type: "application/pdf" });
  }
  return { book, file, ready, picture, logo, INK, SOFT, LINE, GOLD };
})();

const KINDS = { text: T("text", "نص"), number: T("number", "رقم"), boolean: T("yes or no", "أيوه أو لأ"), date: T("date", "تاريخ"), link: T("link", "رابط"), list: T("list", "قايمة"), object: T("object", "كائن") };
async function report(v) {
  const p = P(), d = await shape(); if (!d.ok) return; const id = p.id, KEEP = "report:" + id, old = store.get(KEEP) || {}, sum = (a) => a.reduce((x, y) => x + y, 0), plain = (x) => (x === null || x === undefined ? "" : typeof x === "boolean" ? (x ? T("yes", "أيوه") : T("no", "لأ")) : typeof x === "object" ? JSON.stringify(x) : /^[\x00-\x7f]*$/.test(x) ? `\u2066${x}\u2069` : String(x));
  const f = (n, words, val = "") => `<label class="lb">${words}<input class="in" name="${n}" maxlength="80" value="${esc(old[n] ?? val)}"></label>`, tick = (n, words) => `<label class="tick"><input type="checkbox" name="${n}"${old[n] === false ? "" : " checked"}> ${words}</label>`;
  v.innerHTML = head(T("Report", "التقرير"), T("Fill it in and take a PDF ready to hand in.", "املاه وخد ملف PDF جاهز للتسليم."), `<button class="btn gold small" id="pdf">${T("Download the PDF", "نزّل الـPDF")}</button>`) + `<div class="twoc rp"><form id="rf">${f("student", T("Student", "الطالب أو الطالبة"), Me.s.name)}${f("course", T("Course", "المادة"))}${f("teacher", T("Teacher", "المدرس أو المدرسة"))}${f("date", T("Date", "التاريخ"), when(Date.now()))}<label class="lb">${T("What the project does", "المشروع بيعمل إيه")}<textarea class="in" name="about" rows="5" maxlength="1500">${esc(old.about || "")}</textarea></label><fieldset><legend>${T("What goes in", "يتحط فيه إيه")}</legend>${tick("charts", T("The last 14 days", "آخر 14 يوم"))}${tick("links", T("How the tables join", "الجداول مربوطة إزاي"))}${tick("rows", T("The first five rows of each table", "أول خمس صفوف من كل جدول"))}</fieldset></form><div><p class="note" id="rn" role="status">${T("Drawing…", "بنرسم…")}</p><div class="sheets" id="rs"></div></div></div>`;
  const F = $("#rf"), read = () => { const o = Object.fromEntries(new FormData(F)); for (const k of ["charts", "links", "rows"]) o[k] = F[k].checked; return o; }, first = {}; let pages = [], turn = 0, art;
  async function make() {
    const my = ++turn, o = read(); store.set(KEEP, o); await PDFY.ready(); art ||= await Promise.all([PDFY.picture("/assets/dawn.webp"), PDFY.logo("#1D1A15")]);
    if (o.rows) for (const t of p.tables) if (!first[t.name]) { const r = await api("GET", `/v1/console/rows?project=${id}&table=${t.name}&limit=5&order=oldest`, undefined, "view"); first[t.name] = r.ok ? r.rows : []; }
    if (my !== turn || !$("#rs")) return;
    const b = PDFY.book(), { W, H, M, start, inner, way } = b, c0 = b.add(); let c = c0;
    const [img, logo] = art, band = 430, s = Math.max(W / img.width, band / img.height); c.save(); c.beginPath(); c.rect(0, 0, W, band); c.clip(); c.drawImage(img, (W - img.width * s) / 2, (band - img.height * s) * 0.35, img.width * s, img.height * s); c.restore(); c.drawImage(logo, AR ? W - M - 176 : M, 56, 176, 75);
    b.y = band + 40; b.face(62, "b"); const name = b.lines(p.name, inner)[0]; b.say(name, start, b.y + 52, { size: 62, kind: "b", ltr: true }); b.y += 98;
    const facts = [[T("Student", "الطالب أو الطالبة"), o.student], [T("Course", "المادة"), o.course], [T("Teacher", "المدرس أو المدرسة"), o.teacher], [T("Date", "التاريخ"), o.date]].filter((x) => x[1]);
    facts.forEach(([k, val], i) => { const x = start + way * (i % 2) * (inner / 2 + 14); b.say(k, x, b.y + 20, { size: 18, color: PDFY.SOFT }); b.face(25, "b"); b.say(b.lines(val, inner / 2 - 20)[0], x, b.y + 56, { size: 25, kind: "b" }); if (i % 2 || i === facts.length - 1) b.y += 92; });
    if (o.about) { b.title(T("What the project does", "المشروع بيعمل إيه")); b.words(o.about); }
    b.title(T("What is in it", "فيه إيه")); b.words([`${T("Tables", "الجداول")}: ${fmt(p.tables.length)}`, `${T("Rows", "الصفوف")}: ${fmt(sum(p.tables.map((t) => t.rows)))}`, `${T("Images", "الصور")}: ${fmt(p.files)}`, `${T("Size", "المساحة")}: \u2066${bytes(p.storage_bytes)}\u2069`].join("    ·    "));
    if (o.charts) { b.title(T("The last 14 days", "آخر 14 يوم")); b.chart(T("Reads", "القراءات"), D.ov.days, p.reads, "#B97A12"); b.chart(T("Writes", "الكتابات"), D.ov.days, p.writes, "#3F6FA8"); }
    const ties = d.tables.flatMap((t) => t.columns.filter((x) => x.links_to).map((x) => [t.name + "." + x.name, x.links_to]));
    if (o.links && ties.length) { b.title(T("How the tables join", "الجداول مربوطة إزاي")); b.table([[T("This field", "الحقل ده"), 0.5, 1], [T("Points at a row of", "بيشاور على صف في"), 0.5, 1]], ties); }
    for (const t of d.tables) {
      b.title(t.name, true); b.words(`${T("Rows", "الصفوف")}: ${fmt((p.tables.find((x) => x.name === t.name) || { rows: 0 }).rows)}`, { color: PDFY.SOFT, size: 20 });
      b.table([[T("Field", "الحقل"), 0.3, 1], [T("Type", "النوع"), 0.28], [T("Example", "مثال"), 0.42]], t.columns.map((x) => [x.name, x.links_to ? `${T("points at", "بيشاور على")} \u2066${x.links_to}\u2069` : x.types.map((k) => KINDS[k] || k).join(" / "), plain(x.example)]));
      const r = o.rows && first[t.name], cols = r && t.columns.filter((x) => !x.links_to).slice(0, 5); if (r && r.length && cols.length) b.table(cols.map((x) => [x.name, 1 / cols.length]), r.map((row) => cols.map((x) => plain(row[x.name]))));
    }
    b.pages.forEach((e, i) => { c = e.getContext("2d"); c.direction = "ltr"; c.fillStyle = PDFY.LINE; c.fillRect(M, H - 86, inner, 1.5); c.font = "400 18px RB"; c.fillStyle = PDFY.SOFT; c.textAlign = "left"; c.fillText("Apex · Powered by TabShark", M, H - 52); c.textAlign = "right"; c.fillText(`${i + 1} / ${b.pages.length}`, W - M, H - 52); });
    pages = b.pages; pages.forEach((e, i) => { e.setAttribute("role", "img"); e.setAttribute("aria-label", T(`Page ${i + 1}`, `صفحة ${i + 1}`)); }); $("#rs").replaceChildren(...pages); $("#rn").textContent = T(`Pages: ${pages.length}. This is exactly what the file holds.`, `عدد الصفحات: ${pages.length}. ده اللي هيبقى في الملف بالظبط.`);
  }
  let wait; const oops = () => { if ($("#rn")) $("#rn").textContent = T("The report could not be drawn. Reload the page and try again.", "التقرير ماترسمش. حمّل الصفحة تاني وجرّب."); };
  F.oninput = () => { clearTimeout(wait); wait = setTimeout(() => make().catch(oops), 450); }; F.onsubmit = (e) => e.preventDefault();
  $("#pdf").onclick = async () => { const b = $("#pdf"); b.disabled = true; clearTimeout(wait); try { await make(); save(`apex-${p.name.replace(/\W+/g, "-")}-report.pdf`, await PDFY.file(pages, `${p.name} · Apex`), "application/pdf"); toast(T("Saved to your downloads.", "نزل في التنزيلات.")); } catch { toast(T("The file was not made. Try again.", "الملف ماتعملش. جرّب تاني."), true); } b.disabled = false; };
  make().catch(oops);
}
