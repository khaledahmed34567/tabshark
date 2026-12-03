'use strict';
/* The words on the How to use page. Kept here so the page can be edited without touching app.js,
   and so both languages sit next to each other. Steps describe what the app does today. */
window.TabSharkHow = {
  lead: {
    en: 'Six steps from a capture file on your computer to a reading you can explain. The two videos at the end show the same thing on screen.',
    ar: 'ست خطوات من ملف الالتقاط على جهازك إلى قراءة تعرف تشرحها. الفيديوهان في الأسفل يعرضان نفس الشيء على الشاشة.'
  },
  cta: [
    { href: '/app/', cls: 'btn', en: 'Open TabShark in the browser', ar: 'افتح TabShark في المتصفح' },
    { href: 'store', cls: 'btn ghost', en: 'Get it on the Microsoft Store', ar: 'احصل عليه من متجر مايكروسوفت' },
    { href: '#/features', cls: 'btn ghost', en: 'What it does today', ar: 'ما يفعله اليوم' }
  ],
  steps: [
    {
      t: { en: 'Open TabShark', ar: 'افتح TabShark' },
      p: {
        en: 'Open it in a browser on a computer with the first button above. Or install the Windows app from the Microsoft Store: the same app and the same tools, and it works offline. The web version needs a desktop browser, so a phone shows a short note instead of the analyzer.',
        ar: 'افتحه في متصفح على جهاز كمبيوتر بالزر الأول بالأعلى. أو ثبّت تطبيق ويندوز من متجر مايكروسوفت: نفس التطبيق ونفس الأدوات، ويعمل بدون إنترنت. نسخة الويب تحتاج متصفح كمبيوتر، فعلى الهاتف تظهر ملاحظة قصيرة بدل المحلل.'
      }
    },
    {
      t: { en: 'Load a capture', ar: 'حمّل ملف الالتقاط' },
      p: {
        en: 'Drag a capture file anywhere on the page, or press Open capture and pick it. No file yet? Press Load sample capture: it holds ARP, DNS, a TCP handshake, HTTP, UDP, ICMP, TLS and a TCP reset. The file is read inside your browser and never uploaded.',
        ar: 'اسحب ملف الالتقاط إلى أي مكان في الصفحة، أو اضغط Open capture واختره. لا يوجد ملف بعد؟ اضغط Load sample capture، وفيه ARP و DNS ومصافحة TCP و HTTP و UDP و ICMP و TLS وإعادة تعيين TCP. الملف يُقرأ داخل متصفحك ولا يُرفع أبداً.'
      },
      code: ['sample.pcap', 'capture.pcapng']
    },
    {
      t: { en: 'Filter to what matters', ar: 'رشّح ما يهمك' },
      p: {
        en: 'Type in the filter bar or tap a chip. Combine terms with && and ||, negate with !, compare with ==, !=, > and <. Plain words search the packet list, and find inside packets moves you between matches.',
        ar: 'اكتب في شريط الفلتر أو اضغط أحد الأزرار الجاهزة. ادمج الشروط بـ ⁦&&⁩، أو اعطف بـ ⁦||⁩، وانفِ بـ ⁦!⁩، وقارن بـ ⁦== != > <⁩. الكلمات العادية تبحث في قائمة الحزم، والبحث داخل الحزم ينقلك بين النتائج.'
      },
      code: ['tcp', 'dns', 'tcp.port == 80', 'http && !arp']
    },
    {
      t: { en: 'Read one packet', ar: 'اقرأ حزمة واحدة' },
      p: {
        en: 'Select a row. The protocol tree decodes every layer from Ethernet up to the application, the hex and ASCII pane shows the raw bytes, and clicking a field lights up its bytes, and the other way round. The arrow keys, PageUp, PageDown, Home and End move through the list.',
        ar: 'اختر صفاً. شجرة البروتوكول تفكّ كل طبقة من Ethernet حتى التطبيق، ولوحة hex و ASCII تعرض البايتات الخام، والضغط على حقل يضيء بايتاته والعكس صحيح. مفاتيح الأسهم و PageUp و PageDown و Home و End تنقلك في القائمة.'
      }
    },
    {
      t: { en: 'Go deeper with the Toolbox', ar: 'تعمّق مع صندوق الأدوات' },
      p: {
        en: 'The Toolbox gathers the analysis tools and groups them: threat hunting, visual tools, capture tools, tools for the selected packet, session and notes, and calculators and lookups. Every tool works on the capture you already opened and says in one line what it does.',
        ar: 'صندوق الأدوات يجمع أدوات التحليل في مجموعات: البحث عن التهديدات، والأدوات المرئية، وأدوات الالتقاط، وأدوات الحزمة المحددة، والجلسة والملاحظات، والحاسبات والبحث. كل أداة تعمل على الالتقاط الذي فتحته بالفعل وتقول في سطر واحد ما تفعله.'
      }
    },
    {
      t: { en: 'Your account', ar: 'حسابك' },
      p: {
        en: 'TabShark needs an account to open the app. Signing up is free and takes an email and a password; a short code by email confirms each new device. Your saved filters and language follow you between devices. The interface is Arabic and English, including right-to-left, and you can link the Telegram bot for sign-in codes.',
        ar: 'TabShark يحتاج حساباً لفتح التطبيق. التسجيل مجاني ويحتاج بريداً وكلمة مرور، ورمز قصير بالبريد يؤكد كل جهاز جديد. فلاترك المحفوظة ولغتك تنتقل معك بين أجهزتك. الواجهة عربية وإنجليزية بما فيها الاتجاه من اليمين لليسار، وتقدر تربط بوت Telegram لرموز الدخول.'
      }
    }
  ],
  need: {
    t: { en: 'What you need', ar: 'ما تحتاجه' },
    items: [
      { en: 'A computer with Chrome, Edge or Firefox, or the Windows app', ar: 'جهاز كمبيوتر عليه Chrome أو Edge أو Firefox، أو تطبيق ويندوز' },
      { en: 'A capture file, or the sample capture inside the app', ar: 'ملف التقاط، أو الملف التجريبي داخل التطبيق' },
      { en: 'A free account, which needs only an email and a password. Captures stay on your device and are never uploaded', ar: 'حساب مجاني، يكفي له بريد وكلمة مرور. ملفات الالتقاط تبقى على جهازك ولا تُرفع أبداً' }
    ]
  },
  videos: {
    t: { en: 'Watch it on screen', ar: 'شاهده على الشاشة' },
    p: {
      en: 'Arabic first, then English. Both use the sample capture, so you can follow along with the same file.',
      ar: 'العربية أولاً ثم الإنجليزية. كلاهما على الملف التجريبي، فتستطيع أن تتابع بنفس الملف.'
    }
  },
  more: {
    t: { en: 'Next', ar: 'بعد ذلك' },
    links: [
      { href: '#/features', en: 'What TabShark does today', ar: 'ما يفعله TabShark اليوم' },
      { href: '#/link', en: 'Link your Telegram', ar: 'اربط Telegram' },
      { href: '#/support', en: 'Ask for help', ar: 'اطلب مساعدة' }
    ]
  }
};

