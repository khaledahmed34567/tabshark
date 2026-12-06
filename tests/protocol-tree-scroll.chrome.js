#!/usr/bin/env node
'use strict';
/* The protocol tree has to scroll, and a person has to be able to reach a row deep inside it.
   Two reports disagreed about this: one said setting scrollTop moved the rows, one said it only changed
   the value while the rows stood still. This settles it by a row's actual on-screen rect, not by
   scrollTop alone, because a scrollTop that sticks is not proof the rows moved and a rect read once and
   compared against itself is not a measurement at all. Real Chrome, real layout, and it fails loudly
   when the browser is missing rather than skipping.

     node tests/protocol-tree-scroll.chrome.js
     CHROME=/path/to/chrome WEBAPP=/path/to/web/app node tests/protocol-tree-scroll.chrome.js

   For each window size it asserts: the tree is a scroller, the deep row starts out of view (otherwise
   the rest proves nothing), the wheel moves the rows by the amount the scroller moved, PageDown on a
   focused row does the same, and scrollIntoView brings the row inside the pane.

   Not covered here: dragging the scrollbar. Chrome in this environment paints overlay scrollbars
   (offsetWidth minus clientWidth is 0), so there is no thumb to grab and a drag proves nothing either
   way. The wheel and the keyboard carry the check instead. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const APP = process.env.WEBAPP || path.join(__dirname, '..', 'web', 'app');
let failures = 0;
function die(msg) { console.error('FAIL: ' + msg); process.exit(1); }
function ok(cond, msg) { if (cond) { console.log('  ok   ' + msg); } else { failures++; console.log('  FAIL ' + msg); } }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(String(req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
  if (rel.indexOf('app/') === 0) rel = rel.slice(4);
  const file = path.join(APP, rel);
  let buf; try { buf = fs.readFileSync(file); } catch (e) { res.writeHead(404).end('no'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  res.end(buf);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ipb = s => s.split('.').map(Number);
function csum(a) { let s = 0; for (let i = 0; i < a.length; i += 2) s += (a[i] << 8) | (a[i + 1] || 0); while (s >> 16) s = (s & 0xffff) + (s >> 16); return (~s) & 0xffff; }
function frame(o) {
  const eth = [...Array(6).fill(0xaa), 0x02, 0, 0, 0, 0, 1, 0x08, 0x00];
  const tcp = new Array(20).fill(0);
  tcp[0] = o.sp >> 8; tcp[1] = o.sp & 255; tcp[2] = o.dp >> 8; tcp[3] = o.dp & 255;
  tcp[4] = o.seq >>> 24; tcp[5] = (o.seq >>> 16) & 255; tcp[6] = (o.seq >>> 8) & 255; tcp[7] = o.seq & 255;
  tcp[8] = o.ack >>> 24; tcp[9] = (o.ack >>> 16) & 255; tcp[10] = (o.ack >>> 8) & 255; tcp[11] = o.ack & 255;
  tcp[12] = 0x50; tcp[13] = o.flags; tcp[14] = 0xff; tcp[15] = 0xff;
  const payload = o.payload || [];
  const ip = [0x45, 0, 0, 0, 0, 0, 0x40, 0, 0x40, 6, 0, 0, ...ipb(o.src), ...ipb(o.dst)];
  const total = 20 + tcp.length + payload.length;
  ip[2] = total >> 8; ip[3] = total & 255;
  ip[10] = csum(ip) >> 8; ip[11] = csum(ip) & 255;
  const pseudo = [...ipb(o.src), ...ipb(o.dst), 0, 6, (tcp.length + payload.length) >> 8, (tcp.length + payload.length) & 255];
  const c = csum([...pseudo, ...tcp, ...payload]);
  tcp[16] = c >> 8; tcp[17] = c & 255;
  return [...eth, ...ip, ...tcp, ...payload];
}
function pcap(frames) {
  const h = [0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0, 0, 1, 0, 0, 0];
  const out = h.slice();
  let t = 1700000000;
  const le32 = n => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  frames.forEach((f, i) => { out.push(...le32(1700000000 + i), ...le32(i * 1000), ...le32(f.length), ...le32(f.length), ...f); });
  return Buffer.from(out);
}
const be16 = n => [(n >> 8) & 255, n & 255];
const be24 = n => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

/* one ClientHello. opts: name, extLen (declared SNI extension length), nameLen (declared name length),
   after (include a supported_versions extension after SNI), split (bytes per TCP segment) */
