/* Fills the account page's scene from what this browser knows; signing in brings the rest and the scene moves. */
import { snapshot } from "/assets/js/progress.js";
import * as store from "/assets/js/store.js";

const root = document.querySelector("[data-journey]");
if (root) {
  const ar = root.dataset.lang === "ar", lang = ar ? "ar" : "en", L = (en, a) => (ar ? a : en), $ = (s) => root.querySelector(s);
  const chapters = JSON.parse($("[data-jr-data]").textContent), all = chapters.flatMap((c) => c.l);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  /* on a phone the list of chapters opens when asked */
  if (matchMedia("(max-width:640px)").matches) $(".jr-all").open = false;
  const paint = () => {
    const p = snapshot(), done = all.filter(([id]) => p.done[id]).length, share = done / all.length;
    $("[data-jr-line]").textContent = !done ? L(`${all.length} lessons lie between you and the lighthouse.`, `بينك وبين الفنار ${all.length} درس.`) : done === all.length ? L("You reached the lighthouse. Every lesson is done.", "وصلت الفنار. كل الدروس خلصت.") : L(`${done} of ${all.length} lessons done.`, `خلصت ${done} من ${all.length} درس.`);
    $("[data-jr-sea]").style.setProperty("--p", share);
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
