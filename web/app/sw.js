/* TabShark service worker.
   Build-versioned cache: the cache name carries the build id from the registration
   URL (sw.js?v=<build>), so every deploy starts with an empty cache and activate
   deletes the previous one. HTML is network-first so a returning visitor always
   gets the current shell; versioned assets are cache-first so a warm load is instant.
   The new worker takes over immediately (skipWaiting + clients.claim); sw-register.js
   reloads the page once when that happens, so a visitor never keeps running an old
   build in an open tab. */
'use strict';

var BUILD = new URL(self.location.href).searchParams.get('v') || 'dev';
var CACHE = 'tabshark-' + BUILD;
var PREFIX = 'tabshark-';

self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var names = await caches.keys();
    await Promise.all(names.map(function (name) {
      if (name.indexOf(PREFIX) === 0 && name !== CACHE) return caches.delete(name);
      return null;
    }));
    await self.clients.claim();
  })());
});

function isHtmlRequest(req) {
  if (req.mode === 'navigate') return true;
  var accept = req.headers.get('accept') || '';
  return accept.indexOf('text/html') !== -1;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  if (isHtmlRequest(req)) {
    event.respondWith((async function () {
      try {
        var fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          var c = await caches.open(CACHE);
          await c.put(req, fresh.clone());
        }
        return fresh;
      } catch (err) {
        var hit = await caches.match(req);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  /* network-first: scripts (packs, toolkit, kit) so a new build shows on the next load */
  if (/\.js$/.test(url.pathname)) {
    event.respondWith((async function () {
      try {
        var fresh = await fetch(req, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          var c = await caches.open(CACHE);
          await c.put(req, fresh.clone());
        }
        return fresh;
      } catch (err) {
        var hit = await caches.match(req);
        if (hit) return hit;
        throw err;
      }
    })());
    return;
  }

  event.respondWith((async function () {
    var hit = await caches.match(req);
    if (hit) return hit;
    var res = await fetch(req);
    if (res && res.ok && (res.type === 'basic' || res.type === 'default')) {
      var c = await caches.open(CACHE);
      await c.put(req, res.clone());
    }
    return res;
  })());
});
