'use strict';
/* Loading screen, same behaviour as the analyzer's: a short radar sweep, a hex stream and a progress bar. Nothing is loaded from other sites. */
(function () {
  var el = document.getElementById('splash'); if (!el) return;
  var fill = document.getElementById('splash-fill'), stream = document.getElementById('splash-hex'), note = document.getElementById('splash-note');
  var lang = 'en'; try { var s = localStorage.getItem('ts.lang') || localStorage.getItem('ta.lang'); lang = s === 'ar' || s === 'en' ? s : (/^ar/i.test(navigator.language || '') ? 'ar' : 'en'); } catch (e) { /* default */ }
  note.textContent = lang === 'ar' ? 'جارٍ تحميل TabShark...' : 'Loading TabShark...';
  if (lang === 'ar') note.dir = 'rtl';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var total = reduce ? 300 : 1100, seed = 0x5eed, t0 = Date.now(), done = false;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed; }
  var timer = setInterval(function () {
    var p = Math.min(1, (Date.now() - t0) / total); fill.style.width = (p * 100).toFixed(1) + '%';
    var out = ''; for (var i = 0; i < 12; i++) out += ('0' + (rnd() >>> 24).toString(16)).slice(-2) + ' ';
    stream.textContent = out.trim(); if (p >= 1) finish();
  }, 60);
  function finish() { if (done) return; done = true; clearInterval(timer); fill.style.width = '100%'; el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 800); }
  el.addEventListener('click', finish);
  window.TabSharkSplash = { finish: finish };
})();
