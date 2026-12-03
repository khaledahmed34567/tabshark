'use strict';
/* Custom video player for the How to use page. View only: no native controls, no download button,
   no context menu on the video. The files are still fetched by the browser to play, so this only deters casual saving. */
(function () {
  var I = { play: 'M8 5v14l11-7z', pause: 'M6 5h4v14H6zm8 0h4v14h-4z', vol: 'M3 9v6h4l5 4V5L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z', mute: 'M3 9v6h4l5 4V5L7 9zm13 .4L14.6 8 12.5 10.1 10.4 8 9 9.4 11.1 11.5 9 13.6 10.4 15l2.1-2.1L14.6 15l1.4-1.4-2.1-2.1z', full: 'M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z' };
  var svg = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>'; };
  var isAr = function () { return document.documentElement.lang === 'ar'; };
  var L = { play: ['Play', 'تشغيل'], pause: ['Pause', 'إيقاف مؤقت'], mute: ['Mute', 'كتم الصوت'], full: ['Full screen', 'ملء الشاشة'], speed: ['Speed', 'السرعة'], err: ['The video could not load. Check your connection and try again.', 'تعذر تحميل الفيديو. تأكد من الاتصال وحاول مرة أخرى.'] };
  var tr = function (k) { return L[k][isAr() ? 1 : 0]; };
  var fmt = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
  function build(fig) {
    var key = fig.getAttribute('data-title');
    fig.innerHTML = '<figcaption class="vp-title" data-i18n="' + key + '"></figcaption>' +
      '<div class="vp-stage"><video preload="metadata" playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noplaybackrate noremoteplayback"></video>' +
      '<button type="button" class="vp-big" data-a="play">' + svg(I.play) + '</button><div class="vp-msg"><span></span></div></div>' +
      '<div class="vp-bar"><button type="button" class="vp-btn" data-a="play">' + svg(I.play) + '</button>' +
      '<span class="vp-time">0:00 / 0:00</span><div class="vp-seek" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100"><i></i><b></b></div>' +
      '<button type="button" class="vp-btn" data-a="mute">' + svg(I.vol) + '</button><input class="vp-vol" type="range" min="0" max="1" step="0.05" value="1">' +
      '<button type="button" class="vp-btn vp-spd" data-a="spd">1x</button>' +
      '<button type="button" class="vp-btn" data-a="full">' + svg(I.full) + '</button></div>';
    var v = fig.querySelector('video'), stage = fig.querySelector('.vp-stage'), seek = fig.querySelector('.vp-seek'), fill = seek.querySelector('i'), knob = seek.querySelector('b'), time = fig.querySelector('.vp-time'), vol = fig.querySelector('.vp-vol');
    var pb = fig.querySelectorAll('[data-a="play"]'), mb = fig.querySelector('[data-a="mute"]'), sb = fig.querySelector('[data-a="spd"]'), fb = fig.querySelector('[data-a="full"]');
    v.controls = false;
    /* the file is only fetched when the How view opens or the visitor presses play */
    var srcSet = false;
    var ensure = function () { if (!srcSet) { srcSet = true; v.src = fig.getAttribute('data-src'); v.load(); } };
    fig._ensure = ensure;
    ['contextmenu', 'dragstart'].forEach(function (e) { fig.addEventListener(e, function (ev) { ev.preventDefault(); }); });
    var labels = function () { Array.prototype.forEach.call(pb, function (b) { b.setAttribute('aria-label', tr(v.paused ? 'play' : 'pause')); }); mb.setAttribute('aria-label', tr('mute')); fb.setAttribute('aria-label', tr('full')); sb.setAttribute('aria-label', tr('speed')); fig.querySelector('.vp-msg span').textContent = tr('err'); };
    var upd = function () { var d = v.duration || 0, p = d ? v.currentTime / d * 100 : 0; fill.style.width = p + '%'; knob.style.left = p + '%'; time.textContent = fmt(v.currentTime) + ' / ' + fmt(d); seek.setAttribute('aria-valuenow', Math.round(p)); };
    var toggle = function () { ensure(); if (v.paused) { document.querySelectorAll('.vp video').forEach(function (o) { if (o !== v) o.pause(); }); v.play().catch(function () { fig.classList.add('err'); }); } else v.pause(); };
    pb.forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); toggle(); }); });
    stage.addEventListener('click', toggle);
    v.addEventListener('play', function () { fig.classList.add('playing'); pb[1].innerHTML = svg(I.pause); labels(); });
    v.addEventListener('pause', function () { fig.classList.remove('playing'); pb[1].innerHTML = svg(I.play); labels(); });
    v.addEventListener('ended', function () { fig.classList.remove('playing'); pb[1].innerHTML = svg(I.play); });
    v.addEventListener('timeupdate', upd); v.addEventListener('loadedmetadata', upd); v.addEventListener('durationchange', upd);
    v.addEventListener('error', function () { fig.classList.add('err'); });
    v.addEventListener('loadeddata', function () { fig.classList.remove('err'); });
    var go = function (x) { var r = seek.getBoundingClientRect(); var p = Math.min(1, Math.max(0, (x - r.left) / r.width)); if (v.duration) v.currentTime = p * v.duration; };
    var drag = false;
    seek.addEventListener('pointerdown', function (e) { ensure(); drag = true; seek.setPointerCapture(e.pointerId); go(e.clientX); });
    seek.addEventListener('pointermove', function (e) { if (drag) go(e.clientX); });
    seek.addEventListener('pointerup', function () { drag = false; });
    seek.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') v.currentTime += 5; else if (e.key === 'ArrowLeft') v.currentTime -= 5; else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
    mb.addEventListener('click', function () { v.muted = !v.muted; mb.innerHTML = svg(v.muted ? I.mute : I.vol); });
    vol.addEventListener('input', function () { v.volume = +vol.value; v.muted = v.volume === 0; mb.innerHTML = svg(v.muted ? I.mute : I.vol); });
    var sp = [1, 1.25, 1.5, 2, 0.75], si = 0;
    sb.addEventListener('click', function () { si = (si + 1) % sp.length; v.playbackRate = sp[si]; sb.textContent = sp[si] + 'x'; });
    fb.addEventListener('click', function () { var f = stage.requestFullscreen || stage.webkitRequestFullscreen; if (document.fullscreenElement) document.exitFullscreen(); else if (f) f.call(stage); });
    labels(); upd();
    new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    var vv = v; fig._pause = function () { vv.pause(); };
  }
  function init() {
    var figs = document.querySelectorAll('#v-how .vp'); Array.prototype.forEach.call(figs, build);
    /* the language switch fills data-i18n text; run it once for the new captions */
    var lb = document.getElementById('lang');
    if (lb && window.TabSharkSite && window.TabSharkSite.setLang) window.TabSharkSite.setLang(document.documentElement.lang === 'ar' ? 'ar' : 'en');
    window.addEventListener('hashchange', function () { if (/^#\/how/.test(location.hash)) Array.prototype.forEach.call(figs, function (f) { if (f._ensure) f._ensure(); });
      if (!/^#\/how/.test(location.hash)) Array.prototype.forEach.call(figs, function (f) { if (f._pause) f._pause(); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
