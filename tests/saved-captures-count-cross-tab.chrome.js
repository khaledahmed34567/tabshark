#!/usr/bin/env node
'use strict';
/* Feature 75: the number in the Saved captures label has to stay honest when a second tab changes the
   store. jsdom cannot do this: it needs two real tabs of the real app, a real IndexedDB and a real
   BroadcastChannel. So this drives Chrome over the DevTools protocol and fails loudly when the browser is
   missing rather than skipping: a check that could not run must never look like a check that passed.
   Node 22 or later, no packages.

     node tests/saved-captures-count-cross-tab.chrome.js
     CHROME=/path/to/chrome WEBAPP=/path/to/web/app node tests/saved-captures-count-cross-tab.chrome.js

   What it proves, in order: tab A saves a capture and its label says (1); a second tab, opened afterwards,
   also says (1); deleting it in tab A takes the number off tab A's label AND off the second tab's label,
   without that second tab being clicked, focused or reloaded. The (1) in the second tab first is the
   positive control: it shows the label can show a number, so its later silence means something. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const APP = process.env.WEBAPP || path.join(__dirname, '..', 'web', 'app');
let failures = 0;
function die(msg) { console.error('FAIL: ' + msg); process.exit(1); }
function ok(cond, msg) { if (cond) { console.log('  ok   ' + msg); } else { failures++; console.log('  FAIL ' + msg); } }

/* ---------- what this check needs before it can mean anything ---------- */
if (typeof WebSocket === 'undefined') die('this check needs Node 22 or later for the built-in WebSocket. It did not run.');
if (!fs.existsSync(path.join(APP, 'index.html'))) die('no app found at ' + APP + ' (set WEBAPP=/path/to/web/app). It did not run.');
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/opt/google/chrome/chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && fs.existsSync(p));
if (!CHROME) die('no Chrome or Chromium found (set CHROME=/path/to/chrome). It did not run.');

/* ---------- a capture to save: two answered requests and one repeat ---------- */
const le32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const ipb = s => s.split('.').map(Number);
function csum(a) { let s = 0; for (let i = 0; i < a.length; i += 2) s += (a[i] << 8) | (a[i + 1] || 0); while (s >> 16) { s = (s & 0xffff) + (s >> 16); } return (~s) & 0xffff; }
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
function capture() {
  const C = '10.0.0.5', S = '10.0.0.10', b = s => [...Buffer.from(s, 'latin1')];
  const RES = 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 20\r\n\r\n' + 'y'.repeat(20);
  const steps = [{ host: 'example.com', p: '/index.html' }, { res: 1 }, { host: 'example.com', p: '/app.js' }, { res: 1 }, { resend: 1 }];
  const frames = [frame({ src: C, dst: S, sp: 50000, dp: 80, seq: 1000, ack: 0, flags: 0x02 }),
                  frame({ src: S, dst: C, sp: 80, dp: 50000, seq: 5000, ack: 1001, flags: 0x12 })];
  let cseq = 1001, sseq = 5001, last = null;
  steps.forEach(s => {
    if (s.res) { frames.push(frame({ src: S, dst: C, sp: 80, dp: 50000, seq: sseq, ack: cseq, flags: 0x18, payload: b(RES) })); sseq += RES.length; return; }
    if (s.resend) { frames.push(frame({ src: C, dst: S, sp: 50000, dp: 80, seq: last.seq, ack: last.ack, flags: 0x18, payload: b(last.req) })); return; }
    const req = 'GET ' + s.p + ' HTTP/1.1\r\nHost: ' + s.host + '\r\nUser-Agent: check\r\n\r\n';
    last = { req: req, seq: cseq, ack: sseq };
    frames.push(frame({ src: C, dst: S, sp: 50000, dp: 80, seq: cseq, ack: sseq, flags: 0x18, payload: b(req) }));
    cseq += req.length;
  });
  const a = [0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0, 0, 1, 0, 0, 0];
  frames.forEach((f, i) => { a.push(...le32(1700000000 + i), ...le32(i * 1000), ...le32(f.length), ...le32(f.length), ...f); });
  return Buffer.from(a).toString('base64');
}
const PCAP = capture();
const PACKETS = 7;

