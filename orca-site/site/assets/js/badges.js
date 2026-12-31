/* Level badges, read from the worker: the same record that opens the next level
   decides what badge this account has. Nothing here grants anything. */

import { freshToken, readSession } from "/assets/js/auth.js";

const holder = document.querySelector("[data-badges]");
if (holder) {
  const lang = holder.dataset.lang || "en";
  const L = (en, ar) => (lang === "ar" ? ar : en);
  const names = { 1: L("Beginner", "مبتدئ"), 2: L("Intermediate", "متوسط"), 3: L("Advanced", "متقدّم") };

  const paint = (passed) => {
    const got = [1, 2, 3].filter((n) => passed && passed[n]);
    if (!got.length) {
      holder.innerHTML = `<p class="fine" style="margin:0">${L("No badge yet: pass a level exam to earn one.", "مفيش شارة لسه: انجح في امتحان مستوى تاخد واحدة.")}</p>`;
      return;
    }
    holder.innerHTML = got.map((n) => `<span class="badge" title="${names[n]}"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 7.7l5.4-.8z"/></svg>${names[n]}</span>`).join(" ");
    const all = got.length === 3;
    if (all) holder.insertAdjacentHTML("beforeend", `<span class="badge badge-cert">${L("Track complete", "المسار كامل")}</span>`);
  };

  (async () => {
    if (!readSession()) { paint({}); return; }
    try {
      const token = await freshToken();
      const r = await fetch("/api/exam", { headers: { authorization: "Bearer " + token } });
      const j = await r.json();
      paint(j && j.passed);
    } catch { paint({}); }
  })();
}
