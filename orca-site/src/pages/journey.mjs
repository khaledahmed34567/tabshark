/* The account page's own scene: how far the reader has swum, the next lesson and the programs kept in this browser. */
import { CHAPTERS, LESSONS } from "../content/lessons.mjs";
import { ICONS } from "../layout.mjs";

const wave = (y, a, w = 1200) => { let d = `M-60 ${y}`; for (let x = -60; x < w + 60; x += 80) d += `q20 ${-a} 40 0t40 0`; return d + `V300H-60Z`; };

/* one orca, facing the way it swims */
const ORCA = `<g class="jr-orca"><path d="M4 52C16 30 44 18 82 18c10 0 18 1 26 3 2-9 5-15 12-20 1 9 3 17 9 26 16 7 29 15 41 21 7-1 13-6 20-15 1 9-1 15-6 20 6 4 10 9 11 17-11-1-19-4-26-10-20 10-48 17-82 17C46 77 12 71 4 52Z" fill="#1b1a26"/><path d="M5 55c14 8 34 11 60 10 24 0 44 0 66-6-12 11-30 18-52 18C44 77 14 71 5 55Z" fill="#fff"/><path d="M30 33c8-5 18-6 25-3-6 6-18 9-25 3Z" fill="#fff"/><path d="M84 24c14-1 26 2 34 9-12 1-24-1-34-9Z" fill="#8f95a8"/><path d="M62 60c2 12 9 21 22 27 1-11-2-20-8-28Z" fill="#1b1a26"/><circle cx="24" cy="42" r="2.4" fill="#fff"/><path d="M5 54c8 2 15 2 21-1" stroke="#1b1a26" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;

export function journey(lang) {
  const L = (en, ar) => (lang === "ar" ? ar : en), byId = new Map(LESSONS.map((l) => [l.id, l]));
  const data = CHAPTERS.map((c) => ({ t: c.title[lang].replace(/^[^—]*—\s*/, ""), l: c.lessons.filter((id) => byId.has(id)).map((id) => [id, byId.get(id).title[lang]]) })).filter((c) => c.l.length);
  return `<section class="band jr" data-journey data-lang="${lang}"><div class="wrap">
  <h2>${L("Your swim so far", "عومك لحد دلوقتي")}</h2><p class="lead" data-jr-line aria-live="polite"></p>
  <div class="jr-sea" dir="ltr"><svg data-jr-svg viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <path d="M0 0h1200v300H0z" fill="#cfe6f5"/><path d="M930 62c10-16 34-18 44-4 16-6 32 4 30 20h-98c-4-12 10-22 24-16ZM250 44c8-14 28-15 37-3 14-5 27 3 25 17h-82c-3-10 8-18 20-14Z" fill="#fff"/>
    <g><path d="M1010 196c18-34 50-50 86-46 38 4 66 26 104 46v40H1000Z" fill="#7c6a53"/><path d="M1040 172c20-16 40-20 58-18 26 3 52 18 76 32-44 2-96 0-134-14Z" fill="#5b8a4c"/><path d="M1086 154l7-86h26l8 88Z" fill="#fff"/><path d="M1090 116l1.500-22h30l2 23ZM1088 154l2-20h35l2 20Z" fill="#dc4a3a"/><path d="M1089 68c2-20 30-20 34 0Z" fill="#262335"/><path d="M1094 57c5-9 19-9 24 0v11h-24Z" fill="#ffd66b"/><path class="jr-beam" d="M1094 61 900 26v64Z" fill="#ffe9a8" opacity=".55"/></g>
    <path d="${wave(196, 9)}" fill="#6fb2dc"/><g class="jr-swim" data-jr-orca>${ORCA}</g><path d="${wave(222, 11)}" fill="#3f8bc4" opacity=".92"/><path d="${wave(250, 9)}" fill="#2563a8"/>
  </svg></div>
  <details class="jr-all" open><summary>${L("Chapter by chapter", "فصل فصل")}</summary><ol class="jr-ch" data-jr-ch></ol></details>
  <div class="jr-two"><div><h3>${L("Your programs", "برامجك")}</h3><ul class="jr-pg" data-jr-pg></ul></div>
  <div><h3>${L("Pick up where you stopped", "كمّل من مكانك")}</h3><p data-jr-next></p><p><a class="btn" href="/${lang}/learn/" data-jr-go>${L("Continue", "كمّل")}${ICONS.arrow}</a></p></div></div>
  <script type="application/json" data-jr-data>${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
</div></section>`;
}
