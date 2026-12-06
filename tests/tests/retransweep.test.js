'use strict';
/* A retransmitted HTTP request is the same request seen twice on the wire. Counting it again inflates every
   count that reads a request line, and in the two tables that compare requests with responses it invents a
   request that got no answer. Each file that counts requests is checked here against a capture built for it. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const SRC = process.env.WEBAPP || '/tmp/tsrepo/web/app';
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const tick = ms => new Promise(r => setTimeout(r, ms));
test.after(() => { setTimeout(() => process.exit(0), 100); });

function boot() {
  const html = read('index.html').replace(/<script src="[^"]+"><\/script>/g, '');
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.localStorage.setItem('tabshark.lang', 'en');
      w.localStorage.setItem('tabshark.seen', '1');
      w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
      w.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
      w.confirm = () => false;
    } });
  const w = dom.window;
  ['i18n.js', 'app.js', 'pack11.js', 'pack2.js', 'pack30.js', 'pack31.js', 'pack48.js', 'pack60.js',
   'pack-http-unanswered.js', 'network.js', 'extras.js', 'toolkit.js'].forEach(f => { try { w.eval(read(f)); } catch (e) { /* a pack needing more of the app than this harness gives */ } });
  return w;
}
const le32 = n => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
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
const C = '10.0.0.5', S = '10.0.0.10';
const b = s => [...Buffer.from(s, 'latin1')];
/* gets requests, each answered; the last one is then sent again with the same sequence number */
function capture(opts) {
  const port = opts.port || 80, gets = opts.gets || 2, retrans = opts.retrans !== false, host = opts.host !== false;
  const frames = [frame({ src: C, dst: S, sp: 50000, dp: port, seq: 1000, ack: 0, flags: 0x02 }),
                  frame({ src: S, dst: C, sp: port, dp: 50000, seq: 5000, ack: 1001, flags: 0x12 })];
  let cseq = 1001, sseq = 5001;
  for (let i = 1; i <= gets; i++) {
    const req = 'GET /page' + i + ' HTTP/1.1\r\n' + (host ? 'Host: example.com\r\n' : '') + 'User-Agent: probe\r\n\r\n';
    const res = 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 20\r\n\r\n' + 'y'.repeat(20);
    frames.push(frame({ src: C, dst: S, sp: 50000, dp: port, seq: cseq, ack: sseq, flags: 0x18, payload: b(req) }));
    frames.push(frame({ src: S, dst: C, sp: port, dp: 50000, seq: sseq, ack: cseq + req.length, flags: 0x18, payload: b(res) }));
    if (i === gets && retrans) frames.push(frame({ src: C, dst: S, sp: 50000, dp: port, seq: cseq, ack: sseq, flags: 0x18, payload: b(req) }));
    cseq += req.length; sseq += res.length;
  }
  const a = [0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0, 0, 1, 0, 0, 0];
  frames.forEach((f, i) => { a.push(...le32(1700000000 + i), ...le32(i * 1000), ...le32(f.length), ...le32(f.length), ...f); });
  const buf = Buffer.from(a);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
async function packets(w, opts) {
  await w.TabSharkApp.loadBuffer(capture(opts || {}), 'requests.pcap');
  await tick(120);
  return w.TabSharkInternals.state.packets;
}
const sumOf = (sum, label) => { const r = (sum || []).find(x => x[0] === label); return r ? r[1] : undefined; };

test('pack-http-unanswered: a repeated request does not become a request with no answer', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  assert.equal(P.filter(p => p.m && p.m.retrans).length, 1, 'the capture holds one retransmission');
  const r = w.TabSharkPack52.httpnoans(P);
  assert.equal(sumOf(r.sum, 'Requests'), 2, 'two requests');
  assert.equal(sumOf(r.sum, 'Answered'), 2, 'both answered');
  assert.equal(sumOf(r.sum, 'No response'), 0, 'nothing is left waiting');
  assert.equal(r.rows.length, 0, 'no false "server went quiet" row');
  assert.equal(sumOf(r.sum, 'Repeated (not counted)'), 1, 'and the repeat is named');
});