/* Render into the page. Runs on load and again whenever the site switches language. */
(function () {
  var D = window.TabSharkHow;
  function lang() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  function L(x) { return (x && (x[lang()] || x.en)) || ''; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function store() { try { return (window.TS && window.TS.storeUrl) || '#'; } catch (e) { return '#'; } }

  function render() {
    var root = document.getElementById('v-how'); if (!root) return;
    var lg = lang();
    var lead = document.getElementById('how-lead'); if (lead) lead.textContent = L(D.lead);

    var cta = document.getElementById('how-cta');
    if (cta) {
      cta.textContent = '';
      D.cta.forEach(function (c) {
        var a = el('a', c.cls, L(c));
        a.href = c.href === 'store' ? store() : c.href;
        if (c.href === 'store' || c.href === '/app/') { a.target = '_blank'; a.rel = 'noopener'; }
        cta.appendChild(a);
      });
    }

    var ol = document.getElementById('how-steps');
    if (ol) {
      ol.textContent = '';
      D.steps.forEach(function (s, i) {
        var li = el('li', 'how-step');
        var h = el('h3', null);
        h.appendChild(el('span', 'how-n', String(i + 1)));
        h.appendChild(el('span', null, L(s.t)));
        li.appendChild(h);
        li.appendChild(el('p', null, L(s.p)));
        if (s.code && s.code.length) {
          var row = el('div', 'how-code');
          s.code.forEach(function (c) { var k = el('code', null, c); k.dir = 'ltr'; row.appendChild(k); });
          li.appendChild(row);
        }
        ol.appendChild(li);
      });
    }

    var nt = document.getElementById('how-need-t'); if (nt) nt.textContent = L(D.need.t);
    var nl = document.getElementById('how-need');
    if (nl) { nl.textContent = ''; D.need.items.forEach(function (x) { nl.appendChild(el('li', null, L(x))); }); }

    var vt = document.getElementById('how-v-t'); if (vt) vt.textContent = L(D.videos.t);
    var vp = document.getElementById('how-v-p'); if (vp) vp.textContent = L(D.videos.p);

    var mt = document.getElementById('how-more-t'); if (mt) mt.textContent = L(D.more.t);
    var ml = document.getElementById('how-more');
    if (ml) {
      ml.textContent = '';
      D.more.links.forEach(function (x) {
        var a = el('a', 'btn ghost', L(x)); a.href = x.href; ml.appendChild(a);
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  try {
    new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  } catch (e) { /* one language stays */ }
})();
