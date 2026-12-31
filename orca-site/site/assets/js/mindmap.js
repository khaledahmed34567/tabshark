/* The mind maps page: one chapter at a time, by the list, the arrows or the address. */
const root = document.querySelector("[data-mindmap]"), lang = root.dataset.lang, sel = document.querySelector("[data-mm-sel]"), take = document.querySelector("[data-mm-take]");
const DATA = JSON.parse(document.querySelector("[data-mm-data]").textContent), ids = Object.keys(DATA);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const L = (en, ar) => (lang === "ar" ? ar : en);
let turn = 0;
async function show(id) {
  if (!DATA[id]) id = ids[0];
  const mine = ++turn; sel.value = id;
  document.querySelectorAll("[data-mm]").forEach((a) => a.toggleAttribute("aria-current", a.dataset.mm === id));
  let svg = "";
  try { const r = await fetch(`/assets/mindmap/${lang}/${id}.svg`); if (r.ok) svg = await r.text(); } catch { /* said below */ }
  if (mine !== turn) return;
  root.innerHTML = svg || `<p class="fine">${L("The map did not load. Try again.", "الخريطة ما فتحتش. جرّب تاني.")}</p>`;
  const d = DATA[id];
  take.innerHTML = `${d.t.length ? `<div class="rd-take"><b>${L("Summary", "الخلاصة")}</b><ul>${d.t.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}${d.m ? `<div class="rd-mistake"><b>${L("Common mistake", "خطأ شائع")}</b><p>${esc(d.m)}</p></div>` : ""}`;
}
const go = (id, scroll) => { history.replaceState(null, "", "#" + id); show(id); if (scroll) document.querySelector(".mm-pick").scrollIntoView({ block: "start" }); };
sel.addEventListener("change", () => go(sel.value));
document.querySelectorAll("[data-mm-step]").forEach((b) => b.addEventListener("click", () => go(ids[(ids.indexOf(sel.value) + +b.dataset.mmStep + ids.length) % ids.length])));
document.querySelectorAll("[data-mm]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); go(a.dataset.mm, true); }));
addEventListener("hashchange", () => show(location.hash.slice(1)));
show(location.hash.slice(1));
