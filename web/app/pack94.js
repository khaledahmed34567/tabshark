/* TabShark pack 94 (web + desktop): five new Toolbox tools.
   1. Likely operating system per host, read from the TTL and the first TCP handshake packet.
   2. Packet size distribution, so a capture of mostly tiny or mostly full packets is visible at once.
   3. Hosts that send far more than they receive (the shape of an upload or an exfiltration).
   4. HTTP User-Agent inventory, with the scripted clients called out.
   5. When each host first appeared and last spoke.
   Every tool is built only from the packets already decoded on this device. Nothing leaves it. */
(function () {
  'use strict';
  var T = {};
  function ts(p) { var v = p.rel_t != null ? p.rel_t : 0; return Number(v) || 0; }
  function sec(v) { return v.toFixed(3) + ' s'; }
  function kb(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB'; }
  function isV4(a) { return /^\d+\.\d+\.\d+\.\d+$/.test(a || ''); }
  function ipFilter(a) { return (a && a.indexOf(':') >= 0 ? 'ipv6.addr == ' : 'ip.addr == ') + a; }

  /* ---------- 1. Likely operating system ---------- */
  function initTtl(t) { return t <= 32 ? 32 : t <= 64 ? 64 : t <= 128 ? 128 : 255; }
  function guess(h) {
    var it = initTtl(h.ttl), w = h.win, ws = h.ws, ts_ = h.hasTs;
    if (it === 128) return ['Windows', h.syn ? 'Medium' : 'Low'];
    if (it === 64) {
      if (h.syn) {
        if (w === 65535 && ts_) return ['Apple (macOS or iOS)', 'Medium'];
        if (w === 64240 || w === 29200 || w === 14600 || w === 5840 || w === 5792 || w === 32120 || w === 65160) return ['Linux or Android', 'Medium'];
      }
      return ['Linux, Android or Apple', 'Low'];
    }
    if (it === 255) return ['Network device or older Unix', 'Low'];
    return ['Embedded device or very old system', 'Low'];
  }
  T.os = function (P) {
    var by = {}, order = [];
    P.forEach(function (p, i) {
      var m = p.m || {}, a = m.ipSrc; if (!a || !m.ttl) return;
      var h = by[a];
      if (!h) { h = by[a] = { ip: a, ttl: m.ttl, win: 0, mss: 0, ws: 0, hasTs: false, syn: false, n: 0, idx: i, no: p.no }; order.push(a); }
      h.n++;
      var tc = m.tcp;
      if (tc && (tc.flags & 2) && !(tc.flags & 16) && !h.syn) {
        h.syn = true; h.ttl = m.ttl; h.win = tc.win || 0; h.idx = i; h.no = p.no;
        var o = m.opts || '', mm = /MSS=(\d+)/.exec(o), wm = /WS=(\d+)/.exec(o);
        h.mss = mm ? +mm[1] : 0; h.ws = wm ? +wm[1] : 0; h.hasTs = /TS|Timestamp/i.test(o) || (m.info || '').indexOf('TSval') >= 0;
      }
    });
    var hosts = order.map(function (k) { return by[k]; }).filter(function (h) { return isV4(h.ip) || h.ip.indexOf(':') >= 0; });
    var withSyn = hosts.filter(function (h) { return h.syn; }).length, counts = {};
    var rows = hosts.map(function (h) {
      var g = guess(h); counts[g[0]] = (counts[g[0]] || 0) + 1;
      return { c: [h.ip, g[0], g[1], initTtl(h.ttl) + ' (seen ' + h.ttl + ')', h.syn ? h.win : '-', h.syn && h.mss ? h.mss : '-', h.syn && h.ws ? h.ws : '-'], idx: h.idx, no: h.no, f: ipFilter(h.ip), _n: h.n };
    });
    rows.sort(function (a, b) { return (a.c[2] === 'Medium' ? 0 : 1) - (b.c[2] === 'Medium' ? 0 : 1) || b._n - a._n; });
    var top = '-', tn = 0; Object.keys(counts).forEach(function (k) { if (counts[k] > tn) { tn = counts[k]; top = k; } });
    return {
      sum: [['Hosts that sent packets', hosts.length], ['Seen opening a TCP connection', withSyn], ['Most common guess', top]],
      rows: rows,
      emptyNote: 'No host in this capture sent an IP packet with a TTL, so there is nothing to guess from.'
    };
  };

  /* ---------- 2. Packet size distribution ---------- */
  var BUCKETS = [[0, 64], [65, 127], [128, 255], [256, 511], [512, 1023], [1024, 1399], [1400, 65535]];
  T.sizes = function (P) {
    var b = BUCKETS.map(function (x) { return { lo: x[0], hi: x[1], n: 0, bytes: 0, idx: -1, no: 0 }; }), total = 0, bytes = 0;
    P.forEach(function (p, i) {
      var L = p.origLen || 0, k;
      for (k = 0; k < b.length; k++) if (L >= b[k].lo && L <= b[k].hi) break;
      if (k >= b.length) return;
      b[k].n++; b[k].bytes += L; if (b[k].idx < 0) { b[k].idx = i; b[k].no = p.no; }
      total++; bytes += L;
    });
    var mx = Math.max.apply(null, b.map(function (x) { return x.n; })) || 1;
    var rows = b.filter(function (x) { return x.n > 0; }).map(function (x) {
      var share = total ? x.n / total : 0, bar = new Array(Math.max(1, Math.round(x.n / mx * 24)) + 1).join('\u2588');
      var label = x.hi >= 65535 ? x.lo + ' bytes and up' : x.lo + ' to ' + x.hi + ' bytes';
      return { c: [label, x.n, Math.round(share * 1000) / 10 + '%', kb(x.bytes), bar], idx: x.idx, no: x.no, f: x.hi >= 65535 ? 'frame.len >= ' + x.lo : 'frame.len >= ' + x.lo + ' && frame.len <= ' + x.hi };
    });
    var small = b[0].n + b[1].n, big = b[5].n + b[6].n;
    var shape = !total ? '-' : small / total > 0.7 ? 'Mostly small packets' : big / total > 0.5 ? 'Mostly large packets' : 'Mixed sizes';
    return {
      sum: [['Packets', total], ['Total size', kb(bytes)], ['Average packet', total ? Math.round(bytes / total) + ' B' : '-'], ['Shape', shape]],
      rows: rows,
      emptyNote: 'This capture has no packets.'
    };
  };

  /* ---------- 3. Hosts that send far more than they receive ---------- */
  T.updown = function (P) {
    var by = {}, order = [];
    P.forEach(function (p, i) {
      var m = p.m || {}, s = m.ipSrc, d = m.ipDst; if (!s || !d) return;
      var L = p.origLen || 0;
      var a = by[s] || (by[s] = { ip: s, out: 0, inn: 0, idx: i, no: p.no, peers: {} });
      var b = by[d] || (by[d] = { ip: d, out: 0, inn: 0, idx: i, no: p.no, peers: {} });
      if (order.indexOf(s) < 0) order.push(s);
      if (order.indexOf(d) < 0) order.push(d);
      a.out += L; b.inn += L;
      a.peers[d] = (a.peers[d] || 0) + L;
    });
    var all = order.map(function (k) { return by[k]; });
    var rows = all.filter(function (h) { return h.out >= 10240 && h.out >= 3 * Math.max(h.inn, 1); });
    rows.sort(function (a, b) { return b.out - a.out; });
    return {
      sum: [['Hosts seen', all.length], ['Sending far more than receiving', rows.length], ['Largest sender', rows.length ? rows[0].ip : '-']],
      rows: rows.map(function (h) {
        var best = '', bn = 0; Object.keys(h.peers).forEach(function (k) { if (h.peers[k] > bn) { bn = h.peers[k]; best = k; } });
        return { c: [h.ip, kb(h.out), kb(h.inn), h.inn ? (h.out / h.inn).toFixed(1) + 'x' : 'all out', best], idx: h.idx, no: h.no, f: 'ip.src == ' + h.ip };
      }),
      emptyNote: 'No host sent at least three times what it received (and at least 10 KB). Nothing here looks like a large upload.'
    };
  };

  /* ---------- 4. HTTP User-Agent inventory ---------- */
  var SCRIPTED = /curl\/|wget\/|python-requests|python-urllib|aiohttp|go-http-client|powershell|libwww|nikto|sqlmap|masscan|nmap|zgrab|java\/|okhttp|httpclient|scrapy|hydra/i;
  function text(d, a, b) { var s = ''; for (var i = a; i < b && i < d.length && i < a + 2048; i++) s += String.fromCharCode(d[i]); return s; }
  T.useragents = function (P) {
    var by = {}, order = [], reqs = 0;
    P.forEach(function (p, i) {
      var m = p.m || {}, tc = m.tcp; if (!tc || !m.method || !p.data || !(tc.pe > tc.ps)) return;
      var s = text(p.data, tc.ps, tc.pe), mm = /\r\nUser-Agent:[ \t]*([^\r\n]+)/i.exec(s);
      reqs++;
      var ua = mm ? mm[1].trim().slice(0, 200) : '(none sent)', key = m.ipSrc + '|' + ua, r = by[key];
      if (!r) { r = by[key] = { ip: m.ipSrc, ua: ua, n: 0, idx: i, no: p.no }; order.push(key); }
      r.n++;
    });
    var rows = order.map(function (k) { return by[k]; });
    rows.forEach(function (r) { r.flag = r.ua === '(none sent)' ? 'No User-Agent' : SCRIPTED.test(r.ua) ? 'Scripted client' : ''; });
    rows.sort(function (a, b) { return (b.flag ? 1 : 0) - (a.flag ? 1 : 0) || b.n - a.n; });
    var uas = {}, scripted = 0; rows.forEach(function (r) { uas[r.ua] = 1; if (r.flag === 'Scripted client') scripted++; });
    return {
      sum: [['HTTP requests read', reqs], ['Different User-Agents', Object.keys(uas).length], ['Scripted clients', scripted]],
      rows: rows.map(function (r) { return { c: [r.ip, r.ua, r.n, r.flag || '-'], idx: r.idx, no: r.no, f: 'ip.src == ' + r.ip + ' && http.request.method' }; }),
      emptyNote: 'No plain HTTP request was found. Encrypted traffic (HTTPS) hides the User-Agent, so it cannot be listed.'
    };
  };

  /* ---------- 5. When each host first appeared ---------- */
  T.firstseen = function (P) {
    var by = {}, order = [];
    P.forEach(function (p, i) {
      var m = p.m || {}, t = ts(p);
      [m.ipSrc, m.ipDst].forEach(function (a, k) {
        if (!a) return;
        var h = by[a];
        if (!h) { h = by[a] = { ip: a, first: t, last: t, n: 0, sent: 0, idx: i, no: p.no }; order.push(a); }
        h.last = t; h.n++; if (k === 0) h.sent++;
      });
    });
    var rows = order.map(function (k) { return by[k]; });
    var end = P.length ? ts(P[P.length - 1]) : 0, late = rows.filter(function (h) { return end > 0 && h.first > end * 0.5; }).length;
    return {
      sum: [['Hosts', rows.length], ['Capture length', sec(end)], ['Appeared in the second half', late]],
      rows: rows.map(function (h) { return { c: [h.ip, sec(h.first), sec(h.last), sec(h.last - h.first), h.n, h.sent ? 'Yes' : 'No (only received)'], idx: h.idx, no: h.no, f: ipFilter(h.ip) }; }),
      emptyNote: 'No IP hosts were found in this capture.'
    };
  };

  window.TabSharkPack94 = T;
  var KIT = window.TabSharkKit; if (!KIT || !window.TabSharkToolbox) return;

  var COMMON = {
    'Host': 'المضيف', 'Packets': 'الحزم', 'Bytes': 'البايتات', 'Yes': 'نعم', 'Hosts': 'المضيفون', 'Packet': 'الحزمة',
    'Medium': 'متوسطة', 'Low': 'منخفضة', 'High': 'عالية'
  };
  function tr(o) { var r = {}; Object.keys(COMMON).forEach(function (k) { r[k] = COMMON[k]; }); Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; }

  KIT.define({
    id: 'p94os', n: 'Likely operating system per host', ar: 'نظام التشغيل المرجّح لكل مضيف',
    cols: ['Host', 'Likely system', 'Confidence', 'Starting TTL', 'TCP window', 'MSS', 'Window scale'],
    desc: 'Every system picks its own starting TTL and its own first TCP window, so the handshake gives it away. This is a guess from those two clues, not proof: a router, a VPN or a tuned machine can change them. Hosts seen opening a TCP connection get a better guess than hosts seen only by their TTL.',
    descAr: 'كل نظام يختار قيمة TTL البدائية ونافذة TCP الأولى بطريقته، فيكشف التصافح عنه. هذا تخمين من هاتين الإشارتين وليس إثباتًا: الموجّه أو الشبكة الخاصة الافتراضية أو جهاز معدَّل قد يغيّرها. المضيفون الذين شوهدوا يفتحون اتصال TCP يحصلون على تخمين أدق ممن عُرفوا من TTL فقط.',
    tr: tr({
      'Likely system': 'النظام المرجّح', 'Confidence': 'الثقة', 'Starting TTL': 'TTL البدائي', 'TCP window': 'نافذة TCP', 'MSS': 'MSS', 'Window scale': 'مقياس النافذة',
      'Hosts that sent packets': 'مضيفون أرسلوا حزمًا', 'Seen opening a TCP connection': 'شوهدوا يفتحون اتصال TCP', 'Most common guess': 'التخمين الأكثر',
      'Windows': 'ويندوز', 'Apple (macOS or iOS)': 'آبل (macOS أو iOS)', 'Linux or Android': 'لينكس أو أندرويد', 'Linux, Android or Apple': 'لينكس أو أندرويد أو آبل',
      'Network device or older Unix': 'جهاز شبكة أو يونكس قديم', 'Embedded device or very old system': 'جهاز مدمج أو نظام قديم جدًا'
    }),
    fn: T.os
  });
  KIT.define({
    id: 'p94sizes', n: 'Packet size distribution', ar: 'توزيع أحجام الحزم',
    cols: ['Size range', 'Packets', 'Share', 'Bytes', 'Bar'],
    desc: 'How many packets fall into each size range. A capture full of tiny packets is mostly acknowledgements, pings or chatty protocols. A capture full of packets near 1,500 bytes is mostly bulk transfer. Click a row to filter the list to that range.',
    descAr: 'كم حزمة تقع في كل نطاق حجم. التقاط مليء بالحزم الصغيرة معظمه إقرارات أو بينغ أو بروتوكولات ثرثارة. والتقاط مليء بحزم قرب 1500 بايت معظمه نقل ملفات كبيرة. اضغط على صف لتصفية القائمة على هذا النطاق.',
    tr: tr({
      'Size range': 'نطاق الحجم', 'Share': 'النسبة', 'Bar': 'الشريط', 'Total size': 'الحجم الكلي', 'Average packet': 'متوسط الحزمة', 'Shape': 'الشكل',
      'Mostly small packets': 'معظمها حزم صغيرة', 'Mostly large packets': 'معظمها حزم كبيرة', 'Mixed sizes': 'أحجام متنوعة'
    }),
    fn: T.sizes
  });
  KIT.define({
    id: 'p94updown', n: 'Hosts that send far more than they receive', ar: 'مضيفون يرسلون أكثر بكثير مما يستقبلون',
    cols: ['Host', 'Sent', 'Received', 'Ratio', 'Biggest destination'],
    desc: 'Most devices download more than they upload. A host that sent at least three times what it received (and at least 10 KB) may be backing up, streaming a call, serving a file, or leaking data. Look at the biggest destination to tell which.',
    descAr: 'معظم الأجهزة تنزّل أكثر مما ترفع. المضيف الذي أرسل ثلاثة أضعاف ما استقبل على الأقل (و10 كيلوبايت على الأقل) قد يكون يأخذ نسخة احتياطية أو يبث مكالمة أو يقدّم ملفًا أو يسرّب بيانات. انظر إلى أكبر وجهة لتعرف.',
    tr: tr({
      'Sent': 'المُرسَل', 'Received': 'المُستقبَل', 'Ratio': 'النسبة', 'Biggest destination': 'أكبر وجهة', 'Hosts seen': 'مضيفون ظهروا',
      'Sending far more than receiving': 'يرسلون أكثر بكثير', 'Largest sender': 'أكبر مُرسِل', 'all out': 'كله مُرسَل'
    }),
    fn: T.updown
  });
  KIT.define({
    id: 'p94ua', n: 'HTTP User-Agent inventory', ar: 'قائمة User-Agent في HTTP',
    cols: ['Client', 'User-Agent', 'Requests', 'Note'],
    desc: 'The User-Agent says which program made each plain HTTP request: a browser, a phone app, or a script. Scripted clients and requests with no User-Agent are listed first, because those are the ones worth a second look. HTTPS hides this header, so only plain HTTP shows here.',
    descAr: 'يوضح User-Agent أي برنامج أرسل كل طلب HTTP عادي: متصفح أو تطبيق هاتف أو سكربت. العملاء الآليون والطلبات بلا User-Agent تأتي أولًا لأنها تستحق نظرة ثانية. يخفي HTTPS هذا الحقل، فلا يظهر هنا إلا HTTP العادي.',
    tr: tr({
      'Client': 'العميل', 'User-Agent': 'User-Agent', 'Requests': 'الطلبات', 'Note': 'ملاحظة', 'HTTP requests read': 'طلبات HTTP المقروءة',
      'Different User-Agents': 'قيم User-Agent مختلفة', 'Scripted clients': 'عملاء آليون', 'Scripted client': 'عميل آلي', 'No User-Agent': 'بلا User-Agent', '(none sent)': '(لم يُرسَل)'
    }),
    fn: T.useragents
  });
  KIT.define({
    id: 'p94first', n: 'When each host first appeared', ar: 'متى ظهر كل مضيف لأول مرة',
    cols: ['Host', 'First seen', 'Last seen', 'Active for', 'Packets', 'Sent anything'],
    desc: 'The moment each address first showed up and last spoke, in seconds from the start of the capture. A host that appears late in a capture, or only briefly, is often a device that joined, a one-off visitor, or a scan.',
    descAr: 'اللحظة التي ظهر فيها كل عنوان لأول مرة وآخر مرة تكلم فيها، بالثواني من بداية الالتقاط. المضيف الذي يظهر متأخرًا أو لفترة وجيزة غالبًا جهاز انضم أو زائر عابر أو فحص.',
    tr: tr({
      'First seen': 'أول ظهور', 'Last seen': 'آخر ظهور', 'Active for': 'مدة النشاط', 'Sent anything': 'أرسل شيئًا', 'No (only received)': 'لا (استقبل فقط)',
      'Capture length': 'طول الالتقاط', 'Appeared in the second half': 'ظهروا في النصف الثاني'
    }),
    fn: T.firstseen
  });
})();
