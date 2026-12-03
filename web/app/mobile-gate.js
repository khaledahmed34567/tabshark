'use strict';
/* TabShark needs a computer. Phones and tablets are sent to a small static screen before the app loads. */
(function () {
  var w = window, n = navigator;
  function kind() {
    var u = String((n && n.userAgent) || '');
    if (/iPad|Tablet|Kindle|Silk|PlayBook/i.test(u)) return 'tablet';
    if (/iPhone|iPod|Windows Phone|IEMobile|BlackBerry|Opera Mini|Opera Mobi|webOS/i.test(u)) return 'phone';
    if (/Android/i.test(u)) return /Mobile/i.test(u) ? 'phone' : 'tablet';
    if (/\bSM-[TP]\d|GT-P\d\d|Nexus (7|9|10)|Pixel C|MediaPad|Lenovo TAB/i.test(u)) return 'tablet';
    /* iPadOS 13 and later call themselves a Mac */
    if (/Macintosh/.test(u) && (n.maxTouchPoints || 0) > 1) return 'tablet';
    /* a phone or tablet asking for the "desktop site": desktop UA, small touch screen */
    try {
      var s = w.screen || {}, small = Math.min(s.width || 9999, s.height || 9999) < 500;
      var coarse = !!(w.matchMedia && w.matchMedia('(pointer: coarse)').matches);
      if (small && ((n.maxTouchPoints || 0) > 0 || coarse)) return 'phone';
      /* a phone or tablet asking for the "desktop site" on a big screen: touch, no mouse */
      var fine = !!(w.matchMedia && w.matchMedia('(any-pointer: fine)').matches);
      if ((n.maxTouchPoints || 0) > 0 && coarse && !fine) return 'tablet';
    } catch (e) { /* treat as a computer */ }
    return '';
  }
  w.TabSharkPhone = function () { return !!kind(); };
  w.TabSharkGateKind = kind;
  if (!kind()) return;
  /* replace(): no back-button loop. The app never starts, so it cannot flicker or load anything. */
  w.location.replace('/app/phone.html');
})();