function clientHello(opts) {
  const name = [...Buffer.from(opts.name, 'latin1')];
  const nl = opts.nameLen == null ? name.length : opts.nameLen;
  const data = [...be16(3 + name.length), 0, ...be16(nl), ...name];
  const L = opts.extLen == null ? data.length : opts.extLen;
  let exts = [...be16(0), ...be16(L), ...data];
  if (opts.after !== false) exts = exts.concat([...be16(43), ...be16(3), 2, 3, 4]);
  const body = [0x03, 0x03, ...Array.from({ length: 32 }, (_, i) => i + 1), 0, ...be16(2), 0x13, 0x01, 1, 0, ...be16(exts.length), ...exts];
  const hs = [0x01, ...be24(body.length), ...body];
  return [0x16, 0x03, 0x01, ...be16(hs.length), ...hs];
}
function capSplit(payload, at) {
  const C = '10.0.0.5', S = '10.0.0.10';
  const a = payload.slice(0, at), b2 = payload.slice(at);
  return pcap([frame({ src: C, dst: S, sp: 51000, dp: 443, seq: 1000, ack: 0, flags: 0x02 }),
               frame({ src: S, dst: C, sp: 443, dp: 51000, seq: 5000, ack: 1001, flags: 0x12 }),
               frame({ src: C, dst: S, sp: 51000, dp: 443, seq: 1001, ack: 5001, flags: 0x18, payload: a }),
               frame({ src: C, dst: S, sp: 51000, dp: 443, seq: 1001 + a.length, ack: 5001, flags: 0x18, payload: b2 })]);
}
function capFor(payload) {
  const C = '10.0.0.5', S = '10.0.0.10';
  const frames = [frame({ src: C, dst: S, sp: 51000, dp: 443, seq: 1000, ack: 0, flags: 0x02 }),
                  frame({ src: S, dst: C, sp: 443, dp: 51000, seq: 5000, ack: 1001, flags: 0x12 }),
                  frame({ src: C, dst: S, sp: 51000, dp: 443, seq: 1001, ack: 5001, flags: 0x18, payload })];
  return pcap(frames);
}