test('pack31: a repeated request is not counted as another request', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const r = w.TabSharkPack31.unansweredrequests(P);
  const row = r.rows.find(x => String(x.c[0]).indexOf('example.com') >= 0);
  assert.ok(row, 'the server is listed');
  assert.equal(row.c[1], 2, 'requests: ' + row.c[1] + ' (three frames carry the line, one is a repeat)');
  assert.equal(sumOf(r.sum, 'Repeated (not counted)'), 1, 'the repeat is named');
  /* The Responses and Missing columns are NOT asserted here on purpose. This table keys a response by the
     address it was sent to, which on a response is the client, so a server row shows 0 responses and every
     request as missing whether or not anything was retransmitted. That is a different bug from the one this
     file is about, it is reported rather than patched, and a test that locked in either the old or the new
     numbers for those two columns would be asserting a wrong answer. */
});

test('network.js: the HTTP insight counts two requests and pairs both', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const r = w.TabSharkNetwork.httpInsights(P);
  assert.equal(r.requests, 2, 'requests: ' + r.requests);
  assert.equal(r.paired.length, 2, 'both requests were paired with a response');
  assert.equal(r.repeats, 1, 'the repeat is counted separately');
});

test('extras.js: the host list counts two requests and the summary says what was left out', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const s = w.TabSharkExtras.stats(P);
  const host = s.hosts.http.find(h => h.name === 'example.com');
  assert.ok(host, 'the host is listed');
  assert.equal(host.count, 2, 'counted twice, not three times: ' + host.count);
  assert.equal(s.httpRepeats, 1, 'the repeat is recorded');
  assert.match(w.TabSharkExtras.summaryText(P, 'requests.pcap'), /Repeated HTTP requests not counted: 1/);
});

test('pack11: the methods table counts two GETs, not three', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const r = w.TabSharkPack11.methods(P);
  const get = r.rows.find(x => x.c[0] === 'GET');
  assert.ok(get, 'GET is listed');
  assert.equal(get.c[1], 2, 'requests of that method: ' + get.c[1]);
});

test('pack2: requests per host counts two', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const r = w.TabSharkPack2.httperr(P);
  const row = r.rows.find(x => String(x.c[0]).indexOf('example.com') >= 0);
  assert.ok(row, 'the host is listed');
  assert.equal(row.c[1], 2, 'requests: ' + row.c[1]);
});

test('toolkit: the per-host HTTP count holds two', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const hosts = w.TabSharkToolbox.httpHosts(P);
  const h = hosts.find(x => x.k === 'example.com');
  assert.ok(h, 'the host is listed: ' + JSON.stringify(hosts));
  assert.equal(h.n, 2, 'count: ' + h.n);
  const listed = P.filter(p => p.m && p.m.method && !p.m.retrans).length;
  assert.equal(listed, 2, 'the list the HTTP requests tool builds from the same rule holds two rows');
});

test('pack30: a retransmission is not a poll interval', async () => {
  const w = boot();
  const P = await packets(w, { gets: 3 });
  const r = w.TabSharkPack30.polling(P);
  const row = r.rows.find(x => String(x.c[0]).indexOf('example.com') >= 0);
  assert.ok(row, 'the server is listed');
  assert.equal(row.c[1], 3, 'three requests, not four: ' + row.c[1]);
});

test('pack48: plain HTTP counts two requests and names the repeat', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const r = w.TabSharkPack48.plainhttp(P);
  assert.equal(sumOf(r.sum, 'Unencrypted requests'), 2, 'two requests');
  assert.equal(sumOf(r.sum, 'Repeated (not counted)'), 1, 'the repeat is named');
});

test('pack60: HTTP on an unusual port counts one request, not two', async () => {
  const w = boot();
  const P = await packets(w, { gets: 1, port: 8081 });
  const r = w.TabSharkPack60.httpodd(P);
  assert.equal(sumOf(r.sum, 'Requests on unusual ports'), 1, 'one request');
  assert.equal(sumOf(r.sum, 'Repeated (not counted)'), 1, 'the repeat is named');
});

test('the frame is still there, still dissected, still flagged', async () => {
  const w = boot();
  const P = await packets(w, { gets: 2 });
  const last = P[P.length - 1];
  assert.equal(last.m.retrans, true, 'still a retransmission');
  assert.equal(last.m.method, 'GET', 'and the request line is still read, so a filter still finds it');
});
