#!/usr/bin/env node
'use strict';
/* Feature 76: a server name that does not fit its extension must not be printed as if it were the name.
   The parser used to trust the length fields in a TLS server_name extension without clamping them, so a
   wrong length produced a name padded with dots that nobody sent (a 4,608-character string built from
   four bytes of the real name and the bytes that followed it). This check drives the real app in Chrome
   and fails loudly when the browser is missing rather than skipping.

     node tests/sni-extension-length.chrome.js
     CHROME=/path/to/chrome WEBAPP=/path/to/web/app node tests/sni-extension-length.chrome.js

   Each length is pinned on its own capture, so a later change cannot fix one and silently break the other:
     1 well-formed, the positive control: the name must come out exactly as sent, and nothing is flagged
     2 extension length wrong, name length right: the name must still be right, and the extension that
       follows it must still be read (the hello offers TLS 1.3 there)
     3 name length wrong inside a sound extension: no name at all, the field marked malformed, no dots
     4 both lengths wrong: the same, nothing invented
     5 the real malformed packet, built to the exact offsets it was reported with: the extensions length
       field says 23 bytes while they take 29, the server_name length says 4,608, and the name has no
       list header at all
     6 a Client Hello split across two TCP segments: no invented name (reassembly is a separate feature) */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const APP = process.env.WEBAPP || path.join(__dirname, '..', 'web', 'app');
