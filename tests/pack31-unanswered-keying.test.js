'use strict';
/* "Requests that got no answer" compares requests with the responses seen, per server. A response carries
   no Host header, so the only name on it is an address, and the address on a response is the client. The
   table keyed responses by that address, so the server row never saw its own answers: every request read
   as unanswered on captures where everything was answered. These tests build the captures that expose it,
   and one that keeps the table honest where a request really did go unanswered. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const SRC = process.env.WEBAPP || path.join(__dirname, '..', 'web', 'app');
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
  ['i18n.js', 'app.js', 'pack31.js'].forEach(f => { w.eval(read(f)); });
  return w;
}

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
const C = '10.0.0.5', S = '10.0.0.10';
const b = s => [...Buffer.from(s, 'latin1')];
const RES = 'HTTP/1.1 200 OK\r\nContent-Type: text/html\r\nContent-Length: 20\r\n\r\n' + 'y'.repeat(20);

/* One connection from the client to one address, carrying the steps given in order:
   { host: 'example.com' } sends a request with that Host header (omit host for HTTP/1.0 style),
   { res: true } sends a 200 back on the same connection,
   { resend: true } sends the previous request again with the same sequence number. */
function capture(steps, opts) {
  const port = (opts && opts.port) || 80;
  const frames = [frame({ src: C, dst: S, sp: 50000, dp: port, seq: 1000, ack: 0, flags: 0x02 }),
                  frame({ src: S, dst: C, sp: port, dp: 50000, seq: 5000, ack: 1001, flags: 0x12 })];
  let cseq = 1001, sseq = 5001, last = null;
  steps.forEach(s => {
    if (s.res) {
      frames.push(frame({ src: S, dst: C, sp: port, dp: 50000, seq: sseq, ack: cseq, flags: 0x18, payload: b(RES) }));
      sseq += RES.length;
      return;
    }
    if (s.resend && last) {
      frames.push(frame({ src: C, dst: S, sp: 50000, dp: port, seq: last.seq, ack: last.ack, flags: 0x18, payload: b(last.req) }));
      return;
    }
    const req = 'GET ' + (s.path || '/') + ' HTTP/1.1\r\n' + (s.host ? 'Host: ' + s.host + '\r\n' : '') + 'User-Agent: probe\r\n\r\n';
    last = { req: req, seq: cseq, ack: sseq };
    frames.push(frame({ src: C, dst: S, sp: 50000, dp: port, seq: cseq, ack: sseq, flags: 0x18, payload: b(req) }));
    cseq += req.length;
  });
  const a = [0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xff, 0, 0, 1, 0, 0, 0];
  frames.forEach((f, i) => { a.push(...le32(1700000000 + i), ...le32(i * 1000), ...le32(f.length), ...le32(f.length), ...f); });
  const buf = Buffer.from(a);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
async function table(w, steps, opts) {
  await w.TabSharkApp.loadBuffer(capture(steps, opts), 'requests.pcap');
  await tick(120);
  const P = w.TabSharkInternals.state.packets;
  const r = w.TabSharkPack31.unansweredrequests(P);
  const by = name => r.rows.map(x => x.c).find(c => c[0] === name);
  return { P: P, r: r, by: by };
}
const sumOf = (sum, label) => { const x = (sum || []).find(s => s[0] === label); return x ? x[1] : undefined; };

test('an answered hostname request is not a missing answer', async () => {
  const w = boot();
  const t = await table(w, [{ host: 'example.com' }, { res: true }, { host: 'example.com' }, { res: true }]);
  const row = t.by('example.com');
  assert.ok(row, 'the server row exists');
  assert.equal(row[1], 2, 'two requests');
  assert.equal(row[2], 2, 'two responses on the server row');
  assert.equal(row[3], 0, 'nothing missing');
  assert.equal(sumOf(t.r.sum, 'Servers asked'), 1, 'one server asked');
});

test('the client address never becomes a server row', async () => {
  const w = boot();
  const t = await table(w, [{ host: 'example.com' }, { res: true }, { host: 'example.com' }, { res: true }]);
  const names = t.r.rows.map(x => x.c[0]);
  assert.deepEqual([...names], ['example.com'], 'only the name the request asked for');
  assert.ok(!names.includes(C), 'not the client address');
  assert.ok(!names.includes(S), 'not the server address either, since the name is known');
});

test('a request that really got no answer still reads as missing', async () => {
  const w = boot();
  const t = await table(w, [{ host: 'example.com' }, { res: true }, { host: 'example.com' }]);
  const row = t.by('example.com');
  assert.ok(row, 'the server row exists');
  assert.equal(row[1], 2, 'two requests');
  assert.equal(row[2], 1, 'one answer');
  assert.equal(row[3], 1, 'one still missing');
});

test('two names on one address each keep their own answer', async () => {
  const w = boot();
  const t = await table(w, [{ host: 'a.example' }, { res: true }, { host: 'b.example' }, { res: true }]);
  const a = t.by('a.example'), bb = t.by('b.example');
  assert.ok(a && bb, 'both names have a row');
  assert.deepEqual([...a.slice(1)], [1, 1, 0], 'a.example: one request, one answer, none missing');
  assert.deepEqual([...bb.slice(1)], [1, 1, 0], 'b.example: one request, one answer, none missing');
  assert.equal(sumOf(t.r.sum, 'Servers asked'), 2, 'two servers asked');
});

test('a repeated request is still one request, and its single answer is not lost', async () => {
  const w = boot();
  const t = await table(w, [{ host: 'example.com' }, { res: true }, { host: 'example.com' }, { res: true }, { resend: true }]);
  assert.equal(t.P.filter(p => p.m && p.m.retrans).length, 1, 'the capture holds one retransmission');
  const row = t.by('example.com');
  assert.equal(row[1], 2, 'the repeat is not counted as a third request');
  assert.equal(row[2], 2, 'both requests are still answered');
  assert.equal(row[3], 0, 'nothing missing');
  assert.equal(sumOf(t.r.sum, 'Repeated (not counted)'), 1, 'and the repeat is named');
});

test('a response with no request behind it does not invent a server', async () => {
  const w = boot();
  const t = await table(w, [{ res: true }, { host: 'example.com' }, { res: true }]);
  assert.deepEqual([...t.r.rows.map(x => x.c[0])], ['example.com'], 'only the name that was actually asked');
  const row = t.by('example.com');
  assert.deepEqual([...row.slice(1)], [1, 1, 0], 'one request, its own answer, none missing');
});

test('a request with no Host header falls back to the address it went to', async () => {
  const w = boot();
  const t = await table(w, [{}, { res: true }]);
  const row = t.by(S);
  assert.ok(row, 'the server address is the name when there is no Host header');
  assert.deepEqual([...row.slice(1)], [1, 1, 0], 'one request, one answer, none missing');
  assert.ok(!t.by(C), 'and never the client address');
});

test('control: a capture with no HTTP in it still returns the empty note', async () => {
  const w = boot();
  const t = await table(w, []);
  assert.equal(t.r.rows.length, 0, 'no rows');
  assert.equal(t.r.emptyNote, 'No HTTP requests in this capture.', 'the harness reached the table and it said so');
});
