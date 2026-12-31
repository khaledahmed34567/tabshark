/* Fills the account page's scene from what this browser knows; signing in brings the rest and the scene moves. */
import { snapshot } from "/assets/js/progress.js";
import * as store from "/assets/js/store.js";

const root = document.querySelector("[data-journey]");
if (root) {
  const ar = root.dataset.lang === "ar", lang = ar ? "ar" : "en", L = (en, a) => (ar ? a : en), $ = (s) => root.querySelector(s);
  const chapters = JSON.parse($("[data-jr-data]").textContent), all = chapters.flatMap((c) => c.l);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  /* a phone sees the last stretch of the sea, and opens the list of chapters itself */
  const phone = matchMedia("(max-width:640px)"), fit = () => $("[data-jr-svg]").setAttribute("viewBox", phone.matches ? "640 0 560 300" : "0 0 1200 300");
  fit(); if (phone.matches) $(".jr-all").open = false; phone.addEventListener("change", () => { fit(); paint(); });
  const paint = () => {
    const p = snapshot(), done = all.filter(([id]) => p.done[id]).length, share = done / all.length;
    $("[data-jr-line]").textContent = !done ? L(`${all.length} lessons lie between you and the lighthouse.`, `بينك وبين الفنار ${all.length} درس.`) : done === all.length ? L("You reached the lighthouse. Every lesson is done.", "وصلت الفنار. كل الدروس خلصت.") : L(`${done} of ${all.length} lessons done.`, `خلصت ${done} من ${all.length} درس.`);
    $("[data-jr-orca]").style.transform = phone.matches ? `translate(${655 + share * 200}px,134px)` : `translate(${40 + share * 760}px,134px)`;
    /* the furthest lesson touched, else the first one still open */
    let next = all.find(([id]) => !p.done[id] && p.steps[id] > 0) || all.find(([id], i) => !p.done[id] && (i === 0 || p.done[all[i - 1][0]])) || all.find(([id]) => !p.done[id]);
    $("[data-jr-next]").textContent = next ? next[1] : L("Nothing left. Try the exams.", "مفيش حاجة فاضلة. جرّب الامتحانات.");
    $("[data-jr-go]").href = next ? `/${lang}/learn/${next[0]}/` : `/${lang}/exams/`;
    $("[data-jr-ch]").innerHTML = chapters.map((c) => { const n = c.l.filter(([id]) => p.done[id]).length, to = (c.l.find(([id]) => !p.done[id]) || c.l[0])[0]; return `<li><a href="/${lang}/learn/${to}/" class="${n === c.l.length ? "all" : ""}"><span>${esc(c.t)}</span><bdi>${n}/${c.l.length}</bdi><i style="--p:${(n / c.l.length) * 100}%"></i></a></li>`; }).join("");
  };
  const mine = store.list().filter((p) => p.id).sort((a, b) => b.at - a.at).slice(0, 6);
  $("[data-jr-pg]").innerHTML = mine.map((p) => `<li><a href="/${lang}/playground/?project=${encodeURIComponent(p.id)}" dir="auto">${esc(p.name)}</a><span>${p.files} ${ar ? (p.files > 2 && p.files < 11 ? "ملفات" : "ملف") : p.files === 1 ? "file" : "files"} · ${new Date(p.at).toLocaleDateString(ar ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short" })}</span></li>`).join("");
  window.addEventListener("orca:progress", paint); paint();
}