let failures = 0;
function die(msg) { console.error('FAIL: ' + msg); process.exit(1); }
const short = (v, n) => { const t = String(v == null ? '' : v); return t.length > (n || 60) ? t.slice(0, n || 60) + '… (' + t.length + ' chars)' : t; };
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
  await new Promise((res, rej) => server.listen(0, '127.0.0.1', e => e ? rej(e) : res()));
  const port = server.address().port;
  const dbg = 9462;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'sni-'));
  if (process.env.CHROME && !fs.existsSync(process.env.CHROME)) die('CHROME is set to ' + process.env.CHROME + ' and there is no browser there. It did not run.');
  const chromeBin = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
    '/usr/bin/chromium-browser', '/opt/google/chrome/chrome'].find(p => fs.existsSync(p));
  if (!chromeBin) die('no Chrome or Chromium found (set CHROME=/path/to/chrome). It did not run.');
  if (!fs.existsSync(path.join(APP, 'index.html'))) die('no app found at ' + APP + ' (set WEBAPP=/path/to/web/app). It did not run.');
  if (typeof WebSocket === 'undefined') die('this check needs Node 22 or later for the built-in WebSocket. It did not run.');
  const chrome = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=1200,900',
    '--remote-debugging-port=' + dbg, '--user-data-dir=' + profile, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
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
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', () => rej(new Error('ws'))); });
  let id = 0; const pend = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  const send = (method, params) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method: method, params: params || {} })); });
  const ev = async (expr, aw) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: !!aw, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result && r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  const SEED = `(() => { try { localStorage.setItem('tabshark.seen','1'); localStorage.setItem('ts.theme','dark'); localStorage.setItem('tabshark.lang','en');
    localStorage.setItem('ts.session', JSON.stringify({uid:'check-uid',email:'check@example.com',refreshToken:'check'}));
    localStorage.setItem('ts.device','d0123456789abcdef0123'); localStorage.setItem('tabshark.lastok', String(Date.now())); } catch(e){}
    const of = window.fetch; window.fetch = function(u){ const s = String((u&&u.url)||u||''); if (/identitytoolkit|securetoken|firestore|workers\\.dev/.test(s)) return Promise.reject(new TypeError('x')); return of.apply(this, arguments); }; })();`;
  await send('Page.addScriptToEvaluateOnNewDocument', { source: SEED });
  await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/index.html' });
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    try { if (await ev("(() => { const b=document.getElementById('btn-open'); const s=document.getElementById('splash'); if (s && b && b.getBoundingClientRect().width>0) s.remove(); return !!(b && b.getBoundingClientRect().width>0) && !document.getElementById('splash'); })()")) break; } catch (e) {}
  }

  function realPacket() {
    const name = [...Buffer.from('secure.example.net', 'latin1')];
    const body = [0x03, 0x03, ...Array.from({ length: 32 }, (_, i) => i + 1), 0,
      ...be16(6), 0x13, 0x01, 0x13, 0x02, 0x13, 0x03, 1, 0,
      ...be16(23), ...be16(0), ...be16(4608), ...name, 0x00, 0x2b, 0x00, 0x03, 0x02, 0x03, 0x04];
    const hs = [0x01, ...be24(body.length), ...body];
    return [0x16, 0x03, 0x01, ...be16(hs.length), ...hs];
  }
  async function load(hello, name) {
    const b64 = capFor(hello).toString('base64');
    return ev(`(async () => { const bin = atob('${b64}'); const u = new Uint8Array(bin.length);
      for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
      await TabSharkApp.loadBuffer(u.buffer, '${name}');
      await new Promise(z=>setTimeout(z,500));
      const P = TabSharkInternals.state.packets || [];
      const p = P.find(x => /Client Hello/.test(((x.m||{}).info)||'')) || {};
      const m = p.m || {};
      return { info: m.info || '', sni: m.sni || '', sniLen: (m.sni || '').length, sniBad: !!m.sniBad,
        extBad: !!m.tlsExtBad, proto: m.proto || '', extDeclared: m.extLenDeclared === undefined ? null : m.extLenDeclared };
    })()`, true);
  }

  console.log('TLS server name that does not fit its extension (real Chrome, real app)');

  /* 1. the positive control */
  let r = await load(clientHello({ name: 'secure.example.net' }), 'control.pcap');
  ok(r.sni === 'secure.example.net', 'a well-formed hello gives the name exactly as sent: "' + short(r.sni) + '"');
  ok(r.sniLen === 18, 'and its length is the 18 bytes that were sent, not a padded string (' + r.sniLen + ')');
  ok(!r.sniBad && !r.extBad, 'and nothing is flagged malformed');
  ok(/\(SNI=secure\.example\.net\)/.test(r.info), 'and the info column says so: "' + r.info + '"');
  ok(r.proto === 'TLSv1.3', 'and the supported_versions extension after it is still read (' + r.proto + ')');
  /* the guided walkthrough jumps to a node labelled exactly "Server Name": a good name must still build it */
  await ev("(() => { const rows = Array.from(document.querySelectorAll('#vrows .vrow, #vrows > *')); const x = rows.find(n => /Client Hello/.test(n.innerText || '')); if (x) x.click(); })()");
  await sleep(700);
  await ev("(document.getElementById('tree-expand') || { click() {} }).click()");
  await sleep(500);
  const node = await ev("(() => Array.from(document.querySelectorAll('#tree .trow .tl')).some(n => (n.textContent || '').trim() === 'Server Name'))()");
  ok(node, 'and the tree still has the "Server Name" node the guided walkthrough jumps to');

  /* 2. the extension length is wrong, the name length is right */
  r = await load(clientHello({ name: 'secure.example.net', extLen: 4608 }), 'extlen.pcap');
  ok(r.sni === 'secure.example.net', 'a wrong extension length still leaves the right name: "' + short(r.sni) + '"');
  ok(r.extBad, 'and the extension is flagged malformed');
  ok(r.proto === 'TLSv1.3', 'and the extension that follows it is still read, so the version is not wrong (' + r.proto + ')');

  /* 3. the name length is wrong inside a sound extension */
  r = await load(clientHello({ name: 'secure.example.net', nameLen: 4608 }), 'namelen.pcap');
  ok(r.sni === '', 'a wrong name length prints no name at all: ' + JSON.stringify(short(r.sni)));
  ok(r.sniBad, 'and the field is marked malformed');
  ok(!/\.{3,}/.test(r.info), 'and no dots were invented: "' + r.info + '"');
  ok(/SNI malformed/.test(r.info), 'and the info column says the name is malformed, not missing: "' + r.info + '"');

  /* 4. both lengths wrong */
  r = await load(clientHello({ name: 'secure.example.net', extLen: 4608, nameLen: 4608 }), 'both.pcap');
  ok(r.sni === '', 'both lengths wrong still prints no name: ' + JSON.stringify(short(r.sni)));
  ok(!/\.{3,}/.test(r.info), 'and still invents nothing: "' + r.info + '"');

  /* 5. the real packet, at its real offsets */
  const real = realPacket();
  r = await load(real, 'real.pcap');
  ok(r.sni === '', 'the real malformed packet prints no name: ' + JSON.stringify(short(r.sni)));
  ok(!/\.{3,}/.test(r.info), 'and no dotted string: "' + r.info + '"');
  ok(r.sniBad, 'and the server name field is marked malformed');
  ok(r.extBad, 'and the extension list is marked malformed');
  ok(r.extDeclared === 23, 'and the mismatch is reported: the field says ' + r.extDeclared + ' bytes');

  /* 6. a hello split across two TCP segments: nothing may be invented from the half that is there */
  const hello = clientHello({ name: 'secure.example.net' });
  const cut = hello.length - 30;
  const b64 = capSplit(hello, cut).toString('base64');
  const sp = await ev(`(async () => { const bin = atob('${b64}'); const u = new Uint8Array(bin.length);
    for (let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
    await TabSharkApp.loadBuffer(u.buffer, 'split.pcap');
    await new Promise(z=>setTimeout(z,500));
    return (TabSharkInternals.state.packets || []).map(x => ({ info: (x.m||{}).info || '', sni: (x.m||{}).sni || '' }));
  })()`, true);
  ok(!sp.some(x => /\.{3,}/.test(x.info) || /\.{3,}/.test(x.sni)), 'a hello split across two segments invents nothing: ' + JSON.stringify(sp.map(x => x.info)));

  console.log(failures ? '\nFAILED: ' + failures + ' check(s)' : '\nALL PASS');
  cleanup();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('FAIL: ' + (e && e.message || e)); process.exit(1); });
