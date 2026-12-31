/* The account page's own scene: how far the reader has swum, the next lesson and the programs kept in this browser. */
import { CHAPTERS, LESSONS } from "../content/lessons.mjs";
import { ICONS } from "../layout.mjs";

export function journey(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), byId = new Map(LESSONS.map((l) => [l.id, l]));
  const data = CHAPTERS.map((c) => ({ t: c.title[lang].replace(/^[^—]*—\s*/, ""), l: c.lessons.filter((id) => byId.has(id)).map((id) => [id, byId.get(id).title[lang]]) })).filter((c) => c.l.length);
  return `<section class="band jr" data-journey data-lang="${lang}"><div class="wrap">
  <h2>${L("Your swim so far", "عومك لحد دلوقتي")}</h2><p class="lead" data-jr-line aria-live="polite"></p>
  <div class="jr-sea" dir="ltr" data-jr-sea aria-hidden="true"><picture><source media="(max-width:640px)" srcset="/assets/img/sea-tall.webp" width="960" height="760"><img src="/assets/img/sea.webp" width="2400" height="800" alt="" loading="lazy" decoding="async"></picture><i class="jr-lamp"></i>
    <div class="jr-swim"><div class="jr-orca"><img src="/assets/img/sea-orca.webp" width="1134" height="404" alt="" loading="lazy"><img class="jr-breath" src="/assets/img/sea-breath.webp" width="220" height="260" alt="" loading="lazy"></div></div></div>
  <details class="jr-all" open><summary>${L("Chapter by chapter", "فصل فصل")}</summary><ol class="jr-ch" data-jr-ch></ol></details>
  <div class="jr-two"><div><h3>${L("Your programs", "برامجك")}</h3><ul class="jr-pg" data-jr-pg></ul></div>
  <div><h3>${L("Pick up where you stopped", "كمّل من مكانك")}</h3><p data-jr-next></p><p><a class="btn" href="/${lang}/learn/" data-jr-go>${L("Continue", "كمّل")}${ICONS.arrow}</a></p></div></div>
  <script type="application/json" data-jr-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
</div></section>`;
}
