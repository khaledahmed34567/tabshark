/* One mind map per chapter: the chapter in the middle, a branch per lesson, and on each branch the
   words of the language that lesson uses. All of it is read out of the lessons, so it cannot drift from them. */
const COL = ["#2563EB", "#C8650A", "#0B7F63", "#B8325A", "#6246D2", "#0A7A99", "#86650A", "#A03A9E"];
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const un = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const AR = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);
export const shortTitle = (t) => String(t).replace(/^Chapter \d+ — /, "").replace(/^الفصل [^—]+— /, "").replace(/`/g, "");
export const chapterLessons = (c, lessons) => c.lessons.map((id) => lessons.find((l) => l.id === id)).filter((l) => l && !/-exercises$/.test(l.id));

/* the words of a lesson: what its text sets in code first, then what its programs call */
export function wordsOf(l, max = 3) {
  const out = [], add = (w) => { w = un(w).trim(); if (w.length > 1 && w.length < 16 && !/^\d|[\u0600-\u06ff]|^["']/.test(w) && !out.includes(w) && !out.some((o) => o.replace(/\W/g, "") === w.replace(/\W/g, "") && w.replace(/\W/g, ""))) out.push(w); };
  for (const s of l.steps) if (s.kind !== "exercise") for (const m of String(s.say.en || "").matchAll(/<code>([^<]+)<\/code>/g)) add(m[1]);
  if (out.length < max) for (const s of l.steps) if (s.kind === "code") {
    for (const m of s.code.matchAll(/\.(\w+)\(/g)) add("." + m[1] + "()");
    for (const m of s.code.matchAll(/^\s*(struct|enum|trait|impl|match|while|spawn|test|bench|import|use)\b/gm)) add(m[1]);
    for (const m of s.code.matchAll(/^\s*fn (\w+)/gm)) add(m[1] + "()");
    for (const w of ["|>", "??", "=>", "Result", "await"]) if (s.code.includes(w)) add(w);
  }
  const keep = out.length > max ? out.filter((w) => w !== ".len()" && w !== "|_| 9") : out; let room = 27;
  return keep.slice(0, max).filter((w, i) => (room -= w.length) >= 0 || i === 0);
}
/* text widths are not known at build time: Arabic letters run a little narrower than Latin ones */
const width = (s, px) => [...s].reduce((a, c) => a + (/[\u0600-\u06ff]/.test(c) ? .5 : /[A-Zmw@%]/.test(c) ? .68 : /[ .,:;'()il|]/.test(c) ? .3 : .54), 0) * px;
function wrap(s, px, w) { const L = [""]; for (const t of s.split(" ")) { const n = (L[L.length - 1] + " " + t).trim(); if (width(n, px) > w && L[L.length - 1]) L.push(t); else L[L.length - 1] = n; } return L; }
const f1 = (n) => n.toFixed(1);
/* a branch that starts thick at the chapter and thins on its way, like something that grew */
function branch(p0, p1, p2, p3, w0, w1) {
  const A = [], B = [], N = 22;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, q = (k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k], d = (k) => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k]);
    const dx = d(0), dy = d(1), L = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * Math.sqrt(t)) / 2 * (1 + .13 * Math.sin(t * 9 + p3[1]));
    A.push([q(0) - dy / L * w, q(1) + dx / L * w]); B.unshift([q(0) + dy / L * w, q(1) - dx / L * w]);
  }
  return "M" + [...A, ...B].map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + "Z";
}
export function chapterMap(lang, c, lessons, { link = true, minH = 0 } = {}) {
  const ar = lang === "ar", W = 1000, LW = 300, PX = 20, list = chapterLessons(c, lessons).map((l) => ({ l, words: wordsOf(l), t: wrap((l.title[lang] || l.title.en).replace(/`/g, ""), PX, LW - 12) }));
  const nR = Math.ceil(list.length / 2), sides = [list.slice(0, nR), list.slice(nR)];
  const rowH = (r) => 34 + r.t.length * 25 + 30, need = Math.max(...sides.map((s) => s.reduce((a, r) => a + rowH(r), 0)));
  const H = Math.max(need + 50, 400, minH), cy = H / 2, cx = W / 2;
  const title = wrap(shortTitle(c.title[lang]), ar ? 27 : 24, 205), bh = 62 + title.length * 32, no = ar ? AR(c.no) : c.no;
  let back = "", out = "", i = 0;
  sides.forEach((s, side) => {
    const dir = (side ? -1 : 1) * (ar ? 1 : -1), free = (H - 50 - s.reduce((a, r) => a + rowH(r), 0)) / (s.length || 1); let y = 25;
    s.forEach((r, k) => {
      const h = rowH(r) + free, base = y + h / 2 + (r.t.length * 25) / 2 - 2, x0 = cx + dir * (W / 2 - 20 - LW), x1 = cx + dir * (W / 2 - 20), color = COL[i % COL.length], mid = (x0 + x1) / 2 + dir * 14; y += h;
      const from = [cx + dir * 92, cy + (s.length > 1 ? (k / (s.length - 1) - .5) : 0) * Math.min(bh * .62, 74)], ph = i * 1.7;
      back += `<path d="${branch(from, [cx + dir * 150, from[1]], [x0 - dir * 62, base + 6], [x0, base], 17, 5)}" fill="${color}"/>`;
      const sway = `M${f1(x0)} ${f1(base)}C${f1(x0 + dir * LW * .3)} ${f1(base + 5 * Math.sin(ph))} ${f1(x0 + dir * LW * .62)} ${f1(base - 6 * Math.sin(ph + 1))} ${f1(x1)} ${f1(base - 3)}`;
      const words = r.words.join("   "), tw = r.t.map((t, n) => `<text class="cm-t" x="${f1(mid)}" y="${f1(base - 13 - (r.t.length - 1 - n) * 25)}">${esc(t)}</text>`).join("");
      const g = `<path d="${sway}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/><path d="M${f1(x0 - 15)} ${f1(base + 2)}c-1-10 6-17 15-17s16 7 15 16-7 16-16 15-14-6-14-14Z" fill="${color}"/><text class="cm-n" x="${f1(x0)}" y="${f1(base + 5.5)}">${ar ? AR(+r.l.no.split(".")[1] || i + 1) : r.l.no.split(".")[1] || i + 1}</text>${tw}${words ? `<text class="cm-w" x="${f1(mid)}" y="${f1(base + 23)}" fill="${color}" direction="ltr">${esc(words)}</text>` : ""}`;
      out += link ? `<a class="cm-b" href="/${lang}/read/#${r.l.id}"><rect x="${f1(Math.min(x0, x1) - 14)}" y="${f1(base - r.t.length * 25 - 14)}" width="${LW + 28}" height="${r.t.length * 25 + 46}" fill="#fff" fill-opacity="0"/>${g}</a>` : `<g>${g}</g>`; i++;
    });
  });
  const b = (sx, sy) => { const w = 118 * sx, h = (bh / 2 + 4) * sy; return `M${f1(cx - w)} ${f1(cy + 4)}C${f1(cx - w - 3)} ${f1(cy - h * .82)} ${f1(cx - w * .55)} ${f1(cy - h * 1.04)} ${f1(cx - 6)} ${f1(cy - h)}C${f1(cx + w * .62)} ${f1(cy - h * 1.03)} ${f1(cx + w + 5)} ${f1(cy - h * .7)} ${f1(cx + w)} ${f1(cy - 3)}C${f1(cx + w - 2)} ${f1(cy + h * .85)} ${f1(cx + w * .5)} ${f1(cy + h * 1.05)} ${f1(cx - 4)} ${f1(cy + h)}C${f1(cx - w * .7)} ${f1(cy + h * .98)} ${f1(cx - w + 3)} ${f1(cy + h * .74)} ${f1(cx - w)} ${f1(cy + 4)}Z`; };
  const y0 = cy - bh / 2 + 34;
  return `<svg class="chmap" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Math.round(H)}" role="img" aria-label="${esc((ar ? "خريطة ذهنية: " : "Mind map: ") + c.title[lang])}">
<style>.chmap text{text-anchor:middle}.cm-t{font:700 ${PX}px RB,sans-serif;fill:#262335}.cm-w{font:700 14px TSMono,RB,monospace;white-space:pre}.cm-n{font:700 15px RB,sans-serif;fill:#fff}.cm-c{font:${ar ? "400 29px Khalaya,RB" : "700 24px Azer,RB"},sans-serif;fill:#fff}.cm-k{font:700 15px RB,sans-serif;fill:#FFC04D}.cm-b{cursor:inherit}.cm-b:hover .cm-t,.cm-b:focus-visible .cm-t{text-decoration:underline}</style>
${back}<path d="${b(1.05, 1.09)}" fill="#2E6BFF" opacity=".22"/><path d="${b(1, 1)}" fill="#0E1B3D"/><path d="M${cx - 62} ${f1(cy + bh / 2 - 13)}c12-6 20-6 31-1s20 5 31 0 20-5 31 0 20 5 31-1" fill="none" stroke="#5FA0FF" stroke-width="3" stroke-linecap="round" opacity=".8"/>
<text class="cm-k" x="${cx}" y="${f1(y0 - 8)}">${ar ? "الفصل " + no : "Chapter " + no}</text>${title.map((t, n) => `<text class="cm-c" x="${cx}" y="${f1(y0 + 23 + n * 32)}">${esc(t)}</text>`).join("")}${out}</svg>`;
}
