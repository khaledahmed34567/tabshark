/* The frame every page sits in: head, bar, footer. */
import { logo, mark } from "./logo.mjs";
import { icon } from "./icons.mjs";
export const HOME = "https://apex.tabshark.cv", SHARK = "https://tabshark.cv", STUDENTS = SHARK + "/students";
export const pick = (l) => (en, ar) => (l === "ar" ? ar : en);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const at = (l, p) => (l === "ar" ? "/ar" : "") + p;
/* code: always left to right, always with a copy button */
export const code = (text, lang = "") => `<div class="code" dir="ltr"><button class="copy" type="button" data-copy aria-label="Copy"></button><pre data-lang="${lang}"><code>${esc(text)}</code></pre></div>`;
export const tabs = (list) => `<div class="tabs" data-tabs><div class="tabrow" role="tablist" dir="ltr">${list.map(([n], i) => `<button type="button" role="tab" aria-selected="${i === 0}">${n}</button>`).join("")}</div>${list.map(([, t, lang], i) => `<div role="tabpanel"${i ? " hidden" : ""}>${code(t, lang)}</div>`).join("")}</div>`;

export function shell(l, { title, about, path, body, cls = "", js = [], index = true }) {
  const t = pick(l), other = l === "ar" ? path : "/ar" + path, here = at(l, path);
  const nav = [["/docs/", t("Docs", "الدوكس")], ["/docs/reference/", t("Reference", "المرجع")], ["/verify/", t("Certificates", "الشهادات")]];
  return `<!doctype html>
<html translate="no" lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">
<head><meta charset="utf-8"><meta name="google" content="notranslate"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(about)}"><meta name="theme-color" content="#1D1A15">${index ? `<link rel="canonical" href="${HOME + here}"><link rel="alternate" hreflang="en" href="${HOME + path}"><link rel="alternate" hreflang="ar" href="${HOME}/ar${path}">` : '<meta name="robots" content="noindex">'}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:image" content="${HOME}/assets/og-${l}.jpg"><meta property="og:url" content="${HOME + here}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml"><link rel="preload" href="/fonts/RB-Regular.ttf" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="/assets/apex.css?v=%V%"></head>
<body class="${l} ${cls}">
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="torn" x="-3%" y="-8%" width="106%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="8"/><feDisplacementMap in="SourceGraphic" scale="11"/></filter><filter id="hand"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></svg>
<a class="skip" href="#main">${t("Skip to the page", "روح للمحتوى")}</a>
<header class="bar"><a class="brand" href="${at(l, "/")}" aria-label="Apex">${logo(38)}</a><span class="only">${t("For students only", "للطلاب والطالبات فقط")}</span>
<button class="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t("Menu", "القايمة")}"><i></i><i></i></button>
<nav id="nav">${nav.map(([h, n]) => `<a href="${at(l, h)}"${path === h ? ' aria-current="page"' : ""}>${n}</a>`).join("")}<a href="${other}" lang="${l === "ar" ? "en" : "ar"}" hreflang="${l === "ar" ? "en" : "ar"}">${l === "ar" ? "English" : "العربية"}</a><a class="btn small" href="${at(l, "/console/")}">${t("Dashboard", "الداش بورد")}</a></nav></header>
<main id="main">${body}</main>
<footer class="foot"><div class="foot-in"><div class="foot-a">${mark(92)}<div><p class="big">${t("Every summit starts with one step.", "كل قمة بتبدأ بخطوة.")}</p><a class="power" href="${SHARK}">Powered by <b>TabShark</b></a></div></div>
<div class="foot-cols"><div><b>${t("Apex", "Apex")}</b><a href="${at(l, "/")}">${t("Home", "الرئيسية")}</a><a href="${at(l, "/console/")}">${t("Dashboard", "الداش بورد")}</a><a href="${at(l, "/signin/")}">${t("Sign in", "الدخول")}</a><a href="${at(l, "/verify/")}">${t("Check a certificate", "اتأكد من شهادة")}</a><a href="${at(l, "/check/")}">${t("Is it awake?", "القاعدة صاحية؟")}</a></div>
<div><b>${t("Learn", "اتعلّم")}</b><a href="${at(l, "/docs/")}">${t("First steps", "أول خطوات")}</a><a href="${at(l, "/docs/keys/")}">${t("Keys and safety", "المفاتيح والأمان")}</a><a href="${at(l, "/docs/reference/")}">${t("Every call", "كل النداءات")}</a><a href="${at(l, "/docs/errors/")}">${t("Errors and limits", "الأخطاء والحدود")}</a><a href="${at(l, "/docs/examples/")}">${t("Ready examples", "أمثلة جاهزة")}</a></div>
<div><b>TabShark</b><a href="${STUDENTS}">${t("The student pass", "باقة الطلاب")}</a><a href="https://orca.tabshark.cv">${t("Orca language", "لغة أوركا")}</a><a href="https://workspace.tabshark.cv">${t("Workspace", "مساحة العمل")}</a><a href="${SHARK}/learn">${t("Courses", "الدورات")}</a></div>
<div><b>${t("Rules and help", "القواعد والمساعدة")}</b><a href="${at(l, "/privacy/")}">${t("Privacy", "الخصوصية")}</a><a href="${at(l, "/terms/")}">${t("Terms", "الشروط")}</a><a href="${at(l, "/feedback/")}">${t("Rate Apex", "قيّم Apex")}</a><a href="mailto:support@tabshark.cv" dir="ltr">support@tabshark.cv</a></div></div>
<p class="legal">${t("© TabShark. Apex is made for students who hold the TabShark student pass.", "© TabShark. Apex معمول للطلاب والطالبات اللي معاهم باقة الطلاب من تابشارك.")}</p></div></footer>
<script src="/assets/base.js?v=%V%"></script>${js.map((j) => `<script src="/assets/${j}?v=%V%"></script>`).join("")}<script src="/cursor.js" defer></script>
</body></html>`;
}
export { icon, logo, mark };
