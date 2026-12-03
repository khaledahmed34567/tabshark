'use strict';
/* Community page on the site. Same Worker endpoints as the app's community dialog:
   /community/* and /notify/list. Nothing new on the server.
   The page reads the site's own session and refreshes its own id token, so app.js needs no new exports. */
(function () {
  var C = window.TS || {};
  var STS = 'https://securetoken.googleapis.com/v1/token';
  var idToken = '', idExp = 0;
  var state = { tab: 'feed', me: null, joined: false, notes: [], threads: [], thread: null, people: null, busy: false };

  var T = {
    t: { en: 'Community', ar: 'المجتمع' },
    sub: { en: 'Talk to other analysts, follow people, and send them analyses. Your email is never shown to anyone.', ar: 'تحدث مع محللين آخرين، تابع الناس، وأرسل لهم التحليلات. لا يظهر بريدك لأي شخص.' },
    feed: { en: 'Discussions', ar: 'النقاشات' },
    people: { en: 'People', ar: 'أشخاص يمكنك متابعتهم' },
    notes: { en: 'Notifications', ar: 'الإشعارات' },
    me: { en: 'Profile and settings', ar: 'الملف والإعدادات' },
    back: { en: 'Back to the site', ar: 'رجوع إلى الموقع' },
    signin: { en: 'Sign in to use the community', ar: 'سجّل الدخول لاستخدام المجتمع' },
    signinBtn: { en: 'Sign in', ar: 'تسجيل الدخول' },
    join: { en: 'Join the community', ar: 'انضم إلى المجتمع' },
    name: { en: 'Display name', ar: 'الاسم الظاهر' },
    handle: { en: 'Your handle', ar: 'معرّفك' },
    handleNote: { en: 'Letters, numbers and _ only, 3 to 20 characters.', ar: 'حروف إنجليزية وأرقام و _ فقط، من 3 إلى 20 حرفًا.' },
    findable: { en: 'Let people find me by my handle', ar: 'اسمح للناس بالعثور علي عبر معرّفي' },
    notify: { en: 'Email me about community activity', ar: 'راسلني عن نشاط المجتمع' },
    save: { en: 'Save settings', ar: 'حفظ الإعدادات' },
    sendCode: { en: 'Send me a code', ar: 'أرسل لي رمزًا' },
    code: { en: 'Email code', ar: 'رمز البريد' },
    joinBtn: { en: 'Join', ar: 'انضم' },
    newTopic: { en: 'New topic', ar: 'موضوع جديد' },
    title: { en: 'Title', ar: 'العنوان' },
    write: { en: 'Write your topic', ar: 'اكتب موضوعك' },
    post: { en: 'Post', ar: 'نشر' },
    cancel: { en: 'Cancel', ar: 'إلغاء' },
    reply: { en: 'Reply', ar: 'رد' },
    writeReply: { en: 'Write a reply', ar: 'اكتب ردًا' },
    more: { en: 'Load more', ar: 'عرض المزيد' },
    noTopics: { en: 'No topics yet. Start the first one.', ar: 'لا توجد مواضيع بعد. ابدأ أول موضوع.' },
    noReplies: { en: 'No replies yet.', ar: 'لا توجد ردود بعد.' },
    replies: { en: 'replies', ar: 'ردود' },
    report: { en: 'Report', ar: 'إبلاغ' },
    del: { en: 'Delete', ar: 'حذف' },
    backT: { en: 'Back', ar: 'رجوع' },
    search: { en: 'Search people by name or handle', ar: 'ابحث عن الأشخاص بالاسم أو المعرّف' },
    find: { en: 'Find', ar: 'بحث' },
    following: { en: 'Following', ar: 'أتابعهم' },
    followers: { en: 'Followers', ar: 'المتابعون' },
    blocked: { en: 'Blocked', ar: 'المحظورون' },
    reqs: { en: 'Requests for you', ar: 'طلبات المتابعة إليك' },
    sent: { en: 'Requests you sent', ar: 'طلبات أرسلتها' },
    accept: { en: 'Accept', ar: 'قبول' },
    reject: { en: 'Reject', ar: 'رفض' },
    unfollow: { en: 'Unfollow', ar: 'إلغاء المتابعة' },
    follow: { en: 'Request to follow', ar: 'طلب متابعة' },
    remove: { en: 'Remove', ar: 'إزالة' },
    block: { en: 'Block', ar: 'حظر' },
    unblock: { en: 'Unblock', ar: 'إلغاء الحظر' },
    cancelReq: { en: 'Cancel request', ar: 'إلغاء الطلب' },
    leave: { en: 'Leave community', ar: 'مغادرة المجتمع' },
    nobody: { en: 'Nobody yet.', ar: 'لا أحد بعد.' },
    noNotes: { en: 'Nothing new.', ar: 'لا جديد.' },
    done: { en: 'Done.', ar: 'تم.' },
    working: { en: 'Working…', ar: 'جارٍ…' },
    err: { en: 'Something went wrong. Try again.', ar: 'حدث خطأ. حاول مرة أخرى.' },
    signinFirst: { en: 'Sign in first.', ar: 'سجّل الدخول أولًا.' },
    joined: { en: 'You are in the community.', ar: 'أنت في المجتمع.' },
    unread: { en: 'unread', ar: 'غير مقروء' },
    justNow: { en: 'just now', ar: 'الآن' }
  };
  function lang() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  function t(k) { var x = T[k]; return x ? (x[lang()] || x.en) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(id) { return document.getElementById(id); }
  function say(msg, ok) { var n = el('cm-msg'); if (n) { n.textContent = msg || ''; n.className = 'msg ' + (ok ? 'ok' : 'err'); } }

  function session() { try { return window.TabSharkSite && window.TabSharkSite.session ? window.TabSharkSite.session() : null; } catch (e) { return null; } }
  async function token() {
    var s = session(); if (!s) throw new Error('nosession');
    if (idToken && Date.now() < idExp) return idToken;
    var r = await fetch(STS + '?key=' + encodeURIComponent(C.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(s.refreshToken) });
    if (!r.ok) throw new Error('refresh');
    var d = await r.json();
    idToken = d.id_token; idExp = Date.now() + (Number(d.expires_in) || 3600) * 1000 - 60000;
    return idToken;
  }
  async function call(path, body) {
    if (window.__TS_COMMUNITY_MOCK__) return window.__TS_COMMUNITY_MOCK__(path, body || {});
    var r = await fetch(C.otpUrl.replace(/\/$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await token() }, body: JSON.stringify(body || {}) });
    var d = null; try { d = await r.json(); } catch (e) { d = {}; }
    if (!r.ok) throw Object.assign(new Error((d && d.code) || 'http'), { code: (d && d.code) || 'gen' });
    return d;
  }

  function shell() {
    return '<div class="panel wide cm-head">' +
      '<h2>' + esc(t('t')) + '</h2><p>' + esc(t('sub')) + '</p>' +
      '<div class="row"><a class="btn ghost" href="#/">' + esc(t('back')) + '</a></div>' +
      '</div>' +
      '<div class="cm-tabs" role="tablist">' + ['feed', 'people', 'notes', 'me'].map(function (k) {
        return '<button type="button" role="tab" data-cm="tab" data-k="' + k + '" data-h="' + k + '" class="' + (state.tab === k ? 'on' : '') + '" aria-selected="' + (state.tab === k) + '">' + esc(t(k)) + '</button>';
      }).join('') + '</div>' +
      '<div id="cm-pane"></div><p class="msg" id="cm-msg" role="status"></p>';
  }
  function userLine(u) {
    return '<span class="cm-a" aria-hidden="true">' + esc((u.name || u.handle || '?').charAt(0).toUpperCase()) + '</span>' +
      '<span class="cm-n" dir="auto"><b>' + esc(u.name || u.handle) + '</b> <span dir="ltr" class="cm-h">@' + esc(u.handle) + '</span></span>';
  }
  function row(u, acts) { return '<li class="cm-p">' + userLine(u) + '<span class="cm-b">' + (acts || '') + '</span></li>'; }
  function b(a, h, label, cls) { return '<button type="button" class="btn ' + (cls || 'ghost') + ' sm" data-cm="' + a + '" data-h="' + esc(h || '') + '">' + esc(t(label)) + '</button>'; }
  function listOf(arr, f) { return arr && arr.length ? '<ul class="cm-l">' + arr.map(f).join('') + '</ul>' : '<p class="note">' + esc(t('nobody')) + '</p>'; }
  function arN(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10 ? n + ' ' + few : n + ' ' + many); }
  function rcN(n) { return lang() === 'ar' ? esc(arN(n, 'رد', 'ردان', 'ردود', 'ردًا')) : esc(n + (n === 1 ? ' reply' : ' replies')); }
  function when(ms) { try { var d = new Date(ms), diff = Date.now() - d.getTime(); if (diff >= 0 && diff < 7 * 864e5) { var ar = lang() === 'ar'; if (diff < 6e4) return esc(t('justNow')); if (diff < 36e5) { var m = Math.floor(diff / 6e4); return ar ? esc('منذ ' + arN(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')) : esc(m + ' min ago'); } if (diff < 864e5) { var h = Math.floor(diff / 36e5); return ar ? esc('منذ ' + arN(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة')) : esc(h + ' hr ago'); } var dy = Math.floor(diff / 864e5); return ar ? esc('منذ ' + arN(dy, 'يوم', 'يومين', 'أيام', 'يومًا')) : esc(dy + (dy === 1 ? ' day ago' : ' days ago')); } var p2 = function (n) { return ('0' + n).slice(-2); }; return '\u2066' + d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + '\u2069'; } catch (e) { return ''; } }

  function feedView() {
    if (state.thread) {
      var th = state.thread.thread, rs = state.thread.replies || [];
      return '<div class="row"><button type="button" class="btn ghost sm" data-cm="dback">' + esc(t('backT')) + '</button></div>' +
        '<article class="cm-topic"><h3 dir="auto">' + esc(th.title) + '</h3><p class="cm-h">' + userLine(th) + ' · ' + when(th.created) + '</p><p class="cm-body" dir="auto">' + esc(th.body) + '</p>' +
        '<div class="row">' + (th.mine ? '<button type="button" class="btn ghost sm danger" data-cm="ddel" data-r="">' + esc(t('del')) + '</button>' : '<button type="button" class="btn ghost sm" data-cm="drep" data-r="">' + esc(t('report')) + '</button>') + '</div></article>' +
        '<h3>' + esc(t('reply')) + ' (' + rs.length + ')</h3>' +
        (rs.length ? '<ul class="cm-l">' + rs.map(function (r) {
          return '<li class="cm-r"><p class="cm-h">' + userLine(r) + ' · ' + when(r.created) + '</p><p class="cm-body" dir="auto">' + esc(r.body) + '</p><div class="row">' +
            (r.mine ? '<button type="button" class="btn ghost sm danger" data-cm="ddel" data-r="' + esc(r.id) + '">' + esc(t('del')) + '</button>' : '<button type="button" class="btn ghost sm" data-cm="drep" data-r="' + esc(r.id) + '">' + esc(t('report')) + '</button>') + '</div></li>';
        }).join('') + '</ul>' : '<p class="note">' + esc(t('noReplies')) + '</p>') +
        '<div class="cm-post"><label>' + esc(t('writeReply')) + '<textarea id="cm-rb" maxlength="1000" rows="3" dir="auto"></textarea></label><div class="row"><button type="button" class="btn primary sm" data-cm="dreply" data-h="' + esc(th.id) + '">' + esc(t('reply')) + '</button></div></div>';
    }
    var rows = (state.threads || []).map(function (x) {
      return '<li class="cm-t"><button type="button" class="cm-tb" data-cm="dopen" data-h="' + esc(x.id) + '"><b dir="auto">' + esc(x.title) + '</b><span class="cm-h">' + esc(x.name || '') + ' @' + esc(x.handle || '') + ' · ' + when(x.created) + ' · ' + rcN(x.replies || 0) + '</span></button></li>';
    }).join('');
    return '<div class="row"><button type="button" class="btn primary sm" data-cm="dnew">' + esc(t('newTopic')) + '</button></div>' +
      '<div id="cm-new" hidden class="cm-post"><label>' + esc(t('title')) + '<input id="cm-dt" maxlength="100" dir="auto"></label><label>' + esc(t('write')) + '<textarea id="cm-db" maxlength="2000" rows="4" dir="auto"></textarea></label><div class="row"><button type="button" class="btn primary sm" data-cm="dpost">' + esc(t('post')) + '</button><button type="button" class="btn ghost sm" data-cm="dcancel">' + esc(t('cancel')) + '</button></div></div>' +
      (rows ? '<ul class="cm-tl">' + rows + '</ul>' : '<p class="note">' + esc(t('noTopics')) + '</p>') +
      (state.cursor ? '<div class="row"><button type="button" class="btn ghost sm" data-cm="dmore" data-h="' + esc(state.cursor) + '">' + esc(t('more')) + '</button></div>' : '');
  }

  function peopleView() {
    var d = state.people || { following: [], followers: [], blocked: [], requests: [], sent: [] };
    var fset = {}; (d.following || []).forEach(function (u) { fset[u.handle] = 1; });
    return '<div class="row"><input id="cm-q" dir="ltr" maxlength="21" placeholder="@handle" aria-label="' + esc(t('search')) + '" autocomplete="off"><button type="button" class="btn sm" data-cm="find">' + esc(t('find')) + '</button></div><div id="cm-res"></div>' +
      ((d.requests || []).length ? '<h3>' + esc(t('reqs')) + ' (' + d.requests.length + ')</h3>' + listOf(d.requests, function (u) { return row(u, b('accept', u.handle, 'accept') + b('reject', u.handle, 'reject')); }) : '') +
      ((d.sent || []).length ? '<h3>' + esc(t('sent')) + ' (' + d.sent.length + ')</h3>' + listOf(d.sent, function (u) { return row(u, b('cancelReq', u.handle, 'cancelReq')); }) : '') +
      '<h3>' + esc(t('following')) + ' (' + (d.following || []).length + ')</h3>' + listOf(d.following, function (u) { return row(u, b('unfollow', u.handle, 'unfollow') + b('block', u.handle, 'block')); }) +
      '<h3>' + esc(t('followers')) + ' (' + (d.followers || []).length + ')</h3>' + listOf(d.followers, function (u) { return row(u, (fset[u.handle] ? '' : b('follow', u.handle, 'follow')) + b('remove', u.handle, 'remove') + b('block', u.handle, 'block')); }) +
      ((d.blocked || []).length ? '<h3>' + esc(t('blocked')) + ' (' + d.blocked.length + ')</h3>' + listOf(d.blocked, function (u) { return row(u, b('unblock', u.handle, 'unblock')); }) : '');
  }

  function notesView() {
    if (!state.notes || !state.notes.length) return '<p class="note">' + esc(t('noNotes')) + '</p>';
    return '<ul class="cm-l">' + state.notes.map(function (n) {
      return '<li class="cm-p' + (n.u ? ' unread' : '') + '"><span class="cm-n" dir="auto"><b>' + esc(n.who) + '</b> ' + esc(n.text || '') + '</span><span class="cm-h">' + when(n.t) + '</span></li>';
    }).join('') + '</ul>';
  }

  function meView() {
    var me = state.me || {};
    if (!state.joined) {
      return '<p class="note">' + esc(t('join')) + '</p>' +
        '<label>' + esc(t('name')) + '<input id="cm-name" maxlength="40" autocomplete="name"></label>' +
        '<label>' + esc(t('handle')) + '<input id="cm-handle" dir="ltr" maxlength="21" placeholder="@handle" autocomplete="off"></label>' +
        '<p class="note">' + esc(t('handleNote')) + '</p>' +
        '<label class="cm-check"><input id="cm-find" type="checkbox"> <span>' + esc(t('findable')) + '</span></label>' +
        '<label class="cm-check"><input id="cm-mail" type="checkbox" checked> <span>' + esc(t('notify')) + '</span></label>' +
        '<div class="row"><button type="button" class="btn primary" data-cm="sendCode">' + esc(t('sendCode')) + '</button></div>' +
        '<div id="cm-codebox" hidden><label>' + esc(t('code')) + '<input id="cm-code" inputmode="numeric" maxlength="6" dir="ltr" autocomplete="one-time-code"></label><div class="row"><button type="button" class="btn primary" data-cm="joinBtn">' + esc(t('joinBtn')) + '</button></div></div>';
    }
    return '<div class="cm-me">' + userLine(me) + '</div>' +
      '<label class="cm-check"><input id="cm-find" type="checkbox"' + (me.findable ? ' checked' : '') + '> <span>' + esc(t('findable')) + '</span></label>' +
      '<label class="cm-check"><input id="cm-mail" type="checkbox"' + (me.notify ? ' checked' : '') + '> <span>' + esc(t('notify')) + '</span></label>' +
      '<div class="row"><button type="button" class="btn primary" data-cm="save">' + esc(t('save')) + '</button></div>' +
      '<div class="row"><button type="button" class="btn ghost sm danger" data-cm="leave">' + esc(t('leave')) + '</button></div>';
  }

  function paint() {
    var p = el('cm-pane'); if (!p) return;
    var s = session();
    var tb = document.querySelector('#v-community .cm-tabs');
    if (tb) tb.hidden = !s;
    if (!s) { p.innerHTML = '<div class="panel"><p>' + esc(t('signinFirst')) + '</p><div class="row"><a class="btn primary" href="#/auth">' + esc(t('signinBtn')) + '</a></div></div>'; return; }
    p.innerHTML = state.tab === 'feed' ? feedView() : state.tab === 'people' ? peopleView() : state.tab === 'notes' ? notesView() : meView();
    wireExtras();
  }
  function wireExtras() {
    function counter(ta) {
      if (!ta || ta.dataset.cc) return; ta.dataset.cc = '1';
      var c = document.createElement('span'); c.className = 'cm-h'; c.dir = 'ltr';
      var upd = function () { c.textContent = ta.value.length + ' / ' + ta.maxLength; };
      ta.addEventListener('input', upd); upd();
      ta.parentNode.insertBefore(c, ta.nextSibling);
    }
    counter(el('cm-db')); counter(el('cm-rb'));
    function ctrlEnter(ta, btn) { if (ta && btn) ta.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); btn.click(); } }); }
    ctrlEnter(el('cm-db'), document.querySelector('[data-cm="dpost"]'));
    ctrlEnter(el('cm-rb'), document.querySelector('[data-cm="dreply"]'));
    var nw = el('cm-new');
    if (nw) nw.addEventListener('keydown', function (e) { if (e.key === 'Escape') nw.hidden = true; });
  }
  function render() {
    var v = el('v-community'); if (!v) return;
    if (!session()) {
      /* signed out: no tab strip, no panes, no community data - just the page heading and a sign-in prompt */
      v.innerHTML = '<div class="panel wide cm-head"><h2>' + esc(t('t')) + '</h2><p>' + esc(t('sub')) + '</p>' +
        '<div class="row"><a class="btn ghost" href="#/">' + esc(t('back')) + '</a></div></div>' +
        '<div class="panel cm-gate"><h3>' + esc(t('signin')) + '</h3>' +
        '<div class="row"><a class="btn primary" href="#/auth">' + esc(t('signinBtn')) + '</a></div></div>';
      return;
    }
    if (!el('cm-tabs-root')) { v.innerHTML = '<div id="cm-tabs-root">' + shell() + '</div>'; }
    else { var tr = el('cm-tabs-root'); tr.innerHTML = shell(); }
    paint();
  }

  async function loadAll() {
    var s = session(); if (!s) { paint(); return; }
    try {
      var me = await call('/community/me');
      state.me = me.me; state.joined = !!(me.me && me.me.handle);
      state.people = { following: me.following || [], followers: me.followers || [], blocked: me.blocked || [], requests: me.requests || [], sent: me.sent || [] };
    } catch (e) { state.joined = false; }
    if (state.joined) {
      try { var n = await call('/notify/list', { read: true }); state.notes = n.items || []; } catch (e) { state.notes = []; }
      try { var d = await call('/community/d/list', {}); state.threads = d.threads || []; state.cursor = d.cursor || ''; } catch (e) { state.threads = []; }
    }
    paint();
  }

  async function act(a, h, node) {
    try {
      if (a === 'tab') { var k = h || (node && node.getAttribute('data-k')); if (!k) return; state.tab = k; state.thread = null; render(); if (k === 'people') { var q0 = el('cm-q'); if (q0) q0.focus(); } return; }
      if (a === 'dnew') { var n = el('cm-new'); if (n) { n.hidden = false; el('cm-dt').focus(); } return; }
      if (a === 'dcancel') { el('cm-new').hidden = true; return; }
      if (a === 'dopen') { state.thread = await call('/community/d/get', { id: h }); paint(); return; }
      if (a === 'dback') { state.thread = null; paint(); return; }
      if (a === 'dpost') { var r1 = await call('/community/d/post', { title: el('cm-dt').value, body: el('cm-db').value }); state.thread = await call('/community/d/get', { id: r1.thread.id }); paint(); say(t('done'), true); return; }
      if (a === 'dreply') { await call('/community/d/reply', { id: h, body: el('cm-rb').value }); state.thread = await call('/community/d/get', { id: h }); paint(); return; }
      if (a === 'dmore') { var dm = await call('/community/d/list', { cursor: h }); state.threads = state.threads.concat(dm.threads || []); state.cursor = dm.cursor || ''; paint(); return; }
      if (a === 'drep') { await call('/community/d/report', { id: state.thread.thread.id, rid: h }); say(t('done'), true); return; }
      if (a === 'ddel') { if (!window.confirm(t('del') + '?')) return; await call('/community/d/delete', { id: state.thread.thread.id, rid: h }); state.thread = null; await loadAll(); return; }
      if (a === 'find') { var q = el('cm-q').value.replace(/^@/, ''); var res = await call('/community/people', { q: q }); var box = el('cm-res'); box.innerHTML = (res.people && res.people.length) ? '<ul class="cm-l">' + res.people.map(function (u) { var acts = u.state === 'following' ? b('unfollow', u.handle, 'unfollow') : u.state === 'pending' ? b('cancelReq', u.handle, 'cancelReq') : u.state === 'incoming' ? (b('accept', u.handle, 'accept') + b('reject', u.handle, 'reject')) : b('follow', u.handle, 'follow'); return row(u, acts); }).join('') + '</ul>' : '<p class="note">' + esc(t('nobody')) + '</p>'; return; }
      var map = { follow: '/community/follow', unfollow: '/community/unfollow', accept: '/community/accept', reject: '/community/reject', cancelReq: '/community/cancel', remove: '/community/remove', block: '/community/block', unblock: '/community/unblock' }; /* the dialog builds these as '/community/' + action, so the names are exact */
      if (map[a]) { await call(map[a], { handle: h }); await loadAll(); say(t('done'), true); return; }
      if (a === 'save') { await call('/community/update', { findable: el('cm-find').checked, notify: el('cm-mail').checked }); say(t('done'), true); return; }
      if (a === 'sendCode') { var j = await call('/community/code', {}); el('cm-codebox').hidden = false; el('cm-code').focus(); say(t('code') + ' \u00b7 ' + (j.masked || ''), true); return; }
      if (a === 'joinBtn') { await call('/community/join', { handle: el('cm-handle').value, name: el('cm-name').value, findable: el('cm-find').checked, notify: el('cm-mail').checked, code: el('cm-code').value, lang: lang() }); await loadAll(); say(t('joined'), true); return; }
      if (a === 'leave') { if (!window.confirm(t('leave') + '?')) return; await call('/community/leave', {}); state.joined = false; render(); return; }
    } catch (e) { say(e && e.code === 'auth' ? t('signinFirst') : t('err'), false); }
  }

  function onCommunity() { return /^#\/community/.test(location.hash || ''); }
  function showCommunity() {
    var v = el('v-community'); if (!v) return;
    ['home', 'auth', 'reset', 'device', 'account', 'support', 'contact', 'verify', 'share', 'how', 'features', 'link'].forEach(function (n) { var s = el('v-' + n); if (s) s.hidden = true; });
    v.hidden = false;
  }
  function route() {
    var v = el('v-community'); if (!v) return false;
    /* leaving the page: hide it so the site's own view shows through again (app.js has already routed) */
    if (!onCommunity()) { if (!v.hidden) { v.hidden = true; window.scrollTo && window.scrollTo(0, 0); } return false; }
    showCommunity();
    setTimeout(function () { if (onCommunity()) showCommunity(); }, 80);
    var nl = el('nav-community'); if (nl) nl.textContent = t('t');
    if (!v._built) { v._built = true; render(); loadAll(); } else { render(); }
    window.scrollTo && window.scrollTo(0, 0);
    return true;
  }
  document.addEventListener('click', function (e) {
    var b2 = e.target.closest && e.target.closest('[data-cm]');
    if (!b2) return;
    e.preventDefault();
    act(b2.getAttribute('data-cm'), b2.getAttribute('data-h'), b2);
  });
  window.addEventListener('hashchange', function () { setTimeout(route, 0); });
  try { new MutationObserver(function () { if (!el('v-community').hidden) render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); } catch (e) { /* one language stays */ }
  window.TabSharkCommunityPage = { route: route, render: render, load: loadAll, setTab: function (k) { state.tab = k; state.thread = null; render(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(route, 0); }); else setTimeout(route, 0);
})();
