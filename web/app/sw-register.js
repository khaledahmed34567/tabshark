/* Registers the TabShark service worker and makes a new build take over at once.
   The build id comes from <meta name="ts-build" content="..."> in the page, so the
   worker URL changes with every deploy and the browser always installs the new one. */
(function () {
  'use strict';
  if (!('serviceWorker' in navigator)) return;

  var meta = document.querySelector('meta[name="ts-build"]');
  var build = meta ? (meta.getAttribute('content') || '') : '';
  var url = 'sw.js' + (build ? '?v=' + encodeURIComponent(build) : '');
  var hadController = !!navigator.serviceWorker.controller;
  var reloading = false;

  function reloadOnce() {
    if (reloading) return;
    if (!hadController) return;          /* first install: nothing old is running */
    if (build) {
      try {
        if (sessionStorage.getItem('ts.sw.' + build)) return;
        sessionStorage.setItem('ts.sw.' + build, '1');
      } catch (e) { /* storage blocked: reload at most once per page load */ }
    }
    reloading = true;
    location.reload();
  }

  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);

  navigator.serviceWorker.register(url, { scope: './', updateViaCache: 'none' })
    .then(function (reg) { return reg.update().catch(function () {}); })
    .catch(function () { /* no worker support or blocked: the page still works */ });
})();
