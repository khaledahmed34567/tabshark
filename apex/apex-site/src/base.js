/* Shared by every page: menu, copy buttons, tabs, the slow reveal. */
const AR = document.documentElement.lang === "ar", T = (en, ar) => (AR ? ar : en), $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = (n) => Number(n || 0).toLocaleString("en-US");
/* a light touch of colour for code, safe because it only ever wraps escaped text */
const paint = (t) => esc(t).replace(/(&quot;(?:[^&\n]|&(?!quot;))*?&quot;|&#39;(?:[^&\n]|&(?!#39;))*?&#39;)|(^\s*(?:#|\/\/).*$)|\b(curl|const|await|import|from|print|using|var|let|new|return|for|in|if|show|use|def|true|false|null|True|False|None|GET|POST|PATCH|DELETE)\b|(?<![\w&#])(\d+)(?![\w;])/gm, (m, s, c, k, n) => (s ? `<span class="s">${s}</span>` : c ? `<span class="c">${c}</span>` : k ? `<span class="k">${k}</span>` : `<span class="n">${n}</span>`));
const codeBox = (t) => `<div class="code" dir="ltr"><button class="copy" type="button" data-copy aria-label="${T("Copy", "انسخ")}"></button><pre><code>${paint(t)}</code></pre></div>`;
async function copyText(t) { try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement("textarea"); a.value = t; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); } }
document.addEventListener("click", async (e) => {
  const c = e.target.closest("[data-copy]"); if (c) { await copyText(c.dataset.copy || $("code", c.parentElement).textContent); c.classList.add("ok"); setTimeout(() => c.classList.remove("ok"), 1200); }
  const tab = e.target.closest("[role=tab]"); if (tab) { const box = tab.closest("[data-tabs]"), i = $$("[role=tab]", box).indexOf(tab), name = tab.textContent; const all = $$("[data-tabs]"); for (const b of all.includes(box) ? all : [box]) { const at = b === box ? i : $$("[role=tab]", b).findIndex((x) => x.textContent === name); if (at < 0) continue; $$("[role=tab]", b).forEach((x, j) => x.setAttribute("aria-selected", j === at)); $$("[role=tabpanel]", b).forEach((x, j) => (x.hidden = j !== at)); } }
  const b = e.target.closest(".burger"); if (b) { const open = $("#nav").classList.toggle("open"); b.setAttribute("aria-expanded", open); $(".bar").classList.toggle("menu", open); }
});
$$(".code code").forEach((c) => (c.innerHTML = paint(c.textContent))); $$(".copy").forEach((c) => c.setAttribute("aria-label", T("Copy", "انسخ")));
if (document.body.classList.contains("home")) { const f = () => $(".bar").classList.toggle("on", scrollY > 60); addEventListener("scroll", f, { passive: true }); f(); }
{ const io = new IntersectionObserver((l) => l.forEach((x) => x.isIntersecting && (x.target.classList.add("seen"), io.unobserve(x.target))), { threshold: 0.12 }); $$("[data-see],.rise").forEach((x) => io.observe(x)); }