/* ---------- static server for the app ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(String(req.url || '/').split('?')[0]).replace(/^\/+/, '') || 'index.html';
  /* the page carries <base href="/app/">, so its own scripts ask for /app/x: serve the app under both names */
  if (rel.indexOf('app/') === 0) rel = rel.slice(4);
  const file = path.join(APP, rel);
  if (!file.startsWith(path.resolve(APP))) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
});

const sleep = ms => new Promise(r => setTimeout(r, ms));
function freePort(from) {
  return new Promise((resolve, reject) => {
    const s = http.createServer();
    s.once('error', () => reject(new Error('port ' + from + ' is busy')));
    s.listen(from, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

(async () => {
  await new Promise((res, rej) => server.listen(0, '127.0.0.1', err => err ? rej(err) : res()));
  const appPort = server.address().port;
  const debugPort = await freePort(9411).catch(() => freePort(9455));

  const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'tabshark-check-'));
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1200,900', '--remote-debugging-port=' + debugPort, '--user-data-dir=' + profile, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  let chromeErr = '';
  chrome.stderr.on('data', d => { chromeErr += String(d); });

  const cleanup = () => { try { chrome.kill('SIGKILL'); } catch (e) { /* gone */ } try { server.close(); } catch (e) { /* gone */ } };
  process.on('exit', cleanup);

  let ws, id = 0;
  const pending = new Map();
  const send = (method, params) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method: method, params: params || {} }));
  });
  async function ev(expr, awaitPromise) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: !!awaitPromise, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result && r.result.value;
  }

  /* the app asks for a language and a session on first launch, and a real account cannot be signed in from
     here: seed a device inside its offline grace window, and block the account network so it stays offline */
  const SEED = `(() => {
    try {
      localStorage.setItem('tabshark.seen', '1');
      localStorage.setItem('ts.theme', 'dark');
      localStorage.setItem('tabshark.lang', 'en');
      localStorage.setItem('ts.session', JSON.stringify({ uid: 'check-uid', email: 'check@example.com', refreshToken: 'check' }));
      localStorage.setItem('ts.device', 'd0123456789abcdef0123');
      localStorage.setItem('tabshark.lastok', String(Date.now()));
    } catch (e) { /* storage blocked */ }
    const of = window.fetch;
    window.fetch = function (u, o) {
      const s = String((u && u.url) || u || '');
      if (/identitytoolkit|securetoken|firestore|workers\\.dev/.test(s)) return Promise.reject(new TypeError('Failed to fetch'));
      return of.apply(this, arguments);
    };
  })();`;

  /* wait for the DevTools endpoint */
  let target = null;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(250);
    try {
      const list = await new Promise((res, rej) => http.get({ host: '127.0.0.1', port: debugPort, path: '/json/list' },
        r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej));
      target = list.find(t => t.type === 'page');
    } catch (e) { /* not up yet */ }
  }
  if (!target) die('Chrome started but never answered on its debugging port. It did not run. ' + chromeErr.slice(0, 200));

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', () => rej(new Error('DevTools socket failed'))); });
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: SEED });

  const URL = 'http://127.0.0.1:' + appPort + '/index.html';
  async function load() {
    await send('Page.navigate', { url: URL });
    for (let i = 0; i < 40; i++) {
      await sleep(500);
      try {
        if (await ev("(() => { const b = document.getElementById('btn-open'); const s = document.getElementById('splash'); if (s && b && b.getBoundingClientRect().width > 0) s.remove(); return !!(b && b.getBoundingClientRect().width > 0) && !document.getElementById('splash'); })()")) return;
      } catch (e) { /* still loading */ }
    }
    die('the app never laid out its top bar at ' + URL);
  }
  const BAR = `(() => { const b = document.getElementById('xb-saved'); if (!b) return { exists: false };
    const r = b.getBoundingClientRect();
    return { exists: true, label: (b.textContent || '').trim(), visible: r.width > 0 && r.height > 0 && !b.hidden }; })()`;

  console.log('Saved captures count, across two tabs (real Chrome, real IndexedDB)');

  /* ---------- a second tab, on its own DevTools connection ---------- */
  async function openTab(url) {
    const made = await send('Target.createTarget', { url: 'about:blank' });
    let t = null;
    for (let i = 0; i < 40 && !t; i++) {
      await sleep(250);
      const list = await new Promise((res, rej) => http.get({ host: '127.0.0.1', port: debugPort, path: '/json/list' },
        r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej));
      t = list.find(x => x.id === made.targetId && x.type === 'page');
    }
    if (!t) die('Chrome would not open a second tab. It did not run.');
    const sock = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((res, rej) => { sock.addEventListener('open', res); sock.addEventListener('error', () => rej(new Error('second DevTools socket failed'))); });
    let n = 0; const pend = new Map();
    sock.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
    });
    const s2 = (method, params) => new Promise((res, rej) => { const i = ++n; pend.set(i, { res, rej }); sock.send(JSON.stringify({ id: i, method: method, params: params || {} })); });
    const ev2 = async expr => {
      const r = await s2('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('second tab threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
      return r.result && r.result.value;
    };
    await s2('Page.enable');
    await s2('Runtime.enable');
    await s2('Page.addScriptToEvaluateOnNewDocument', { source: SEED });
    await s2('Page.navigate', { url: url });
    for (let i = 0; i < 40; i++) {
      await sleep(500);
      try {
        if (await ev2("(() => { const b = document.getElementById('btn-open'); const s = document.getElementById('splash'); if (s && b && b.getBoundingClientRect().width > 0) s.remove(); return !!(b && b.getBoundingClientRect().width > 0) && !document.getElementById('splash'); })()")) break;
      } catch (e) { /* still loading */ }
    }
    return { ev: ev2, label: () => ev2("(() => { const b = document.getElementById('xb-saved'); return b ? (b.textContent || '').trim() : null; })()"),
      hidden: () => ev2('document.hidden') };
  }

  /* 1. tab A saves a capture and its own label shows the number */
  await load();
  await sleep(600);
  await ev(`(async () => { const bin = atob('${PCAP}'); const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    await TabSharkApp.loadBuffer(u.buffer, 'two requests and a retransmission.pcap');
    await new Promise(z => setTimeout(z, 700)); return TabSharkInternals.state.packets.length; })()`, true);
  await ev("document.getElementById('xb-saved').click()");
  await sleep(900);
  await ev("document.querySelector('#xtoolbox [data-xkp=\"save\"]').click()");
  await sleep(1500);
  let barA = await ev(BAR);
  ok(/^Saved captures \(1\)$/.test(barA.label || ''), 'tab A saved the capture and says so: "' + (barA.label || '') + '"');

  /* 2. a tab opened afterwards reads the same store: this is the control for the check below */
  const tabB = await openTab('http://127.0.0.1:' + appPort + '/index.html');
  await sleep(1200);
  const before = await tabB.label();
  ok(/^Saved captures \(1\)$/.test(before || ''), 'a second tab shows the same count: "' + (before || '') + '"');

  /* 3. deleting in tab A has to take the number off the other tab's label, untouched */
  const openNow = await ev("!!document.getElementById('xtoolbox')");
  if (!openNow) { await ev("document.getElementById('xb-saved').click()"); await sleep(900); }
  const hadDelete = await ev("!!document.querySelector('#xtoolbox [data-xkp=\"del\"]')");
  ok(hadDelete, 'tab A has the saved capture listed with a Delete button');
  await ev("document.querySelector('#xtoolbox [data-xkp=\"del\"]').click()");
  await sleep(1500);
  barA = await ev(BAR);
  ok(/^Saved captures$/.test(barA.label || ''), 'tab A dropped the number after the delete: "' + (barA.label || '') + '"');
  let after = await tabB.label();
  for (let i = 0; i < 8 && !/^Saved captures$/.test(after || ''); i++) { await sleep(500); after = await tabB.label(); }
  ok(/^Saved captures$/.test(after || ''), 'the second tab dropped it too, without being touched: "' + (after || '') + '"');
  console.log('       (second tab was never clicked, focused or reloaded; document.hidden there = ' + (await tabB.hidden()) + ')');

  console.log(failures ? '\nFAILED: ' + failures + ' check(s)' : '\nALL PASS');
  cleanup();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error('FAIL: ' + (e && e.message || e)); process.exit(1); });