(async () => {
  if (typeof WebSocket === 'undefined') die('this check needs Node 22 or later for the built-in WebSocket. It did not run.');
  if (!fs.existsSync(path.join(APP, 'index.html'))) die('no app found at ' + APP + ' (set WEBAPP=/path/to/web/app). It did not run.');
  if (process.env.CHROME && !fs.existsSync(process.env.CHROME)) die('CHROME is set to ' + process.env.CHROME + ' and there is no browser there. It did not run.');
  const chromeBin = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
    '/usr/bin/chromium-browser', '/opt/google/chrome/chrome'].find(p => fs.existsSync(p));
  if (!chromeBin) die('no Chrome or Chromium found (set CHROME=/path/to/chrome). It did not run.');

  await new Promise((res, rej) => server.listen(0, '127.0.0.1', e => e ? rej(e) : res()));
  const port = server.address().port;
  const dbg = 9465;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'treescroll-'));
  const chrome = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1600,900', '--remote-debugging-port=' + dbg, '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; chrome.stderr.on('data', d => { err += String(d); });
  const cleanup = () => { try { chrome.kill('SIGKILL'); } catch (e) {} try { server.close(); } catch (e) {} };
  process.on('exit', cleanup);
  let t = null;
  for (let i = 0; i < 60 && !t; i++) {
    await sleep(250);
    try {
      const list = await new Promise((res, rej) => http.get({ host: '127.0.0.1', port: dbg, path: '/json/list' }, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej));
      t = list.find(x => x.type === 'page');
    } catch (e) {}
  }
  if (!t) die('Chrome started but never answered on its debugging port. It did not run. ' + err.slice(0, 200));
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', () => rej(new Error('DevTools socket failed'))); });
  let id = 0; const pend = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: method, params: params || {} })); });
  const ev = async (expr, aw) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: !!aw, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result && r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  const SEED = `(() => { try { localStorage.setItem('tabshark.seen','1'); localStorage.setItem('ts.theme','dark'); localStorage.setItem('tabshark.lang','en');
    localStorage.setItem('ts.session', JSON.stringify({uid:'check-uid',email:'check@example.com',refreshToken:'check'}));
    localStorage.setItem('ts.device','d0123456789abcdef0123'); localStorage.setItem('tabshark.lastok', String(Date.now())); } catch(e){}
    const of = window.fetch; window.fetch = function(u){ const s = String((u&&u.url)||u||''); if (/identitytoolkit|securetoken|firestore|workers\\.dev/.test(s)) return Promise.reject(new TypeError('x')); return of.apply(this, arguments); }; })();`;
  await send('Page.addScriptToEvaluateOnNewDocument', { source: SEED });

  /* a Client Hello deep enough to build a long tree: 80 rows once every node is open */
  const name = [...Buffer.from('secure.example.net', 'latin1')];
  const body = [0x03, 0x03, ...Array.from({ length: 32 }, (_, i) => i + 1), 0,
    ...be16(6), 0x13, 0x01, 0x13, 0x02, 0x13, 0x03, 1, 0,
    ...be16(23), ...be16(0), ...be16(4608), ...name, 0x00, 0x2b, 0x00, 0x03, 0x02, 0x03, 0x04];
  const hs = [0x01, ...be24(body.length), ...body];
  const hello = [0x16, 0x03, 0x01, ...be16(hs.length), ...hs];
  const b64 = capFor(hello).toString('base64');

  const MEASURE = `(() => {
    const tree = document.getElementById('tree');
    const rows = Array.from(document.querySelectorAll('#tree .trow'));
    const r = tree.getBoundingClientRect();
    const deep = rows[60] || rows[rows.length - 1];
    const dr = deep ? deep.getBoundingClientRect() : null;
    return { pane: { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) },
      scrollTop: Math.round(tree.scrollTop), scrollHeight: tree.scrollHeight, clientHeight: tree.clientHeight,
      overflowY: getComputedStyle(tree).overflowY, rows: rows.length,
      deep: dr ? { top: Math.round(dr.top), bottom: Math.round(dr.bottom), text: (deep.textContent || '').trim().slice(0, 30),
        visible: dr.top >= r.top && dr.bottom <= r.bottom } : null };
  })()`;

  console.log('Protocol tree scrolling (real Chrome, real layout)');

  for (const [w, h] of [[1600, 900], [1600, 1400]]) {
    const tag = w + 'x' + h;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/index.html' });
    for (let i = 0; i < 40; i++) {
      await sleep(500);
      try { if (await ev("(() => { const b=document.getElementById('btn-open'); const s=document.getElementById('splash'); if (s && b && b.getBoundingClientRect().width>0) s.remove(); return !!(b && b.getBoundingClientRect().width>0) && !document.getElementById('splash'); })()")) break; } catch (e) {}
    }
    await ev(`(async () => { const bin = atob('${b64}'); const u = new Uint8Array(bin.length);
      for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      await TabSharkApp.loadBuffer(u.buffer, 'tree.pcap'); await new Promise(z=>setTimeout(z,600)); })()`, true);
    await ev("(() => { const rows = Array.from(document.querySelectorAll('#vrows .vrow, #vrows > *')); const x = rows.find(n => /Client Hello/.test(n.innerText || '')); if (x) x.click(); })()");
    await sleep(600);
    await ev("(document.getElementById('tree-expand') || {click(){}}).click()");
    await sleep(900);                       /* the expand animation is 0.22s: measure after it, not during */

    const base = await ev(MEASURE);
    ok(base.scrollHeight > base.clientHeight + 100, tag + ': the tree is taller than its pane (' + base.scrollHeight + 'px of rows in a ' + base.clientHeight + 'px pane, ' + base.rows + ' rows)');
    ok(base.overflowY === 'auto' || base.overflowY === 'scroll', tag + ': and it is the scroller, overflow ' + base.overflowY);
    ok(base.deep && !base.deep.visible, tag + ': row 61 starts out of view, which is what makes the checks below mean something (top ' + (base.deep && base.deep.top) + ', pane ends at ' + base.pane.bottom + ')');

    /* the wheel over the tree: the rows must move by the same amount the scroller moved */
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: Math.round(w / 2) - 200, y: Math.round((base.pane.top + base.pane.bottom) / 2), deltaX: 0, deltaY: 300, button: 'none' });
    await sleep(500);
    const wheel = await ev(MEASURE);
    const moved = wheel.scrollTop - base.scrollTop, rowMoved = base.deep.top - wheel.deep.top;
    ok(moved > 0, tag + ': the wheel over the tree scrolled it (scrollTop ' + base.scrollTop + ' to ' + wheel.scrollTop + ')');
    ok(Math.abs(rowMoved - moved) <= 2, tag + ': and the rows moved with it, by ' + rowMoved + 'px against a ' + moved + 'px scroll');

    /* the keyboard, on a row that has focus */
    await ev("(() => { const r = document.querySelector('#tree .trow'); if (r) { r.tabIndex = 0; r.focus(); } })()");
    await ev("document.getElementById('tree').scrollTop = 0");
    await sleep(300);
    const beforeKey = await ev(MEASURE);
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'PageDown', code: 'PageDown', windowsVirtualKeyCode: 34, nativeVirtualKeyCode: 34 });
    await sleep(600);
    const key = await ev(MEASURE);
    ok(key.scrollTop > 0, tag + ': PageDown on a focused row scrolled the tree (scrollTop ' + key.scrollTop + ')');
    ok(beforeKey.deep.top - key.deep.top > 0, tag + ': and the rows moved up by ' + (beforeKey.deep.top - key.deep.top) + 'px');

    /* a row 61 deep can be brought inside the pane */
    await ev("document.getElementById('tree').scrollTop = 0");
    await sleep(300);
    await ev("(() => { const rows = Array.from(document.querySelectorAll('#tree .trow')); if (rows[60]) rows[60].scrollIntoView({ block: 'nearest' }); })()");
    await sleep(600);
    const sv = await ev(MEASURE);
    ok(sv.deep.visible, tag + ': row 61 can be brought fully inside the pane (top ' + sv.deep.top + ', pane ' + sv.pane.top + ' to ' + sv.pane.bottom + ', scrollTop ' + sv.scrollTop + ')');
  }

  console.log(failures ? '\nFAILED: ' + failures + ' check(s)' : '\nALL PASS');
  cleanup();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('FAIL: ' + (e && e.message || e)); process.exit(1); });
