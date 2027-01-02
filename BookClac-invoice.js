/* BookClac — نافذة الفاتورة الجديدة (تتحمّل عند الحاجة) */
/* ===== الفاتورة الجديدة (PDF) — أدمن فقط ===== */
(function () {
  if (window.__bkNewInvoiceLoaded) return;
  window.__bkNewInvoiceLoaded = true;

  var NV = { rows: [], fileName: '', colName: '', dom: null };

  function bkSyn(x) {
    var s = String(x == null ? '' : x);
    /* قاموس المرادفات (على مستوى الكلمة) */
    s = s.replace(/(^|\s)(القمه|قمه)(?=\s|$)/g, '$1توب');
    s = s.replace(/(^|\s)(بلاس|بلص)(?=\s|$)/g, '$1بلس');
    s = s.replace(/رياضيات|رياضه|رياضة|ماث|ماس/g, 'حساب');
    s = s.replace(/إنجليزي|انجليزى|انجليزي/gi, 'انجليزي');
    s = s.replace(/bit\s*by\s*bit|bitbybit|\bbit\b/gi, 'بت');
    s = s.replace(/(^|\s)(جيم|gem)(?=\s|$)/gi, '$1انجليزي');
    /* «مواد» = «دراسات» — مرادف في الاتجاهين (بحث/مقارنة/فاتورة) */
    s = s.replace(/(^|\s)(مواد|المواد)(?=\s|$)/g, '$1دراسات');
    s = s.replace(/\benglish\b|\beng\b/gi, 'انجليزي');
    var _t = s.split(/\s+/), _seen = {}, _o = [];
    for (var _i = 0; _i < _t.length; _i++) { if (!_t[_i]) continue; if (_seen[_t[_i]]) continue; _seen[_t[_i]] = 1; _o.push(_t[_i]); }
    s = _o.join(' ');
    s = s.replace(/لافي\s*الكتب\s*رو[ويى]/g, 'لافي').replace(/لافى\s*الكتب\s*رو[ويى]/g, 'لافي');
    return s;
  }
  /* «مواد» تتكتب «دراسات» في عمود المادة — تطبيع للعرض والكتابة */
  function subjNorm(v) {
    var t = String(v == null ? '' : v).trim();
    if (!t) return '';
    return t.replace(/(^|\s)(مواد|المواد)(?=\s|$)/g, '$1دراسات').replace(/\s+/g, ' ').trim();
  }

  function nvNorm(x) {
    x = String(x == null ? '' : x);
    x = x.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    x = x.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
    x = x.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');
    x = x.replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0621/g, '');
    x = x.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    x = x.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    x = x.replace(/ترم\s*(اول|تاني|تانى|ثاني|ثانى|ثالث|1|2|3)(?=\s|$)/g, ' ');
    x = x.replace(/(^|\s)(اول|تاني|تانى|ثاني|ثانى|ثالث)\s*ترم(?=\s|$)/g, ' ');
    x = x.replace(/(^|\s)([1-9])([بع])(?=\s|$)/g, '$1$2$3');
    /* في مقارنة الأسماء: «القطه/القمه = توب» بس. باقي القاموس للبحث، والاسم المخزّن زي الفاتورة بالحرف */
    x = x.replace(/(^|\s)(القمه|قمه)(?=\s|$)/g, '$1توب');
    return x.toLowerCase().replace(/\s+/g, ' ').trim();
  }
  /* توحيد قيمة الصف للمقارنة جوه بانل الفاتورة (نفس منطق bkGradeKey2) */
  function nvGKey(v) {
    var t = String(v == null ? '' : v).replace(/[\uD800-\uDFFF\u2B05\uFE0F\u2190-\u21FF\u2600-\u27BF]/g, ' ');
    var k = nvNorm(t);
    var m = k.match(/^(ب|ع)\s*([1-9])$/);
    if (m) {
      var o2 = { '1': 'الاول', '2': 'الثاني', '3': 'الثالث', '4': 'الرابع', '5': 'الخامس', '6': 'السادس' };
      return (m[1] === 'ب' ? 'الصف ' + (o2[m[2]] || m[2]) + ' الابتدايي' : 'الصف ' + (o2[m[2]] || m[2]) + ' الاعدادي');
    }
    m = k.match(/^كج\s*([12])$/);
    if (m) return m[1] === '1' ? 'كي جي ون 1' : 'كي جي تو 2';
    m = k.match(/^عام\s*([123])/);
    if (m) return 'الثانويه العامه ' + ({ '1': '(اولي ثانوي)', '2': '(تانيه ثانوي)', '3': '(تالته ثانوي)' }[m[1]] || '');
    if (/^تاسيس/.test(k)) return 'كتب التاسيس';
    return k;
  }
  function nvGradeKey(v) {
    var t = nvNorm(v);
    var m = t.match(/(^|\s)([بعت])\s*([0-9]+)(\s|$)/); if (m) return m[2] + m[3];
    m = t.match(/(^|\s)([0-9]+)\s*([بعت])(\s|$)/); if (m) return m[3] + m[2];
    m = t.match(/عام\s*([0-9]+)/); if (m) return 'عام ' + m[1];
    if (t.indexOf('تاسيس') > -1) return 'تاسيس';
    return t;
  }
  function toast(t, c, ms) { if (typeof bkToast === 'function') bkToast(t, c || 'ok', ms || 9000); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function adminOn() { var c = document.getElementById('priceTypeCheckbox'); return !!(c && c.checked); }
  function data() { try { return (typeof globalExcelData !== 'undefined' && globalExcelData) ? globalExcelData : []; } catch (e) { return []; } }
  function fmt2(n) { var v = Number(n); return isFinite(v) ? v.toFixed(2) : ''; }
  /* أيقونة تحذير SVG (مش إيموجي) — أحمر واضح ومنفصلة عن النص */
  function bkWarnSvg(px, amber) {
    var z = px || 12;
    var c = amber ? '#b45309' : '#b91c1c';
    var f = amber ? '#fffbeb' : '#fef2f2';
    return '<svg class="bkWarnIco" viewBox="0 0 24 24" width="' + z + '" height="' + z + '" aria-hidden="true" focusable="false">' +
      '<path d="M12 3.4 1.9 20.9h20.2L12 3.4z" fill="' + f + '" stroke="' + c + '" stroke-width="1.9" stroke-linejoin="round"/>' +
      '<path d="M12 9.1v5.1" stroke="' + c + '" stroke-width="2.1" stroke-linecap="round"/>' +
      '<circle cx="12" cy="17.7" r="1.2" fill="' + c + '"/></svg>';
  }
  /* أصفر = محتاج اختيار المستخدم · أحمر = مشكلة/اختلاف */
  function bkWarnIsAmber(t) {
    var x = String(t || '');
    return /محتاج اختيار|صنف جديد|تأكد من الـ|غيّره|غيره/.test(x);
  }
  /* اسم العرض للعميل: تنظيف من الأسهم والإيموجي و«خلص» — عرض بس، والقيمة اللي بتتحفظ ما بتتغيّرش */
  function bkClean(x) {
    try { var BM = window.BookMatch; if (BM && BM.cleanName) return BM.cleanName(x); } catch (e) {}
    return String(x == null ? '' : x);
  }
  /* اسم العميل في الكارت = الدار + المادة + الصف (منظّفين). لو أقل من جزئين نرجع لاسم السطر المنظّف */
  function bkCustName(r) {
    if (!r) return '';
    try {
      var BM = window.BookMatch;
      if (BM && BM.composeName) {
        var nm = BM.composeName({ publisher: r.pubName, subject: r.subjName, grade: r.gradeName, rawName: r.name });
        if (nm) return nm;
      }
    } catch (e) {}
    return bkClean(r.name);
  }
  function arDigits(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }); }

  /* ---------- اسم عمود الفاتورة: فاتورة شراء - <دار> <تاريخ> - <رقم> ---------- */
  function nextInvNumber() {
    var max = 0;
    try {
      [].slice.call(document.querySelectorAll('#bkPayInvoice option')).forEach(function (o) {
        var m = String(o.textContent || '').match(/(\d+)\s*$/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
    } catch (e0) {}
    data().forEach(function (it) {
      if (!it || !it.invQty) return;
      Object.keys(it.invQty).forEach(function (k) {
        var m = String(k).match(/(\d+)\s*$/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
    });
    return max + 1;
  }
  function dominantPublisher(rows) {
    var c = {};
    rows.forEach(function (r) { var p = String((r.match && r.match.publisher) || r.pubName || '').trim(); if (p) c[p] = (c[p] || 0) + 1; });
    var best = '', n = 0;
    Object.keys(c).forEach(function (k) { if (c[k] > n) { n = c[k]; best = k; } });
    return best;
  }
  function todayShort() {
    var d = new Date();
    return ('0' + d.getDate()).slice(-2) + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }
  function pad2(n) { return ('0' + n).slice(-2); }
  function invCodeFromLines(lines) {
    for (var i = 0; i < Math.min(lines.length, 8); i++) {
      var m = String(lines[i] || '').match(/\b([A-Za-z]\s?-?\s?\d{3,6})\b/);
      if (m) return m[1].replace(/\s+/g, '').toUpperCase();
    }
    return '';
  }
  function invDateFromLines(lines) {
    for (var i = 0; i < Math.min(lines.length, 10); i++) {
      var L = arDigits(String(lines[i] || ''));
      var d = L.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
      if (d) {
        var t = L.match(/(\d{1,2}):(\d{2})/);
        return pad2(d[1]) + '-' + pad2(d[2]) + (t ? (' ' + pad2(t[1]) + ':' + t[2]) : '');
      }
    }
    return '';
  }
  /* ===== خصم الناشر: قيمة ثابتة لكل دار، مخزّنة، ومش بتتحسب من الأسعار ===== */
  function bkPubDiscMap() {
    try { var m = JSON.parse(localStorage.getItem('bkPubDisc') || '{}'); return (m && typeof m === 'object') ? m : {}; } catch (e) { return {}; }
  }
  function bkPubDiscSave(m) { try { localStorage.setItem('bkPubDisc', JSON.stringify(m)); } catch (e) {} }
  function bkPubDiscSeed() {
    var m = bkPubDiscMap(), changed = false;
    /* [2/1] ترقية مرة واحدة: نسب الدور بقت زي ما في الشيت اللي اعتمده صاحب المكتبة.
       بتحصل مرة واحدة بس — أي تغيير يعمله المستخدم بعدها بيفضل زي ما هو. */
    try {
      if (!localStorage.getItem('bkPubDiscV3')) {
        /* المصدر الواحد: جدول النسب اللي في الصفحة. ولو مش متاح (نسخة قديمة) بنستخدم نسخة مطابقة له */
        var CANON = (window.bkPubDiscTable && typeof window.bkPubDiscTable === 'object') ? window.bkPubDiscTable : {
          'سلاح': 17.5, 'بت': 17.5, 'معاصر': 18, 'اضواء': 18, 'امتحان': 18,
          'تأسيس سليم': 20, 'ستب': 20, 'معلم القراءة': 20, 'سندباد': 20, 'نور البيان': 20,
          'ذا بيست ستارت': 20, 'اوكسفورد': 20, 'قران كريم': 20, 'توب': 20,
          'برافو': 22, 'لافي': 22, 'ميرسى': 22
        };
        Object.keys(CANON).forEach(function (k) { m[k] = CANON[k]; });
        /* أي مفتاح قديم بنفس الاسم المطبع بيتوحّد على القيمة المعتمدة */
        Object.keys(m).forEach(function (k) {
          var nk = bkPubKey(k);
          Object.keys(CANON).forEach(function (c) {
            if (bkPubKey(c) === nk) m[k] = CANON[c];
          });
        });
        localStorage.setItem('bkPubDiscV3', '1');
        changed = true;
      }
    } catch (eMig) {}
    /* أي دار مش في الجدول المعتمد: بناخد نسبتها من الشيت (ولو الاسم متطبّع موجود، منضيفهوش تاني) */
    (data() || []).forEach(function (it) {
      if (!it || !it.publisher) return;
      if (it.publisherDiscount == null || it.publisherDiscount === '') return;
      var v = Number(it.publisherDiscount);
      if (!isFinite(v) || v <= 0 || v >= 100) return;
      if (m[it.publisher] != null) return;
      var kNew = bkPubKey(it.publisher);
      var kNew2 = kNew.replace(/^\u0627\u0644/, '');
      for (var kk0 in m) {
        if (!Object.prototype.hasOwnProperty.call(m, kk0)) continue;
        var nk0 = bkPubKey(kk0);
        if (nk0 === kNew || nk0.replace(/^\u0627\u0644/, '') === kNew2) return;   /* الدار متسجلة بالاسم المطبع */
      }
      m[it.publisher] = v; changed = true;
    });
    if (changed) bkPubDiscSave(m);
    return m;
  }
  /* مفتاح الدار للمقارنة: من غير تشكيل ولا همزات ولا «ال» التعريف — عشان «المعاصر» تلاقي «معاصر» */
  function bkPubKey(pub) {
    return String(pub == null ? '' : pub).trim()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ');
  }
  function bkPubDiscOf(pub) {
    var m = bkPubDiscSeed();
    if (!pub) return null;
    var v = m[pub];
    if (v == null) {
      var k = bkPubKey(pub), k2 = k.replace(/^\u0627\u0644/, '');
      for (var kk in m) {
        if (!Object.prototype.hasOwnProperty.call(m, kk)) continue;
        var nk = bkPubKey(kk);
        if (nk === k || nk.replace(/^\u0627\u0644/, '') === k2) { v = m[kk]; break; }
      }
    }
    return (v == null || !isFinite(Number(v))) ? null : Number(v);
  }
  function bkPubDiscSet(pub, val) {
    if (!pub) return false;
    var v = Number(String(val).replace(/[^\d.]/g, ''));
    if (!isFinite(v) || v < 0 || v >= 100) return false;
    var m = bkPubDiscMap(); m[pub] = v; bkPubDiscSave(m); return true;
  }
  function discPct(pub, cov) {
    var p = parseFloat(String(pub == null ? '' : pub).replace(/[^\d.]/g, ''));
    var c = parseFloat(String(cov == null ? '' : cov).replace(/[^\d.]/g, ''));
    if (!isFinite(p) || !isFinite(c) || c <= 0 || p <= 0) return '';
    var v = (1 - p / c) * 100;
    if (!isFinite(v) || v < 0) return '';
    return (Math.round(v * 10) / 10).toFixed(1) + '%';
  }
  function buildColName(rows, lines) {
    var code = NV.invCode || invCodeFromLines(lines || NV.lines || []);
    var d = new Date();
    var when = NV.invWhen || (pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()));
    /* الوقت: وقت الفاتورة نفسها لو الصفحة قرأته، وإلا وقت الرفع — قاعدة ثابتة */
    var stamp = bkInvStamp(d);
    if (NV.invWhen) {
      var mw = String(NV.invWhen).match(/(\d{1,2})\/\s*(\d{1,2})\s+(\d{1,2}):(\d{2})/);
      if (mw) {
        var yy = d.getFullYear();
        stamp = pad2(Number(mw[1])) + pad2(Number(mw[2])) + yy + '-' + pad2(Number(mw[3])) + mw[4];
      }
    }
    /* الاسم في كل المسارات: «شراء + كود الفاتورة» بس.
       لو الكود مش موجود خالص: التاريخ والوقت بدل ما الاسم يبقى فاضي */
    var lead = String(code || NV.invNo || '').trim().replace(/^#\s*/, '');
    if (!lead) return 'شراء' + String(stamp).replace(/[^0-9-]/g, '');
    return 'شراء' + lead;
  }

  /* ---------- قراءة الـPDF ---------- */
  function ensurePdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = function () {
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (e) {}
        res(window.pdfjsLib);
      };
      s.onerror = function () { rej(new Error('مش قادر أحمّل قارئ الـPDF — اتأكد من النت')); };
      document.head.appendChild(s);
    });
  }
  function pdfLines(buf) {
    return ensurePdfJs().then(function (lib) {
      return lib.getDocument({ data: buf }).promise;
    }).then(function (pdf) {
      var out = [];
      var chain = Promise.resolve();
      for (var p = 1; p <= pdf.numPages; p++) {
        (function (pn) {
          chain = chain.then(function () { return pdf.getPage(pn); }).then(function (page) {
            return page.getTextContent().then(function (tc) {
              var byY = {};
              tc.items.forEach(function (it) {
                var raw = String(it.str == null ? '' : it.str);
                if (!raw) return;
                var y = Math.round(it.transform[5] / 3) * 3;
                (byY[y] = byY[y] || []).push({ x: it.transform[4], w: it.width || 0, s: raw.trim() ? raw : ' ' });
              });
              Object.keys(byY).map(Number).sort(function (a, b) { return b - a; }).forEach(function (y) {
                var arr = byY[y].sort(function (a, b) { return a.x - b.x; });
                var line = '', prevEnd = null;
                arr.forEach(function (o) {
                  var isSpace = (o.s === ' ');
                  if (prevEnd == null) { line = isSpace ? '' : o.s; }
                  else if (isSpace) { line += ' '; }
                  else { line += ((o.x - prevEnd) < 1.2 ? '' : ' ') + o.s; }
                  prevEnd = o.x + (o.w || 0);
                });
                line = line.replace(/\s+/g, ' ').trim();
                try { line = line.normalize('NFKC'); } catch (eN) {}
                out.push(line);
              });
            });
          });
        })(p);
      }
      return chain.then(function () { return out; });
    });
  }
  /* سطر → {code, name, qty, pub, cov} */
  /* الاسم من الـPDF لازم يبقى اسم حقيقي مش حروف ملزوقة أو معكوسة */
  function nameSane(v) {
    var t = String(v == null ? '' : v).trim();
    if (t.length < 6 || t.length > 90) return false;
    var words = t.split(/\s+/).filter(function (w) { return w; });
    if (words.length < 2) return false;
    var letters = (t.match(/[\u0621-\u064aA-Za-z]/g) || []).length;
    if (letters / t.length < 0.55) return false;
    var longest = 0;
    words.forEach(function (w) { if (w.length > longest) longest = w.length; });
    if (longest > 22) return false;
    return true;
  }
  function isHeaderLine(t) {
    return /(^|\s)(فاتورة|إجمالي|اجمالي|الإجمالي|الصافي|المدفوع|المتبقي|خصم|تاريخ|صفحة|تليفون|موبايل|العنوان)(\s|$)/.test(t);
  }
  function parseLine(line) {
    var t = arDigits(line).replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/[،,]/g, '').replace(/\s+/g, ' ').trim();
    if (!t || t.length < 4) return null;
    if (isHeaderLine(t)) return null;
    var toks = t.split(' ');
    var nums = [];
    toks.forEach(function (w, i) {
      if (/^\d+(\.\d+)?$/.test(w)) nums.push({ i: i, v: parseFloat(w), dec: w.indexOf('.') > -1, digits: w.replace(/\./g, '').length });
    });
    if (nums.length < 2) return null;
    var used = {};
    var code = '', qty = '', pub = '', cov = '';

    /* 1) السعرين: الأرقام العشرية، ونختار الزوج اللي نسبته أقرب لخصم الدار */
    var decs = nums.filter(function (n) { return n.dec; });
    var pair = null;
    if (decs.length >= 2) {
      var bestScore = 1e9;
      for (var a = 0; a < decs.length; a++) {
        for (var b = a + 1; b < decs.length; b++) {
          var hi = Math.max(decs[a].v, decs[b].v), lo = Math.min(decs[a].v, decs[b].v);
          if (lo <= 0 || hi <= 0) continue;
          var ratio = lo / hi;
          if (ratio <= 0.5 || ratio >= 1) continue;
          var sc = Math.abs(ratio - 0.82);
          if (sc < bestScore) { bestScore = sc; pair = [decs[a], decs[b]]; }
        }
      }
      if (!pair) pair = [decs[0], decs[1]];
    } else if (decs.length === 1) {
      pair = [decs[0]];
    }
    if (pair && pair.length === 2) {
      var hi2 = Math.max(pair[0].v, pair[1].v), lo2 = Math.min(pair[0].v, pair[1].v);
      if (lo2 > 0 && hi2 > 0 && lo2 / hi2 > 0.5 && lo2 / hi2 < 1) { cov = hi2; pub = lo2; }
      else { pub = pair[0].v; cov = pair[1].v; }
      used[pair[0].i] = 1; used[pair[1].i] = 1;
    } else if (pair && pair.length === 1) {
      cov = pair[0].v; used[pair[0].i] = 1;
    }

    /* 2) الأعداد الصحيحة: الأطول رقمًا = الكود، وأصغر واحد = رقم السطر، والتاني = الكمية */
    var ints = nums.filter(function (n) { return !n.dec && !used[n.i]; });
    ints.sort(function (x, y) { return y.digits - x.digits; });
    if (ints.length && ints[0].digits >= 3) { code = String(ints[0].v); used[ints[0].i] = 1; ints.shift(); }
    var rest = ints.slice().sort(function (x, y) { return x.v - y.v; });
    if (rest.length >= 2) {
      used[rest[0].i] = 1;                 /* رقم السطر */
      qty = String(rest[1].v); used[rest[1].i] = 1;
    } else if (rest.length === 1) {
      qty = String(rest[0].v); used[rest[0].i] = 1;
    }

    /* كود بحروف وأرقام زي S000123 */
    if (!code) {
      for (var ci = 0; ci < toks.length; ci++) {
        if (/^[A-Za-z]{1,3}-?\d{3,}$/.test(toks[ci])) { code = toks[ci].toUpperCase(); used[ci] = 1; break; }
      }
    }
    var name = toks.filter(function (w, i) { return !used[i] && /[\u0621-\u064aA-Za-z]/.test(w); }).join(' ').trim();
    if (name.length < 3) return null;
    return { code: code, name: name, qty: qty || '1', pub: fmt2(pub), cov: fmt2(cov) };
  }

  /* ---------- مطابقة الصنف ---------- */
  function gradeKey(v) { return nvGradeKey(v); }
  /* المطابقة بقت في BookMatch.js: الاسم بالظبط ← كل الكلمات بالترتيب ← كل الكلمات ← أعلى تشابه،
     ولو مفيش مطابقة واثقة بترجع «مفيش» بدل ما تختار اسم قريب غلط */
  /* أعمدة الفواتير في الورقة1: أسماء الأعمدة + أصناف كل عمود وكمياتها */
  function bkShowInvoiceColumns() {
    var list = data();
    var names = {};
    /* كميات الفواتير محفوظة جوه invQty لكل صنف: {«شراءS78»: الكمية, …}
       فبنلم الأسماء من هناك — أي عمود فاتورة جديد يظهر لوحده */
    list.forEach(function (it) {
      if (!it || !it.invQty) return;
      Object.keys(it.invQty).forEach(function (k) {
        var nm = String(k || '').trim();
        if (nm) names[nm] = 1;
      });
    });
    var cols = Object.keys(names).sort(function (a, b) { return a.localeCompare(b, 'ar'); });
    if (!cols.length) { bkToast('مفيش أعمدة فواتير مضافة في تاب الأصناف', 'warn', 10000); return; }
    var old = document.getElementById('bkColsOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'bkColsOv';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl;font-family:Cairo,sans-serif';
    function renderColumn(colName) {
      var rows = [];
      list.forEach(function (it) {
        if (!it) return;
        var q = Number(it.invQty ? it.invQty[colName] : NaN);
        if (!isFinite(q) || q <= 0) return;
        rows.push({ name: String(it.rawName || it.title || '').trim(), qty: q, code: String(it.itemCode == null ? '' : it.itemCode).trim() });
      });
      var total = rows.reduce(function (a, x) { return a + x.qty; }, 0);
      var body = rows.map(function (x, i) {
        return '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 2px;border-bottom:1px solid #eef2f7;font-size:12px">'
          + '<span style="font-weight:800;color:#0f172a;word-break:break-word">' + (i + 1) + '. ' + esc(x.name) + (x.code ? ' <span style="color:#64748b">(' + esc(x.code) + ')</span>' : '') + '</span>'
          + '<b style="color:#0f766e;white-space:nowrap">' + x.qty + '</b></div>';
      }).join('');
      return '<div style="font-weight:900;font-size:13px;color:#0f766e;margin-bottom:6px">' + esc(colName) + ' — ' + rows.length + ' صنف · مجموع الكميات ' + total + '</div>'
        + (rows.length ? body : '<div style="color:#b45309;font-weight:800;font-size:12px">العمود فاضي — مفيش كميات</div>');
    }
    var tabsHtml = cols.map(function (c, i) {
      return '<button type="button" data-col="' + i + '" style="border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:7px 10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;margin:0 0 6px 6px">' + esc(c) + '</button>';
    }).join('');
    ov.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:520px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden">'
      + '<div style="padding:10px 12px;background:#0f766e;color:#fff;font-weight:900;font-size:14px;display:flex;justify-content:space-between;align-items:center"><span>📋 أعمدة الفواتير (' + cols.length + ')</span><span id="bkColsX" style="cursor:pointer;font-size:16px">✕</span></div>'
      + '<div style="padding:10px 12px;overflow:auto">'
      + '<div style="margin-bottom:8px">' + tabsHtml + '</div>'
      + '<div id="bkColsBody">' + renderColumn(cols[0]) + '</div></div></div>';
    document.body.appendChild(ov);
    document.getElementById('bkColsX').onclick = function () { ov.remove(); };
    ov.addEventListener('click', function (e) {
      if (e.target === ov) { ov.remove(); return; }
      var d = e.target.getAttribute && e.target.getAttribute('data-col');
      if (d != null) { document.getElementById('bkColsBody').innerHTML = renderColumn(cols[Number(d)]); }
    });
  }

  /* ===== تفريغ حالة الفاتورة من المتصفح (زرار «🧨 تفريغ الفاتورة») ===== */
  function bkNvBackupWorkbook() {
    try {
      var bytes = (typeof originalExcelData !== 'undefined' && originalExcelData) ? originalExcelData : null;
      if (!bytes || !bytes.length) return false;
      var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      var d = new Date();
      var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'BookClac-backup-before-purge-' + stamp + '.xlsx';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (eR) {} }, 5000);
      return true;
    } catch (e) { return false; }
  }
  function bkNvResetInvoiceState() {
    try {
      NV.rows = [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
      NV.colName = ''; NV.invCode = ''; NV.netTouched = false; NV.restTouched = false;
      NV.lines = []; NV.invNo = ''; NV.invDate = ''; NV.client = '';
    } catch (e0) {}
    ['bkTotTotal', 'bkTotDisc', 'bkTotNet', 'bkTotPaid', 'bkTotPrev', 'bkTotRest'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      try {
        var d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        d.set.call(el, '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } catch (e1) {}
    });
    ['bkLastInvName', 'bkLastInvFile', 'bkInvClearedNames', 'bkPendingDeleteCodes', 'bkPendingDeleteNames',
     'bkPendingItems', 'bkDiffBalance', 'bkApprovedPrices'].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e2) {}
    });
    try {
      window.__bkPendingDeleteCodes = []; window.__bkPendingDeleteNames = [];
      window.__bkLastInvTotals = null; window.__bkInvTabResult = null;
    } catch (e3) {}
  }
  /* أدوات مسح خلايا/صفوف في XML الشيت (من غير ما نغيّر ترتيب الأعمدة) */
  /* فك رموز XML (&#1588; …) — عشان نعرف عنوان العمود زي ما هو مكتوب */
  function bkDecEnt(t) {
    return String(t == null ? '' : t)
      .replace(/&#x([0-9a-fA-F]+);/g, function (m, h) { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return ''; } })
      .replace(/&#(\d+);/g, function (m, d) { try { return String.fromCodePoint(parseInt(d, 10)); } catch (e) { return ''; } })
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  }
  function bkClearColsByLetters(xml, letters) {
    var set = {};
    (letters || []).forEach(function (l) { set[String(l).toUpperCase()] = 1; });
    if (!Object.keys(set).length) return xml;
    var out = xml.replace(/<c\b[^>]*\br="([A-Z]+)(\d+)"[^>]*>[\s\S]*?<\/c>/g, function (t, col) { return set[col] ? '' : t; });
    out = out.replace(/<c\b[^>]*\br="([A-Z]+)(\d+)"[^>]*\/>/g, function (t, col) { return set[col] ? '' : t; });
    return out;
  }
  function bkClearRowsFrom(xml, fromRow) {
    return xml.replace(/<row\b[^>]*\br="(\d+)"[^>]*>[\s\S]*?<\/row>/g, function (t, r) {
      return parseInt(r, 10) >= fromRow ? '' : t;
    });
  }
  function bkBytesToB64(u8) {
    var out = '', chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) {
      out += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    }
    return btoa(out);
  }
  function bkPurgeEverything() {
    var ok = false;
    try {
      ok = window.confirm('هيتشال نهائيًا:\n'
        + '• كل أعمدة الفواتير من الورقة1\n'
        + '• كل تابات الفواتير (شراء…)\n'
        + '• سطور الفواتير من «ملخص الفواتير» و«الحسابات» (العناوين بس هتفضل)\n'
        + '• حالة الفاتورة من المتصفح («آخر فاتورة» تبقى فاضية)\n\n'
        + 'الأصناف (185 صنف) مش هتتلمس.\n'
        + 'هينزل باك أب من الملف الأول، وبعدها النسخة النضيفة تتحفظ على الدرايف وتتنشر على الموقع.\n\n'
        + 'متأكد؟');
    } catch (eC) { ok = false; }
    if (!ok) return;
    var backed = bkNvBackupWorkbook();
    try { bkInvToast('🧨 بشيل الفاتورة وآثارها…', 'saving', 0); } catch (eT0) {}
    (async function () {
      try {
        try { await window.__bkLib('jszip'); } catch (eL) {}
        if (!window.JSZip) throw new Error('مكتبة الضغط مش متاحة');
        var bytes = (typeof originalExcelData !== 'undefined' && originalExcelData) ? originalExcelData : null;
        if (!bytes || !bytes.length) throw new Error('ملف الأكسيل مش محمّل');
        var zip = await window.JSZip.loadAsync(bytes);
        var map = await window.__bkSheetPathMap(zip);
        var shared = await window.__bkSharedStringsOf(zip);
        /* 1) الورقة1: مسح أعمدة الفواتير (كل عمود عنوانه مش من عناوين الأصناف) */
        var p1 = map[(typeof bkItemsSheetFromMap === 'function') ? bkItemsSheetFromMap(map) : 'الورقة1'];
        var removedCols = 0;
        if (p1 && zip.file(p1)) {
          var x1 = await zip.file(p1).async('string');
          /* نمسح بس الأعمدة اللي عنوانها بيبدأ بـ«شراء» (أعمدة الفواتير) —
             وأي عمود من عناوين الأصناف الأساسية محمي مهما حصل */
          var baseSet = {};
          BASE_HEADERS_FOR_PURGE().forEach(function (h) { baseSet[String(h).trim()] = 1; });
          var letters = [];
          var row1m = x1.match(/<row\b[^>]*\br="1"[^>]*>([\s\S]*?)<\/row>/);
          if (row1m) {
            var cellTags = row1m[1].match(/<c\b[^>]*>[\s\S]*?<\/c>/g) || [];
            cellTags.forEach(function (c) {
              var lm = c.match(/\br="([A-Z]+)1"/); if (!lm) return;
              var dec = '';
              if (c.indexOf('t="s"') > -1) {
                var vm = c.match(/<v>([^<]*)<\/v>/);
                if (vm) dec = String((shared || [])[Number(vm[1])] || '');
              } else {
                var tm = c.match(/<t[^>]*>([\s\S]*?)<\/t>/);
                dec = tm ? tm[1] : c.replace(/<[^>]*>/g, '');
              }
              dec = bkDecEnt(dec).trim();
              if (!dec || baseSet[dec]) return;
              if (dec.indexOf('شراء') !== 0) return;
              letters.push(lm[1]);
            });
          }
          if (letters.length) { zip.file(p1, bkClearColsByLetters(x1, letters)); removedCols = letters.length; }
        }
        /* 2) ملخص الفواتير: العناوين بس */
        var p2 = map['ملخص الفواتير'];
        if (p2 && zip.file(p2)) {
          var x2 = await zip.file(p2).async('string');
          var x2c = bkClearRowsFrom(x2, 2);
          /* جدول الملخص: يفضل بالعنوان بس (من غير صفوف) عشان الملف يفتح من غير تحذير إصلاح */
          x2c = x2c.replace(/<autoFilter\b[^>]*\/>/g, '');
          zip.file(p2, x2c);
          var tNames = Object.keys(zip.files).filter(function (f) { return /^xl\/tables\/table\d+\.xml$/i.test(f); });
          for (var ti2 = 0; ti2 < tNames.length; ti2++) {
            var tx = await zip.file(tNames[ti2]).async('string');
            if (tx.indexOf('اسم الفاتورة') < 0 && tx.indexOf('ملخص_الفواتير') < 0 && tx.indexOf('الإجماليات') < 0) continue;
            tx = tx.replace(/\bref="A1:[A-Z]+\d+"/, 'ref="A1:H1"');
            tx = tx.replace(/<autoFilter\b[^>]*\/>/g, '');
            zip.file(tNames[ti2], tx);
          }
        }
        /* 3) الحسابات: عمود «البند» بس */
        var p3 = map['الحسابات'];
        if (p3 && zip.file(p3)) {
          var x3 = await zip.file(p3).async('string');
          var cl = [];
          for (var ci = 2; ci <= 30; ci++) cl.push(bkColLetterJs(ci));
          zip.file(p3, bkClearColsByLetters(x3, cl));
        }
        /* 4) تابات الفواتير + الإجماليات */
        try { await window.__bkRemoveSheetsByPrefix(zip, map, 'شراء'); } catch (eR1) {}
        try { await window.__bkRemoveSheetsByPrefix(zip, map, 'الإجماليات'); } catch (eR2) {}
        var out = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
        /* 5) تحقق: الملف لازم يفتح وفيه الورقة1 */
        var chk = null;
        try { chk = window.XLSX.read(out, { type: 'array' }); } catch (eChk) { chk = null; }
        var __itemsChk = (typeof bkItemsSheetName === 'function' && chk && chk.SheetNames) ? bkItemsSheetName(chk.SheetNames) : 'الورقة1';
        if (!chk || !chk.SheetNames || chk.SheetNames.indexOf(__itemsChk) < 0) throw new Error('الملف الناتج مش سليم — مفيش حاجة اتحفظت');
        /* 6) احفظ على الدرايف وانشر على الموقع (نفس مسار الحفظ) */
        var b64 = bkBytesToB64(out);
        if (bkDriveReady()) {
          var w = await bkD('writeSheet', { b64: b64 });
          if (!w || !w.ok) throw new Error('الدرايف: ' + ((w && (w.error || w.message)) || 'الحفظ فشل'));
          var pub = await bkD('publishSheet', {});
          if (!pub || !pub.ok) throw new Error('الدرايف اتحفظ لكن النشر على الموقع فشل: ' + ((pub && (pub.error || pub.message)) || ''));
        } else {
          var tok = '';
          try { tok = localStorage.getItem('offersGhToken') || localStorage.getItem('bkInboxToken') || ''; } catch (eTk) {}
          if (!tok) throw new Error('مفيش مفتاح حفظ للموقع — سجّله الأول');
          var api = 'https://api.github.com/repos/mktbmix/mktbtmix/contents/BookClac.xlsx';
          var g0 = await fetch(api + '?ref=main&t=' + Date.now(), { headers: { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json' } });
          var sha = '';
          try { var j0 = await g0.json(); sha = (j0 && j0.sha) || ''; } catch (eJ) {}
          var body = { message: '🧨 شيل الفاتورة وآثارها', content: b64, branch: 'main' };
          if (sha) body.sha = sha;
          var pr = await fetch(api, { method: 'PUT', headers: { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          if (!pr.ok) throw new Error('حفظ الموقع فشل: HTTP ' + pr.status);
        }
        /* 7) ملفات القراءة المحفوظة (مستودع/درايف) تتشال كمان */
        var delCount = 0, delFail = 0, delNames = [];
        try {
          var lst = await bkGhList('invoices');
          var items = (lst && lst.ok && lst.items) ? lst.items : [];
          for (var fi = 0; fi < items.length; fi++) {
            var fn = String((items[fi] && items[fi].name) || '');
            if (!/\.(rows|saved)\.json$/i.test(fn)) continue;
            var dr = await bkDeleteReadingFile(fn);
            if (dr && dr.ok) { delCount++; delNames.push(fn); } else delFail++;
          }
        } catch (eDel) {}
        /* 8) الصفحة نفسها تبقى نضيفة + كل مفاتيح الفاتورة من المتصفح */
        try { await parseExcelData(new Uint8Array(out)); } catch (ePx) {}
        bkNvResetInvoiceState();
        try { bkNvClearInvoiceKeys(); } catch (eK) {}
        /* الملفات اللي اتمسحت تفضل مسجّلة «منسية» عشان ما ترجعش في القايمة (خصوصًا لو الجسر مش بيدعم الحذف) */
        if (delNames.length) { try { localStorage.setItem('bkInvClearedNames', JSON.stringify(delNames)); } catch (eFN) {} }
        try { renderPanel(); } catch (eRP) {}
        try {
          bkInvToast('🧨 الفاتورة وآثارها اتشالوا (' + removedCols + ' عمود فاتورة'
            + (delCount ? '، و' + delCount + ' ملف قراءة' : '')
            + (delFail ? ' — ' + delFail + ' ملف ماحصلش حذفه' : '')
            + ') — الأصناف زي ما هي' + (backed ? '، والباك أب نزل.' : '.'), 'ok', 17000);
        } catch (eT2) {}
      } catch (e) {
        try { bkInvToast('⛔ ماحصلش مسح: ' + ((e && e.message) || e), 'warn', 16000); } catch (eT3) {}
      }
    })();
  }
  /* عناوين الأصناف الأساسية (زي اللي في الصفحة) — بتتستخدم في تمييز أعمدة الفواتير */
  function BASE_HEADERS_FOR_PURGE() {
    try { if (typeof BASE_HEADERS !== 'undefined' && BASE_HEADERS && BASE_HEADERS.length) return BASE_HEADERS; } catch (e) {}
    return ['كود الصنف', 'لقب العمود', 'بيان الأصناف', 'بعد الخصم', 'دار نشر', 'مادة', 'الصف الدراسي', 'خصم الناشر', 'سعر الشراء', 'سعر الغلاف', 'فرق صورة الفاتورة'];
  }
  function bkColLetterJs(n) {
    var out = '';
    while (n > 0) { var r = (n - 1) % 26; out = String.fromCharCode(65 + r) + out; n = Math.floor((n - 1) / 26); }
    return out;
  }
  /* تنضيف مرة واحدة: توحيد الدار/المادة والمسافات + مسح الصفوف المكررة بلا كود */
  function bkCleanupSheet() {
    var list = data();
    if (!list.length) { bkToast('مفيش بيانات محمّلة', 'warn', 9000); return; }
    var normP = function (v) {
      var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      if (t === 'المعاصر') t = 'معاصر'; else if (t === 'الامتحان') t = 'امتحان';
      return t;
    };
    var normS = function (v) {
      var t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      if (t === 'مواد') t = 'دراسات';
      return t;
    };
    var changed = 0;
    list.forEach(function (it) {
      if (!it) return;
      if (normP(it.publisher) !== String(it.publisher == null ? '' : it.publisher).replace(/\s+/g, ' ').trim() ||
          normS(it.subject) !== String(it.subject == null ? '' : it.subject).replace(/\s+/g, ' ').trim()) changed++;
    });
    var groups = {};
    list.forEach(function (it) {
      if (!it) return;
      var k = normP(it.publisher) + '|' + normS(it.subject) + '|' + String(it.grade == null ? '' : it.grade).trim();
      (groups[k] = groups[k] || []).push(it);
    });
    var dupNames = [];
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      var hasCoded = g.some(function (x) { return String(x.itemCode == null ? '' : x.itemCode).trim(); });
      if (!hasCoded) return;
      g.forEach(function (x) {
        if (!String(x.itemCode == null ? '' : x.itemCode).trim()) {
          var nm = String(x.rawName || x.title || '').trim();
          if (nm) dupNames.push(nm);
        }
      });
    });
    var msg = 'التنضيف هيعمل:\n'
      + '• تصحيح دار/مادة/مسافات في ' + changed + ' صف\n'
      + '• مسح ' + dupNames.length + ' صف مكرر بلا كود'
      + (dupNames.length ? ' (' + dupNames.slice(0, 4).join(' · ') + (dupNames.length > 4 ? ' …' : '') + ')' : '')
      + '\n\nيتنفّذ مرة واحدة ويتحفظ على الموقع. متأكد؟';
    var ok = false;
    try { ok = window.confirm(msg); } catch (eCfm) { ok = false; }
    if (!ok) return;
    window.__bkCleanupArm = true;
    if (dupNames.length) window.__bkPendingDeleteNames = (window.__bkPendingDeleteNames || []).concat(dupNames);
    bkToast('🧹 جاري التنضيف والحفظ…', 'saving', 0);
    var btn = document.getElementById('bkNiSave');
    if (btn) btn.click(); else bkToast('افتح الفاتورة الأول ثم اضغط تنضيف', 'warn', 9000);
  }

  /* حذف سطر/صنف بالكود: معاينة + تأكيد صريح، وبعدها بيتشال من الشيت مع الحفظ الجاي */
  function bkDeleteLineByCode() {
    var code = '';
    try { code = String(window.prompt('اكتب كود السطر اللي عايز تحذفه من الشيت:') || '').trim(); } catch (eP) { code = ''; }
    if (!code) return;
    var list = data();
    var hits = list.filter(function (it) { return it && String(it.itemCode == null ? '' : it.itemCode).trim() === code; });
    if (!hits.length) { bkToast('مفيش صنف في الشيت بالكود ' + code + ' — مفيش حاجة اتحذفت', 'warn', 12000); return; }
    var lines = hits.map(function (it) {
      return '• كود ' + code + ' — ' + String(it.rawName || it.title || '') +
             ' — كمية ' + (Number(it.qty) || 0) + ' — صف ' + String(it.grade2 || it.grade || '');
    }).join('\n');
    var ok = false;
    try { ok = window.confirm('هيتحذف من الورقة1 نهائيًا:\n' + lines + '\n\nمتأكد؟'); } catch (eC) { ok = false; }
    if (!ok) return;
    window.__bkPendingDeleteCodes = (window.__bkPendingDeleteCodes || []).concat([code]);
    bkToast('✅ الكود ' + code + ' هيتشال من الشيت مع الحفظ الجاي — اضغط «١ تطبيق على الشيت».', 'ok', 16000);
  }

  function findItem(row) {
    /* الكود أولاً وبحسم: لو السطر فيه كود، المطابقة بيه بس.
       الكود مش موجود في الشيت → صنف جديد (ممنوع نطابق بالاسم ونخد سعر صنف تاني) */
    var codeFirst = String((row && row.code) || '').trim();
    if (codeFirst) {
      var lst = data();
      for (var ci = 0; ci < lst.length; ci++) {
        var cit = lst[ci];
        if (cit && String(cit.itemCode == null ? '' : cit.itemCode).trim() === codeFirst) return cit;
      }
      return null;
    }
    var BM = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    if (BM) {
      try {
        var res = BM.matchLine({ code: row && row.code, name: row && row.name }, data());
        return res.item || null;
      } catch (eBM) { /* نكمل بالمنطق القديم */ }
    }
    return findItemLegacy(row);
  }
  function findItemLegacy(row) {
    var list = data();
    var code = String(row.code || '').trim();
    if (code) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (it && String(it.itemCode == null ? '' : it.itemCode).trim() === code) return it;
      }
    }
    var nm = String(row.name || '').trim();
    if (!nm) return null;
    /* 1) مطابقة الاسم زي ما هو مكتوب في الفاتورة بالحرف (مسافات بس) */
    var nmFlat = nm.replace(/\s+/g, ' ');
    for (var e = 0; e < list.length; e++) {
      var ex = list[e]; if (!ex) continue;
      var exRaw = String(ex.rawName == null ? '' : ex.rawName).replace(/\s+/g, ' ').trim();
      var exTtl = String(ex.title == null ? '' : ex.title).replace(/\s+/g, ' ').trim();
      if (exRaw === nmFlat || exTtl === nmFlat) return ex;
    }
    var n = nvNorm(nm);
    var cands = list.filter(function (it) {
      if (!it) return false;
      var a = nvNorm(it.rawName || ''), b = nvNorm(it.title || '');
      return a === n || b === n;
    });
    if (cands.length) return cands[0];
    /* نفس الاسم بعد شيل علامة السعر من الاسم */
    var n2 = n.replace(/⬅️.*$/, '').trim();
    for (var j = 0; j < list.length; j++) {
      var x = list[j]; if (!x) continue;
      var xn = nvNorm(x.rawName || '').replace(/⬅️.*$/, '').trim();
      if (xn && xn === n2) return x;
    }
    /* تشابه: أكتر صنف بيتشارك كلمات مع المكتوب */
    if (n2.length >= 4) {
      var best = null, bestS = 0;
      var wn = n2.split(' ').filter(function (w) { return w.length > 1; });
      list.forEach(function (x2) {
        if (!x2) return;
        var t = nvNorm((x2.rawName || '') + ' ' + (x2.title || '') + ' ' + (x2.subject || '') + ' ' + (x2.grade || '') + ' ' + (x2.grade2 || '')).replace(/⬅️.*$/, ' ');
        var wt = t.split(' ').filter(function (w) { return w.length > 1; });
        var sh = 0;
        wn.forEach(function (w) { if (wt.indexOf(w) !== -1) sh++; });
        var sc = wn.length ? sh / wn.length : 0;
        if (sh >= 2 && sc > bestS) { bestS = sc; best = x2; }
      });
      if (best && bestS >= 0.6) return best;
    }
    return null;
  }

  /* ---------- بانل المراجعة ---------- */
  var CSS = '' +
    '#bkNiOv{position:fixed;inset:0;background:rgba(15,23,42,.30);z-index:99990;display:flex;align-items:flex-start;justify-content:center;padding:10px;overflow:auto;direction:rtl;font-family:Cairo,sans-serif}' +
    '#bkNiBox{background:#fff;border:1px solid #c5b8c3;border-radius:12px;max-width:450px;width:100%;box-shadow:0 18px 40px rgba(0,0,0,.22);margin:auto;overflow:hidden;height:calc(100vh - 16px);display:flex;flex-direction:column}' +
    '.bkNiTop{background:#ecfdf5;border-bottom:1.5px solid #b7e0c3;padding:11px 12px;display:flex;flex-direction:column;min-height:0;flex:1 1 auto;overflow:hidden}' +
    '.bkNiTtl{font-weight:900;font-size:16px;color:#065f46;display:flex;align-items:center;gap:7px}' +
    '.bkNiX{margin-inline-start:auto;width:28px;height:28px;border-radius:50%;background:#fff;border:1.5px solid #cbd5e1;color:#64748b;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.bkNiSub{font-size:12px;color:#475569;font-weight:700;margin-top:5px;line-height:1.7}' +
    '.bkNiBody{padding:12px 11px;max-height:none;flex:1 1 auto;min-height:0;overflow:auto;background:#dde3eb}' +
    '.bkNiRow{background:#f8fcf7;border:1px solid #d7dee5;border-radius:8px;padding:3px 5px;margin-bottom:5px;display:grid;grid-template-columns:repeat(101,minmax(0,1fr));position:relative;gap:2px 2px;align-items:center;align-content:start;font-size:10px;max-width:100%;overflow:hidden}' +
    '.bkNiRow:hover{border-color:#10b981}' +
    '.bkNiRow .bkNiHead{display:contents}' +
    '.bkNiRow .bkNiNum,.bkNiRow .bkNiOld,.bkNiRow .bkNiTag{display:none}' +
    '.bkNiRow .bkNiCodeWrap{grid-row:1;grid-column:1/27;display:flex;align-items:center;gap:3px}' +
    '.bkNiRow .bkTripleWrap{grid-column:1/101;display:block;white-space:normal;line-height:1.5}' +
    '.bkNiRow .bkTripleChips{grid-column:1/101;display:flex;flex-wrap:wrap;gap:5px;align-items:flex-start}' +
    '.bkNiRow .bkNiDiscWrap{grid-row:1;grid-column:27/58;display:flex;align-items:center;gap:3px;justify-content:flex-start}' +
    '.bkNiRow .bkNiDiscLbl{font-size:8.5px;font-weight:900;color:#475569;white-space:nowrap}' +
    '.bkNiRow .bkNiDiscIn{width:42px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-family:inherit;font-weight:900;font-size:10.5px;text-align:center;padding:1px 2px;height:20px}' +
    '.bkNiRow .bkNiCodeLbl{font-size:8px}' +
    '.bkNiRow .bkNiCodeIn{width:66px;padding:2px 4px;font-size:10px}' +
    '.bkNiRow .bkNiAp{display:none !important}' +
    '.bkNiRow .bkNiNoMatch{grid-row:1;grid-column:1/34;justify-self:end;font-size:8.5px;font-weight:900;color:#b45309;background:#fffbeb;border:1px solid #fcd34d;border-radius:6px;padding:1px 5px;white-space:nowrap}' +
    '.bkNiRow .bkNiTot{grid-row:1;grid-column:68/89;font-weight:900;color:#065f46;font-size:10.5px;text-align:center;white-space:nowrap}' +
    '.bkNiRow .bkNiDel{position:absolute;top:4px;left:4px;grid-row:auto;grid-column:auto;justify-self:auto;padding:1px 6px;font-size:10px;z-index:3}' +
    '.bkNiRow .bkNiName{grid-row:2;grid-column:1/38;width:100%;box-sizing:border-box;padding:3px 5px;font-size:10.5px;margin:0}' +
    '.bkNiRow .bkNiCombos{display:contents}' +
    '.bkNiRow .bkNiCombos>*:nth-child(1){grid-row:3;grid-column:1/19}' +
    '.bkNiRow .bkNiCombos>*:nth-child(2){grid-row:3;grid-column:19/36}' +
    '.bkNiRow .bkNiCombos>*:nth-child(3){grid-row:3;grid-column:36/53}' +
    '.bkNiRow .bkNiPrices{display:contents}' +
    '.bkNiRow .bkNiPrices .bkNiP{display:contents}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(1) b{grid-row:2;grid-column:47/65}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(1) input{grid-row:3;grid-column:47/65}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(2) b{grid-row:2;grid-column:65/83}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(2) input{grid-row:3;grid-column:65/83}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(3) b{grid-row:2;grid-column:83/101}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(3) input{grid-row:3;grid-column:83/101}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(4) b{grid-row:2;grid-column:91/101}' +
    '.bkNiRow .bkNiPrices .bkNiP:nth-child(4) input{grid-row:3;grid-column:91/101}' +
    '.bkNiRow .bkNiDiff{grid-row:4;font-size:9px;font-weight:900;color:#7f1d1d;line-height:1.45;display:none}' +
    '.bkNiRow .bkDN{grid-column:1/53}' +
    '.bkNiRow .bkDP{grid-column:53/72}' +
    '.bkNiRow .bkDQ{grid-column:72/86}' +
    '.bkNiRow .bkNoteRow{grid-row:4;grid-column:1/101;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;min-width:0;max-width:100%;box-sizing:border-box;overflow:hidden}' +
    '.bkNiRow .bkNoteRow .bkNiDiff{grid-row:auto;grid-column:auto;flex:0 1 auto;min-width:0}' +
    '.bkNiRow .bkNoteRow .bkDN{white-space:normal}' +
    '.bkNiRow .bkLinkArea{display:flex;align-items:center;gap:4px;flex:0 0 auto}' +
    '.bkNiRow .bkSep{font-weight:900;color:#7f1d1d;font-size:10px;line-height:1}' +
    '.bkNiRow .bkLinkArea button{border:1px solid #7f1d1d;background:#fff;color:#7f1d1d;border-radius:7px;font-family:inherit;font-weight:900;font-size:9px;padding:2px 7px;cursor:pointer}' +
    '.bkNiRow .bkLinkArea select{width:100%;box-sizing:border-box;font-family:inherit;font-weight:900;font-size:9.5px;padding:2px;border:1.5px solid #7f1d1d;border-radius:7px;color:#7f1d1d}' +
    '.bkNiRow b{font-size:7.5px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;font-weight:400;color:#64748b;display:block}' +
    '.bkNiRow .bkNiPrices .bkNiP b{overflow:visible;text-overflow:clip}' +
    '.bkNiRow input,.bkNiRow select{width:100%;box-sizing:border-box;padding:1px 2px;font-size:9.5px;min-width:0;height:24px;text-align:center;font-weight:900;font-family:inherit}' +
    '#bkNiOv .bkNiBody{max-height:none !important;overflow:auto !important;flex:1 1 auto !important;min-height:0 !important}' +
    '#bkNiOv #bkNiImgBody{min-height:160px}' +
    '#bkNiOv #bkNiImgPane{flex:0 0 auto !important;max-height:45vh !important}';
    // '.bkNiRow select{font-size:9px;padding:0 1px;text-align:right;text-overflow:ellipsis;font-weight:900}' +
    // '.bkNiHead{display:flex;align-items:center;flex-wrap:wrap;row-gap:4px;gap:7px;margin-bottom:10px;min-width:0;max-width:100%}' +
    // '.bkNiNum{width:21px;height:21px;border-radius:50%;background:#0f172a;color:#fff;font-weight:900;font-size:11px;display:flex;align-items:center;justify-content:center;flex:0 0 auto}' +
    // '.bkNiCode{font-size:10.5px;font-weight:900;color:#0891b2;background:#ecfeff;border:1px solid #a5f3fc;border-radius:999px;padding:2px 8px;white-space:nowrap}' +
    // '.bkNiIn{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:9px 6px;font-family:inherit;font-weight:900;font-size:13.5px;text-align:center;color:#0f172a;background:#fff}' +
    // '.bkNiIn:focus{outline:none;border-color:#10b981}' +
    // '.bkNiRo{background:#eef2f6;color:#475569}' +
    // '.bkNiCodeWrap{display:inline-flex;align-items:center;gap:5px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:999px;padding:3px 9px;flex:0 0 auto;margin-inline-end:auto;cursor:text}' +
    // '.bkNiCodeLbl{font-size:10px;font-weight:900;color:#0e7490}' +
    // '.bkNiCodeIn{width:46px;border:0;background:transparent;font-family:inherit;font-weight:900;font-size:12px;color:#0e7490;text-align:center;padding:0;outline:none}' +
    // '.bkNiCodeIn:focus{background:#fff;border-radius:6px;box-shadow:0 0 0 2px #67e8f9}' +
    // '.bkNiTag{font-size:9.5px;font-weight:900;border-radius:999px;padding:2px 8px;margin-inline-start:auto;white-space:nowrap}' +
    // '.bkNiTag.upd{color:#047857;background:#ecfdf5;border:1px solid #6ee7b7}.bkNiTag.same{color:#475569;background:#f1f5f9;border:1px solid #cbd5e1}.bkNiTag.new{color:#b45309;background:#fffbeb;border:1px solid #fcd34d}' +
    // '.bkNiQ{display:flex;align-items:center;gap:4px}' +
    // '.bkNiQ span{font-size:9.5px;font-weight:900;color:#64748b}' +
    // '.bkNiName{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:14px;padding:11px 12px;font-family:inherit;font-weight:800;font-size:14.5px;color:#0f172a;background:#fff;text-align:right}' +
    // '.bkNiOld{font-size:10.5px;font-weight:700;color:#94a3b8;margin:2px 2px 6px;line-height:1.6}.bkNiOld s{color:#ef4444}' +
    // '.bkNiCombos{display:flex;gap:7px;margin-top:11px}' +
    // '.bkNiCombo{flex:1;min-width:0}.bkNiCombo b{display:block;font-size:10.5px;font-weight:900;color:#334155;margin-bottom:4px}' +
    // '.bkNiCombo select{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;padding:9px 5px;font-family:inherit;font-weight:800;font-size:13px;color:#0f172a;background:#fff;text-align:center;text-align-last:center}' +
    // '.bkNiPrices{display:flex;gap:7px;margin-top:11px;align-items:flex-end}' +
    // '.bkNiP{flex:1;min-width:0}.bkNiP b{display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:5px}' +
    // '.bkNiP input{width:100%;border:1.5px solid #c5b8c3;border-radius:9px;padding:8px 6px;font-family:inherit;font-weight:900;font-size:13.5px;text-align:center;color:#0f172a;background:#fff}' +
    // '.bkNiLink{display:flex;align-items:center;gap:3px;font-size:9px;font-weight:900;color:#b45309;background:#fffbeb;border:1px dashed #f59e0b;border-radius:8px;padding:3px 5px;white-space:nowrap}' +
    // '.bkNiFoot{padding:9px 10px;background:#fff;border-top:1.5px solid #e2e8f0}' +
    // '.bkNiNote{font-size:10px;font-weight:800;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;line-height:1.6;margin-bottom:8px}' +
    // '.bkNiBtns{display:flex;gap:7px}' +
    // '.bkNiSave{flex:1;border:0;border-radius:12px;background:#16a34a;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px;cursor:pointer}' +
    // '.bkNiCancel{flex:0 0 32%;border:1.5px solid #cbd5e1;border-radius:12px;background:#f8fafc;color:#475569;font-family:inherit;font-weight:900;font-size:13px;padding:11px;cursor:pointer}' +
    // '.bkNiDel{flex:0 0 auto;border:0;border-radius:8px;background:#fef2f2;color:#b91c1c;font-weight:900;font-size:11px;padding:3px 8px;cursor:pointer}' +
    // /* ترتيب حقول البند زي أعمدة فاتورة الموزع: الكمية · سعر الناشر · سعر الغلاف · خصم */
    // '.bkNiRow .bkNiPrices .bkNiP:nth-child(3) b,.bkNiRow .bkNiPrices .bkNiP:nth-child(3) input{grid-column:53/63 !important;}' +
    // '.bkNiRow .bkNiPrices .bkNiP:nth-child(1) b,.bkNiRow .bkNiPrices .bkNiP:nth-child(1) input{grid-column:63/77 !important;}' +
    // '.bkNiRow .bkNiPrices .bkNiP:nth-child(2) b,.bkNiRow .bkNiPrices .bkNiP:nth-child(2) input{grid-column:77/89 !important;}' +
    // '.bkNiRow .bkNiPrices .bkNiP:nth-child(4) b,.bkNiRow .bkNiPrices .bkNiP:nth-child(4) input{grid-column:89/101 !important;}' +
    // /* عناوين أسعار البند تبان كاملة من غير قص */
    // '.bkNiRow .bkNiPrices .bkNiP b{overflow:visible !important;white-space:nowrap !important;}' +
    /* شاشة الكمبيوتر: نافذة الفاتورة بتوسع والبنود بتترتب في أعمدة عشان تملأ المساحة */
  var CSS_DESK = ''
    // '#bkNewInvBtn{border:0;border-radius:11px;background:#0f172a;color:#fff;font-family:inherit;font-weight:900;font-size:11.5px;padding:7px 10px;cursor:pointer;margin-inline-start:auto;box-shadow:0 0 0 3px #fde68a}';

  /* شاشة الموبايل الضيقة (أقل من 700px): الأرقام بتتقص من غير ما تبان — الكمية · سعر الناشر · سعر الغلاف
     كل واحد بياخد عرض كافي لـ 7 خانات، والاسم بياخد الباقي. التصميم والترتيب زي ما هما. */
  var CSS_MOB = '';

  /* إصلاحات مش تخص ترتيب كارت السطر (الترتيب رجع زي ما كان): صندوق البانل جوه الشاشة + رقم الفرق مرة واحدة */
  var CSS_FIX = '' +
    '#bkNiOv #bkNiImgBody{min-height:160px}' +
    '#bkNiOv #bkNiImgPane{flex:0 0 auto !important;max-height:45vh !important}' +
    '#bkNiOv .bkNiRow .bkNiNameWrap{grid-row:2 !important;grid-column:1/101 !important;flex-wrap:nowrap !important}' +
    '#bkNiOv .bkNiRow .bkNiNameWrap .bkNiName{grid-row:auto !important;grid-column:auto !important;flex:1 1 auto !important;min-width:0 !important;width:auto !important}' +
    '#bkNiOv .bkNiRow .bkNiNoMatch{flex:0 0 auto !important;font-size:8px !important;font-weight:900 !important;color:#b45309 !important;background:#fffbeb !important;border:1px solid #fcd34d !important;border-radius:6px !important;padding:1px 5px !important;white-space:nowrap !important}' +
    '#bkNiOv .bkNiRow .bkErr{border-color:#dc2626 !important;background:#fef2f2 !important;box-shadow:0 0 0 1px #fca5a5 !important}' +
    '#bkNiOv .bkNiRow .bkNiDiffChip{display:none !important}';

  /* نسخة كارت الكلاود حرفيًا — CSS مأخوذ من صفحة mktbmix.pages.dev زي ما هو */
  var CSS_CF = '.bkNiRow{background:#f8fcf7;border:1px solid #d7dee5;border-radius:8px;padding:3px 5px;margin-bottom:5px;display:grid;grid-template-columns:repeat(101,minmax(0,1fr));position:relative;gap:2px 3px;align-items:center;font-size:10px;max-width:100%;overflow:hidden}.bkNiRow:hover{border-color:#10b981}.bkNiRow .bkNiHead{display:contents}.bkNiRow .bkNiNum,.bkNiRow .bkNiOld,.bkNiRow .bkNiTag{display:none}.bkNiRow .bkNiCodeWrap{grid-row:1;grid-column:1/35;display:flex;align-items:center;gap:3px}.bkNiRow .bkNiCodeLbl{font-size:8px}.bkNiRow .bkNiCodeIn{width:66px;padding:2px 4px;font-size:10px}.bkNiRow .bkNiTot{grid-row:1;grid-column:40/95;font-weight:900;color:#065f46;font-size:10.5px;text-align:center;white-space:nowrap}.bkNiRow .bkNiDel{position:absolute;top:4px;left:4px;grid-row:auto;grid-column:auto;justify-self:auto;padding:1px 6px;font-size:10px;z-index:3}.bkNiRow .bkNiName{grid-row:2;grid-column:1/53;width:100%;box-sizing:border-box;padding:3px 5px;font-size:10.5px;margin:0}.bkNiRow .bkNiCombos{display:contents}.bkNiRow .bkNiCombos>*:nth-child(1){grid-row:3;grid-column:1/19}.bkNiRow .bkNiCombos>*:nth-child(2){grid-row:3;grid-column:19/36}.bkNiRow .bkNiCombos>*:nth-child(3){grid-row:3;grid-column:36/53}.bkNiRow .bkNiPrices{display:contents}.bkNiRow .bkNiPrices .bkNiP{display:contents}.bkNiRow .bkNiPrices .bkNiP:nth-child(1) b{grid-row:2;grid-column:53/70}.bkNiRow .bkNiPrices .bkNiP:nth-child(1) input{grid-row:3;grid-column:53/70}.bkNiRow .bkNiPrices .bkNiP:nth-child(2) b{grid-row:2;grid-column:70/82}.bkNiRow .bkNiPrices .bkNiP:nth-child(2) input{grid-row:3;grid-column:70/82}.bkNiRow .bkNiPrices .bkNiP:nth-child(3) b{grid-row:2;grid-column:82/91}.bkNiRow .bkNiPrices .bkNiP:nth-child(3) input{grid-row:3;grid-column:82/91}.bkNiRow .bkNiPrices .bkNiP:nth-child(4) b{grid-row:2;grid-column:91/101}.bkNiRow .bkNiPrices .bkNiP:nth-child(4) input{grid-row:3;grid-column:91/101}.bkNiRow .bkNiDiff{grid-row:4;font-size:9px;font-weight:900;color:#7f1d1d;line-height:1.45;display:none}.bkNiRow .bkDN{grid-column:1/53}.bkNiRow .bkDP{grid-column:53/72}.bkNiRow .bkDQ{grid-column:72/86}.bkNiRow .bkNoteRow{grid-row:4;grid-column:1/101;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px;min-width:0;max-width:100%;box-sizing:border-box;overflow:hidden}.bkNiRow .bkNoteRow .bkNiDiff{grid-row:auto;grid-column:auto;flex:0 1 auto;min-width:0}.bkNiRow .bkNoteRow .bkDN{white-space:normal}.bkNiRow .bkLinkArea{display:flex;align-items:center;gap:4px;flex:0 0 auto}.bkNiRow .bkSep{font-weight:900;color:#7f1d1d;font-size:10px;line-height:1}.bkNiRow .bkLinkArea button{border:1px solid #7f1d1d;background:#fff;color:#7f1d1d;border-radius:7px;font-family:inherit;font-weight:900;font-size:9px;padding:2px 7px;cursor:pointer}.bkNiRow .bkLinkArea select{width:100%;box-sizing:border-box;font-family:inherit;font-weight:900;font-size:9.5px;padding:2px;border:1.5px solid #7f1d1d;border-radius:7px;color:#7f1d1d}.bkNiRow b{font-size:7.5px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;font-weight:400;color:#64748b;display:block}.bkNiRow input,.bkNiRow select{width:100%;box-sizing:border-box;padding:1px 2px;font-size:9.5px;min-width:0;height:24px;text-align:center;font-weight:900;font-family:inherit}';
  /* ===== ترتيب كارت الصنف: (١) كود + خصم الناشر (٢) الاسم + القوائم (٣) الكمية + سعر الناشر + سعر الغلاف (٤) ملاحظات ===== */
  var CSS_CARD = '#bkNiOv .bkNiRow{overflow:visible;margin-top:12px}' +
    '#bkNiOv .bkNiRow .bkNiCodeWrap{grid-row:1;grid-column:1/30}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(4) b{grid-row:1;grid-column:30/50;font-size:8.5px}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(4) input{grid-row:1;grid-column:50/66;border:1.5px solid #cbd5e1!important;border-radius:7px!important;background:#fff!important;height:24px;box-shadow:none!important}' +
    '#bkNiOv .bkNiRow .bkNiTot{grid-row:1;grid-column:64/92}' +
    '#bkNiOv .bkNiRow .bkNiTot::before{content:\'إجمالي \';font-size:7px;font-weight:700;color:#64748b}' +
    '#bkNiOv .bkNiRow .bkNiDel{top:-11px;left:-5px;width:30px;height:30px;border-radius:50%;background:#fff;border:1.5px solid #ef4444;color:#dc2626;font-size:16px;line-height:1;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(15,23,42,.14);z-index:4}' +
    '#bkNiOv .bkNiRow .bkNiNameWrap{grid-row:2;grid-column:1/101;gap:2px;flex-wrap:nowrap}' +
    '#bkNiOv .bkNiRow .bkNiCombos>*:nth-child(1){grid-row:3;grid-column:1/18}' +
    '#bkNiOv .bkNiRow .bkNiCombos>*:nth-child(2){grid-row:3;grid-column:18/35}' +
    '#bkNiOv .bkNiRow .bkNiCombos>*:nth-child(3){grid-row:3;grid-column:35/52}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(3) b,#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(3) input{grid-row:3;grid-column:52/69}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(1) b,#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(1) input{grid-row:3;grid-column:69/86}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(2) b,#bkNiOv .bkNiRow .bkNiPrices .bkNiP:nth-child(2) input{grid-row:3;grid-column:86/101}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP b{font-size:7.5px}' +
    '#bkNiOv .bkNiRow .bkNiPrices .bkNiP input{font-size:9.5px!important;padding:1px!important;height:22px;min-width:0}' +
    '#bkNiOv .bkNiRow .bkNiCombos select{font-size:8.5px!important;padding:1px!important;height:24px;min-width:0}' +
    '#bkNiOv .bkNiRow .bkNiCombos .bkComboLP{min-width:0}' +
    '#bkNiOv .bkNiRow .bkNoteRow{grid-row:4}' +
    '#bkNiOv .bkNiRow .bkDN{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}' +
    '#bkNiOv .bkNiRow .bkWarnItem{display:inline-flex;align-items:center;gap:5px;min-width:0}' +
    '#bkNiOv .bkNiRow .bkWarnIco{flex:0 0 auto;display:block}' +
    '#bkNiOv .bkNiRow .bkWarnSep{display:none}' +
    '#bkNiOv .bkNiRow .bkWarnItem.amber{color:#92400e}' +
    '#bkNiOv .bkNiRow .bkLinkArea .bkSep{display:none}' +
    '#bkNiOv .bkNiRow .bkNiDiffLine .bkWarnIco{flex:0 0 auto}' +
    '#bkNiOv .bkNiRow .bkNiName{flex:1 1 auto;min-width:0;width:auto!important;border:0!important;background:transparent!important;box-shadow:none!important;font-size:14px!important;font-weight:900!important;color:#0f172a!important;text-align:right!important;padding:3px 2px!important;height:28px!important;line-height:1.5}' +
    '#bkNiOv .bkNiRow .bkNiName:focus{outline:1.5px dashed #0f766e;outline-offset:2px;border-radius:6px;background:#fff!important}' +
    '#bkNiOv .bkNiRow .bkNiNamePen{font-size:9px;opacity:.5;flex:0 0 auto;white-space:nowrap;line-height:1}' +
    '#bkNiOv .bkNiRow .bkNiNameWrap:hover .bkNiNamePen{opacity:1}';

  function styleOnce() {
    if (document.getElementById('bkNiCss')) return;
    var st = document.createElement('style'); st.id = 'bkNiCss'; st.textContent = CSS + (typeof CSS_FIX !== 'undefined' ? CSS_FIX : '') + (typeof CSS_CF !== 'undefined' ? CSS_CF : '') + (typeof CSS_CARD !== 'undefined' ? CSS_CARD : ''); document.head.appendChild(st);
  }

  /* تصنيف كلمة-كلمة: كل كلمة في اسم السطر تتقارن بقوائم الدار/المادة/الصف بقاموس مرادفات الباحث الصوتي.
     مطابقة تامة بس (بعد التطبيع والمرادفات) — اللي مالوش مقابل يفضل فاضي، مفيش تخمين ومفيش قيمة جديدة. */
  function bkWordClassify(name, pubs, subs, grs) {
    var BMx = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    if (!BMx || !BMx.tokens || !BMx.norm) return { pub: '', subj: '', grade: '' };
    var nameToks = (BMx.tokens(name) || []).slice();
    /* «١ع» اللي في الفاتورة = «ع1» اللي في الشيت */
    nameToks.concat(nameToks.map(function (t) { var m = String(t).match(/^(\d)([بع])$/); return m ? (m[2] + m[1]) : null; }).filter(Boolean))
      .forEach(function (t) {});
    var extra = nameToks.map(function (t) { var m = String(t).match(/^(\d)([بع])$/); return m ? (m[2] + m[1]) : null; }).filter(Boolean);
    var nameSet = {};
    nameToks.concat(extra).forEach(function (t) { nameSet[t] = 1; });
    function pick(list) {
      var best = '', bestLen = 0;
      (list || []).forEach(function (raw) {
        var label = (typeof raw === 'string') ? raw : (raw && (raw.name || raw.label || raw.value)) || '';
        var ln = BMx.norm(label);
        if (!ln) return;
        var lt = ln.split(' ').filter(Boolean);
        if (!lt.length) return;
        var ok = lt.length === 1 ? !!nameSet[lt[0]] : lt.every(function (w) { return nameSet[w]; });
        if (ok && ln.length > bestLen) { best = label; bestLen = ln.length; }
      });
      return best;
    }
    /* «بت» / «بنت» إشارة مادة إنجليزي (من غير أي استبدال نص — عشان دار «بت باي بت» تفضل زي ما هي) */
    var subjOut = pick(subs);
    if (!subjOut && (nameSet['\u0628\u062a'] || nameSet['\u0628\u0646\u062a'])) {
      var wantEn = BMx.norm('\u0627\u0646\u062c\u0644\u064a\u0632\u064a');
      (subs || []).forEach(function (raw) {
        if (subjOut) return;
        var label = (typeof raw === 'string') ? raw : (raw && (raw.name || raw.label || raw.value)) || '';
        if (BMx.norm(label) === wantEn) subjOut = label;
      });
    }
    return { pub: pick(pubs), subj: subjOut, grade: pick(grs) };
  }
  function guessCombo(name) {
    var n = nvNorm(name || ''); var list = data();
    var BMg = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    var keepV = function (v) { return !(BMg && BMg.isPlaceholderWord(v)); };
    var pubs = uniq(list.map(function (i) { return i && i.publisher; })).filter(keepV);
    var subs = uniq(list.map(function (i) { return i && i.subject; })).filter(keepV);
    var grs = uniq(list.map(function (i) { return i && (i.grade || i.grade2); })).filter(keepV);
    var out = { pub: '', subj: '', grade: '' };
    var best = null;
    pubs.forEach(function (p) { var k = nvNorm(p); if (k && n.indexOf(k) !== -1 && (!best || k.length > best.length)) best = p; });
    if (best) out.pub = best;
    var bs = null;
    subs.forEach(function (s) { var k = nvNorm(s); if (k && n.indexOf(k) !== -1 && (!bs || k.length > bs.length)) bs = s; });
    if (bs) out.subj = bs;
    var m = n.match(/(?:^|[\s\u064b-\u0652])(ب|ع)\s*([1-9])(?:\s|$)/);
    if (m) { var g = m[1] + m[2]; if (grs.indexOf(g) !== -1) out.grade = g; }
    return out;
  }
  function bindComboLP(root) {
    var els = root.querySelectorAll('.bkComboLP');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        var t = null, sx = 0, sy = 0;
        var clear = function () { if (t) { clearTimeout(t); t = null; } };
        var fire = function () {
          var sel = el.parentElement.querySelector('select');
          if (!sel) return;
          var opts = Array.prototype.map.call(sel.options, function (o) { return o.value; }).filter(function (v) { return v !== ''; });
          var title = el.parentElement.getAttribute('title') || 'اختار';
          bkPickList(title, opts, sel.value, function (v) {
            sel.value = v;
            /* لازم input قبل change: معالج الحقول بيقرا الكومبو على input (data-k=pub/subj/grade) */
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          });
        };
        var down = function (ev) {
          var p = ev.touches ? ev.touches[0] : ev;
          sx = p.clientX; sy = p.clientY;
          clear();
          t = setTimeout(function () { t = null; fire(); }, 480);
        };
        var move = function (ev) {
          var p = ev.touches ? ev.touches[0] : ev;
          if (Math.abs(p.clientX - sx) > 8 || Math.abs(p.clientY - sy) > 8) clear();
        };
        var up = function () { clear(); };
        el.addEventListener('touchstart', down, { passive: true });
        el.addEventListener('touchmove', move, { passive: true });
        el.addEventListener('touchend', up, { passive: true });
        el.addEventListener('touchcancel', up, { passive: true });
        el.addEventListener('dblclick', function (ev) { ev.preventDefault(); ev.stopPropagation(); clear(); fire(); });
        el.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); });
        el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      })(els[i]);
    }
  }
  /* مربعات الأرقام: الضغطة العادية ما تفتحش الكيبورد — الضغطة المطولة بس */
  function bindNumLP(root) {
    var els = root.querySelectorAll('input[data-k="pubPrice"],input[data-k="covPrice"],input[data-k="qty"],input[data-k="discPct"]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        el.setAttribute('readonly', 'readonly');
        el.setAttribute('inputmode', 'none');
        var t = null, sx = 0, sy = 0;
        var clear = function () { if (t) { clearTimeout(t); t = null; } };
        var unlock = function () {
          el.removeAttribute('readonly');
          el.setAttribute('inputmode', 'decimal');
          try { el.focus(); el.select(); } catch (e0) {}
        };
        var down = function (ev) {
          var p = ev.touches ? ev.touches[0] : ev;
          sx = p.clientX; sy = p.clientY;
          clear();
          t = setTimeout(function () { t = null; unlock(); }, 480);
        };
        var move = function (ev) {
          var p = ev.touches ? ev.touches[0] : ev;
          if (Math.abs(p.clientX - sx) > 8 || Math.abs(p.clientY - sy) > 8) clear();
        };
        var up = function () { clear(); };
        el.addEventListener('touchstart', down, { passive: true });
        el.addEventListener('touchmove', move, { passive: true });
        el.addEventListener('touchend', up, { passive: true });
        el.addEventListener('touchcancel', up, { passive: true });
        el.addEventListener('dblclick', function (ev) { ev.preventDefault(); ev.stopPropagation(); clear(); unlock(); });
        el.addEventListener('blur', function () {
          el.setAttribute('readonly', 'readonly');
          el.setAttribute('inputmode', 'none');
        });
        el.addEventListener('click', function (ev) {
          if (el.hasAttribute('readonly')) { ev.preventDefault(); try { el.blur(); } catch (e1) {} }
        });
      })(els[i]);
    }
  }
  function comboHtml(id, label, val, options, idx) {
    if (NV.editingNew && NV.editingNew.idx === idx && NV.editingNew.key === id) {
      return '<label class="bkNiCombo" title="' + label + '"><input class="bkNiIn" data-k="newName" data-for="' + id + '" data-idx="' + idx + '" placeholder="' + label + ' الجديدة" autofocus></label>';
    }
    var html = '<option value="">—</option>';
    options.forEach(function (o) {
      var v = String(o == null ? '' : o);
      html += '<option value="' + esc(v) + '"' + (v === String(val == null ? '' : val) ? ' selected' : '') + '>' + esc(v) + '</option>';
    });
    if (val && options.indexOf(String(val)) === -1) html += '<option value="' + esc(val) + '" selected>' + esc(val) + '</option>';
    html += '<option value="__new">＋ جديد…</option>';
    return '<label class="bkNiCombo" title="' + label + '" style="position:relative"><select data-k="' + id + '" style="pointer-events:none">' + html + '</select>' +
      '<span class="bkComboLP" data-lp="' + id + '" data-lpi="' + idx + '" style="position:absolute;inset:0;border-radius:7px"></span></label>';
  }

  function uniq(arr) {
    var out = [];
    arr.forEach(function (x) { var v = String(x == null ? '' : x).trim(); if (v && out.indexOf(v) === -1) out.push(v); });
    return out.sort(function (a, b) { return a.localeCompare(b, 'ar'); });
  }

  /* ===== السعر المعتمد: لما المستخدم يعدّل الغلاف بإيده، القيمتين يتثبتوا ويستخدموا في الفواتير الجاية ===== */
  function bkApprovedAll() { try { return JSON.parse(localStorage.getItem('bkApprovedPrices') || '{}'); } catch (e) { return {}; } }
  function bkApprovedKey(r) { return nvNorm(r && r.name || '') + '|' + nvNorm(r && r.gradeName || ''); }
  function bkApprovedGet(r) {
    var k = bkApprovedKey(r); if (!k || k === '|') return null;
    var all = bkApprovedAll();
    return all[k] || null;
  }
  function bkApprovedSet(r) {
    var k = bkApprovedKey(r); if (!k || k === '|') return;
    var all = bkApprovedAll();
    all[k] = { cov: String(r.cov == null ? '' : r.cov), pub: String(r.pub == null ? '' : r.pub), ip: String(r.invoicePub == null ? '' : r.invoicePub), at: Date.now() };
    try { localStorage.setItem('bkApprovedPrices', JSON.stringify(all)); } catch (e) {}
  }
  /* تأكيد حذف الصنف — الحذف مبيحصلش غير لما المستخدم يأكد */
  function bkAskDelete(idx, cb) {
    var r = (NV.rows && NV.rows[idx]) || {};
    var nm = String(r.name || '').trim() || 'الصنف ده';
    var old = document.getElementById('bkDelAsk'); if (old) old.remove();
    var o = document.createElement('div');
    o.id = 'bkDelAsk';
    o.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;direction:rtl;font-family:Cairo,sans-serif';
    o.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:330px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.25)">' +
      '<div style="font-weight:900;font-size:15px;color:#0f172a;margin-bottom:6px">تحذف الصنف ده من الفاتورة؟</div>' +
      '<div style="font-weight:800;font-size:12.5px;color:#475569;line-height:1.8;margin-bottom:14px;word-break:break-word">' + esc(nm) + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' +
      '<button type="button" id="bkDelInv" style="border:0;border-radius:12px;background:#0ea5e9;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px;cursor:pointer">حذف من الفاتورة</button>' +
      '<button type="button" id="bkDelDb" style="border:0;border-radius:12px;background:#dc2626;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px;cursor:pointer">حذف من الفاتورة وقاعدة البيانات</button>' +
      '<button type="button" id="bkDelNo" style="border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#334155;font-family:inherit;font-weight:900;font-size:14px;padding:11px;cursor:pointer">إلغاء</button>' +
      '</div></div>';
    document.body.appendChild(o);
    o.addEventListener('click', function (e) { if (e.target === o) o.remove(); });
    var no = document.getElementById('bkDelNo'); if (no) no.onclick = function () { o.remove(); };
    var inv = document.getElementById('bkDelInv'); if (inv) inv.onclick = function () { o.remove(); cb('invoice'); };
    var db = document.getElementById('bkDelDb');
    if (db) db.onclick = function () {
      var ok2 = false;
      try { ok2 = window.confirm('هيتحذف «' + nm + '» من الشيت نهائيًا كمان (درايف + الموقع)، ومش هيرجع مع أي حفظ. متأكد؟'); } catch (e) { ok2 = false; }
      if (!ok2) return;
      o.remove(); cb('db');
    };
  }

  /* ===== ربط تلقائي بكومبو السطر (الناشر + المادة + الصف) ===== */
  function bkTripleList(r) {
    try {
      if (!r) return [];
      var p0 = nvNorm(r.pubName), s0 = nvNorm(r.subjName), g0 = nvNorm(r.gradeName);
      if (!p0 || !s0 || !g0) return [];
      var out = [], lst = (typeof data === 'function') ? (data() || []) : [];
      for (var i = 0; i < lst.length; i++) {
        var it = lst[i]; if (!it) continue;
        if (nvNorm(it.publisher || it.pub || '') !== p0) continue;
        if (nvNorm(it.subject || it.subj || '') !== s0) continue;
        if (nvNorm(it.grade || it.grade2 || '') !== g0) continue;
        out.push(it);
      }
      return out;
    } catch (e) { return []; }
  }
  function bkTripleApply(r, it) {
    if (!r || !it) return;
    r.match = it;
    r.tripleLinked = true;
    var cd = String(it.itemCode == null ? '' : it.itemCode).trim();
    if (cd) r.code = cd;
    if (!r.pubName) r.pubName = String(it.publisher || it.pub || '');
    if (!r.subjName) r.subjName = subjNorm(it.subject || it.subj || '');
    if (!r.gradeName) r.gradeName = String(it.grade || it.grade2 || '');
    if ((!r.pub || !(bkNum2(r.pub) > 0)) && it.purchasePrice != null && Number(it.purchasePrice) > 0) r.pub = fmt2(Number(it.purchasePrice));
    /* سعر الغلاف ونسبة الخصم من صف الشيت (J و H) — الشيت هو المرجع للعرض */
    var covJ = (it.priceBefore != null && it.priceBefore !== '' && Number(it.priceBefore) > 0) ? it.priceBefore
             : (it.priceAfter != null && it.priceAfter !== '') ? it.priceAfter
             : (it.coverPriceInput != null && it.coverPriceInput !== '') ? it.coverPriceInput
             : (it.coverPrice != null && it.coverPrice !== '') ? it.coverPrice
             : (it.cover != null ? it.cover : it.priceAfterDiscount);
    if ((!r.cov || !(bkNum2(r.cov) > 0)) && covJ != null && Number(covJ) > 0) r.cov = fmt2(Number(covJ));
    if ((!r.disc || !(bkNum2(r.disc) > 0)) && it.publisherDiscount != null && Number(it.publisherDiscount) > 0) r.disc = fmt2(Number(it.publisherDiscount));
  }
  /* الكود أولاً: لو السطر فيه كود وموجود في الشيت، ده الصنف — من غير أي مطابقة بالاسم */
  function bkLinkByCode(r) {
    if (!r) return null;
    var cd = String(r.code == null ? '' : r.code).trim();
    if (!cd) return null;
    var lst = (typeof data === 'function') ? (data() || []) : [];
    for (var i = 0; i < lst.length; i++) {
      var it = lst[i];
      if (it && String(it.itemCode == null ? '' : it.itemCode).trim() === cd) return it;
    }
    return null;
  }
  function bkTripleLabel(it) {
    var nm = String((it && (it.rawName || it.title)) || '').trim();
    var cd = String(it && it.itemCode == null ? '' : (it ? it.itemCode : '')).trim();
    if (nm && cd) return 'كود ' + cd + ' — ' + nm;
    if (nm) return nm;
    if (cd) return 'صف بدون اسم — كود ' + cd;
    return 'صف بدون اسم';
  }
  function bkTripleNamed(r) {
    return bkTripleList(r).filter(function (x) { return String((x && (x.rawName || x.title)) || '').trim(); });
  }
  function bkTripleTagHtml(r, idx) {
    try {
      if (!r.match) { var byCd = bkLinkByCode(r); if (byCd) bkTripleApply(r, byCd); }
      var lst = bkTripleNamed(r);
      if (!r.match && lst.length === 1) bkTripleApply(r, lst[0]);
      if (!r.match) return '';
      var __same = false;
      if (lst.length === 1) {
        __same = (lst[0] === r.match)
          || (lst[0].id != null && r.match.id != null && lst[0].id === r.match.id)
          || (String(lst[0].itemCode || '').trim() && String(lst[0].itemCode || '').trim() === String(r.match.itemCode || '').trim());
      }
      if (!__same) return '';
      r.match = lst[0];
      var nm = String(r.match.rawName || r.match.title || '').trim();
      return '<span class="bkNiTag same" style="color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7">\uD83D\uDD17 ارتبط بـ ' + esc(nm.slice(0, 30)) + '</span>';
    } catch (e) { return ''; }
  }
  function bkTripleChipsHtml(r, idx) {
    try {
      var named = bkTripleNamed(r);
      if (named.length < 2) return '';
      var all = named.slice(0, 8);
      return '<div class="bkTripleChips" data-chips="' + idx + '" style="display:flex;flex-wrap:wrap;gap:5px;margin:3px 0 1px">' +
        all.map(function (it) {
          return '<button type="button" class="bkTripleChip" data-tchip="' + idx + '" data-titem="' + it.id + '" style="border:1.5px solid #6ee7b7;background:#ecfdf5;color:#065f46;border-radius:999px;padding:4px 10px;font-family:inherit;font-weight:900;font-size:10.5px;cursor:pointer;max-width:100%;text-align:right">' + esc(bkTripleLabel(it).slice(0, 46)) + '</button>';
        }).join('') + '</div>';
    } catch (e) { return ''; }
  }
  function bkTripleRefreshRow(idx) {
    try {
      var r = NV.rows[idx]; if (!r) return;
      var w = document.querySelector('.bkTripleWrap[data-triple="' + idx + '"]');
      if (w) w.innerHTML = bkTripleTagHtml(r, idx);
      var oldC = document.querySelector('.bkTripleChips[data-chips="' + idx + '"]');
      var newC = bkTripleChipsHtml(r, idx);
      if (oldC) { if (newC) oldC.outerHTML = newC; else oldC.parentNode.removeChild(oldC); }
      else if (newC) { var w2 = document.querySelector('.bkTripleWrap[data-triple="' + idx + '"]'); if (w2 && w2.parentNode) w2.insertAdjacentHTML('afterend', newC); }
    } catch (e) {}
  }

  function renderPanel() {
    styleOnce();
    /* اسم العمود اللي هيتحفظ فعلًا: نقراه من خانة الكود الحالية قبل ما نبني النص */
    try {
      var __ci = document.getElementById('bkNiCode');
      if (__ci) NV.invCode = String(__ci.value || '').trim() || NV.invCode || '';
      else if (!NV.invCode) NV.invCode = String(invCodeFromLines(NV.lines || []) || '').trim();
      NV.colName = NV.lockedCol || buildColName(NV.rows, []);
    } catch (eCN) {}
    var prevScroll = 0, prevImgOpen = false;
    try {
      var ob0 = document.querySelector('#bkNiOv .bkNiBody'); if (ob0) prevScroll = ob0.scrollTop || 0;
      var op0 = document.getElementById('bkNiImgPane'); prevImgOpen = !!(op0 && op0.style.display !== 'none');
    } catch (ePS) {}
    var old = document.getElementById('bkNiOv'); if (old) old.remove();
    var list = data();
    var pubs = uniq(list.map(function (i) { return i && i.publisher; }));
    var subs = uniq(list.map(function (i) { return i && i.subject; }));
    var grs = uniq(list.map(function (i) { return i && (i.grade || i.grade2); }));

    var rowsHtml = NV.rows.map(function (r, idx) {
      var it = r.match;
      var itChk = it; if (!itChk) { try { itChk = findItem(r); } catch (eChk) {} }
      /* كل القيم كاملة — مفيش فلترة (طلب المستخدم) */
      var subsR = subs, grsR = grs;
      /* تعبئة الكومبو بوكس تلقائيًا من اسم الصنف لو فاضية — الأول كلمة كلمة بقاموس الباحث الصوتي */
      if (!r.pubName || !r.subjName || !r.gradeName) {
        try {
          var wcA = bkWordClassify(r.name || '', pubs, subsR && subsR.length ? subsR : subs, grsR && grsR.length ? grsR : grs);
          if (!r.pubName && wcA.pub) r.pubName = wcA.pub;
          if (!r.subjName && wcA.subj) r.subjName = wcA.subj;
          if (!r.gradeName && wcA.grade) r.gradeName = wcA.grade;
        } catch (eWC) {}
      }
      if (!r.pubName || !r.subjName || !r.gradeName) {
        try {
          var gAuto = guessCombo(r.name || '');
          if (!r.pubName && gAuto.pub) r.pubName = gAuto.pub;
          if (!r.subjName && gAuto.subj) r.subjName = gAuto.subj;
          if (!r.gradeName && gAuto.grade) r.gradeName = gAuto.grade;
        } catch (eG) {}
      }
      /* سعر معتمد محفوظ لنفس الصنف؟ يغلب قراءة الصورة */
      try {
        var ap = bkApprovedGet(r);
        /* السعر المعتمد يغلب القراءة، لكن مرجع الفاتورة (invoicePub) مايتغيّرش لو السطر جاي من فاتورة */
        if (ap) { r.cov = ap.cov; r.pub = ap.pub; if (r.invoicePub == null || String(r.invoicePub) === '') r.invoicePub = (ap.ip != null && String(ap.ip) !== '') ? ap.ip : ap.pub; r.priceApproved = true; }
      } catch (eAP) {}
      /* مطابقة بالاسم من قوائم الدار/المادة/الصف لو لسه فاضية (سطور قراءة الفاتورة) */
      if (!r.pubName || !r.subjName || !r.gradeName) {
        try {
          var nm2 = nvNorm(r.name || '');
          var pickFrom = function (list) {
            var best = '';
            (list || []).forEach(function (o) {
              var label = (typeof o === 'string') ? o : (o && (o.name || o.label || o.value)) || '';
              var t = nvNorm(label);
              if (t && t.length > 1 && nm2.indexOf(t) > -1 && t.length > best.length) best = label;
            });
            return best;
          };
          if (!r.pubName) r.pubName = pickFrom(pubs);
          if (!r.subjName) r.subjName = pickFrom(subsR && subsR.length ? subsR : subs);
          if (!r.gradeName) r.gradeName = pickFrom(grsR && grsR.length ? grsR : grs);
        } catch (eP) {}
      }
      if (it) {
        if (!r.pubName && it.pub) r.pubName = it.pub;
        if (!r.subjName && (it.subj || it.subject)) r.subjName = subjNorm(it.subj || it.subject);
        if (!r.gradeName && (it.grade || it.grade2)) r.gradeName = it.grade || it.grade2;
      }
      /* سعر الغلاف لو مش مقروء: يتحسب من سعر الناشر وخصم الدار (غلاف = ناشر ÷ (1 − الخصم)) */
      try {
        var covNow = parseFloat(String(r.cov == null ? '' : r.cov).replace(/[^\d.]/g, ''));
        var pubNow = parseFloat(String(r.pub == null ? '' : r.pub).replace(/[^\d.]/g, ''));
        if ((!isFinite(covNow) || covNow <= 0) && isFinite(pubNow) && pubNow > 0) {
          var dCov = bkPubDiscOf(r.pubName || (it && it.publisher) || (it && it.pub) || '');
          if (dCov != null && dCov > 0 && dCov < 100) {
            r.cov = fmt2(Math.round((pubNow / (1 - dCov / 100)) * 100) / 100);
            r.covSuggested = true;
          }
        }
      } catch (eCov) {}
      /* ربط تلقائي: لو الكومبو (ناشر + مادة + صف) مطابق لصنف واحد بس في الشيت */
      try { if (!r.match) { var __tlA = bkTripleNamed(r); if (__tlA.length === 1) bkTripleApply(r, __tlA[0]); } } catch (eTA) {}
      it = r.match || it;
      /* حالة الكارت — لازم تبان دايماً، ومفيش حالة فاضية */
      var __codeNow = String(r.code || '').trim();
      var __itNow = it; try { __itNow = findItem(r); } catch (eNow) { __itNow = it; }
      var __nmNow = __itNow ? String(__itNow.rawName || __itNow.title || '') : '';
      var __tripleTag = '';
      try { __tripleTag = bkTripleTagHtml(r, idx); } catch (eTg) {}
      var tag;
      if (__tripleTag) {
        tag = __tripleTag;
      } else if (!__codeNow) {
        tag = __itNow
          ? '<span class="bkNiTag same" title="السطر بلا كود — اربطه بصنف مسجل">🔗 مرتبط بالاسم — ' + esc(__nmNow.slice(0, 26)) + '</span>'
          : '<span class="bkNiTag" style="color:#b45309;background:#fffbeb;border:1px solid #fcd34d">🔍 اربط صنف مسجل</span>';
      } else if (!__itNow) {
        tag = '<span class="bkNiTag new" style="color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7">➕ هيتضاف كصنف جديد</span>';
      } else {
        tag = '<span class="bkNiTag same" style="color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7">✅ مرتبط بصنف موجود — كود ' + esc(__codeNow) + ' / ' + esc(__nmNow.slice(0, 24)) + '</span>';
      }
      var oldLine = (it && it.rawName && nvNorm(it.rawName) !== nvNorm(r.name))
        ? '<div class="bkNiOld">كان في الأكسيل: <s>' + esc(it.rawName) + '</s></div>' : '';
      return '<div class="bkNiRow" data-i="' + idx + '">' +
        '<div class="bkNiHead"><span class="bkNiNum">' + (idx + 1) + '</span>' +
        '<span class="bkNiCodeWrap" title="اضغط على الكود لتعديله"><span class="bkNiCodeLbl">كود</span><input class="bkNiCodeIn" data-k="code" value="' + esc(r.code) + '" placeholder="—" inputmode="numeric"></span>' +
        (r.flag === 'bad' ? '<span class="bkNiTag" style="color:#b91c1c;background:#fef2f2;border:1px solid #fca5a5">✗ مش مقروء</span>' : r.flag === 'check' ? '<span class="bkNiTag" style="color:#b45309;background:#fffbeb;border:1px solid #fcd34d">⚠ راجع</span>' : '') +
        '<span class="bkNiAp" style="' + (r.priceApproved ? '' : 'display:none') + ';color:#065f46;background:#ecfdf5;border:1px solid #6ee7b7;border-radius:7px;padding:1px 6px;font-size:9.5px;font-weight:900">💲 سعر معتمد</span>' + '<span class="bkTripleWrap" data-triple="' + idx + '">' + tag + '</span>' +
        '</div>' +
        oldLine + '<div class="bkNiNameWrap" style="display:flex;align-items:center;gap:3px;min-width:0"><input class="bkNiName" data-k="name" title="اضغط على الاسم لتعديله" value="' + esc(bkClean(r.name)) + '"><span class="bkNiNamePen" title="الاسم قابل للتعديل — اضغط عليه">✏️</span>' +
        '</div>' +
        '<div class="bkNiCombos">' + comboHtml('pub', 'الناشر', r.pubName, pubs, idx) + comboHtml('subj', 'المادة', r.subjName, subs, idx) + comboHtml('grade', 'الصف', r.gradeName, grs, idx) + '</div>' +
        (function () { try { return bkTripleChipsHtml(r, idx); } catch (eChip) { return ''; } })() +
        '<div class="bkNiPrices">' +
        '<label class="bkNiP"><b>سعر الناشر</b><input class="bkNiIn" data-k="pubPrice" value="' + esc(bkDisp(r.pub)) + '" inputmode="decimal"></label>' +
        '<label class="bkNiP" title="' + (r.covSuggested ? 'محسوب من سعر الناشر وخصم الدار' : '') + '"><b>سعر الغلاف</b><input class="bkNiIn" data-k="covPrice" value="' + esc(bkDisp(r.cov)) + '" inputmode="decimal"' + (r.covSuggested ? ' style="border-color:#10b981"' : '') + '></label>' +
        '<label class="bkNiP"><b>الكمية</b><input class="bkNiIn" data-k="qty" value="' + esc(bkDisp(r.qty)) + '" inputmode="numeric"></label>' +
        (function () {
          var pd = bkPubDiscOf(r.pubName);
          /* 🔒 نسبة الصف (عمود H) مقدّسة وبتغلب؛ الجدول الافتراضي بس لو الخانة فاضية */
          var shown = (r.disc != null && String(r.disc).trim() !== '' && isFinite(Number(r.disc)))
            ? r.disc
            : (pd != null ? pd : '');
          return '<label class="bkNiP" title="' + (pd == null ? 'نسبة خصم الدار دي مش مسجّلة — اكتبها مرة واحدة وهتتخزن' : 'خصم الناشر %') + '"><b>خصم الناشر %</b><input class="bkNiIn" data-k="discPct" value="' + esc(shown) + '" inputmode="decimal" placeholder="—"' + (pd == null ? ' style="border-color:#10b981"' : '') + '></label>';
        })() +
        '</div>' +
        '<span class="bkNiTot" style="font-weight:900;color:#065f46;min-width:66px;text-align:center;font-size:11px">0.00</span>' +
        '<input class="bkNiDiffChip" data-k="diffAdj" value="" inputmode="decimal" title="\u0641\u0631\u0642 \u0635\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629 \u2014 \u0644\u0648 \u0627\u0644\u0631\u0642\u0645 \u063a\u0644\u0637 \u0627\u0643\u062a\u0628 \u0627\u0644\u0635\u062d \u0648\u0627\u0644\u062d\u0633\u0627\u0628 \u064a\u062a\u0639\u062f\u0644 \u0639\u0644\u064a\u0647" style="display:none;width:56px;font-size:10px;font-weight:900;color:#b91c1c;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:1px 4px;direction:ltr;text-align:center;margin-inline-start:3px;font-family:inherit">' +
        '<button type="button" class="bkNiDel" data-del="' + idx + '">✕</button>' +
        '<div class="bkNoteRow">' +
        '<div class="bkNiDiff bkDN" data-diff="n' + idx + '"></div>' +
        '<div class="bkNiDiff bkDP" data-diff="p' + idx + '"></div>' +
        '<div class="bkNiDiff bkDQ" data-diff="q' + idx + '"></div>' +
        '<span class="bkNiDiffLine" style="display:none;align-items:center;gap:4px;margin-inline-start:auto;min-width:0;flex-wrap:wrap">' +
        bkWarnSvg(13) +
        '<span style="font-size:9.5px;font-weight:900;color:#b91c1c">\u0641\u0631\u0642 \u0635\u0648\u0631\u0629 \u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629</span>' +
        '<span class="bkNiDiffP" style="border:1px solid #e2e8f0;border-radius:7px;padding:1px 7px;font-size:10.5px;font-weight:900;background:#f8fafc;color:#475569;direction:ltr">\u2014</span>' +
        '</span>' +
        '<div class="bkLinkArea" data-linkarea="' + idx + '" style="display:none"></div>' +
        '</div>' +
        '</div>';
    }).join('');

    var ov = document.createElement('div');
    ov.id = 'bkNiOv';
    ov.innerHTML = '<div id="bkNiBox">' +
      '<div class="bkNiTop"><div class="bkNiTtl">📄 الفاتورة الجديدة' +
        (NV.rows.length ? '<span id="bkNiCount" style="font-size:15px;font-weight:900;color:#065f46;background:#d1fae5;border:1.5px solid #6ee7b7;border-radius:10px;padding:2px 10px">' + NV.rows.length + ' صنف</span>' : '') +
        '<span class="bkNiX" id="bkNiX">✕</span></div>' +
      '<div style="display:flex;gap:6px;align-items:center;margin:6px 0 2px">' +
      '<button type="button" id="bkNiImg" style="flex:0 0 auto;border:1.5px solid #0f766e;border-radius:9px;background:#fff;color:#0f766e;font-family:inherit;font-weight:900;font-size:11.5px;padding:7px 11px">👁 الصورة</button>' +
      '<b style="font-size:12px;color:#334155">كود الفاتورة</b>' +
      '<input id="bkNiCode" value="' + esc(NV.invCode || invCodeFromLines(NV.lines || []) || '') + '" placeholder="S148" style="flex:1;min-width:70px;border:1.5px solid #cbd5e1;border-radius:10px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;direction:ltr;text-align:left">' +
      '</div>' +
      '' +
      (function () {
        var tot = NV.rows.length, okN = NV.rows.filter(function (r) { return r.flag === 'ok' || r.flag == null; }).length;
        if (!NV.ocrMode || !tot || (okN / tot) >= 0.6) return '';
        return '<div style="background:#fef2f2;border:1.5px solid #fca5a5;border-radius:12px;padding:8px;margin-bottom:7px;font-weight:900;font-size:12px;color:#991b1b;line-height:1.7">' +
          '⚠️ القراءة البصرية ضعيفة: ' + okN + ' من ' + tot + ' سطر مقروء صح (' + Math.round(okN / tot * 100) + '%).<br>' +
          'الأضمن: اكتب الأكواد والكميات بس والتطبيق يجيب الباقي من الأكسيل.' +
          '<button type="button" id="bkNiCodeSwitch" style="display:block;width:100%;margin-top:7px;border:0;border-radius:11px;background:#7c3aed;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px">⌨️ إدخال بالكود بدل القراءة</button></div>';
      })() +
      '<div id="bkNiImgPane" style="display:none;margin-bottom:8px;border:1.5px solid #cbd5e1;border-radius:12px;overflow:hidden;background:#eef2f6">' +
        '<div style="display:flex;align-items:center;gap:5px;padding:6px 8px;background:#f8fafc;border-bottom:1px solid #e2e8f0">' +
          '<button type="button" id="bkNiImgPrev" style="border:1.5px solid #cbd5e1;background:#fff;border-radius:9px;min-width:34px;height:32px;font-size:14px;cursor:pointer">‹</button>' +
          '<span id="bkNiImgPage" style="font-size:11.5px;font-weight:900;color:#475569;min-width:48px;text-align:center">—</span>' +
          '<button type="button" id="bkNiImgNext" style="border:1.5px solid #cbd5e1;background:#fff;border-radius:9px;min-width:34px;height:32px;font-size:14px;cursor:pointer">›</button>' +
          '<span id="bkNiImgFoot" style="flex:1;font-size:10px;font-weight:800;color:#94a3b8;direction:ltr;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>' +
'<span style="display:flex;align-items:center;gap:3px;background:#ecfdf5;border:1.5px solid #6ee7b7;border-radius:11px;padding:2px 4px">' +
          '<span style="font-size:9.5px;font-weight:900;color:#047857;padding:0 2px">ارتفاع</span>' +
          '<button type="button" id="bkNiImgPctMinus" title="تصغير ارتفاع الصورة" style="border:0;background:#fff;color:#065f46;border-radius:8px;min-width:30px;height:28px;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 0 0 1px #a7f3d0 inset">−</button>' +
          '<span id="bkNiImgPctLbl" style="font-size:11.5px;font-weight:900;color:#065f46;min-width:34px;text-align:center">25%</span>' +
          '<button type="button" id="bkNiImgPctPlus" title="تكبير ارتفاع الصورة" style="border:0;background:#fff;color:#065f46;border-radius:8px;min-width:30px;height:28px;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 0 0 1px #a7f3d0 inset">+</button>' +
          '</span>' +
          '<button type="button" id="bkNiImgMax" title="تكبير الصورة" style="border:1.5px solid #cbd5e1;background:#fff;color:#334155;border-radius:9px;min-width:34px;height:32px;font-size:14px;font-weight:900;cursor:pointer">⛶</button>' +
          '<button type="button" id="bkNiImgClose" title="إغلاق الصورة" style="border:0;background:#f1f5f9;color:#475569;border-radius:9px;min-width:34px;height:32px;font-size:15px;cursor:pointer">✕</button>' +
                  '</div>' +
        '<div id="bkNiImgBody" style="height:25vh;overflow:hidden;background:#fff;padding:0;touch-action:none;-webkit-overflow-scrolling:touch">' +
          '<div id="bkNiImgWrap" style="transform-origin:0 0;will-change:transform"></div>' +
        '</div>' +
      '</div>' +
      '<div class="bkNiBody">' + (rowsHtml || '<div style="padding:14px;text-align:center;font-weight:800;color:#64748b;font-size:12.5px;">مفيش أسطر — اضغط «إضافة سطر» واكتب الصنف</div>') +
      '<div id="bkTotCard" style="margin:8px 11px 0;border-radius:12px;overflow:hidden;border:1.5px solid #0f766e">' +
        '<div style="background:#0f766e;color:#fff;font-weight:900;font-size:12.5px;padding:7px 10px">💰 إجماليات الفاتورة</div>' +
        '<div style="background:#f0fdfa;padding:8px 10px">' +
          '<div style="display:flex;gap:6px;margin-bottom:6px">' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#334155;white-space:nowrap">الإجمالي</span>' +
                '<span id="bkChipTotal" style="font-size:9px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 6px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">الكروت —</span>' +
              '</div>' +
              '<input id="bkTotTotal" inputmode="decimal" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;margin-top:3px;direction:ltr;text-align:left;background:#fff">' +
              '<div id="bkWarnTotal" style="display:none;font-size:9px;font-weight:900;color:#b45309;margin-top:3px;line-height:1.45"></div>' +
            '</div>' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#334155;white-space:nowrap">خصم 2%</span>' +
                '<span id="bkChipDisc" style="font-size:9px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 6px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">المحسوب —</span>' +
              '</div>' +
              '<input id="bkTotDisc" inputmode="decimal" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;margin-top:3px;direction:ltr;text-align:left;background:#fff">' +
              '<div id="bkWarnDisc" style="display:none;font-size:9px;font-weight:900;color:#b45309;margin-top:3px;line-height:1.45"></div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;margin-bottom:6px">' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#065f46;white-space:nowrap">الصافي</span>' +
                '<span id="bkChipNet" style="font-size:9px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 6px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">المحسوب —</span>' +
              '</div>' +
              '<input id="bkTotNet" inputmode="decimal" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;margin-top:3px;direction:ltr;text-align:left;background:#fff">' +
              '<div id="bkWarnNet" style="display:none;font-size:9px;font-weight:900;color:#b45309;margin-top:3px;line-height:1.45"></div>' +
            '</div>' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#b91c1c;white-space:nowrap">المتبقي</span>' +
                '<span id="bkChipRest" style="font-size:9px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 6px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">المحسوب —</span>' +
              '</div>' +
              '<input id="bkTotRest" inputmode="decimal" style="width:100%;box-sizing:border-box;border:1.5px solid #fecaca;border-radius:9px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;margin-top:3px;direction:ltr;text-align:left;background:#fff;color:#b91c1c">' +
              '<div id="bkWarnRest" style="display:none;font-size:9px;font-weight:900;color:#b45309;margin-top:3px;line-height:1.45"></div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;margin-bottom:6px">' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#334155;white-space:nowrap">المدفوع</span>' +
              '</div>' +
              '<input id="bkTotPaid" inputmode="decimal" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:7px;font-family:inherit;font-weight:900;font-size:13px;margin-top:3px;direction:ltr;text-align:left;background:#fff">' +
            '</div>' +
            '<div style="flex:1;min-width:0">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#334155;white-space:nowrap">رصيد سابق (له/عليه)</span>' +
              '</div>' +
              '<div style="display:flex;align-items:stretch;gap:4px;margin-top:3px">' +
                '<input id="bkTotPrev" inputmode="decimal" style="flex:1;min-width:0;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:7px 5px;font-family:inherit;font-weight:900;font-size:12px;direction:ltr;text-align:left;background:#fff">' +
                '<span id="bkVatTag" style="flex:0 0 auto;align-self:center;font-size:9px;font-weight:900;color:#94a3b8;white-space:nowrap;text-align:center">—</span>' +
                '<button type="button" id="bkVatSign" title="اقلب الإشارة (موجب/سالب)" style="flex:0 0 auto;border:1.5px solid #0f766e;border-radius:9px;background:#f0fdfa;color:#0f766e;font-family:inherit;font-weight:900;font-size:13px;padding:0 7px;cursor:pointer;line-height:1">±</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="margin-top:8px;border-top:1px dashed #99f6e4;padding-top:7px">' +
            '<div style="display:none;gap:5px">' +
              '<div style="flex:1">' +
                '<div style="font-size:9.5px;font-weight:900;color:#334155">إجمالي الفاتورة</div>' +
                '<input id="bkInvTotTotal" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:5px;font-family:inherit;font-weight:900;font-size:11.5px;margin-top:2px;direction:ltr;text-align:left;background:#f1f5f9;color:#0f172a">' +
              '</div>' +
              '<div style="flex:1">' +
                '<div style="font-size:9.5px;font-weight:900;color:#334155">خصم الفاتورة</div>' +
                '<input id="bkInvTotDisc" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:5px;font-family:inherit;font-weight:900;font-size:11.5px;margin-top:2px;direction:ltr;text-align:left;background:#f1f5f9;color:#0f172a">' +
              '</div>' +
              '<div style="flex:1">' +
                '<div style="font-size:9.5px;font-weight:900;color:#334155">صافي الفاتورة</div>' +
                '<input id="bkInvTotNet" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:5px;font-family:inherit;font-weight:900;font-size:11.5px;margin-top:2px;direction:ltr;text-align:left;background:#f1f5f9;color:#0f172a">' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10.5px;font-weight:900;color:#0f766e">إجمالي فرق الرصيد (حسابنا − المورد)</span>' +
                '<span id="bkChipBal" style="font-size:9px;font-weight:900;color:#0f766e;background:#ccfbf1;border-radius:999px;padding:1px 6px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis">المحسوب —</span>' +
              '</div>' +
              '<div style="display:flex;gap:6px;align-items:stretch;margin-top:3px">' +
                '<div id="bkBalBox" style="flex:1;min-width:0;display:flex;align-items:center;gap:5px;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:0 8px;background:#f1f5f9">' +
                  '<span style="font-size:12px;line-height:1;opacity:.65">🔒</span>' +
                  '<input id="bkBalDiff" readonly style="flex:1;min-width:0;border:0;background:transparent;padding:7px 0;font-family:inherit;font-weight:900;font-size:13px;direction:ltr;text-align:left;color:#0f172a;outline:none">' +
                '</div>' +
                '<button type="button" id="bkDiffBtn" style="flex:0 0 auto;border:0;border-radius:9px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:12px;padding:0 12px;cursor:pointer">عرض الفرق</button>' +
              '</div>' +
              '<div id="bkBalNote" style="font-size:9.5px;font-weight:800;color:#64748b;margin-top:3px">—</div>' +
            '</div>' +
            /* أسعار الورقة1 × كميات الفاتورة — قراءة بس (الغلاف وخصم الناشر قيم يدوية مقدّسة) */
            '<div style="margin-top:8px;border-top:1px dashed #99f6e4;padding-top:6px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;row-gap:2px">' +
                '<span style="font-size:10px;font-weight:900;color:#0f766e">من أسعار الورقة1 × كميات الفاتورة</span>' +
                '<span id="bkSumNote" style="font-size:9px;font-weight:900;color:#64748b">—</span>' +
              '</div>' +
              '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px">' +
                '<div style="flex:1;min-width:88px"><div style="font-size:9px;font-weight:900;color:#334155">إجمالي الغلاف</div><input id="bkSumCover" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:4px;font-family:inherit;font-weight:900;font-size:11px;margin-top:2px;direction:ltr;text-align:left;background:#f8fafc;color:#0f172a"></div>' +
                '<div style="flex:1;min-width:88px"><div style="font-size:9px;font-weight:900;color:#334155">إجمالي بعد الخصم</div><input id="bkSumAfter" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:4px;font-family:inherit;font-weight:900;font-size:11px;margin-top:2px;direction:ltr;text-align:left;background:#f8fafc;color:#0f172a"></div>' +
                '<div style="flex:1;min-width:88px"><div style="font-size:9px;font-weight:900;color:#334155">إجمالي سعر الشراء</div><input id="bkSumPur" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:4px;font-family:inherit;font-weight:900;font-size:11px;margin-top:2px;direction:ltr;text-align:left;background:#f8fafc;color:#0f172a"></div>' +
                '<div style="flex:1;min-width:88px"><div style="font-size:9px;font-weight:900;color:#334155">إجمالي خصم الناشر</div><input id="bkSumPubDisc" readonly style="width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:8px;padding:4px;font-family:inherit;font-weight:900;font-size:11px;margin-top:2px;direction:ltr;text-align:left;background:#f8fafc;color:#0f172a"></div>' +
              '</div>' +
            '</div>' +
            '<div id="bkInvTotNotes" style="font-size:10.5px;font-weight:900;line-height:1.85;color:#334155;margin-top:5px">—</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="bkOcrUnsure" style="display:none;margin:6px 11px 0;font-size:10px;font-weight:900;color:#b45309;line-height:1.7"></div>' +
      '<div id="bkNameNote" style="display:none;margin:6px 11px 0;font-size:10px;font-weight:900;color:#7f1d1d;line-height:1.7"></div>' +
      '<div class="bkNiFoot"><div class="bkNiNote">🔒 خصم الناشر ثابت لكل دار — بيتحدد مرة واحدة وبيتخزن، وتعديل أي سعر مش بيغيّره.</div>' +
      '<div class="bkNiBtns" style="display:flex;flex-direction:row;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:stretch;width:100%;box-sizing:border-box">' +
      '<button type="button" class="bkNiSave" id="bkNiSave" style="display:block;flex:1.6 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box">١ تطبيق على الشيت</button>' +
      '<button type="button" class="bkNiCancel" id="bkNiCancel" style="display:block;flex:1 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box">إلغاء</button>' +
      '<button type="button" class="bkNiCancel" id="bkNiAdd" style="display:block;flex:1 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box">＋ سطر</button>' +
      '<button type="button" class="bkNiCancel" id="bkNiClean" title="تنضيف قوايم الدار/المادة ومسح الصفوف المكررة مرة واحدة" style="display:block;flex:1 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box">🧹 تنضيف</button>' +
      '<button type="button" class="bkNiCancel" id="bkNiCols" title="أعمدة الفواتير في الورقة1" style="display:block;flex:1 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box">📋 أعمدة الفواتير</button>' +
      '<button type="button" class="bkNiCancel" id="bkNiPurge" title="شيل الفاتورة وآثارها من الشيت والمتصفح (بعد باك أب)" style="display:block;flex:1 1 0;min-width:0;min-height:46px;padding:12px 10px;font-size:13.5px;box-sizing:border-box;border-color:#b91c1c;color:#b91c1c">🧨 شيل الفاتورة خالص</button></div></div></div>' +
      '</div>';
    document.body.appendChild(ov);
    NV.dom = ov;
    try { bindComboLP(ov); } catch (eLP) {}
    try { bindNumLP(ov); } catch (eNL) {}
    try {
      /* الكارت الأول لازم يبان كامل وقت الفتح: من غير قفزة لتحت، ولو المستخدم كان نازل
         بنرجّعه لمكانه بس لما يكون عدّى الكارت الأول فعلًا */
      var nb2 = document.querySelector('#bkNiOv .bkNiBody');
      if (nb2) nb2.scrollTop = (prevScroll > 60 ? prevScroll : 0);
      /* ضمان إن الكارت الأول يبان من أوله: بنعيد التصفير بعد ما المتصفح يخلص تخطيط،
         لأن التركيز/الخطوط/الصورة ممكن يزحزحوا السكرول بعد السطر اللي فوق */
      (function () {
        var pinTop = function () {
          var b = document.querySelector('#bkNiOv .bkNiBody');
          if (!b) return;
          if (prevScroll > 60) {
            /* المستخدم كان نازل: نضمن بس إن الكارت الأول مش مقصوص من فوق */
            var fr0 = b.querySelector('.bkNiRow');
            if (fr0) {
              var bt = b.getBoundingClientRect().top, rt = fr0.getBoundingClientRect().top;
              if (rt < bt) b.scrollTop = Math.max(0, b.scrollTop - (bt - rt));
            }
          } else {
            b.scrollTop = 0;
          }
        };
        try { requestAnimationFrame(pinTop); } catch (eR) { setTimeout(pinTop, 0); }
        setTimeout(pinTop, 120);
        setTimeout(pinTop, 420);
      })();
      if (prevImgOpen) setTimeout(function () {
        var p0 = imgPane(); if (!p0) return;
        p0.style.display = '';
        var r1 = imgRows(); if (r1) r1.style.maxHeight = '30vh';
        imgBtn('\u2b06\ufe0f \u0625\u062e\u0641\u0627\u0621 \u0627\u0644\u0635\u0648\u0631\u0629');
        if (IMG.timer) { clearInterval(IMG.timer); IMG.timer = null; }
        IMG.bound = false;
        wireImg();
        bindPan();
        if (IMG.ready && IMG.doc) { renderImgPage(); } else { loadImg(imgName()); }
      }, 0);
    } catch (ePR) {}

    /* تحديث سطر واحد في مكانه من غير إعادة رسم اللوحة كلها */
    function bkRowEl(idx) { return ov.querySelector('.bkNiRow[data-i="' + idx + '"]'); }
    function bkFillSelect(sel, options, val) {
      if (!sel) return;
      var want = String(val == null ? '' : val);
      var html = '<option value="">—</option>';
      (options || []).forEach(function (o) {
        var v = String(o == null ? '' : o);
        html += '<option value="' + esc(v) + '"' + (v === want ? ' selected' : '') + '>' + esc(v) + '</option>';
      });
      if (want && (options || []).indexOf(want) === -1) html += '<option value="' + esc(want) + '" selected>' + esc(want) + '</option>';
      html += '<option value="__new">＋ جديد…</option>';
      sel.innerHTML = html;
      if (sel.value !== want && want) sel.value = want;
    }
    function bkRebuildRowCombos(el, r) {
      if (!el || !r) return;
      var list = (typeof data === 'function') ? data() : [];
      var pubs = uniq(list.map(function (i) { return i && i.publisher; }));
      var subsAll = uniq(list.map(function (i) { return i && i.subject; }));
      var grsAll = uniq(list.map(function (i) { return i && (i.grade || i.grade2); }));
      /* كل القيم كاملة — مفيش فلترة حسب السطر (طلب المستخدم) */
      var subsR = subsAll, grsR = grsAll;
      bkFillSelect(el.querySelector('select[data-k="pub"]'), pubs, r.pubName);
      bkFillSelect(el.querySelector('select[data-k="subj"]'), subsR, r.subjName);
      bkFillSelect(el.querySelector('select[data-k="grade"]'), grsR, r.gradeName);
    }
    function bkRefreshRowInPlace(idx, opts) {
      var el = bkRowEl(idx), r = NV.rows[idx];
      if (!el || !r) return;
      opts = opts || {};
      var nameInp = el.querySelector('input[data-k="name"]');
      if (nameInp && document.activeElement !== nameInp) nameInp.value = r.name == null ? '' : r.name;
      var pi = el.querySelector('input[data-k="pubPrice"]');
      if (pi && document.activeElement !== pi) pi.value = r.pub == null ? '' : r.pub;
      var ci = el.querySelector('input[data-k="covPrice"]');
      if (ci && document.activeElement !== ci) ci.value = r.cov == null ? '' : r.cov;
      var qv = el.querySelector('input[data-k="qty"]');
      if (qv && document.activeElement !== qv) qv.value = r.qty == null ? '' : r.qty;
      var dv = el.querySelector('input[data-k="discPct"]');
      if (dv && document.activeElement !== dv && r.disc != null && String(dv.value) !== String(r.disc)) dv.value = r.disc;
      if (opts.rebuildCombos) bkRebuildRowCombos(el, r);
      bkSyncCombos();
      bkRowsTotals();
      bkDiffNotes();
      try { bkTotRecalc(); } catch (e0) {}
    }
    function bkRowsTotals() {
      var rows = ov.querySelectorAll('.bkNiRow');
      for (var i = 0; i < rows.length; i++) {
        var el = rows[i];
        var q = parseFloat(String((el.querySelector('[data-k="qty"]') || {}).value || '1').replace(/[^0-9.\-]/g, '')) || 0;
        var p = parseFloat(String((el.querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        /* الإجمالي = الكمية × سعر الناشر زي الفاتورة الحقيقية — خصم الناشر بيستخدم في استنتاج الغلاف بس */
        var tot = q * p;
        var cell = el.querySelector('.bkNiTot');
        if (cell) cell.textContent = bkFmt(tot);
      }
      /* فرق صورة الفاتورة = سعر الناشر اللي في الفاتورة − (الغلاف × (1 − خصم الناشر)) */
      for (var di2 = 0; di2 < rows.length; di2++) {
        var el2 = rows[di2];
        var pv2 = parseFloat(String((el2.querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var cv2 = parseFloat(String((el2.querySelector('[data-k="covPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var dp2 = parseFloat(String((el2.querySelector('[data-k="discPct"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var box2 = el2.querySelector('.bkNiDiffP');
        var line2 = el2.querySelector('.bkNiDiffLine');
        if (!box2) continue;
        var hide2 = function () { if (line2) line2.style.display = 'none'; };
        var chip2 = el2.querySelector('.bkNiDiffChip');
        var hideChip2 = function () { if (chip2) chip2.style.display = 'none'; };
        var pi2 = el2.querySelector('[data-k="pubPrice"]');
        var ci2 = el2.querySelector('[data-k="covPrice"]');
        var clearErr2 = function () { if (pi2) pi2.classList.remove('bkErr'); if (ci2) ci2.classList.remove('bkErr'); };
        if (!(pv2 > 0) || !(cv2 > 0)) { box2.textContent = '—'; hide2(); hideChip2(); clearErr2(); continue; }
        var comp2 = Math.round(cv2 * (1 - dp2 / 100) * 100) / 100;
        var ref2 = bkRefPubOf(el2); if (ref2 == null) ref2 = pv2;
        var df2 = Math.round((ref2 - comp2) * 100) / 100;
        if (Math.abs(df2) < 0.005) { box2.textContent = '0.00'; hide2(); hideChip2(); clearErr2(); }
        else {
          if (chip2) {
            chip2.style.display = 'inline-block';
            var txt2 = (df2 > 0 ? '+' : '−') + (Math.round(Math.abs(df2) * 100) / 100).toFixed(2);
            if (document.activeElement !== chip2 && String(chip2.value) !== txt2) chip2.value = txt2;
          }
          box2.textContent = (df2 > 0 ? '+' : '−') + (Math.round(Math.abs(df2) * 100) / 100).toFixed(2);
          box2.style.color = '#b91c1c'; box2.style.background = '#fef2f2'; box2.style.borderColor = '#fecaca';
          if (line2) line2.style.display = 'inline-flex';
          /* الأحمر على الخانة الغلط بس: لو سعر الناشر مختلف عن المسجّل في الشيت → خانته، وإلا يبقى الغلاف هو اللي مش مظبوط */
          var refPub2b = bkRefPubOf(el2);
          var pubWrong2 = (refPub2b != null) && (Math.abs(pv2 - refPub2b) >= 0.005);
          clearErr2();
          var bad2 = pubWrong2 ? pi2 : ci2;
          if (bad2) bad2.classList.add('bkErr');
        }
      }
      try { bkSheetSums(); } catch (eSS) {}
      try { bkBalCalc(); } catch (eBal2) {}
      /* مربع الإجمالي مابيتملاش من مجموع الكروت — الشيب بس هي اللي بتعرض المحسوب */
    }
    /* ===== مجموع أسعار الورقة1 × كميات الفاتورة (قراءة بس — مفيش كتابة في الشيت هنا) ===== */
    function bkSheetSums() {
      var sumCover = 0, sumAfter = 0, sumPur = 0, sumPubDisc = 0, matched = 0, noSheet = 0, noPrice = 0;
      try {
        var rows = document.querySelectorAll('#bkNiOv .bkNiRow');
        for (var i = 0; i < rows.length; i++) {
          var el = rows[i];
          var q = parseFloat(String((el.querySelector('[data-k="qty"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          if (!(q > 0)) continue;
          var idx = Number(el.getAttribute('data-i'));
          var rObj = (NV.rows || [])[idx];
          var it = null;
          try { it = rObj ? findItem(rObj) : null; } catch (eF) { it = null; }
          if (!it) { noSheet++; continue; }
          var cov = Number(it.priceBefore), aft = Number(it.priceAfter), pur = Number(it.purchasePrice);
          var disc = Number(it.publisherDiscount);
          if (!(cov > 0)) { noPrice++; continue; }
          matched++;
          sumCover += q * cov;
          sumAfter += q * (isFinite(aft) ? aft : (cov * 0.85));
          if (isFinite(pur) && pur > 0) sumPur += q * pur;
          if (isFinite(disc) && disc > 0 && disc < 100) sumPubDisc += q * (cov - cov * (1 - disc / 100));
          else if (isFinite(pur) && pur > 0) sumPubDisc += q * (cov - pur);
        }
      } catch (eS) {}
      var put = function (id, v) { var e = document.getElementById(id); if (e) e.value = bkFmt(Math.round(v * 100) / 100); };
      put('bkSumCover', sumCover); put('bkSumAfter', sumAfter); put('bkSumPur', sumPur); put('bkSumPubDisc', sumPubDisc);
      var note = document.getElementById('bkSumNote');
      if (note) {
        var bits = [matched + ' صنف متطابق'];
        if (noSheet) bits.push(noSheet + ' مش في الشيت');
        if (noPrice) bits.push(noPrice + ' من غير غلاف');
        note.textContent = bits.join(' · ');
      }
      NV.sheetSums = { cover: Math.round(sumCover * 100) / 100, after: Math.round(sumAfter * 100) / 100, purchase: Math.round(sumPur * 100) / 100, pubDisc: Math.round(sumPubDisc * 100) / 100, matched: matched };
      return NV.sheetSums;
    }
    function bkSyncCombos() {
      var rows = ov.querySelectorAll('.bkNiRow');
      for (var i = 0; i < rows.length; i++) {
        var el = rows[i];
        var idx = Number(el.getAttribute('data-i'));
        var r = NV.rows[idx]; if (!r) continue;
        var map = { pub: r.pubName, subj: r.subjName, grade: r.gradeName };
        ['pub', 'subj', 'grade'].forEach(function (k) {
          var sel = el.querySelector('select[data-k="' + k + '"]');
          var want = String(map[k] == null ? '' : map[k]);
          if (!sel || !want) return;
          var found = false;
          for (var o = 0; o < sel.options.length; o++) { if (sel.options[o].value === want) { found = true; break; } }
          if (!found) {
            var op = document.createElement('option');
            op.value = want; op.textContent = want;
            sel.appendChild(op);
          }
          if (sel.value !== want) sel.value = want;
        });
      }
    }
    function bkNum2(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
    /* سعر الناشر المرجعي (اللي في صورة الفاتورة) لسطر معيّن — بيتقارن بيه المحسوب */
    function bkRefPubOf(el) {
      try {
        var r = NV.rows[Number(el.getAttribute('data-i'))];
        if (r && r.invoicePub != null && String(r.invoicePub) !== '') {
          var v = parseFloat(arDigits(r.invoicePub));
          if (isFinite(v) && v > 0) return v;
        }
      } catch (e) {}
      return null;
    }
    function bkF2(n) {
      var v = Number(n);
      if (!isFinite(v)) return '';
      var r = Math.round(v * 100) / 100;
      return (Math.abs(r - Math.round(r)) < 1e-9) ? String(Math.round(r)) : r.toFixed(2);
    }
    function bkDiffNotes() {
      var rows = ov.querySelectorAll('.bkNiRow');
      var counts = {};
      NV.rows.forEach(function (r) { var c = String(r.code || '').trim(); if (c) counts[c] = (counts[c] || 0) + 1; });
      var lstAll = (typeof data === 'function') ? data() : [];
      for (var i = 0; i < rows.length; i++) {
        var el = rows[i], idx = Number(el.getAttribute('data-i')), r = NV.rows[idx];
        if (!r) continue;
        var msgs = [], needPick = false, needCover = false;
        var code = String(r.code || '').trim(), nm = String(r.name || '').trim();
        var it = null; try { it = findItem(r); } catch (e1) {}
        var stored = it ? String(it.rawName || it.title || '').trim() : '';
        /* 1) مفيش مطابقة واثقة */
        if (!it && code) {
          /* الكود مش في الشيت → صنف جديد بيتضاف بكوده، مفيش اختيار ولا ربط */
          msgs.push('➕ صنف جديد بكود ' + code + ' — هيتضاف في الشيت وقت الحفظ');
        } else if (!it && nm) {
          msgs.push(r.tie && r.tie.length ? '⚠ محتاج اختيار — ' + r.tie.length + ' أصناف بنفس الاسم' : '⚠ صنف جديد / محتاج اختيار يدوي');
          needPick = true;
        }
        /* 2) الاسم اتغير */
        else if (stored && nvNorm(stored) !== nvNorm(nm)) { msgs.push('⚠ الاسم اتغير'); needPick = true; }
        /* 3) سعر الناشر مختلف */
        var oldPrice = it ? Number(it.purchasePrice != null ? it.purchasePrice : (it.priceBefore != null ? it.priceBefore : 0)) : 0;
        var nowPrice = bkNum2(r.pub);
        /* المقارنة بالمحسوب (الغلاف × (1 − خصم الناشر)) مش \u0628رقم الفاتورة المرجعي —
           رقم الفاتورة بيتسجل محسوب + فرق في عمودين منفصلين، فمفيش تحذير لمجرد الفرق الصغير */
        var nowCmp = nowPrice, cvW = bkNum2(r.cov), dvW = bkNum2(r.discPct);
        if (cvW > 0 && dvW > 0 && dvW < 100) nowCmp = Math.round(cvW * (1 - dvW / 100) * 100) / 100;
        if (oldPrice > 0 && nowCmp > 0 && Math.abs(oldPrice - nowCmp) > 0.009) {
          msgs.push('⚠ سعر الناشر مختلف عن السعر المسجّل لنفس الصنف');
          needCover = true;
        }
        /* 4) الخصم مختلف عن نسبة الدار المعتمدة (من جدول النسب) */
        var dv = bkNum2(r.discPct);
        var __expDisc = null;
        try { var __pd = bkPubDiscOf(r.pubName); if (__pd != null && __pd > 0 && __pd < 100) __expDisc = __pd; } catch (eED) {}
        if (dv && __expDisc != null && Math.abs(dv - __expDisc) > 0.01) msgs.push('⚠ الخصم مش ' + bkF2(__expDisc) + '% (المحسوب ' + bkF2(dv) + '%)');
        /* 5) نفس الصنف في سطرين */
        if (code && counts[code] > 1) {
          var where = [];
          NV.rows.forEach(function (rr, k) { if (String(rr.code || '').trim() === code) where.push('سطر ' + (k + 1) + ' — كود ' + code); });
          msgs.push('⚠ نفس الصنف في سطرين (' + where.slice(0, 2).join(' • ') + ')');
          needPick = true;
        }
        /* 6) مسجّل مرتين في الشيت بنفس الناشر/المادة/الصف */
        if (r.pubName && r.subjName && r.gradeName) {
          var p0 = nvNorm(r.pubName), s0 = nvNorm(r.subjName), g0 = nvNorm(r.gradeName), dup2 = 0;
          for (var z = 0; z < lstAll.length; z++) {
            var iz = lstAll[z]; if (!iz) continue;
            /* القاعدة المعتمدة: ناشر + مادة + صف (من غير شرط الاسم) */
            if (nvNorm(iz.publisher || iz.pub || '') === p0 && nvNorm(iz.subject || iz.subj || '') === s0 && nvNorm(iz.grade || iz.grade2 || '') === g0) dup2++;
          }
          if (dup2 > 1) { msgs.push('⚠ الصنف مسجّل مرتين في الشيت بنفس الناشر والمادة والصف'); needPick = true; }
        }
        /* 7) الكومبو مش متوافق مع الاسم */
        try {
          var gA = guessCombo(nm);
          var badPub = gA && gA.pub && r.pubName && nvNorm(gA.pub) !== nvNorm(r.pubName);
          var badSubj = gA && gA.subj && r.subjName && nvNorm(gA.subj) !== nvNorm(r.subjName);
          var badGrade = gA && gA.grade && r.gradeName && nvNorm(gA.grade) !== nvNorm(r.gradeName);
          if (badPub || badSubj || badGrade) { msgs.push('⚠ دار النشر أو المادة أو الصف مش متوافقة مع اسم الصنف'); needPick = true; }
        } catch (e7) {}
        /* 8) فرق حسابي */
        if (r.total != null && String(r.total).trim() !== '') {
          var totRow = bkNum2(r.total), q2 = bkNum2(r.qty || 1), calc = q2 * nowPrice * (1 - dv / 100);
          if (Math.abs(totRow - calc) > 0.02) { msgs.push('⚠ الإجمالي مش مطابق للسعر × الكمية (فرق حسابي)'); needCover = true; }
        }
        /* دمج التنبيهات المتقاربة في تنبيه واحد بأقوى صياغة */
        try {
          var sug = '';
          try { var fbn = findItemByName(nm); if (fbn) sug = String(fbn.rawName || fbn.title || '').trim(); } catch (eS) {}
          var hasNameChg = msgs.indexOf('⚠ الاسم اتغير') > -1;
          var hasPrice = false, hasDisc = false;
          msgs = msgs.filter(function (m) {
            if (m.indexOf('⚠ سعر الناشر مختلف') === 0) { hasPrice = true; return false; }
            if (m.indexOf('⚠ الخصم مش ') === 0) { hasDisc = true; return false; }
            return true;
          });
          if (hasPrice) {
            var dd = bkNum2(r.discPct);
            var __expD2 = null;
            try { var __pd2 = bkPubDiscOf(r.pubName); if (__pd2 != null && __pd2 > 0 && __pd2 < 100) __expD2 = __pd2; } catch (eED2) {}
            var mtxt = '⚠ سعر الناشر مختلف عن المسجّل' + (hasDisc ? (' — الخصم المحسوب ' + bkF2(dd) + '%' + (__expD2 != null ? ' مش ' + bkF2(__expD2) + '%' : '')) : '');
            msgs.unshift(mtxt);
            needCover = true;
          } else if (hasDisc) {
            msgs.unshift('⚠ الخصم مش النسبة المعتمدة للدار (المحسوب ' + bkF2(bkNum2(r.discPct)) + '%)');
          }
          if (hasNameChg && sug) {
            msgs = msgs.filter(function (m) { return m !== '⚠ الاسم اتغير'; });
            msgs.unshift('⚠ الاسم اتغير — يمكن تقصد «' + sug + '»');
          }
        } catch (eM) {}
        var bN = el.querySelector('.bkDN'), bP = el.querySelector('.bkDP'), bQ = el.querySelector('.bkDQ');
        if (bN) {
          if (msgs.length) {
            bN.style.display = 'flex';
            bN.innerHTML = msgs.map(function (m, mi) {
              var t = String(m == null ? '' : m).replace(/^[\s\u26a0\ufe0f]+/, '');
              var am = bkWarnIsAmber(t);
              return '<span class="bkWarnItem' + (am ? ' amber' : '') + '">' + bkWarnSvg(12, am) + '<span>' + esc(t) + '</span></span>';
            }).join('');
          } else { bN.style.display = 'none'; bN.innerHTML = ''; }
        }
        if (bP) { bP.style.display = 'none'; bP.textContent = ''; }
        if (bQ) { bQ.style.display = 'none'; bQ.textContent = ''; }
        /* مربع سعر الغلاف يفضل ظاهر وبيعته محفوظة للسطر — حتى لو راح لصنف تاني أو التنبيه اتغيّر */
        if (needCover) { r.covSticky = true; } else if (r.covSticky) { needCover = true; }
        var area = el.querySelector('.bkLinkArea');
        if (area) {
          var want = (needPick ? 'p' : '') + (needCover ? 'c' : '');
          if (!want) { area.style.display = 'none'; area.innerHTML = ''; area.removeAttribute('data-built'); }
          else if (area.getAttribute('data-built') !== want) {
            var html = msgs.length ? '<span class="bkSep">•</span>' : '';
            if (needPick) html += '<button type="button" data-pick="' + idx + '">🔍 اربط بصنف مسجل</button>';
            if (needCover) {
              var disc = dv || (bkPubDiscOf(r.pubName) || 18);
              var cover = (r.covEdited && bkNum2(r.cov) > 0) ? bkNum2(r.cov) : (nowPrice > 0 ? nowPrice / (1 - disc / 100) : 0);
              html += '<span style="font-size:9px;font-weight:900;color:#7f1d1d;margin-inline-start:0">سعر الغلاف: <input data-cover="' + idx + '" value="' + bkF2(cover) + '" inputmode="decimal" style="width:64px;font-family:inherit;font-weight:900;font-size:9.5px;border:1.5px solid #7f1d1d;border-radius:6px;padding:1px 3px;color:#7f1d1d"></span>';
            }
            area.style.display = 'flex';
            area.innerHTML = html;
            area.setAttribute('data-built', want);
          }
        }
      }
      var nn = document.getElementById('bkNameNote');
      if (nn) { nn.style.display = 'none'; nn.textContent = ''; }
    }
    ov.addEventListener('input', function (ev) {
      var cv = ev.target.closest && ev.target.closest('[data-cover]');
      if (!cv) return;
      var idxL = Number(cv.getAttribute('data-cover'));
      var rL = NV.rows[idxL]; if (!rL) return;
      var discL = bkNum2(rL.discPct);
      if (!(discL > 0) || !(discL < 100)) discL = 18;
      var coverL = bkNum2(cv.value);
      if (!(coverL > 0)) return;
      rL.cov = bkF2(coverL);
      rL.covEdited = true;
      rL.pub = bkF2(coverL * (1 - discL / 100));
      var rowL = cv.closest('.bkNiRow');
      if (rowL) {
        var piL = rowL.querySelector('[data-k="pubPrice"]');
        if (piL && document.activeElement !== piL) piL.value = rL.pub;
      }
      bkRowsTotals();
    }, true);
    ov.addEventListener('change', function (ev) {
      var cv = ev.target.closest && ev.target.closest('[data-cover]');
      if (!cv) return;
      var idx2 = Number(cv.getAttribute('data-cover'));
      var r2 = NV.rows[idx2]; if (!r2) return;
      var disc2 = bkNum2(r2.discPct) || (bkPubDiscOf(r2.pubName) || 18);
      var cover2 = bkNum2(cv.value);
      if (cover2 > 0) {
        r2.cov = bkF2(cover2); r2.covEdited = true; r2.pub = bkF2(cover2 * (1 - disc2 / 100));
        /* مفيش إعادة بناء للنافذة — بنحدّث الخانات المتأثرة بس (الصورة والـscroll بيفضلوا زي ما هما) */
        var rowC = cv.closest('.bkNiRow');
        if (rowC) { var piC = rowC.querySelector('[data-k="pubPrice"]'); if (piC && document.activeElement !== piC) piC.value = r2.pub; }
        bkRowsTotals();
        setTimeout(bkDiffNotes, 0);
      }
    }, true);
    /* ---------- «اربط بصنف مسجل»: قايمة أصناف الأكسيل قابلة للبحث ---------- */
    function bkPickItems() {
      var list = (typeof data === 'function') ? data() : [];
      var out = [], seen = {};
      for (var i = 0; i < list.length; i++) {
        var it = list[i]; if (!it) continue;
        var nm = String(it.rawName || it.title || '').trim();
        if (!nm) continue;
        var key = nm + '|' + String(it.itemCode == null ? '' : it.itemCode);
        if (seen[key]) continue;
        seen[key] = 1;
        out.push({ idx: i, name: nm, code: String(it.itemCode == null ? '' : it.itemCode), pub: String(it.publisher || it.pub || ''), subj: String(it.subject || it.subj || ''), grade: String(it.grade || it.grade2 || '') });
      }
      return out;
    }
    function bkPickOpen(rowIdx) {
      var oldP = document.getElementById('bkPickOv'); if (oldP) oldP.remove();
      var items = bkPickItems();
      var fPubs = {}, fSubs = {}, fGrs = {};
      items.forEach(function (x) {
        if (x.pub) fPubs[x.pub] = 1;
        if (x.subj) fSubs[x.subj] = 1;
        if (x.grade) fGrs[x.grade] = 1;
      });
      var SEL = 'width:100%;box-sizing:border-box;padding:1px 2px;font-size:9px;height:24px;text-align:right;font-weight:900;font-family:inherit;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;text-overflow:ellipsis';
      var LBL = 'display:block;font-size:7.5px;line-height:1.1;color:#64748b;font-weight:400;text-align:center;margin-bottom:1px';
      function bkOpts(o) {
        return Object.keys(o).sort(function (a, b) { return String(a).localeCompare(String(b), 'ar'); })
          .map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
      }
      var box = document.createElement('div');
      box.id = 'bkPickOv';
      box.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:99999;display:flex;align-items:flex-start;justify-content:center;padding:12px;direction:rtl;font-family:Cairo,sans-serif';
      box.innerHTML = '<div style="background:#fff;border-radius:14px;width:100%;max-width:430px;max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.28)">' +
        '<div style="background:#ecfdf5;border-bottom:1.5px solid #b7e0c3;padding:10px 12px;display:flex;align-items:center;gap:8px">' +
          '<b style="font-size:14px;color:#065f46;font-weight:900">\ud83d\udd0d \u0627\u0631\u0628\u0637 \u0628\u0635\u0646\u0641 \u0645\u0633\u062c\u0644</b>' +
          '<span id="bkPickX" style="margin-inline-start:auto;width:30px;height:30px;border-radius:50%;background:#fff;border:1.5px solid #cbd5e1;color:#64748b;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer">\u2715</span>' +
        '</div>' +
        '<div style="padding:8px 10px;border-bottom:1px solid #e2e8f0">' +
          '<input id="bkPickQ" placeholder="\u0627\u0643\u062a\u0628 \u0627\u0633\u0645 \u0627\u0644\u0635\u0646\u0641 \u0623\u0648 \u0627\u0644\u0643\u0648\u062f\u2026" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:9px;font-family:inherit;font-weight:800;font-size:13px">' +
        '</div>' +
        '<div style="display:flex;gap:3px;padding:6px 10px 7px;border-bottom:1px solid #e2e8f0;align-items:flex-end">' +
          '<label style="flex:1;min-width:0"><b style="display:block;font-size:7.5px;line-height:1.1;color:#64748b;font-weight:400;text-align:center;margin-bottom:1px">دار النشر</b><select id="bkPickPub" style="width:100%;box-sizing:border-box;padding:1px 2px;font-size:9px;height:24px;text-align:right;font-weight:900;font-family:inherit;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;text-overflow:ellipsis"><option value="">الكل</option>' + bkOpts(fPubs) + '</select></label>' +
          '<label style="flex:1;min-width:0"><b style="display:block;font-size:7.5px;line-height:1.1;color:#64748b;font-weight:400;text-align:center;margin-bottom:1px">المادة</b><select id="bkPickSubj" style="width:100%;box-sizing:border-box;padding:1px 2px;font-size:9px;height:24px;text-align:right;font-weight:900;font-family:inherit;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;text-overflow:ellipsis"><option value="">الكل</option>' + bkOpts(fSubs) + '</select></label>' +
          '<label style="flex:1;min-width:0"><b style="display:block;font-size:7.5px;line-height:1.1;color:#64748b;font-weight:400;text-align:center;margin-bottom:1px">الصف</b><select id="bkPickGrade" style="width:100%;box-sizing:border-box;padding:1px 2px;font-size:9px;height:24px;text-align:right;font-weight:900;font-family:inherit;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#0f172a;text-overflow:ellipsis"><option value="">الكل</option>' + bkOpts(fGrs) + '</select></label>' +
        '</div>' +

        '<div id="bkPickList" style="overflow:auto;-webkit-overflow-scrolling:touch;padding:6px 8px 10px"></div>' +
        '</div>';
      document.body.appendChild(box);
      function draw() {
        var qEl0 = document.getElementById('bkPickQ');
        var q = nvNorm(bkSyn(String(qEl0 ? qEl0.value : '')));
        var fp = String((document.getElementById('bkPickPub') || {}).value || '');
        var fs = String((document.getElementById('bkPickSubj') || {}).value || '');
        var fg = String((document.getElementById('bkPickGrade') || {}).value || '');
        var host = document.getElementById('bkPickList'); if (!host) return;
        var shown = 0, html = '';
        for (var i = 0; i < items.length && shown < 400; i++) {
          var it = items[i];
          if (fp && it.pub !== fp) continue;
          if (fs && it.subj !== fs) continue;
          if (fg && it.grade !== fg) continue;
          if (q && nvNorm(bkSyn(it.name + ' ' + it.code + ' ' + it.pub + ' ' + it.subj + ' ' + it.grade)).indexOf(q) === -1) continue;
          shown++;
          html += '<div data-pickrow="' + it.idx + '" style="padding:9px;border-bottom:1px solid #f1f5f9;cursor:pointer">' +
            '<div style="font-size:12.5px;font-weight:900;color:#0f172a">' + esc(it.name) + '</div>' +
            '<div style="font-size:10.5px;font-weight:800;color:#64748b;margin-top:2px">' + (it.code ? '\u0643\u0648\u062f ' + esc(it.code) + ' \u2022 ' : '') + esc(it.pub) + (it.grade ? ' \u2022 ' + esc(it.grade) : '') + '</div>' +
            '</div>';
        }
        if (!shown) html = '<div style="padding:18px;text-align:center;font-weight:900;color:#94a3b8">\u0645\u0641\u064a\u0634 \u0635\u0646\u0641 \u0628\u0627\u0644\u0627\u0633\u0645 \u062f\u0647</div>';
        host.innerHTML = html;
      }
      draw();
      document.getElementById('bkPickX').onclick = function () { box.remove(); };
      box.addEventListener('click', function (ev) { if (ev.target === box) box.remove(); });
      var qEl = document.getElementById('bkPickQ');
      if (qEl) { qEl.addEventListener('input', draw); setTimeout(function () { try { qEl.focus(); } catch (e) {} }, 60); }
      ['bkPickPub', 'bkPickSubj', 'bkPickGrade'].forEach(function (idf) {
        var el = document.getElementById(idf);
        if (el) { el.addEventListener('change', draw); el.addEventListener('input', draw); }
      });
      document.getElementById('bkPickList').addEventListener('click', function (ev) {
        var row = ev.target.closest && ev.target.closest('[data-pickrow]');
        if (!row) return;
        var li = Number(row.getAttribute('data-pickrow'));
        var list2 = (typeof data === 'function') ? data() : [];
        var it2 = list2[li];
        var r2 = NV.rows[rowIdx];
        box.remove();
        if (!it2 || !r2) return;
        r2.code = String(it2.itemCode || r2.code || '');
        r2.name = String(it2.rawName || it2.title || r2.name || '');
        r2.pubName = String(it2.publisher || it2.pub || r2.pubName || '');
        r2.subjName = subjNorm(it2.subject || it2.subj || r2.subjName || '');
        r2.gradeName = String(it2.grade || it2.grade2 || r2.gradeName || '');
        if (it2.purchasePrice != null && isFinite(Number(it2.purchasePrice)) && Number(it2.purchasePrice) > 0) r2.pub = fmt2(Number(it2.purchasePrice));
        r2.match = it2;
        renderPanel();
      });
    }
    ov.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-pick]');
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      bkPickOpen(Number(b.getAttribute('data-pick')));
    }, true);
    ov.addEventListener('click', function (ev) {
      var ch = ev.target.closest && ev.target.closest('[data-tchip]');
      if (!ch) return;
      ev.preventDefault(); ev.stopPropagation();
      var liC = Number(ch.getAttribute('data-tchip'));
      var idC = Number(ch.getAttribute('data-titem'));
      var rC = NV.rows[liC];
      var itC = (data() || []).filter(function (x) { return x && x.id === idC; })[0];
      if (!rC || !itC) return;
      bkTripleApply(rC, itC);
      renderPanel();
    }, true);
    setTimeout(bkDiffNotes, 0);
    setTimeout(bkSyncCombos, 0);
    ov.addEventListener('input', function () { setTimeout(bkRowsTotals, 0); setTimeout(bkSyncCombos, 0); setTimeout(bkDiffNotes, 0); setTimeout(bkInvTotNotes, 0); setTimeout(bkSyncCardsFromRows, 120); });
    ov.addEventListener('change', function () { setTimeout(bkRowsTotals, 0); setTimeout(bkSyncCombos, 0); setTimeout(bkDiffNotes, 0); setTimeout(bkInvTotNotes, 0); setTimeout(bkSyncCardsFromRows, 120); });
    setTimeout(bkRowsTotals, 0);
    setTimeout(function () { try { bkInvTotFill(); bkInvTotNotes(); } catch (eT) {} try { if (NV.pendingOcrTotals) { var _pt = NV.pendingOcrTotals; NV.pendingOcrTotals = null; bkApplyOcrTotals(_pt); } } catch (eT2) {} }, 0);

    function rowOf(el) { var r = el.closest('.bkNiRow'); return r ? NV.rows[Number(r.getAttribute('data-i'))] : null; }

    ov.addEventListener('input', function (ev) {
      var el = ev.target, k = el.getAttribute('data-k'); if (!k) return;
      var r = rowOf(el); if (!r) return;
      if (k === 'name') {
        r.name = el.value;
        r.nameEdited = true;   /* تعديل يدوي من المستخدم */
        if (!r.pubName || !r.subjName || !r.gradeName) {
          var g2 = guessCombo(el.value);
          if (!r.pubName && g2.pub) r.pubName = g2.pub;
          if (!r.subjName && g2.subj) r.subjName = g2.subj;
          if (!r.gradeName && g2.grade) r.gradeName = g2.grade;
        }
      }
      else if (k === 'pub' || k === 'subj' || k === 'grade') {
        /* تغيير الكومبو يحدّث اسم الصنف فورًا عشان مايتخالفوش */
        var vsel = String(el.value || '').trim();
        if (vsel === '__new') { NV.editingNew = { idx: Number(el.closest('.bkNiRow').getAttribute('data-i')), key: k }; renderPanel(); return; }
        if (k === 'pub') r.pubName = vsel;
        else if (k === 'subj') r.subjName = vsel;
        else r.gradeName = vsel;
        r.manualName = true;
        var BMx = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
        var parts = [r.pubName, r.subjName, r.gradeName].filter(function (x) {
          var v = String(x || '').trim();
          return v && !(BMx && BMx.isPlaceholderWord(v));   /* «غير محدد / عام» مش اسم صنف */
        });
        /* الاسم في خانة «اسم الصنف كما جاء في الفاتورة» ثابت زي ما هو في فاتورة المورد —
           مش بيتغيّر مع القوائم التلاتة (القوائم بتتخزن في pubName/subjName/gradeName بس) */
        bkRefreshRowInPlace(Number(el.closest('.bkNiRow').getAttribute('data-i')), { rebuildCombos: true });
        return;
      }
      else if (k === 'code') {
        r.code = String(el.value || '').trim();
        var it2 = findItem(r);
        r.match = it2;
        if (it2) {
          r.pubName = it2.publisher || ''; r.subjName = subjNorm(it2.subject || '');
          r.gradeName = it2.grade || it2.grade2 || '';
          if (/لافي|لافى/.test(r.pubName)) r.subjName = '';
          if (!r.pub) { var ep = it2.purchasePrice || it2.priceBefore || it2.priceAfter || ''; if (ep !== '' && isFinite(Number(ep))) r.pub = fmt2(ep); }
          if (!r.cov) { var ec = it2.priceAfter || it2.coverPriceInput || ''; if (ec !== '' && isFinite(Number(ec))) r.cov = fmt2(ec); }
        }
        bkRefreshRowInPlace(Number(el.closest('.bkNiRow').getAttribute('data-i')), { rebuildCombos: true });
        return;
      }
      else if (k === 'newName') {
        /* مش بنعمل حاجة أثناء الكتابة — بنستنى blur/Enter */
        return;
      }
      else if (k === 'diffAdj') {
        /* تعديل رقم الفرق نفسه: اللي يكتبه هو الصح، والمرجع (رقم الفاتورة) يتحسب منه فورًا */
        var dTxt = String(el.value == null ? '' : el.value).replace(/[\u0660-\u0669]/g, function (d) { return String('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(d)); }).replace(/[\u2212]/g, '-');
        var dNum = parseFloat(String(dTxt).replace(/[^0-9.\-]/g, ''));
        var cvH = parseFloat(arDigits(r.cov));
        var dvH = bkPubDiscOf(r.pubName);
        if (dvH == null || !(dvH > 0) || !(dvH < 100)) { var dvH2 = parseFloat(arDigits(r.disc)); dvH = (isFinite(dvH2) && dvH2 > 0 && dvH2 < 100) ? dvH2 : null; }
        if (isFinite(dNum) && isFinite(cvH) && cvH > 0 && dvH > 0 && dvH < 100) {
          var compH = Math.round(cvH * (1 - dvH / 100) * 100) / 100;
          r.invoicePub = String(Math.round((compH + dNum) * 100) / 100);
        }
        try { bkRowsTotals(); } catch (eRef) {}
        return;
      }
      else if (k === 'discPct') {
        var dv = String(el.value || '').replace(/[^\d.]/g, '');
        var dd = Number(dv);
        if (!isFinite(dd) || dd < 0 || dd >= 100) { toast('النسبة لازم تكون رقم بين 0 و100', 'warn', 6000); return; }
        r.disc = dd;
        if (r.pubName) { bkPubDiscSet(r.pubName, dd); }
        else { NV.pendingDisc = dd; toast('النسبة هتتخزن على الدار أول ما تختارها', 'ok', 6000); }
        /* سعر الناشر هو الأصل (رقم الفاتورة): الغلاف بيتحسب منه ومن النسبة.
           تغيير النسبة مبيغيّرش سعر الشراء اللي في الفاتورة. */
        var cBase = parseFloat(arDigits(r.cov));
        var pBase = parseFloat(arDigits(r.pub));
        if (isFinite(pBase) && pBase > 0) {
          r.cov = fmt2(Math.floor((pBase / (1 - dd / 100)) * 100) / 100);
        } else if (isFinite(cBase) && cBase > 0) {
          r.pub = fmt2(Math.floor((cBase * (1 - dd / 100)) * 100) / 100);
        }
        bkRefreshRowInPlace(Number(el.closest('.bkNiRow').getAttribute('data-i')));
        return;
      }
      else if (k === 'qty') { r.qty = el.value; setTimeout(syncCardsFromRows, 150); }   /* جدول → كارت (بند 23) */
      else if (k === 'pubName') { r.pubName = el.value; }
      else if (k === 'subjName') { r.subjName = el.value; }
      else if (k === 'gradeName') { r.gradeName = el.value; }
      else if (k === 'pubPrice') {
        /* سعر الناشر المطبوع في الفاتورة هو المعتمد — مفيش حساب غلاف من نسبة خصم */
        r.pub = el.value;
        r.invoicePub = el.value;   /* الرقم اللي بيتكتب بإيد في خانة الناشر = مرجع المقارنة */
        /* الغلاف = الناشر ÷ (1 − النسبة الثابتة) */
        var pv = parseFloat(arDigits(el.value));
        var dv1 = bkPubDiscOf(r.pubName);
        if (dv1 == null || !(dv1 > 0) || !(dv1 < 100)) dv1 = bkNum2(r.discPct);
        if (!(dv1 > 0) || !(dv1 < 100)) dv1 = 18;
        if (isFinite(pv) && pv > 0) {
          r.cov = fmt2(Math.floor((pv / (1 - dv1 / 100)) * 100) / 100);
          var ci1 = el.closest('.bkNiPrices').querySelector('input[data-k="covPrice"]');
          if (ci1) ci1.value = r.cov;
          /* تفاعل لحظي: مربع سعر الغلاف يتحدّث وهو بيكتب سعر الناشر */
          var cvL = el.closest('.bkNiRow').querySelector('[data-cover]');
          if (cvL && document.activeElement !== cvL) cvL.value = r.cov;
          r.priceApproved = true;
          bkApprovedSet(r);
          var apb2 = el.closest('.bkNiRow').querySelector('.bkNiAp');
          if (apb2) apb2.style.display = '';
        }
      } else if (k === 'covPrice') {
        r.cov = el.value;
        /* الغلاف بيتعدّل → سعر الناشر المعروض = المحسوب (الغلاف × (1 − خصم الناشر)).
           رقم الفاتورة الأصلي محفوظ في r.invoicePub وبيتقارن بيه سطر «فرق صورة الفاتورة» */
        var cv1 = parseFloat(arDigits(el.value));
        var dv2 = bkPubDiscOf(r.pubName);
        if (dv2 == null || !(dv2 > 0) || !(dv2 < 100)) {
          var dEl = el.closest('.bkNiPrices').querySelector('input[data-k="discPct"]');
          var dvRaw = dEl ? parseFloat(arDigits(dEl.value)) : NaN;
          if (isFinite(dvRaw) && dvRaw > 0 && dvRaw < 100) dv2 = dvRaw;
        }
        if (dv2 == null || !(dv2 > 0) || !(dv2 < 100)) dv2 = 18;
        if (isFinite(cv1) && cv1 > 0 && dv2 > 0 && dv2 < 100) {
          r.pub = fmt2(Math.floor((cv1 * (1 - dv2 / 100)) * 100) / 100);
          var pi1 = el.closest('.bkNiPrices').querySelector('input[data-k="pubPrice"]');
          if (pi1) pi1.value = r.pub;
          /* تعديل الغلاف بإيد = اعتماد السعر للصنف ده */
          r.priceApproved = true;
          bkApprovedSet(r);
          var apb = el.closest('.bkNiRow').querySelector('.bkNiAp');
          if (apb) apb.style.display = '';
          try { bkRowsTotals(); } catch (eRT) {}
        }
      }    });
    ov.addEventListener('change', function (ev) {
      var el = ev.target, k = el.getAttribute('data-k'); if (!k) return;
      var r = rowOf(el); if (!r) return;
      if (k === 'newName') {
        var nmv = String(el.value || '').trim();
        var which = el.getAttribute('data-for');
        if (nmv) {
          if (which === 'pub') {
            r.pubName = nmv;
            if (NV.pendingDisc) { bkPubDiscSet(nmv, NV.pendingDisc); NV.pendingDisc = ''; }
            var pv4 = bkPubDiscOf(nmv);
            if (pv4 != null) {
              r.disc = pv4;
              var cb4 = parseFloat(arDigits(r.cov));
              if (isFinite(cb4) && cb4 > 0) r.pub = fmt2(Math.floor((cb4 * (1 - pv4 / 100)) * 100) / 100);
            }
          }
          if (which === 'subj') r.subjName = nmv;
          if (which === 'grade') r.gradeName = nmv;
        }
        NV.editingNew = null;
        renderPanel();
        return;
      }
      if (el.value === '__new') {
        NV.editingNew = { idx: Number(el.closest('.bkNiRow').getAttribute('data-i')), key: k };
        renderPanel();
        setTimeout(function () { var inp = document.querySelector('input[data-k="newName"]'); if (inp) inp.focus(); }, 120);
        return;
      }
      if (k === 'pubName') {
        r.pubName = el.value;
        r.tripleLinked = false;
        if (r.pubName) {
          var known = bkPubDiscOf(r.pubName);
          if (known == null && NV.pendingDisc) { bkPubDiscSet(r.pubName, NV.pendingDisc); NV.pendingDisc = ''; }
          var known2 = bkPubDiscOf(r.pubName);
          if (known2 != null) r.disc = known2;
        }
        bkRefreshRowInPlace(Number(el.closest('.bkNiRow').getAttribute('data-i')), { rebuildCombos: true }); bkTripleRefreshRow(Number(el.closest('.bkNiRow').getAttribute('data-i'))); return;
      }
      if (k === 'subjName') { r.subjName = el.value; r.tripleLinked = false; bkRefreshRowInPlace(Number(el.closest('.bkNiRow').getAttribute('data-i')), { rebuildCombos: true }); bkTripleRefreshRow(Number(el.closest('.bkNiRow').getAttribute('data-i'))); return; }
      if (k === 'gradeName') { r.gradeName = el.value; r.tripleLinked = false; bkTripleRefreshRow(Number(el.closest('.bkNiRow').getAttribute('data-i'))); }
    });
    ov.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ev.target && ev.target.getAttribute && ev.target.getAttribute('data-k') === 'newName') {
        ev.preventDefault();
        ev.target.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    ov.addEventListener('click', function (ev) {
      var del = ev.target.getAttribute && ev.target.getAttribute('data-del');
      if (del != null) {
        var ixD = Number(del);
        bkAskDelete(ixD, function (mode) {
          var rr = NV.rows[ixD];
          if (mode === 'db' && rr) {
            var cDel = String(rr.code == null ? '' : rr.code).trim();
            var nDel = String(rr.name == null ? '' : rr.name).trim();
            if (cDel) window.__bkPendingDeleteCodes = (window.__bkPendingDeleteCodes || []).concat([cDel]);
            else if (nDel) window.__bkPendingDeleteNames = (window.__bkPendingDeleteNames || []).concat([nDel]);
          }
          NV.rows.splice(ixD, 1);
          renderPanel();
          if (mode === 'db') {
            bkToast('اتشال من الفاتورة والشيت — جاري الحفظ على الموقع…', 'saving', 0);
            var bS = document.getElementById('bkNiSave');
            if (bS) bS.click();
          } else {
            bkToast('اتشال من الفاتورة بس — الصنف فضل في الشيت', 'ok', 9000);
          }
        });
        return;
      }
    });
    var ci = document.getElementById('bkNiCode');
    if (ci) {
      var applyCode = function () { NV.invCode = String(ci.value || '').trim(); NV.colName = NV.lockedCol || buildColName(NV.rows, []); var sub = document.querySelector('.bkNiSub'); if (sub) { var s2 = NV.rows.length + ' صنف — راجع الأسماء والأسعار، والكميات هتنزل في عمود «' + NV.colName + '»'; sub.innerHTML = sub.innerHTML.replace(/«[^»]*»/, '«' + NV.colName + '»'); } };
      ci.addEventListener('change', applyCode);
      ci.addEventListener('input', applyCode);   /* الموبايل: الاسم يتحدّث وانت بتكتب، مش بعد ما تسيب الخانة */
      ci.addEventListener('blur', applyCode);
    }
    var cs = document.getElementById('bkNiCodeSwitch');
    if (cs) cs.onclick = function () { closePanel(); openCodeEntry(); };
    document.getElementById('bkNiX').onclick = closePanel;
    var bkNiImgBtn = document.getElementById('bkNiImg');
    if (bkNiImgBtn) bkNiImgBtn.onclick = function () {
      var nm = (typeof NV !== 'undefined' && NV && NV.colName) ? NV.colName : '';
      if (!nm) { bkNiImgBtn.textContent = 'مفيش صورة'; return; }
      wireImg();
      toggleImg();
    };
    document.getElementById('bkNiCancel').onclick = closePanel;
    var nb = document.getElementById('bkNiNewUp');
    if (nb) nb.onclick = function () { closePanel(); openUpload(true); };
    document.getElementById('bkNiAdd').onclick = function () {
      NV.rows.push({ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null });
      renderPanel();
    };
    function bkNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
    /* العرض بس: الرقم الصحيح بيتكتب من غير كسور (205 مش 205.00)، والكسر الحقيقي بيفضل زي ما هو */
    function bkDisp(v) {
      var s = String(v == null ? '' : v).trim();
      if (!s) return '';
      var n = Number(arDigits(s).replace(/[^0-9.\-]/g, ''));
      if (!isFinite(n)) return s;
      var r = Math.round(n * 100) / 100;
      return (Math.abs(r - Math.round(r)) < 1e-9) ? String(Math.round(r)) : s;
    }
    function bkFmt(n) {
      var v = Number(n);
      if (!isFinite(v)) return '';
      var r = Math.round(v * 100) / 100;
      return (Math.abs(r - Math.round(r)) < 1e-9) ? String(Math.round(r)) : r.toFixed(2);
    }
    /* ===== شيب «المحسوب» + تحذير لو الرقم المكتوب مختلف عن المحسوب (عرض وتحقق بس — الحساب الداخلي زي ما هو) ===== */
    function bkTotChips() {
      var g = function (id) { var e = document.getElementById(id); return e ? e.value : ''; };
      var num = function (v) { var x = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(x) ? x : NaN; };
      var cards = 0, any = false;
      try {
        var rows = document.querySelectorAll('#bkNiOv .bkNiRow');
        for (var i = 0; i < rows.length; i++) {
          /* كل كارت داخل الحساب — حتى اللي «مش في الشيت» */
          var q = num((rows[i].querySelector('[data-k="qty"]') || {}).value);
          var pr = num((rows[i].querySelector('[data-k="pubPrice"]') || {}).value);
          if (!(q > 0) || !(pr > 0)) continue;
          cards += q * pr; any = true;
        }
      } catch (eC) {}
      cards = Math.round(cards * 100) / 100;
      var pct = 2;
      try { var pp = num(localStorage.getItem('bkAdminDisc') || '2'); if (isFinite(pp)) pct = pp; } catch (eP) {}
      var discC = Math.round(cards * pct / 100 * 100) / 100;
      /* «المحسوب» بيتحسب من الكروت — المربعات مصدرها قراية الفاتورة أو المستخدم بس */
      var netC = any ? Math.round((cards - discC) * 100) / 100 : NaN;
      var paid = num(g('bkTotPaid')); if (!isFinite(paid)) paid = 0;
      var prev = num(g('bkTotPrev')); if (!isFinite(prev)) prev = 0;
      var restC = isFinite(netC) ? Math.round((netC + prev - paid) * 100) / 100 : NaN;
      var setChip = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
      setChip('bkChipTotal', 'الكروت ' + (any ? bkFmt(cards) : '—'));
      setChip('bkChipDisc', 'المحسوب ' + (any ? bkFmt(discC) : '—'));
      setChip('bkChipNet', 'المحسوب ' + (isFinite(netC) ? bkFmt(netC) : '—'));
      setChip('bkChipRest', 'المحسوب ' + (isFinite(restC) ? bkFmt(restC) : '—'));
      var bx = document.getElementById('bkBalDiff');
      var balTxt = bx ? String(bx.value || '').trim() : '';
      setChip('bkChipBal', 'المحسوب ' + (balTxt || '—'));
      var chk = function (inputId, warnId, computed, label) {
        var el = document.getElementById(inputId), wr = document.getElementById(warnId);
        if (!el) return;
        var defBorder = (inputId === 'bkTotRest') ? '#fecaca' : '#cbd5e1';
        var reset = function () {
          el.style.background = '#fff'; el.style.borderColor = defBorder;
          if (wr) { wr.style.display = 'none'; wr.textContent = ''; }
        };
        if (!any || !isFinite(computed) || !String(el.value || '').trim()) { reset(); return; }
        var v = num(el.value);
        if (!isFinite(v)) { reset(); return; }
        var d = Math.round((v - computed) * 100) / 100;
        if (Math.abs(d) < 0.005) { reset(); return; }
        el.style.background = '#fffbeb'; el.style.borderColor = '#f59e0b';
        if (wr) { wr.style.display = 'block'; wr.textContent = 'مختلف عن ' + label + ' بـ ' + (Math.round(Math.abs(d) * 100) / 100).toFixed(2); }
      };
      chk('bkTotTotal', 'bkWarnTotal', cards, 'مجموع الكروت');
      chk('bkTotDisc', 'bkWarnDisc', discC, 'المحسوب');
      chk('bkTotNet', 'bkWarnNet', netC, 'المحسوب');
      /* المتبقي بيتحسب من الصافي اللي المستخدم كتبه — يبقى مش غلط إنه يختلف عن المحسوب */
      chk('bkTotRest', 'bkWarnRest', restC, 'المحسوب');
      NV.totCalc = { cards: cards, disc: discC, net: netC, rest: restC, any: any };
    }
    function bkTotRecalc() {
      var T = document.getElementById('bkTotTotal'), D = document.getElementById('bkTotDisc'),
          N = document.getElementById('bkTotNet'), P = document.getElementById('bkTotPaid'), R = document.getElementById('bkTotRest');
      if (!T || !D || !N || !P || !R) return;
      var PV = document.getElementById('bkTotPrev');
      var tot = bkNum(T.value), disc = bkNum(D.value), paid = bkNum(P.value), prev = bkNum(PV ? PV.value : 0);
      /* المتبقي = الصافي + الرصيد السابق − المدفوع — والرصيد السابق بإشارة: «له» بالسالب و«عليه» بالموجب */
      var net = tot - disc, rest = net + prev - paid;
      /* المربعات بتاعة الصافي والمتبقي مش بتتكتب لوحدها لما الإجمالي/الخصم يتغيروا — الرقم اللي فيها يفضل زي ما هو.
         الاستثناء الوحيد: لو المستخدم كتب الصافي بنفسه، المتبقي يتحسب من الصافي اللي كتبه. */
      /* المربعات مابتتملاش من الحساب خالص — بس من قراية الفاتورة أو كتابة المستخدم */
      NV.totals = { total: bkFmt(tot), disc: bkFmt(disc), net: bkFmt(net), paid: bkFmt(paid), prev: bkFmt(prev), rest: bkFmt(rest) };
      /* الحفظ بيحصل بعد ما اللوحة تقفل — نخزّن آخر أرقام المربعات السبعة عشان تتكتب في التاب */
      try {
        var bd = document.getElementById('bkBalDiff');
        /* الرقم اللي في المربع هو المعتمد (مقروء من الصورة أو مكتوب بإيده) — والحساب بديل لو المربع فاضي */
        var nb = document.getElementById('bkTotNet'), rb = document.getElementById('bkTotRest');
        var netBox = nb ? bkNum(nb.value) : NaN, restBox = rb ? bkNum(rb.value) : NaN;
        window.__bkLastInvTotals = { total: tot, disc: disc,
                                     net: isFinite(netBox) ? netBox : net,
                                     paid: paid, prev: prev,
                                     rest: isFinite(restBox) ? restBox : rest,
                                     diff: bd ? bkNum(bd.value) : NaN };
      } catch (eSt) {}
      try { bkTotChips(); } catch (eCh) {}
      try { bkInvTotNotes(); } catch (eN) {}
    }
    /* أرقام الفاتورة المطبوعة في الصورة: بنلمّها من سطور الفاتورة */
    function bkScanInvoiceTotals(lines) {
      var out = {};
      var numOf = function (t) {
        var m = String(t || '').match(/\d[\d.,]*/g);
        if (!m) return NaN;
        var best = NaN;
        m.forEach(function (x) {
          var v = parseFloat(String(x).replace(/,/g, ''));
          if (isFinite(v) && (!isFinite(best) || v > best)) best = v;
        });
        return best;
      };
      (lines || []).forEach(function (ln) {
        var t = String(ln || '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/\s+/g, ' ').trim();
        if (!t) return;
        if (!isFinite(out.net) && /(^|\s)(الصافي|صافي|المطلوب|مطلوب)(\s|:|$)/.test(t) && !/اجمالي|إجمالي/.test(t)) { var v1 = numOf(t); if (isFinite(v1)) { out.net = v1; return; } }
        if (!isFinite(out.disc) && /(^|\s)(الخصم|خصم)(\s|:|$)/.test(t) && !/صافي/.test(t)) { var v2 = numOf(t); if (isFinite(v2)) { out.disc = v2; return; } }
        if (!isFinite(out.total) && /(الاجمالي|الإجمالي|اجمالي|إجمالي)/.test(t) && !/صافي/.test(t)) { var v3 = numOf(t); if (isFinite(v3)) { out.total = v3; return; } }
      });
      return out;
    }
    function bkInvTotFill() {
      var it = NV.invTotals || {};
      var set = function (id, v) { var e = document.getElementById(id); if (e && (e.value === '' || e.value == null) && isFinite(v)) e.value = bkFmt(v); };
      set('bkInvTotTotal', it.total); set('bkInvTotDisc', it.disc); set('bkInvTotNet', it.net);
      /* اللي بيتقرا من صورة الفاتورة ينزل في المربعات اللي على الشاشة (لو فاضية) — المصدر الوحيد غير المستخدم */
      set('bkTotTotal', it.total); set('bkTotDisc', it.disc); set('bkTotNet', it.net);
    }
    function bkBalCalc() {
      var cur = 0;
      try {
        var rowsX = document.querySelectorAll('#bkNiOv .bkNiRow');
        for (var i3 = 0; i3 < rowsX.length; i3++) {
          var pb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          var cb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="covPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          var db3 = parseFloat(String((rowsX[i3].querySelector('[data-k="discPct"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          var qb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="qty"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          if (!(cb3 > 0) || !(pb3 > 0) || !(qb3 > 0)) continue;
          /* «حسابنا» = سعر الشراء من صف الورقة1 (I) لو الصنف متطابق، وإلا المحسوب من الغلاف والنسبة */
          var comp3 = Math.round(cb3 * (1 - db3 / 100) * 100) / 100;
          try {
            var __ri = Number(rowsX[i3].getAttribute('data-i'));
            var __rowObj = (NV.rows || [])[__ri];
            var __si = __rowObj ? findItem(__rowObj) : null;
            var __sp = __si ? Number(__si.purchasePrice) : NaN;
            if (isFinite(__sp) && __sp > 0) comp3 = Math.round(__sp * 100) / 100;
          } catch (eSI) {}
          var ref3 = bkRefPubOf(rowsX[i3]); if (ref3 == null) ref3 = pb3;
          cur += Math.round((ref3 - comp3) * 100) / 100 * qb3;
        }
      } catch (eCur) {}
      cur = Math.round(cur * 100) / 100;
      NV.invDiff = cur;
      /* فرق الإجمالي: الفرق بين مجموع الكروت والرقم اللي في مربع الإجمالي (لو المستخدم كتبه/عدّله) */
      var cardsSum = 0;
      try {
        var rowsC = document.querySelectorAll('#bkNiOv .bkNiRow');
        for (var iC = 0; iC < rowsC.length; iC++) {
          var qC = parseFloat(String((rowsC[iC].querySelector('[data-k="qty"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          var pC = parseFloat(String((rowsC[iC].querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
          if (qC > 0 && pC > 0) cardsSum += qC * pC;
        }
      } catch (eCS) {}
      cardsSum = Math.round(cardsSum * 100) / 100;
      var totBoxEl = document.getElementById('bkTotTotal');
      var totBox = totBoxEl ? parseFloat(String(totBoxEl.value || '').replace(/[^0-9.\-]/g, '')) : NaN;
      var diffTotal = (isFinite(totBox) && cardsSum > 0) ? Math.round((totBox - cardsSum) * 100) / 100 : 0;
      NV.cardsSum = cardsSum; NV.diffTotal = diffTotal;
      var prevBal = 0;
      try { prevBal = parseFloat(localStorage.getItem('bkDiffBalance') || '0') || 0; } catch (ePb) {}
      var totalBal = Math.round((prevBal + cur + diffTotal) * 100) / 100;
      var bx = document.getElementById('bkBalDiff');
      var bbox = document.getElementById('bkBalBox');
      if (bx) {
        bx.value = (Math.abs(totalBal) < 0.005 ? '0.00' : (totalBal > 0 ? '+' : '−') + bkFmt(Math.abs(totalBal)));
        if (Math.abs(totalBal) < 0.005) { bx.style.color = '#047857'; if (bbox) { bbox.style.background = '#ecfdf5'; bbox.style.borderColor = '#99f6e4'; } }
        else { bx.style.color = '#b91c1c'; if (bbox) { bbox.style.background = '#fef2f2'; bbox.style.borderColor = '#fecaca'; } }
      }
      var bn = document.getElementById('bkBalNote');
      if (bn) bn.textContent = 'الرصيد قبل الفاتورة: ' + bkFmt(prevBal) + ' — فرق الفاتورة دي: ' + bkFmt(cur) + (Math.abs(diffTotal) >= 0.005 ? ' · فرق الإجمالي عن الكروت: ' + bkFmt(diffTotal) : '') + ' · الخانة دي مقفولة: بتتطلع من الفروق الحقيقية';
      try { bkTotChips(); } catch (eCh2) {}
    }
    /* ===== تقرير الفرق: صورة جدول يتبعت للمورد ===== */
    function bkDiffReport() {
      var rows = [], total = 0;
      var nodes = document.querySelectorAll('#bkNiOv .bkNiRow');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var nm = String((el.querySelector('[data-k="name"]') || {}).value || '').trim();
        var cd = String((el.querySelector('[data-k="code"]') || {}).value || '').trim();
        var pb = parseFloat(String((el.querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var cb = parseFloat(String((el.querySelector('[data-k="covPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var db = parseFloat(String((el.querySelector('[data-k="discPct"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        var qb = parseFloat(String((el.querySelector('[data-k="qty"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
        if (!nm || !(pb > 0) || !(cb > 0)) continue;
        var comp = Math.round(cb * (1 - db / 100) * 100) / 100;
        var df = Math.round((pb - comp) * 100) / 100;
        if (Math.abs(df) < 0.005) continue;
        var sheetName = '';
        try { var it = findItem({ name: nm, pubName: (el.querySelector('[data-k="pub"]') || {}).value || '', gradeName: (el.querySelector('[data-k="grade"]') || {}).value || '' }); sheetName = it ? String(it.rawName || '') : ''; if (!cd && it) cd = String(it.itemCode || '').trim(); } catch (eS) {}
        rows.push({ code: cd, inv: nm, sheet: sheetName, price: pb, diff: df, qty: qb });
        total += df * qb;
      }
      if (!rows.length) { bkToast('مفيش فروق في الفاتورة دي — كله مطابق ✔', 'ok', 8000); return; }
      total = Math.round(total * 100) / 100;
      var W = 1150, pad = 24, rowH = 54, headH = 90, footH = 70;
      var H = headH + rowH * (rows.length + 1) + footH;
      var cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      var g = cv.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle';
      g.fillStyle = '#0f766e'; g.fillRect(0, 0, W, headH - 20);
      g.fillStyle = '#ffffff'; g.font = 'bold 26px Cairo, Tahoma, sans-serif';
      g.fillText('فرق صورة الفاتورة' + (NV.invCode ? ' — ' + NV.invCode : ''), W - pad, 34);
      g.font = 'bold 15px Cairo, Tahoma, sans-serif';
      g.fillText('كود الصنف', W - pad, headH + 8);
      g.fillText('اسم الصنف في الفاتورة', 1000, headH + 8);
      g.fillText('اسم الصنف في الشيت', 740, headH + 8);
      g.fillText('سعر الشراء', 520, headH + 8);
      g.fillText('الفرق', 370, headH + 8);
      g.fillText('الإجمالي', 180, headH + 8);
      g.strokeStyle = '#0f766e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(pad, headH + 24); g.lineTo(W - pad, headH + 24); g.stroke();
      var y = headH + 24 + rowH / 2;
      rows.forEach(function (r) {
        g.fillStyle = '#0f172a'; g.font = 'bold 15px Cairo, Tahoma, sans-serif';
        g.fillText(String(r.code || '—').slice(0, 12), W - pad, y);
        g.fillStyle = '#0f172a'; g.font = 'bold 16px Cairo, Tahoma, sans-serif';
        g.fillText(String(r.inv).slice(0, 30), 1000, y);
        g.font = '15px Cairo, Tahoma, sans-serif'; g.fillStyle = '#475569';
        g.fillText(String(r.sheet || '—').slice(0, 24), 740, y);
        g.fillStyle = '#0f172a'; g.font = 'bold 16px Cairo, Tahoma, sans-serif';
        g.fillText(bkFmt(r.price), 520, y);
        g.fillStyle = r.diff > 0 ? '#b91c1c' : '#1d4ed8';
        g.fillText((r.diff > 0 ? '+' : '−') + bkFmt(Math.abs(r.diff)), 370, y);
        g.fillStyle = '#0f172a';
        g.fillText(bkFmt(r.diff * r.qty), 180, y);
        g.strokeStyle = '#e2e8f0'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(pad, y + rowH / 2); g.lineTo(W - pad, y + rowH / 2); g.stroke();
        y += rowH;
      });
      g.fillStyle = '#0f766e'; g.font = 'bold 20px Cairo, Tahoma, sans-serif';
      g.fillText('إجمالي الفرق: ' + (total > 0 ? '+' : '−') + bkFmt(Math.abs(total)), 370, y + 20);
      var url = cv.toDataURL('image/png');
      var old = document.getElementById('bkDiffOv'); if (old) old.remove();
      var ov = document.createElement('div');
      ov.id = 'bkDiffOv';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px;direction:rtl;font-family:Cairo,sans-serif';
      ov.innerHTML = '<div style="background:#fff;border-radius:14px;padding:10px;max-width:96vw;max-height:92vh;overflow:auto;text-align:center">' +
        '<img id="bkDiffImg" src="' + url + '" style="max-width:100%;border-radius:8px;border:1px solid #cbd5e1">' +
        '<div style="display:flex;gap:8px;margin-top:10px">' +
        '<a id="bkDiffDl" download="فرق-صورة-الفاتورة.png" href="' + url + '" style="flex:1;text-decoration:none;background:#16a34a;color:#fff;font-weight:900;font-size:14px;padding:11px;border-radius:11px">⬇️ تنزيل الصورة</a>' +
        '<button type="button" id="bkDiffX" style="flex:0 0 auto;border:1.5px solid #cbd5e1;background:#fff;color:#64748b;font-family:inherit;font-weight:900;font-size:13px;padding:11px 14px;border-radius:11px">إغلاق</button>' +
        '</div></div>';
      document.body.appendChild(ov);
      document.getElementById('bkDiffX').onclick = function () { ov.remove(); };
      window.__bkDiffReport = { rows: rows.length, total: total, w: W, h: H };
    }
    function bkInvTotNotes() {
      var box = document.getElementById('bkInvTotNotes');
      if (!box) return;
      var gv = function (id) { var e = document.getElementById(id); var v = parseFloat(String(e ? e.value : '').replace(/[^0-9.\-]/g, '')); return isFinite(v) ? v : NaN; };
      var inv = { total: gv('bkInvTotTotal'), disc: gv('bkInvTotDisc'), net: gv('bkInvTotNet') };
      var prg = { total: gv('bkTotTotal'), disc: gv('bkTotDisc'), net: gv('bkTotNet') };
      if (!isFinite(inv.total) && !isFinite(inv.disc) && !isFinite(inv.net)) {

        box.innerHTML = '<span style="color:#94a3b8;font-weight:800">—</span>';
        return;
      }
      var money = function (n) { return bkFmt(n); };
      try { bkBalCalc(); } catch (eBC) {}
      /* فرق الرصيد الواحد: مجموع فروق الأصناف (سعر الفاتورة − حسابنا) + الرصيد المترحّل من الفواتير اللي قبلها */
      (function () {
        var cur = 0;
        try {
          var rowsX = document.querySelectorAll('#bkNiOv .bkNiRow');
          for (var i3 = 0; i3 < rowsX.length; i3++) {
            var pb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="pubPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
            var cb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="covPrice"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
            var db3 = parseFloat(String((rowsX[i3].querySelector('[data-k="discPct"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
            var qb3 = parseFloat(String((rowsX[i3].querySelector('[data-k="qty"]') || {}).value || '0').replace(/[^0-9.\-]/g, '')) || 0;
            if (!(cb3 > 0) || !(pb3 > 0) || !(qb3 > 0)) continue;
            var comp3 = Math.round(cb3 * (1 - db3 / 100) * 100) / 100;
            var ref3 = bkRefPubOf(rowsX[i3]); if (ref3 == null) ref3 = pb3;
            cur += Math.round((ref3 - comp3) * 100) / 100 * qb3;
          }
        } catch (eCur) {}
        cur = Math.round(cur * 100) / 100;
        NV.invDiff = cur;
        var prevBal = 0;
        try { prevBal = parseFloat(localStorage.getItem('bkDiffBalance') || '0') || 0; } catch (ePb) {}
        var _cardsS = Number(NV.cardsSum) || 0;
        var _totBoxEl = document.getElementById('bkTotTotal');
        var _totBox = _totBoxEl ? parseFloat(String(_totBoxEl.value || '').replace(/[^0-9.\-]/g, '')) : NaN;
        var _diffTot = (isFinite(_totBox) && _cardsS > 0) ? Math.round((_totBox - _cardsS) * 100) / 100 : 0;
        var totalBal = Math.round((prevBal + cur + _diffTot) * 100) / 100;
        var bx = document.getElementById('bkBalDiff');
        var bbox2 = document.getElementById('bkBalBox');
        if (bx) {
          bx.value = (Math.abs(totalBal) < 0.005 ? '0.00' : (totalBal > 0 ? '+' : '−') + money(Math.abs(totalBal)));
          if (Math.abs(totalBal) < 0.005) { bx.style.color = '#047857'; if (bbox2) { bbox2.style.background = '#ecfdf5'; bbox2.style.borderColor = '#99f6e4'; } }
          else { bx.style.color = '#b91c1c'; if (bbox2) { bbox2.style.background = '#fef2f2'; bbox2.style.borderColor = '#fecaca'; } }
        }
        var bn = document.getElementById('bkBalNote');
        if (bn) bn.textContent = 'الرصيد قبل الفاتورة: ' + money(prevBal) + ' — فرق الفاتورة دي: ' + money(cur) + (Math.abs(_diffTot) >= 0.005 ? ' · فرق الإجمالي عن الكروت: ' + money(_diffTot) : '') + ' · الخانة دي مقفولة: بتتطلع من الفروق الحقيقية';
      })();
      var rows = [['الإجمالي', inv.total, prg.total], ['خصم 2%', inv.disc, prg.disc], ['الصافي', inv.net, prg.net]];
      var out = [], anyDiff = false, anyCmp = false;
      rows.forEach(function (r) {
        if (!isFinite(r[1]) || !isFinite(r[2])) return;
        anyCmp = true;
        var d = Math.round((r[2] - r[1]) * 100) / 100;
        if (Math.abs(d) < 0.005) {
          out.push('<div style="color:#047857">✔ ' + r[0] + ': مطابق (' + money(r[1]) + ')</div>');
        } else {
          anyDiff = true;
          var sign = d > 0 ? '+' : '−';
          out.push('<div style="color:#b91c1c">⚠ ' + r[0] + ': الفاتورة ' + money(r[1]) + ' — البرنامج ' + money(r[2]) + ' — الفرق ' + sign + money(Math.abs(d)) + '</div>');
        }
      });
      if (!anyCmp) {
        box.innerHTML = '<span style="color:#94a3b8;font-weight:800">اكتب أرقام الفاتورة فوق عشان أقارنها.</span>';
        return;
      }
      var head = anyDiff
        ? '<div style="color:#b91c1c;font-weight:900">فيه فرق بين البرنامج والفاتورة — راجع الأسعار/الكميات قبل الحفظ:</div>'
        : '<div style="color:#047857;font-weight:900">البرنامج مطابق لفاتورة الصورة ✔</div>';
      box.innerHTML = head + out.join('');
    }
    (function () {
      var t = document.getElementById('bkTotTotal'), d = document.getElementById('bkTotDisc'), p = document.getElementById('bkTotPaid');
      /* مفيش أي تعبئة افتراضية للمربعات — تفضل فاضية لحد ما تتقرا من الفاتورة أو يكتبها المستخدم */
      bkTotRecalc();
      [t, d, p, document.getElementById('bkTotPrev'), document.getElementById('bkTotNet'), document.getElementById('bkTotRest')].forEach(function (el) { if (el) { el.addEventListener('input', bkTotRecalc); el.addEventListener('change', bkTotRecalc); } });
      if (t) { t.addEventListener('input', function () { NV.totManual = true; }); }
      var updTag = function () {
        var el = document.getElementById('bkTotPrev'), tg = document.getElementById('bkVatTag');
        if (!el || !tg) return;
        var raw = String(el.value || '').trim();
        if (!raw || !/[0-9]/.test(raw)) { tg.textContent = '—'; tg.style.color = '#94a3b8'; return; }
        if (/^-/.test(raw)) { tg.textContent = 'له'; tg.style.color = '#b91c1c'; }
        else { tg.textContent = 'عليه'; tg.style.color = '#0f766e'; }
      };
      var pvEl3 = document.getElementById('bkTotPrev');
      if (pvEl3) { pvEl3.addEventListener('input', updTag); pvEl3.addEventListener('change', updTag); }
      updTag();
      var sg = document.getElementById('bkVatSign');
      if (sg) {
        sg.addEventListener('click', function (ev) {
          if (ev) ev.preventDefault();
          var el = document.getElementById('bkTotPrev');
          if (!el) return;
          var raw = String(el.value || '').trim();
          if (!raw) return;                       /* فاضي = مفيش حاجة نقلبها */
          var neg = /^-/.test(raw);
          var num = raw.replace(/^[-+]/, '');
          el.value = neg ? num : ('-' + num);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          updTag();
        });
      }
      var nEl = document.getElementById('bkTotNet'), rEl2 = document.getElementById('bkTotRest');
      if (nEl) { nEl.addEventListener('input', function () { NV.netTouched = true; }); }
      if (rEl2) { rEl2.addEventListener('input', function () { NV.restTouched = true; }); }
    })();
    var __dbtn = document.getElementById('bkDiffBtn');
    if (__dbtn) __dbtn.onclick = function (ev) { if (ev) ev.preventDefault(); try { bkDiffReport(); } catch (eDR) { bkToast('مش قادر أعمل التقرير: ' + (eDR && eDR.message ? eDR.message : ''), 'warn', 9000); } };
    var __colsBtn = document.getElementById('bkNiCols');
    if (__colsBtn) __colsBtn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try { bkShowInvoiceColumns(); } catch (eC2) { bkToast('مش قادر أعرض الأعمدة: ' + (eC2 && eC2.message ? eC2.message : ''), 'warn', 9000); }
    };
    var __prgBtn = document.getElementById('bkNiPurge');
    if (__prgBtn) __prgBtn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try { bkPurgeEverything(); } catch (ePg) { bkToast('مش قادر أفرّغ الفاتورة: ' + (ePg && ePg.message ? ePg.message : ''), 'warn', 9000); }
    };
    var __clnBtn = document.getElementById('bkNiClean');
    if (__clnBtn) __clnBtn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try { bkCleanupSheet(); } catch (eCl) { bkToast('مش قادر أنضّف: ' + (eCl && eCl.message ? eCl.message : ''), 'warn', 9000); }
    };
    var __delBtn = document.getElementById('bkNiDel');
    if (__delBtn) __delBtn.onclick = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      try { bkDeleteLineByCode(); } catch (eDel) { bkToast('مش قادر أحذف: ' + (eDel && eDel.message ? eDel.message : ''), 'warn', 9000); }
    };
    document.getElementById('bkNiSave').onclick = function (ev) {
      try {
        var __ciS = document.getElementById('bkNiCode');
        if (__ciS) { NV.invCode = String(__ciS.value || '').trim() || NV.invCode || ''; NV.colName = NV.lockedCol || buildColName(NV.rows, []); }
      } catch (eCS) {}
      try { if (NV && NV.colName) localStorage.setItem('bkLastInvName', String(NV.colName)); } catch (e) {}
      return applyInvoice.call(this, ev);
    };
  }
  function refreshDiscPct(el, r) {
    try {
      var box = el.closest('.bkNiPrices');
      var d = box && box.querySelector('input[data-k="discPct"]');
      if (d) d.value = discPct(r.pub, r.cov);
    } catch (e) {}
  }
  /* ---------- صورة الفاتورة جوه نفس النافذة: نص فوق / تكبير زي ويندوز ---------- */
  var IMG = { name: '', pages: 0, page: 1, z: 1, tx: 0, ty: 0, doc: null, ready: false, big: false, bound: false, pathCache: {}, bufCache: {} };
  function imgPane() { return document.getElementById('bkNiImgPane'); }
  function imgBody() { return document.getElementById('bkNiImgBody'); }
  function imgWrap() { return document.getElementById('bkNiImgWrap'); }
  function imgStatus(h) { var w = imgWrap(); if (w) w.innerHTML = h; }
  function imgFoot(t) { var e = document.getElementById('bkNiImgFoot'); if (e) e.textContent = t; }
  function imgBtn(t) { var b = document.getElementById('bkNiImg'); if (b) b.textContent = t; }
  function imgRows() { return document.querySelector('#bkNiOv .bkNiBody'); }
  function applyT() {
    var w = imgWrap(); if (!w) return;
    w.style.transform = 'translate(' + IMG.tx + 'px,' + IMG.ty + 'px) scale(' + IMG.z + ')';
  }
  function fitZ() {
    var w = imgWrap(), b = imgBody();
    if (!w || !b) return 1;
    var cv = w.querySelector('canvas');
    if (!cv || !cv.width) return 1;
    return Math.max(0.05, (b.clientWidth || 340) / cv.width);
  }
  function renderImgPage() {
    if (!IMG.doc) return;
    var w = imgWrap(); if (!w) return;
    try { w.style.width = '100%'; w.style.margin = '0'; } catch (eW) {}
    w.innerHTML = '<canvas id="bkNiImgCv" style="display:block;background:#fff;width:100%;height:auto"></canvas>';
    var cv = document.getElementById('bkNiImgCv');
    IMG.doc.getPage(IMG.page).then(function (p) {
      var base = p.getViewport({ scale: 1 });
      var bw = (imgBody() || {}).clientWidth || 340;
      var sc = Math.min(4, (bw / base.width) * 2);
      var vp = p.getViewport({ scale: sc });
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      p.render({ canvasContext: cv.getContext('2d'), viewport: vp });
      IMG.z = 1; IMG.tx = 0; IMG.ty = 0; applyT();
      try { var bb = imgBody(); if (bb) bb.scrollTop = 0; } catch (eSB) {}
      var pg = document.getElementById('bkNiImgPage'); if (pg) pg.textContent = IMG.page + ' / ' + IMG.pages;
    });
  }
  function toggleMax() {
    IMG.big = !IMG.big;
    var b = imgBody(), rows = imgRows(), mb = document.getElementById('bkNiImgMax');
    if (IMG.big) {
      if (b) b.style.height = 'calc(100vh - 230px)';
      if (rows) rows.style.display = 'none';
      if (mb) { mb.textContent = '\u2750'; mb.title = 'رجّع لنص النافذة'; }
    } else {
      if (b) b.style.height = bkImgPct() + 'vh';
      if (rows) rows.style.display = '';
      if (mb) { mb.textContent = '\u26f6'; mb.title = 'تكبير الصورة'; }
    }
    setTimeout(function () { IMG.z = fitZ(); IMG.tx = 0; IMG.ty = 0; applyT(); }, 60);
  }
  function bindPan() {
    var b = imgBody(); if (!b) return;
    if (b.getAttribute('data-panb') === '1') return;
    b.setAttribute('data-panb', '1');
    IMG.bound = true;
    var start = null, pinch = null;
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); }
    b.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) { start = { x: e.touches[0].clientX - IMG.tx, y: e.touches[0].clientY - IMG.ty }; pinch = null; }
      else if (e.touches.length === 2) { pinch = { d: dist(e.touches), z: IMG.z }; start = null; }
    }, { passive: true });
    b.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && pinch) {
        e.preventDefault();
        var r = dist(e.touches) / (pinch.d || 1);
        IMG.z = Math.max(0.15, Math.min(6, pinch.z * r)); applyT();
      } else if (e.touches.length === 1 && start) {
        e.preventDefault();
        IMG.tx = e.touches[0].clientX - start.x;
        IMG.ty = e.touches[0].clientY - start.y;
        applyT();
      }
    }, { passive: false });
    b.addEventListener('touchend', function () { start = null; pinch = null; }, { passive: true });
    /* ماوس للكمبيوتر */
    b.addEventListener('mousedown', function (e) { IMG._drag = { x: e.clientX - IMG.tx, y: e.clientY - IMG.ty }; start = { x: IMG._drag.x, y: IMG._drag.y }; e.preventDefault(); });
    if (!window.__bkPanWin) {
      window.__bkPanWin = true;
      window.addEventListener('mousemove', function (e) { if (!IMG._drag) return; IMG.tx = e.clientX - IMG._drag.x; IMG.ty = e.clientY - IMG._drag.y; applyT(); });
      window.addEventListener('mouseup', function () { IMG._drag = null; });
    }
    b.addEventListener('wheel', function (e) { e.preventDefault(); IMG.z = Math.max(0.15, Math.min(6, IMG.z * (e.deltaY < 0 ? 1.12 : 0.9))); applyT(); }, { passive: false });
  }
  function imgName() {
    var nm = '';
    try { nm = localStorage.getItem('bkLastInvName') || ''; } catch (e) {}
    return nm || (NV && NV.colName) || '';
  }
  function imgBarFill() { return document.getElementById('bkImgBarFill'); }
  function imgPctEl() { return document.getElementById('bkImgPct'); }
  function imgProgStart() {
    imgStatus('<div style="padding:18px;text-align:center;font-weight:900;color:#475569">\u062c\u0627\u0631\u064a \u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629\u2026</div>' +
      '<div style="margin:10px auto 0;max-width:230px">' +
        '<div style="height:9px;background:#e2e8f0;border-radius:6px;overflow:hidden"><div id="bkImgBarFill" style="height:100%;width:4%;background:linear-gradient(90deg,#0f766e,#14b8a6);border-radius:6px;transition:width .25s ease"></div></div>' +
        '<div id="bkImgPct" style="font-size:11px;font-weight:900;color:#0f766e;margin-top:5px">0%</div>' +
      '</div>');
    var pct = 4;
    if (IMG.timer) clearInterval(IMG.timer);
    IMG.timer = setInterval(function () {
      pct = Math.min(90, pct + Math.max(0.6, (90 - pct) * 0.07));
      var f = imgBarFill(), t = imgPctEl();
      if (f) f.style.width = pct + '%';
      if (t) t.textContent = Math.round(pct) + '%';
    }, 140);
  }
  function imgProgDone() {
    if (IMG.timer) { clearInterval(IMG.timer); IMG.timer = null; }
    var f = imgBarFill(), t = imgPctEl();
    if (f) f.style.width = '100%';
    if (t) t.textContent = '100%';
  }
  function imgFail(msg) {
    if (IMG.timer) { clearInterval(IMG.timer); IMG.timer = null; }
    imgStatus('<div style="padding:16px;text-align:center;font-weight:900;color:#b91c1c;line-height:1.9">\u274c ' + esc(msg || '\u0645\u0634 \u0639\u0627\u0631\u0641 \u0623\u062c\u064a\u0628 \u0627\u0644\u0635\u0648\u0631\u0629') + '</div>' +
      '<div style="text-align:center;margin-top:8px"><button type="button" id="bkImgRetry" style="border:1.5px solid #0f766e;background:#fff;color:#0f766e;border-radius:11px;font-family:inherit;font-weight:900;font-size:13px;padding:10px 18px;cursor:pointer">\u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a</button></div>');
    var rb = document.getElementById('bkImgRetry');
    if (rb) rb.onclick = function () { IMG.ready = false; IMG.name = ''; IMG.doc = null; toggleImg(); };
  }
  function loadImg(nm) {
    IMG.seq = (IMG.seq || 0) + 1;
    var SEQ = IMG.seq;
    IMG.name = nm; IMG.pages = 0; IMG.page = 1; IMG.doc = null; IMG.ready = false;
    imgFoot('');
    if (!nm) { imgFail('\u0645\u0641\u064a\u0634 \u0627\u0633\u0645 \u0641\u0627\u062a\u0648\u0631\u0629 \u0645\u0639\u0631\u0648\u0641 \u0644\u0633\u0647'); return; }
    imgProgStart();
    var t0 = Date.now();
    var cachedPath = IMG.pathCache[nm];
    (cachedPath ? Promise.resolve(cachedPath) : (window.__bkFindPdf || function () { return Promise.resolve(null); })(nm).then(function (pp) { if (pp) IMG.pathCache[nm] = pp; return pp; })).then(function (path) {
      if (!path) { imgFail('\u0645\u0641\u064a\u0634 \u0635\u0648\u0631\u0629 \u0645\u062d\u0641\u0648\u0638\u0629 \u0644\u0644\u0641\u0627\u062a\u0648\u0631\u0629: ' + nm); return; }
      window.__bkImgT = { find: Date.now() - t0 };
      var t1 = Date.now();
      var cached = IMG.bufCache[path];
      return (cached ? Promise.resolve({ ok: true, bytes: cached }) : (window.__bkGhBytes || function () { return Promise.resolve({ ok: false, message: '\u0645\u0634 \u0639\u0627\u0631\u0641 \u0623\u062d\u0645\u0651\u0644 \u0627\u0644\u0635\u0648\u0631\u0629' }); })(path).then(function (gg) { if (gg.ok) IMG.bufCache[path] = gg.bytes; return gg; })).then(function (g) {
        window.__bkImgT.fetch = Date.now() - t1;
        if (SEQ !== IMG.seq) return;
        if (!g.ok) {
          if (g.missing && !IMG.healTried) {
            IMG.healTried = true;
            return (window.__bkHealPdf || function () { return Promise.resolve(null); })(nm, path).then(function (np) {
              if (SEQ !== IMG.seq) return;
              if (!np) { IMG.healTried = false; imgFail('\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0645\u0648\u062c\u0648\u062f \u0641\u064a \u0627\u0644\u0645\u0633\u062a\u0648\u062f\u0639'); return; }
              IMG.name = ''; IMG.ready = false;
              imgStatus('<div style="padding:14px;text-align:center;font-weight:900;color:#0f766e">\u0627\u0644\u0645\u0644\u0641 \u0627\u062a\u063a\u064a\u0631 \u0627\u0633\u0645\u0647 \u2014 \u0628\u062c\u064a\u0628 \u0627\u0644\u062c\u062f\u064a\u062f\u2026</div>');
              loadImg(nm);
            });
          }
          imgFail(g.message || '\u0645\u0634 \u0639\u0627\u0631\u0641 \u0623\u062d\u0645\u0651\u0644 \u0627\u0644\u0635\u0648\u0631\u0629'); return;
        }
        var bytes = g.bytes;
        IMG.healTried = false;
        imgFoot(path.split('/').pop());
        if (/\.pdf$/i.test(path)) {
          (window.__bkEnsurePdf || function () { return Promise.reject(new Error('pdf.js مش متاح')); })().then(function (pdfjs) { return pdfjs.getDocument({ data: bytes }).promise; })
            .then(function (doc) {
              IMG.doc = doc; IMG.pages = doc.numPages; IMG.page = 1; IMG.ready = true;
              imgProgDone();
              window.__bkImgT.parse = Date.now() - t0;
              renderImgPage();
            })
            .catch(function (e) { imgFail('\u0645\u0634 \u0639\u0627\u0631\u0641 \u0623\u0639\u0631\u0636 \u0627\u0644\u0640PDF: ' + (e && e.message || e)); });
        } else {
          var mime = /\.png$/i.test(path) ? 'image/png' : 'image/jpeg';
          var w = imgWrap();
          if (w) w.innerHTML = '<img src="data:' + mime + ';base64,' + b64FromBytes(bytes) + '" style="display:block;width:100%;height:auto;background:#fff">';
          IMG.ready = true; IMG.z = 1; IMG.tx = 0; IMG.ty = 0; applyT();
          imgProgDone();
          var pg2 = document.getElementById('bkNiImgPage'); if (pg2) pg2.textContent = '1 / 1';
        }
        window.__bkImgT.total = Date.now() - t0;
      });
    }).catch(function (e) { imgFail(e && e.message || e); });
  }
  function toggleImg() {
    var p = imgPane(); if (!p) return;
    if (!document.getElementById('bkImgAnim')) {
      var stA = document.createElement('style'); stA.id = 'bkImgAnim';
      stA.textContent = '@keyframes bkImgBar{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}';
      document.head.appendChild(stA);
    }
    if (p.style.display !== 'none') {
      p.style.display = 'none';
      if (IMG.timer) { clearInterval(IMG.timer); IMG.timer = null; }
      var rows0 = imgRows(); if (rows0) { rows0.style.display = ''; rows0.style.maxHeight = ''; }
      imgBtn('\ud83d\udc41 \u0627\u0644\u0635\u0648\u0631\u0629');
      return;
    }
    p.style.display = '';
    try { bkImgSetPct(bkImgPct()); } catch (ePct) {}
    var rows1 = imgRows(); if (rows1) rows1.style.maxHeight = '30vh';
    imgBtn('\u2b06\ufe0f \u0625\u062e\u0641\u0627\u0621 \u0627\u0644\u0635\u0648\u0631\u0629');
    bindPan();
    var nm = imgName();
    if (IMG.ready && IMG.name === nm) {
      var wrapEl = imgWrap();
      var hasPaint = !!(wrapEl && wrapEl.querySelector('canvas, img'));
      if (!hasPaint) { if (IMG.doc) { renderImgPage(); } else { loadImg(nm); } return; }
      IMG.z = fitZ(); IMG.tx = 0; IMG.ty = 0; applyT(); return;
    }
    loadImg(nm);
  }
  function hideImg() {
    var p = imgPane(); if (p) p.style.display = 'none';
    if (IMG.timer) { clearInterval(IMG.timer); IMG.timer = null; }
    var rows = imgRows();
    if (rows) { rows.style.display = ''; rows.style.maxHeight = ''; }
    IMG.big = false;
    var mb = document.getElementById('bkNiImgMax'); if (mb) { mb.textContent = '\u26f6'; mb.title = 'تكبير الصورة'; }
    var b = imgBody(); if (b) b.style.height = '33vh';
    imgBtn('👁 الصورة');
  }
  function bkImgPct() {
    var v = 25;
    try { var raw = localStorage.getItem('bkImgPct2'); if (raw != null && raw !== '') v = parseFloat(raw); } catch (e) {}
    if (!isFinite(v)) v = 25;
    return Math.max(15, Math.min(90, Math.round(v)));
  }
  function bkImgSetPct(v) {
    v = Math.max(15, Math.min(90, Math.round(v)));
    try { localStorage.setItem('bkImgPct2', String(v)); } catch (e) {}
    var b = imgBody();
    if (b && !IMG.big) b.style.height = v + 'vh';
    var l = document.getElementById('bkNiImgPctLbl');
    if (l) l.textContent = v + '%';
  }
  function wireImg() {
    var g = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
    g('bkNiImgClose', hideImg);
    g('bkNiImgPrev', function () { if (IMG.doc && IMG.page > 1) { IMG.page--; renderImgPage(); } });
    g('bkNiImgNext', function () { if (IMG.doc && IMG.page < IMG.pages) { IMG.page++; renderImgPage(); } });
    g('bkNiImgIn', function () { IMG.z = Math.min(6, IMG.z * 1.3); applyT(); });
    g('bkNiImgOut', function () { IMG.z = Math.max(0.15, IMG.z / 1.3); applyT(); });
    g('bkNiImgMax', toggleMax);
    g('bkNiImgPctMinus', function () { bkImgSetPct(bkImgPct() - 10); });
    g('bkNiImgPctPlus', function () { bkImgSetPct(bkImgPct() + 10); });
    var lbl0 = document.getElementById('bkNiImgPctLbl'); if (lbl0) lbl0.textContent = bkImgPct() + '%';
  }

  function closePanel() { var ov = document.getElementById('bkNiOv'); if (ov) ov.remove(); NV.dom = null; }

  /* ---------- تطبيق الفاتورة على الأصناف + الحفظ ---------- */
  /* ===== شريط نتيجة الحفظ: رمادي (جاري) / أخضر (اتأكد) / أحمر (فشل + إعادة المحاولة) ===== */
  function bkInvSaveBar(kind, text, colName) {
    try {
      var old = document.getElementById('bkInvSaveBar');
      if (old) old.parentNode.removeChild(old);
      var el = document.createElement('div');
      el.id = 'bkInvSaveBar';
      var bg = kind === 'ok' ? '#065f46' : (kind === 'fail' ? '#b91c1c' : '#334155');
      el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:99999;background:' + bg + ';color:#fff;font-family:Cairo,Tahoma,sans-serif;font-weight:900;font-size:14px;padding:12px 16px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.32);display:flex;align-items:center;gap:10px;max-width:min(94vw,780px);line-height:1.7;direction:rtl';
      var sp = document.createElement('span');
      sp.textContent = text;
      el.appendChild(sp);
      function retry() {
        bkInvSaveBar('pending', '⏳ جاري إعادة المحاولة…', colName);
        var p = null, err = '';
        try { p = (typeof saveInvoiceToSite === 'function') ? saveInvoiceToSite(true, true) : null; if (!p) err = 'دالة الحفظ مش موجودة'; }
        catch (e) { err = String((e && e.message) || e); }
        if (!p) { bkInvSaveBar('fail', '⛔ لسه ما اتحفظتش: ' + err, colName); return; }
        Promise.resolve(p).then(function (res) {
          if (res && res.ok) bkInvSaveBar('ok', '✅ اتحفظت في ملف الأكسيل واترفعت على الموقع — عمود «' + (colName || '') + '»', colName);
          else bkInvSaveBar('fail', '⛔ لسه ما اتحفظتش: ' + ((res && res.message) || 'سبب غير معروف'), colName);
        }).catch(function (e2) { bkInvSaveBar('fail', '⛔ لسه ما اتحفظتش: ' + String((e2 && e2.message) || e2), colName); });
      }
      if (kind === 'fail') {
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'bkInvSaveRetry'; b.textContent = 'إعادة المحاولة';
        b.style.cssText = 'border:0;border-radius:10px;background:#fff;color:#b91c1c;font-family:inherit;font-weight:900;font-size:13px;padding:8px 13px;cursor:pointer;white-space:nowrap';
        b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); b.disabled = true; b.textContent = '…'; retry(); };
        el.appendChild(b);
        var x = document.createElement('button');
        x.type = 'button'; x.textContent = '✕';
        x.style.cssText = 'border:0;background:transparent;color:#fff;font-weight:900;font-size:16px;cursor:pointer';
        x.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); if (el.parentNode) el.parentNode.removeChild(el); };
        el.appendChild(x);
      }
      if (kind === 'ok') { setTimeout(function () { try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e3) {} }, 14000); }
      if (kind === 'info') { setTimeout(function () { try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e3) {} }, 18000); }
      document.body.appendChild(el);
      return el;
    } catch (eB) { return null; }
  }

  try { window.__bkInvSaveBar = bkInvSaveBar; } catch (eExp) {}

  function applyInvoice() {
    /* ===== حمايات الحفظ: مفيش سطر يضيع بصمت ===== */
    var allRows = (NV.rows || []);
    /* (2) سطر فيه كود أو بيانات ومفيهوش اسم: نرفض الحفظ كله */
    var dropped = allRows.filter(function (r) {
      if (String(r.name || '').trim()) return false;
      return !!(String(r.code || '').trim() || String(r.pubName || '').trim() || String(r.pub || '').trim());
    });
    if (dropped.length) {
      var dList = dropped.map(function (r) { return 'كود ' + (String(r.code || '').trim() || '—'); }).join(' · ');
      toast('⛔ مش هحفظ: ' + dropped.length + ' سطر فيهم كود/بيانات ومفيهمش اسم صنف (' + dList + ') — اكتب الاسم أو امسح السطر', 'err', 14000);
      return;
    }
    var rows = allRows.filter(function (r) { return String(r.name || '').trim(); });
    if (!rows.length) { toast('مفيش أسطر فيها اسم صنف', 'warn', 8000); return; }
    /* (3) الصنف الجديد لازم مادة حقيقية — «عام»/«غير محدد» مش مادة */
    var badSubj = rows.filter(function (r) {
      if (findItem(r)) return false;
      var s = String(r.subjName || '').trim();
      return !s || s === 'عام' || s === 'غير محدد' || s === '—' || s === '-';
    });
    if (badSubj.length) {
      /* السطر اللي مالوش تصنيف حقيقي مايتضافش — بس مايوقفش حفظ باقي الفاتورة */
      var sList = badSubj.map(function (r) { return '• ' + String(r.name).trim().slice(0, 30); }).join(' · ');
      toast('⚠️ ' + badSubj.length + ' سطر مش متصنّف (دار/مادة/صف) — هيتساب من غير صف في الشيت: ' + sList, 'warn', 16000);
      rows = rows.filter(function (r) { return findItem(r) || badSubj.indexOf(r) === -1; });
    }
    /* (1) قاعدة صاحب المكتبة (محدّثة): أي سطر مش لاقي له صنف في الشيت بيتضاف كصنف جديد
       بالكود والاسم زي ما اتقرا من الفاتورة + دار/مادة/صف من التصنيف اللي في الكارت */
    var news = rows.filter(function (r) { return !findItem(r); });
    if (news.length) {
      var nNames = news.slice(0, 6).map(function (r) { return '• ' + String(r.name).trim().slice(0, 34); }).join(' · ');
      toast('➕ ' + news.length + ' سطر جديد مش في الشيت — هيتضاف كصنف جديد: ' + nNames + (news.length > 6 ? ' …' : ''), 'ok', 16000);
    }
    if (!rows.length) { toast('مفيش أسطر فيها اسم صنف', 'err', 14000); return; }
    var list = data();
    var updated = 0, created = 0, renamed = 0;
    rows.forEach(function (r) {
      var qty = parseInt(arDigits(r.qty), 10); if (!isFinite(qty) || qty < 0) qty = 0;
      var cov = parseFloat(arDigits(r.cov)); var pub = parseFloat(arDigits(r.pub));
      var it = findItem(r);
      if (it) it.coverDiff = 0;   /* مفيش فرق قديم يتعلق بالصنف لو السطر مالوش غلاف/ناشر */
      if (it) {
        it.qty = qty; it.selected = qty > 0;
        /* اسم الصنف في الشيت ما يتغيّرش غير لو المستخدم عدّله بإيده في خانة الاسم */
        if (r.name && r.nameEdited && nvNorm(it.rawName || '') !== nvNorm(r.name)) { it.rawName = r.name; it.title = r.name; it._editedName = true; renamed++; }
        if (r.priceApproved) it._approvedPrice = true;
        if (isFinite(cov) && cov > 0) {
          it.coverPriceInput = fmt2(cov); it.originalPrice = cov; it.priceBefore = cov; it.rawPriceBefore = String(cov);
          var after = Math.round(cov * 85) / 100; it.priceAfter = after; it.discountPrice = after; it.rawPriceAfter = String(after);
          it.lastPriceEdit = 'cover';
        }
        /* قاعدة معتمدة: رقم الفاتورة مرجع ثابت. المحسوب = الغلاف × (1 − خصم الناشر) هو اللي بيتسجل في
           «سعر الشراء»، والفرق (الفاتورة − المحسوب) بيتسجل في «فرق صورة الفاتورة»، ومجموعهم = رقم الفاتورة */
        var dPct = bkPubDiscOf(it.publisher || r.pubName);
        if (dPct == null || !(dPct > 0) || !(dPct < 100)) { var dRaw = parseFloat(arDigits(r.disc)); dPct = (isFinite(dRaw) && dRaw > 0 && dRaw < 100) ? dRaw : null; }
        var compP = (isFinite(cov) && cov > 0 && dPct > 0 && dPct < 100) ? (Math.round(cov * (1 - dPct / 100) * 100) / 100) : NaN;
        if (isFinite(pub) && pub > 0 && isFinite(compP)) {
          var refInv = parseFloat(arDigits(r.invoicePub != null && String(r.invoicePub) !== '' ? r.invoicePub : pub));
          if (!isFinite(refInv) || refInv <= 0) refInv = pub;
          it.invoicePub = refInv;                    /* مرجع الفاتورة — مايتغيّرش بتعديل الغلاف */
          it.purchasePrice = compP; it.purchasePriceInput = fmt2(compP);
          it.coverDiff = Math.round((refInv - compP) * 100) / 100;
        } else if (isFinite(pub) && pub > 0) {
          it.purchasePrice = pub; it.purchasePriceInput = fmt2(pub);
          it.coverDiff = 0;
        }
        /* التلات قوائم اللي في الكارت هي المرجع — تتكتب على الصنف ومنها على الشيت */
        if (r.pubName && String(r.pubName).trim()) {
          var pNew2 = String(r.pubName).trim();
          if (nvNorm(pNew2) !== nvNorm(it.publisher || '')) it._editedPub = true;
          it.publisher = pNew2;
        }
        if (r.subjName && String(r.subjName).trim()) {
          var sNew2 = subjNorm(r.subjName);
          if (nvNorm(sNew2) !== nvNorm(it.subject || '')) it._editedSubj = true;
          it.subject = sNew2;
        }
        var pd2 = bkPubDiscOf(it.publisher || r.pubName);
        if (pd2 != null) it.publisherDiscount = pd2;
        /* خصم الناشر اللي المستخدم كتبه في الكارت بإيده يكسب على نسبة الدار المخزّنة */
        var dCard2 = parseFloat(arDigits(r.disc));
        if (isFinite(dCard2) && dCard2 > 0 && dCard2 < 100) it.publisherDiscount = dCard2;
        if (r.gradeName && String(r.gradeName).trim()) {
          var gNew = String(r.gradeName).trim();
          if (nvNorm(gNew) !== nvNorm(it.grade || '')) it._editedGrade = true;   /* تعديل الكارت يكسب عند الحفظ */
          it.grade = gNew;
          try { if (typeof bkGradeNameFor === 'function') { var lbl = bkGradeNameFor(gNew); if (lbl) it.grade2 = lbl; } } catch (eG2) {}
          try { if (typeof bkGradeCodeFor === 'function') { var gc = bkGradeCodeFor(gNew); if (gc) it.gradeCode = gc; } } catch (eG3) {}
        }
        updated++;
      } else {
        var g1 = String(r.gradeName || '').trim();
        var g2 = g1; try { if (typeof bkGradeNameFor === 'function') g2 = bkGradeNameFor(g1) || g1; } catch (eG) { g2 = g1; }
        var maxId = 0; list.forEach(function (x) { if (x && x.id > maxId) maxId = x.id; });
        /* نفس القاعدة للصنف الجديد: المحسوب في «سعر الشراء»، والفرق في «فرق صورة الفاتورة» */
        var dN3 = bkPubDiscOf(String(r.pubName || '').trim());
        if (dN3 == null || !(dN3 > 0) || !(dN3 < 100)) dN3 = Number(r.disc) || bkPubDiscOf(String(r.pubName || '').trim()) || 18;
        var compN = (isFinite(cov) && cov > 0 && dN3 > 0 && dN3 < 100) ? Math.round(cov * (1 - dN3 / 100) * 10) / 10 : NaN;
        var refN = parseFloat(arDigits(r.invoicePub != null && String(r.invoicePub) !== '' ? r.invoicePub : pub));
        if (!isFinite(refN) || refN <= 0) refN = pub;
        /* سعر الشراء = سعر الفاتورة المطبوع بعشري واحد، فالفرق صفر */
        var priceN = (isFinite(refN) && refN > 0) ? Math.round(refN * 10) / 10 : (isFinite(compN) ? compN : (isFinite(pub) ? Math.round(pub * 10) / 10 : 0));
        /* فرق صورة الفاتورة للصنف الجديد = سعر الفاتورة − المحسوب من الغلاف (نفس قاعدة الأصناف الموجودة) */
        var diffN = (isFinite(refN) && isFinite(compN)) ? Math.round((refN - compN) * 100) / 100 : 0;
        var newIt = {
          id: maxId + 1, originalGrade: g1, grade: g1, grade2: g2 || g1,
          publisher: String(r.pubName || '').trim(), subject: subjNorm(r.subjName),
          title: String(r.name).trim(), rawName: String(r.name).trim(),
          keywords: 'كتاب,كتب,مذكرة,ملخص,مراجعة',
          itemCode: String(r.code || '').trim(),
          rawPriceBefore: isFinite(cov) && cov > 0 ? String(cov) : '',
          rawPriceAfter: isFinite(cov) && cov > 0 ? String(Math.round(cov * 85) / 100) : '',
          originalPrice: isFinite(cov) ? cov : 0, discountPrice: isFinite(cov) ? Math.round(cov * 85) / 100 : 0,
          priceBefore: isFinite(cov) ? cov : NaN, priceAfter: isFinite(cov) ? Math.round(cov * 85) / 100 : NaN,
          purchasePrice: priceN,
          coverDiff: diffN,
          invoicePub: (isFinite(refN) && refN > 0) ? refN : (isFinite(pub) ? pub : 0),
          publisherDiscount: (bkPubDiscOf(String(r.pubName || '').trim()) != null ? bkPubDiscOf(String(r.pubName || '').trim()) : (Number(r.disc) || null)),
          purchasePriceInput: isFinite(priceN) ? fmt2(priceN) : '', coverPriceInput: isFinite(cov) ? fmt2(cov) : '',
          purchasePriceStart: '', coverPriceStart: '',
          lastPriceEdit: (isFinite(compN) ? 'cover' : 'none'), currentStock: 0, qty: qty, selected: qty > 0,
          isFoundation: false, _newItem: true
        };
        if (typeof BK_NEW_ITEMS !== 'undefined') BK_NEW_ITEMS.push(newIt);
        list.push(newIt);
        created++;
      }
    });
    var colInput = document.getElementById('invoiceColumnNameInput');
    if (colInput) colInput.value = NV.colName;
    closePanel();
    try { if (typeof renderStore === 'function') renderStore('grade'); } catch (e) {}
    try { if (typeof calculateTotals === 'function') calculateTotals(); } catch (e2) {}
    var __sum = updated + ' صنف اتحدّث، ' + created + ' صنف جديد، ' + renamed + ' اسم اتغيّر — الكميات في عمود «' + NV.colName + '»';
    /* زرار واحد (زي فاتورة المبيعات): التطبيق وبعده الرفع أوتوماتيك —
       قراءة الدرايف ← باك أب ← كتابة الدرايف ← نشر جيت هب، كله في نفس الضغطة.
       لو النشر على جيت هب فشل، الدرايف بيرجع للنسخة اللي قبله (نفس منطق saveInvoiceToSite). */
    try {
      if (typeof saveInvoiceToSite === 'function') {
        bkInvSaveBar('info', '📝 الفاتورة اتطبقت (' + __sum + ') — جاري الحفظ على الدرايف والموقع…', NV.colName);
        window.__bkBuiltOnce = null;                 /* نبني الملف من جديد بالفاتورة الحالية */
        var __autoP = null;
        try { __autoP = saveInvoiceToSite(true, false); } catch (eAuto0) { __autoP = null; }
        if (__autoP && __autoP.then) {
          __autoP.then(function (res) {
            if (res && res.ok) bkInvSaveBar('ok', '✅ اتحفظت على الدرايف واتنشرت على الموقع — عمود «' + (NV.colName || '') + '»', NV.colName);
            else bkInvSaveBar('fail', '⛔ لسه ما اتحفظتش: ' + ((res && res.message) || 'سبب غير معروف'), NV.colName);
          }).catch(function (eA2) { bkInvSaveBar('fail', '⛔ لسه ما اتحفظتش: ' + String((eA2 && eA2.message) || eA2), NV.colName); });
        } else {
          bkInvSaveBar('info', '📝 الفاتورة اتطبقت (' + __sum + ') — دوس «حفظ» في نافذة الفاتورة لو الحفظ الأوتوماتيك ما اشتغلش.', NV.colName);
        }
      } else {
        bkInvSaveBar('info', '📝 الفاتورة اتطبقت على الشاشة (' + __sum + ') — دوس «حفظ» في نافذة الفاتورة.', NV.colName);
      }
    } catch (eAuto) {
      bkInvSaveBar('info', '📝 الفاتورة اتطبقت على الشاشة (' + __sum + ') — دوس «حفظ» في نافذة الفاتورة.', NV.colName);
    }
  }

  /* ---------- تحميل الملف ---------- */

  /* ================= القراءة البصرية (OCR) للفواتير الممسوحة ================= */
  var OC = { engW: null, araW: null, ready: false };
  function ensureTess() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (window.__bkTessP) return window.__bkTessP;
    window.__bkTessP = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.0/dist/tesseract.min.js';
      s.onload = function () { res(window.Tesseract); };
      s.onerror = function () { rej(new Error('مش قادر أحمّل محرك القراءة (النت)')); };
      document.head.appendChild(s);
    });
    return window.__bkTessP;
  }
  function makeWorker(lang, oem) {
    return ensureTess().then(function (T) {
      return T.createWorker(lang, oem || 1, { logger: function (m) { if (m && m.status === 'recognizing text') ocrProgress(m.progress); } });
    });
  }
  function ocrProgress(p) {
    var el = document.getElementById('bkNiOcrBar');
    if (el) el.style.width = Math.round((p || 0) * 100) + '%';
  }
  function flatWords(data) {
    var out = [];
    if (data && data.words && data.words.length) return data.words;
    (data && data.blocks || []).forEach(function (b) {
      (b.paragraphs || []).forEach(function (p) {
        (p.lines || []).forEach(function (l) { (l.words || []).forEach(function (w) { out.push(w); }); });
      });
    });
    return out;
  }
  function normNum(s) {
    var t = String(s == null ? '' : s);
    t = t.replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    t = t.replace(/[^\d.]/g, '');
    return t;
  }
  function grayCanvas(cv) {
    var ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, cv.width, cv.height);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
      g = g < 150 ? 0 : (g > 205 ? 255 : Math.round((g - 150) * 255 / 55));
      d[i] = d[i + 1] = d[i + 2] = g;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  function rowBands(cv) {
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    var img = ctx.getImageData(0, 0, W, H).data;
    var prof = new Array(H), i, y, x, s, mx = 0;
    for (y = 0; y < H; y++) {
      s = 0;
      for (x = 0; x < W; x += 3) { if (img[(y * W + x) * 4] < 110) s++; }
      prof[y] = s; if (s > mx) mx = s;
    }
    var lines = [];
    for (y = 0; y < H; y++) if (prof[y] > mx * 0.5) lines.push(y);
    var g = [], cur = [];
    lines.forEach(function (v) {
      if (cur.length && v - cur[cur.length - 1] <= 12) cur.push(v);
      else { if (cur.length) g.push(Math.round(cur.reduce(function (a, b) { return a + b; }, 0) / cur.length)); cur = [v]; }
    });
    if (cur.length) g.push(Math.round(cur.reduce(function (a, b) { return a + b; }, 0) / cur.length));
    var bands = [];
    for (i = 0; i < g.length - 1; i++) {
      var a = g[i] + 4, b = g[i + 1] - 4;
      if (b - a > 22) bands.push([a, b]);
    }
    return bands;
  }
  function cropCanvas(src, x, y, w, h, scale) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(src, x, y, w, h, 0, 0, cv.width, cv.height);
    return cv;
  }
  function ocrPdf(buf) {
    return ensurePdfJs().then(function (pdfjs) {
      return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (doc) {
      var out = [];
      var chain = Promise.resolve();
      for (var p = 1; p <= Math.min(doc.numPages, 4); p++) {
        (function (pn) {
          chain = chain.then(function () {
            return doc.getPage(pn).then(function (page) {
              var vp = page.getViewport({ scale: 1 });
              var scale = Math.min(2.2, 1900 / vp.width);
              var v2 = page.getViewport({ scale: scale });
              var cv = document.createElement('canvas');
              cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
              var ctx = cv.getContext('2d');
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
              return page.render({ canvasContext: ctx, viewport: v2 }).promise.then(function () {
                return grayCanvas(cv);
              });
            }).then(function (cv) {
              return readPage(cv).then(function (rows) { out = out.concat(rows); });
            });
          });
        })(p);
      }
      return chain.then(function () { return out; });
    });
  }
  function readPage(cv) {
    var bands = rowBands(cv);
    if (!bands.length) return Promise.resolve([]);
    return Promise.all([makeWorker('eng', 1), makeWorker('ara', 1)]).then(function (ws) {
      OC.engW = ws[0]; OC.araW = ws[1];
      var rows = [];
      var chain = Promise.resolve();
      bands.forEach(function (band) {
        chain = chain.then(function () {
          var h = band[1] - band[0];
          if (h < 26) return;
          var bandCv = cropCanvas(cv, 0, band[0], cv.width, h, Math.min(1.6, 1400 / cv.width));
          return OC.engW.recognize(bandCv, {}, { blocks: true, text: true }).then(function (res) {
            var words = flatWords(res.data);
            var nums = [];
            words.forEach(function (w) {
              var t = normNum(w.text);
              if (t && /^\d+(\.\d+)?$/.test(t)) nums.push({ v: parseFloat(t), x: w.bbox.x0, x1: w.bbox.x1, w: w.bbox.x1 - w.bbox.x0 });
            });
            nums.sort(function (a, b) { return b.x - a.x; });   /* من اليمين للشمال */
            if (nums.length < 2) return;
            var serial = null, code = null, qty = null, price = null, total = null;
            var arr = nums.slice();
            if (arr.length >= 5 && arr[0].v <= 60 && arr[0].v === Math.round(arr[0].v)) serial = arr.shift();
            if (arr.length >= 4) {
              code = arr.shift();
              qty = arr.shift();
              price = arr.shift();
              total = arr.shift();
            } else { return; }
            var nameLeft = (qty ? qty.x1 : 0) + 8;
            var nameRight = (code ? code.x : cv.width) - 8;
            var r = {
              code: String(Math.round(code.v)), qty: String(Math.round(qty.v)),
              pub: fmt2(price.v), cov: '', name: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null,
              ocr: { qty: qty.v, price: price.v, total: total.v }
            };
            var okMath = Math.abs(Math.round(qty.v) * price.v - total.v) <= Math.max(0.03, total.v * 0.002);
            r.flag = okMath ? 'ok' : 'check';
            if (nameRight - nameLeft < 40) { r.flag = 'bad'; rows.push(r); return; }
            var nameCv = cropCanvas(cv, nameLeft, band[0], nameRight - nameLeft, h, 2.0);
            return OC.araW.recognize(nameCv, {}, { text: true }).then(function (r2) {
              var nm = String(r2.data.text || '').replace(/[\u200e\u200f\u202a-\u202e|]/g, ' ').replace(/\s+/g, ' ').trim();
              nm = nm.replace(/^[\d\s.]+/, '');
              r.name = nm;
              if (!nameSane(nm)) { r.flag = 'bad'; }
              else if (r.flag === 'check') { /* keep */ }
              rows.push(r);
            });
          }).catch(function () { });
        });
      });
      return chain.then(function () { return rows; });
    });
  }


  /* ===== قراءة بلوك الإجماليات من آخر صفحة بالقراءة البصرية (tesseract) ===== */
  function ocrTotalsPdf(buf) {
    return ensurePdfJs().then(function (pdfjs) {
      return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (doc) {
      var pn = doc.numPages;
      return doc.getPage(pn).then(function (page) {
        var vp = page.getViewport({ scale: 1 });
        var scale = Math.min(1.8, 1500 / vp.width);
        var v2 = page.getViewport({ scale: scale });
        var cv = document.createElement('canvas');
        cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
        return page.render({ canvasContext: ctx, viewport: v2 }).promise.then(function () { return grayCanvas(cv); });
      }).then(function (cv) {
        return makeWorker('ara', 1).then(function (worker) {
          var merge = function (acc, res) {
            if (!res) return acc;
            ['total', 'disc', 'net', 'paid', 'prev', 'rest'].forEach(function (k) {
              if (acc.vals[k] != null || !res.vals || res.vals[k] == null) return;
              /* الخصم مايكونش نفس الإجمالي — ده قراية غلط لسطر تاني */
              if (k === 'disc' && acc.vals.total != null && Math.abs(res.vals[k] - acc.vals.total) < 0.005) return;
              acc.vals[k] = res.vals[k];
            });
            (res.unsure || []).forEach(function (u) { if (acc.unsure.indexOf(u) === -1) acc.unsure.push(u); });
            return acc;
          };
          var acc = { vals: {}, unsure: [] };
          var one = function (canvas, psm) {
            var opts = psm ? { tessedit_pageseg_mode: psm } : null;
            var prep = opts ? worker.setParameters(opts) : Promise.resolve();
            return prep.then(function () { return worker.recognize(canvas, {}, { text: true }); }).then(function (r) {
              return bkParseTotalsText(String((r && r.data && r.data.text) || ''));
            }, function () { return null; });
          };
          return one(cv).then(function (r1) {
            merge(acc, r1);
            /* محاولات زيادة لصف الرصيد (رصيد سابق / المدفوع / المتبقي) — منطقتين مختلفتين */
            var need = function () { return acc.vals.prev == null || acc.vals.paid == null || acc.vals.rest == null; };
            var crops = [[0.19, 0.30], [0.26, 0.38], [0.30, 0.44]];
            var chain = Promise.resolve();
            crops.forEach(function (c) {
              chain = chain.then(function () {
                if (!need()) return null;
                var y0 = Math.round(cv.height * c[0]), y1 = Math.round(cv.height * c[1]);
                if (y1 - y0 < 20) return null;
                var c2 = document.createElement('canvas');
                c2.width = Math.round(cv.width * 1.6); c2.height = Math.round((y1 - y0) * 1.6);
                var cc = c2.getContext('2d');
                cc.imageSmoothingEnabled = true; cc.imageSmoothingQuality = 'high';
                cc.drawImage(cv, 0, y0, cv.width, (y1 - y0), 0, 0, c2.width, c2.height);
                return one(grayCanvas(c2), '6').then(function (rr) { merge(acc, rr); });
              });
            });
            return chain.then(function () {
              try { worker.terminate(); } catch (eT) {}
              acc.unsure = (acc.unsure || []).filter(function (u) {
                var key = /الإجمالي/.test(u) ? 'total' : /الخصم/.test(u) ? 'disc' : /الصافي/.test(u) ? 'net' : /المدفوع/.test(u) ? 'paid' : /سابق/.test(u) ? 'prev' : /المتبقي/.test(u) ? 'rest' : '';
                return key ? acc.vals[key] == null : true;
              });
              return acc;
            });
          });
        });
      });
    });
  }
  /* تحويل نص البلوك لأرقام — الرقم اللي بعد العنوان على نفس السطر، وبإشارة «له/عليه» */
  function bkParseTotalsText(txt) {
    var out = { vals: {}, unsure: [] };
    var normA = function (t) { return String(t || '').replace(/[ىﻯ]/g, 'ي').replace(/[أإآٱ]/g, 'ا').replace(/[ۀۃ]/g, 'ه'); };
    var lines = String(txt || '').split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    var nlines = lines.map(normA);
    var numsOf = function (line, from) {
      var rest = line.slice(from == null ? 0 : from);
      var m = rest.match(/\d[\d.,]*/g);
      if (!m) return [];
      return m.map(function (x) { return parseFloat(String(x).replace(/,/g, '')); }).filter(function (v) { return isFinite(v) && v > 0; });
    };
    var pick = function (re) {
      for (var i = 0; i < nlines.length; i++) {
        var l = lines[i], ln = nlines[i];
        var mm = ln.match(re);
        if (!mm) continue;
        var after = numsOf(l, mm.index + mm[0].length);
        if (after.length) return { v: after[0], line: l };
        var all = numsOf(l, 0);
        if (all.length) return { v: Math.max.apply(null, all), line: l };
      }
      return null;
    };
    var put = function (key, re, label) {
      var r = pick(re);
      if (r && isFinite(r.v)) { out.vals[key] = Math.round(r.v * 100) / 100; return r; }
      out.unsure.push(label);
      return null;
    };
    put('total', /(الاجمالي|الإجمالي|اجمالي|إجمالي)/, 'الإجمالي');
    put('disc', /(الخصم|خصم)/, 'الخصم');
    put('net', /(الصافي|صافي)/, 'الصافي');
    put('paid', /(المدفوع|مدفوع)/, 'المدفوع');
    /* رصيد سابق: «له» بالسالب، «عليه» بالموجب — ولو مش واضح يتساب فاضي */
    var prevLine = null;
    for (var i2 = 0; i2 < lines.length; i2++) {
      if (/رصيد\s*(ال)?سابق/.test(nlines[i2])) { prevLine = lines[i2]; break; }
    }
    if (prevLine) {
      var mm2 = normA(prevLine).match(/رصيد\s*(ال)?سابق/);
      var afterN = numsOf(prevLine, (mm2.index || 0) + mm2[0].length);
      var val = afterN.length ? afterN[0] : (numsOf(prevLine, 0)[0] || NaN);
      if (isFinite(val)) {
        var pl = normA(prevLine);
        if (/(^|\s)له(\s|$|:|،)/.test(pl)) out.vals.prev = -Math.round(val * 100) / 100;
        else if (/عليه|علية/.test(pl)) out.vals.prev = Math.round(val * 100) / 100;
        else { out.vals.prevUnsigned = Math.round(val * 100) / 100; out.unsure.push('رصيد سابق (مش واضح «له» ولا «عليه»)'); }
      } else {
        out.unsure.push('رصيد سابق');
      }
    } else {
      out.unsure.push('رصيد سابق');
    }
    /* المتبقي: «رصيد عليه» أو «المتبقي» */
    var restLine = null;
    for (var i3 = 0; i3 < lines.length; i3++) {
      if (/رصيد\s*عليه|المتبقي|متبقي/.test(nlines[i3])) { restLine = lines[i3]; break; }
    }
    if (restLine) {
      var mm3 = normA(restLine).match(/رصيد\s*عليه|المتبقي|متبقي/);
      var afterR = numsOf(restLine, (mm3.index || 0) + mm3[0].length);
      var rv = afterR.length ? afterR[0] : (numsOf(restLine, 0)[0] || NaN);
      if (isFinite(rv)) out.vals.rest = Math.round(rv * 100) / 100;
      else out.unsure.push('المتبقي');
    } else {
      out.unsure.push('المتبقي');
    }
    return out;
  }
  /* الصورة الأصلية مش متاحة — سطر صغير هادي، من غير أي إزعاج */
  function bkOcrUnavailable() {
    try {
      var note = document.getElementById('bkOcrUnsure');
      if (note && !String(note.textContent || '').trim()) {
        note.style.display = 'block';
        note.textContent = 'الصورة الأصلية مش متاحة — اكتب الأرقام';
      }
    } catch (e) {}
  }
  /* فاتورة محفوظة (سطورها موجودة): نجيب الـPDF الأصلي من المستودع ونقرا منه بلوك الإجماليات */
  function bkOcrTotalsFromRepo(pdfName) {
    var nm = String(pdfName || '').trim();
    if (!nm || !/\.pdf$/i.test(nm)) return;
    if (NV.ocrForName === nm) return;      /* نفس الفاتورة — مش بنعيد القراءة كل مرة */
    NV.ocrForName = nm;
    bkGhGetB64('invoices/' + nm).then(function (g) {
      if (!g || !g.ok || !g.b64) { bkOcrUnavailable(); return; }
      var bin;
      try { bin = atob(String(g.b64).replace(/\s/g, '')); } catch (eA) { bkOcrUnavailable(); return; }
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return ocrTotalsPdf(arr.buffer).then(function (tres) { try { bkApplyOcrTotals(tres); } catch (eB) {} },
                                            function () { bkOcrUnavailable(); });
    }, function () { bkOcrUnavailable(); });
  }
  /* نزّل الأرقام المقروءة في المربعات (لو فاضية) + تنبيه باللي مش واضح */
  function bkApplyOcrTotals(res) {
    if (!res) return;
    /* الكارت لسه ما اترسمش (الأسطر لسه ما وصلتش) — نحتفظ بالنتيجة وتنزل أول ما الكارت يظهر */
    if (!document.getElementById('bkTotTotal')) { NV.pendingOcrTotals = res; return; }
    var v = res.vals || {};
    var readKeys = [];
    var fmt = function (n) {
      var v = Math.round((Number(n) || 0) * 100) / 100;
      return (Math.abs(v - Math.round(v)) < 1e-9) ? String(Math.round(v)) : v.toFixed(2);
    };
    var set = function (id, val, label) {
      var e = document.getElementById(id);
      if (!e || !isFinite(val)) return;
      if (String(e.value || '').trim() !== '') return;   /* ممنوع نكتب فوق رقم المستخدم */
      e.value = fmt(val);
      try { e.dispatchEvent(new Event('input', { bubbles: true })); } catch (eI) {}
      readKeys.push(label);
    };
    set('bkTotTotal', v.total, 'الإجمالي');
    set('bkTotDisc', v.disc, 'خصم 2%');
    set('bkTotNet', v.net, 'الصافي');
    set('bkTotPaid', v.paid, 'المدفوع');
    set('bkTotPrev', v.prev, 'رصيد سابق');
    set('bkTotRest', v.rest, 'المتبقي');
    try { bkTotRecalc(); } catch (eR) {}
    var note = document.getElementById('bkOcrUnsure');
    if (note) {
      var parts = [];
      if (readKeys.length) parts.push('✍️ مقروء من صورة الفاتورة — راجع الأرقام دي: ' + readKeys.join(' · '));
      var un = (res.unsure || []).filter(function (x) { return x; });
      if (un.length) parts.push('⚠️ مش مقروء: ' + un.join(' · ') + ' — اكتبها بنفسك');
      if (parts.length) { note.style.display = 'block'; note.textContent = parts.join(' | '); }
      else { note.style.display = 'none'; note.textContent = ''; }
    }
  }

  /* ================= زر الكاميرا: صور صفحات الفاتورة ================= */
  function ocrImages(files) {
    var out = [];
    var chain = Promise.resolve();
    Array.prototype.forEach.call(files, function (f) {
      chain = chain.then(function () {
        return new Promise(function (res) {
          var img = new Image();
          img.onload = function () {
            var scale = Math.min(1, 1900 / img.width);
            var cv = document.createElement('canvas');
            cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
            var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
            c.drawImage(img, 0, 0, cv.width, cv.height);
            var g = grayCanvas(cv);
            var bs = rowBands(g);
            if (bs.length < 4) {
              var r = document.createElement('canvas'); r.width = cv.height; r.height = cv.width;
              var rc = r.getContext('2d'); rc.translate(r.width / 2, r.height / 2); rc.rotate(Math.PI / 2);
              rc.drawImage(cv, -cv.width / 2, -cv.height / 2);
              var g2 = grayCanvas(r);
              if (rowBands(g2).length >= bs.length) { cv = r; }
            }
            readPage(cv).then(function (rows) { out = out.concat(rows); res(); }, function () { res(); });
          };
          img.onerror = function () { res(); };
          img.src = URL.createObjectURL(f);
        });
      });
    });
    return chain.then(function () { return out; });
  }
  function pickPhotos(card) {
    window.__bkCamCard = !!card;
    var i = document.getElementById('bkCamInput');
    if (!i) {
      i = document.createElement('input');
      i.type = 'file'; i.id = 'bkCamInput'; i.accept = 'image/*';
      i.setAttribute('capture', 'environment'); i.multiple = true;
      i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
      document.body.appendChild(i);
    }
    i.onchange = function () {
      var fs = Array.prototype.slice.call(i.files || []);
      i.value = '';
      if (fs.length) photoPreview(fs, !!window.__bkCamCard);
    };
    i.click();
  }

  /* ===== سكانر الكاميرا: كشف الحواف + تصحيح المنظور + خيارات الصورة ===== */
  var BK_SCAN_DEF = { mode: 'gray', sharpen: 55, bright: 0, contrast: 0, rot: 0, pair: false };
  function bkRotateCv(cv, deg) {
    deg = ((deg % 360) + 360) % 360;
    if (!deg) return cv;
    var out = document.createElement('canvas');
    var w = cv.width, h = cv.height;
    if (deg === 180) { out.width = w; out.height = h; }
    else { out.width = h; out.height = w; }
    var c = out.getContext('2d');
    c.translate(out.width / 2, out.height / 2);
    c.rotate(deg * Math.PI / 180);
    c.drawImage(cv, -w / 2, -h / 2);
    return out;
  }
  function bkGrayOf(cv) {
    var d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    var n = cv.width * cv.height, g = new Uint8ClampedArray(n);
    for (var i = 0, j = 0; i < n; i++, j += 4) g[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0;
    return g;
  }
  function bkOtsu(g) {
    var hist = new Array(256), i;
    for (i = 0; i < 256; i++) hist[i] = 0;
    for (i = 0; i < g.length; i++) hist[g[i]]++;
    var total = g.length, sum = 0;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    var sumB = 0, wB = 0, best = 0, thr = 128;
    for (i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue;
      var wF = total - wB; if (!wF) break;
      sumB += i * hist[i];
      var mB = sumB / wB, mF = (sum - sumB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; thr = i; }
    }
    return thr;
  }
  /* أركان الورقة: أفتح منطقة كبيرة في الصورة (محور رئيسي + مستطيل محيط) */
  function bkFindQuad(base) {
    var mw = 420, s = Math.min(1, mw / Math.max(base.width, base.height));
    var w = Math.max(1, Math.round(base.width * s)), h = Math.max(1, Math.round(base.height * s));
    var sm = document.createElement('canvas'); sm.width = w; sm.height = h;
    sm.getContext('2d').drawImage(base, 0, 0, w, h);
    var g = bkGrayOf(sm), t = Math.max(50, Math.round(bkOtsu(g) * 0.95));
    var pts = [], x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[y * w + x] >= t) pts.push(x, y);
    var n = pts.length / 2;
    if (n < w * h * 0.12) return null;
    var mx = 0, my = 0;
    for (i = 0; i < n; i++) { mx += pts[i * 2]; my += pts[i * 2 + 1]; }
    mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0, dx, dy;
    for (i = 0; i < n; i++) { dx = pts[i * 2] - mx; dy = pts[i * 2 + 1] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    sxx /= n; syy /= n; sxy /= n;
    var th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    var ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
    var minU = 1e9, maxU = -1e9, minV = 1e9, maxV = -1e9, pu, pv;
    for (i = 0; i < n; i++) {
      dx = pts[i * 2] - mx; dy = pts[i * 2 + 1] - my;
      pu = dx * ux + dy * uy; pv = dx * vx + dy * vy;
      if (pu < minU) minU = pu; if (pu > maxU) maxU = pu;
      if (pv < minV) minV = pv; if (pv > maxV) maxV = pv;
    }
    /* الأركان: أعلى 0.4% في كل اتجاه على المحورين (متوسطهم) — مقاوم للشواذ */
    var sc4 = [[], [], [], []], i2;
    for (i = 0; i < n; i++) {
      dx = pts[i * 2] - mx; dy = pts[i * 2 + 1] - my;
      pu = dx * ux + dy * uy; pv = dx * vx + dy * vy;
      sc4[0].push(pu + pv); sc4[1].push(pu - pv); sc4[2].push(-pu - pv); sc4[3].push(-pu + pv);
    }
    function qv(a, p) { var b = a.slice().sort(function (m2, n2) { return m2 - n2; }); return b[Math.min(b.length - 1, Math.max(0, Math.floor(p * (b.length - 1))))]; }
    var corners = [];
    for (i2 = 0; i2 < 4; i2++) {
      var arr = sc4[i2], qhi = qv(arr, 0.996), qlo = qv(arr, 0), tol = (qhi - qlo) * 0.02 + 1.5;
      var sx = 0, sy = 0, cnt = 0;
      for (i = 0; i < n; i++) {
        var v = (i2 === 0) ? (sc4[0][i]) : (i2 === 1 ? sc4[1][i] : (i2 === 2 ? sc4[2][i] : sc4[3][i]));
        if (v >= qhi - tol) { sx += pts[i * 2]; sy += pts[i * 2 + 1]; cnt++; }
      }
      corners.push(cnt ? { x: sx / cnt, y: sy / cnt } : { x: mx, y: my });
    }
    var k2 = 1 / s;
    function up(p) { return { x: p.x * k2, y: p.y * k2 }; }
    var c4 = [up(corners[0]), up(corners[1]), up(corners[2]), up(corners[3])];
    var cx0 = 0, cy0 = 0;
    for (i = 0; i < 4; i++) { cx0 += c4[i].x / 4; cy0 += c4[i].y / 4; }
    c4.sort(function (a, b) { return Math.atan2(a.y - cy0, a.x - cx0) - Math.atan2(b.y - cy0, b.x - cx0); });
    var bi = 0, bs2 = 1e18;
    for (i = 0; i < 4; i++) { var sc2 = c4[i].x + c4[i].y; if (sc2 < bs2) { bs2 = sc2; bi = i; } }
    var q = [c4[bi], c4[(bi + 1) % 4], c4[(bi + 2) % 4], c4[(bi + 3) % 4]];
    var ins = -0.045;
    for (i = 0; i < 4; i++) { q[i].x += (cx0 - q[i].x) * ins; q[i].y += (cy0 - q[i].y) * ins; }
    var dd = function (a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); };
    if (dd(q[0], q[1]) < 40 || dd(q[0], q[3]) < 40 || dd(q[2], q[1]) < 40 || dd(q[2], q[3]) < 40) return null;
    var area = Math.abs((q[1].x - q[0].x) * (q[3].y - q[0].y) - (q[3].x - q[0].x) * (q[1].y - q[0].y));
    if (area < base.width * base.height * 0.15) return null;
    return q;
  }
  function bkSolve8(A, b) {
    var n = 8, i, r, c, k;
    for (c = 0; c < n; c++) {
      var piv = c;
      for (r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      if (Math.abs(A[piv][c]) < 1e-9) return null;
      var t1 = A[c]; A[c] = A[piv]; A[piv] = t1;
      var t2 = b[c]; b[c] = b[piv]; b[piv] = t2;
      for (r = 0; r < n; r++) {
        if (r === c) continue;
        var f = A[r][c] / A[c][c];
        if (!f) continue;
        for (k = c; k < n; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    var out = [];
    for (i = 0; i < n; i++) out.push(b[i] / A[i][i]);
    return out;
  }
  function bkHomography(src, dst) {
    var A = [], b = [], i;
    for (i = 0; i < 4; i++) {
      var x = src[i].x, y = src[i].y, X = dst[i].x, Y = dst[i].y;
      A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); b.push(X);
      A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); b.push(Y);
    }
    return bkSolve8(A, b);
  }
  function bkWarp(srcCv, quad) {
    var dd = function (a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); };
    var W = Math.round(Math.max(dd(quad[0], quad[1]), dd(quad[3], quad[2])));
    var H = Math.round(Math.max(dd(quad[0], quad[3]), dd(quad[1], quad[2])));
    if (W < 50 || H < 50) return null;
    var MH = 2400;
    if (H > MH) { W = Math.round(W * MH / H); H = MH; }
    var dst = [{ x: 0, y: 0 }, { x: W - 1, y: 0 }, { x: W - 1, y: H - 1 }, { x: 0, y: H - 1 }];
    var h = bkHomography(dst, quad);
    if (!h) return null;
    var sw = srcCv.width, sh = srcCv.height;
    var sd = srcCv.getContext('2d').getImageData(0, 0, sw, sh).data;
    var out = document.createElement('canvas'); out.width = W; out.height = H;
    var octx = out.getContext('2d'), od = octx.createImageData(W, H), odata = od.data;
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        var den = h[6] * x + h[7] * y + 1;
        if (!den) den = 1e-6;
        var sx = (h[0] * x + h[1] * y + h[2]) / den;
        var sy = (h[3] * x + h[4] * y + h[5]) / den;
        var o = (y * W + x) * 4;
        if (sx < 0 || sy < 0 || sx >= sw - 1 || sy >= sh - 1) { odata[o] = odata[o + 1] = odata[o + 2] = 255; odata[o + 3] = 255; continue; }
        var x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
        var i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
        for (var k = 0; k < 3; k++) {
          odata[o + k] = sd[i00 + k] * (1 - fx) * (1 - fy) + sd[i10 + k] * fx * (1 - fy) + sd[i01 + k] * (1 - fx) * fy + sd[i11 + k] * fx * fy;
        }
        odata[o + 3] = 255;
      }
    }
    octx.putImageData(od, 0, 0);
    return out;
  }
  /* قصّ الورقة بعد التصحيح: نشيل أي خلفية فاضلة من الحواف */
  function bkTrimPage(cv) {
    var w = cv.width, h = cv.height, g = bkGrayOf(cv), t = Math.max(50, Math.round(bkOtsu(g) * 0.95));
    var rowCnt = new Int32Array(h), colCnt = new Int32Array(w), x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (g[y * w + x] >= t) { rowCnt[y]++; colCnt[x]++; }
    var top = 0, bot = h - 1, left = 0, right = w - 1;
    while (top < h - 1 && rowCnt[top] < w * 0.35) top++;
    while (bot > top && rowCnt[bot] < w * 0.35) bot--;
    while (left < w - 1 && colCnt[left] < h * 0.35) left++;
    while (right > left && colCnt[right] < h * 0.35) right--;
    if (bot - top < h * 0.5 || right - left < w * 0.5) return cv;
    var mh = Math.round(h * 0.01), mw = Math.round(w * 0.01);
    top = Math.max(0, top - mh); bot = Math.min(h - 1, bot + mh);
    left = Math.max(0, left - mw); right = Math.min(w - 1, right + mw);
    if (top === 0 && left === 0 && bot === h - 1 && right === w - 1) return cv;
    var out = document.createElement('canvas');
    out.width = right - left + 1; out.height = bot - top + 1;
    out.getContext('2d').drawImage(cv, -left, -top);
    return out;
  }
  /* توضيح الصورة: إزالة ظل الإضاءة + تبييض الورق + سطوع/تباين + حدّة + (ملوّن/رمادي/أبيض وأسود) */
  function bkProcess(cv, o) {
    o = o || {};
    var mode = o.mode || 'gray';
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, x, y, j;
    var g = new Float32Array(n);
    for (i = 0; i < n; i++) { j = i * 4; g[i] = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114; }
    var rad = Math.max(10, Math.round(Math.max(w, h) / 22));
    var integ = new Float64Array((w + 1) * (h + 1));
    for (y = 0; y < h; y++) {
      var rs = 0;
      for (x = 0; x < w; x++) { rs += g[y * w + x]; integ[(y + 1) * (w + 1) + (x + 1)] = integ[y * (w + 1) + (x + 1)] + rs; }
    }
    var bgA = new Float32Array(n);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - rad), y1 = Math.min(h - 1, y + rad);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - rad), x1 = Math.min(w - 1, x + rad);
        var a = (y1 + 1) * (w + 1) + (x1 + 1), b = y0 * (w + 1) + (x1 + 1), c = (y1 + 1) * (w + 1) + x0, e = y0 * (w + 1) + x0;
        bgA[y * w + x] = (integ[a] - integ[b] - integ[c] + integ[e]) / ((x1 - x0 + 1) * (y1 - y0 + 1));
      }
    }
    var TARGET = 232;
    var flatG = new Float32Array(n), fr = new Float32Array(n), fg = new Float32Array(n), fb = new Float32Array(n);
    for (i = 0; i < n; i++) {
      var bgv = bgA[i] > 3 ? bgA[i] : 1, k = TARGET / bgv;
      j = i * 4;
      fr[i] = d[j] * k; fg[i] = d[j + 1] * k; fb[i] = d[j + 2] * k;
      flatG[i] = g[i] * k;
    }
    var hist = new Float64Array(256), kk;
    for (i = 0; i < n; i++) { kk = flatG[i]; if (kk < 0) kk = 0; if (kk > 255) kk = 255; hist[kk | 0]++; }
    var lo = 0, hi = 255, acc = 0;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= n * 0.02) { lo = i; break; } }
    acc = 0;
    for (i = 255; i >= 0; i--) { acc += hist[i]; if (acc >= n * 0.004) { hi = i; break; } }
    if (hi - lo < 30) { lo = 0; hi = 255; }
    var gain = 255 / (hi - lo);
    var bright = (o.bright || 0) * 1.6;
    var cont = 1 + (o.contrast || 0) / 100;
    var sharpen = (o.sharpen == null ? 55 : o.sharpen) / 100;
    function adj(v) {
      var t = (v - lo) * gain;
      t = (t - 128) * cont + 128 + bright;
      return t < 0 ? 0 : (t > 255 ? 255 : t);
    }
    if (mode === 'color') {
      for (i = 0; i < n; i++) {
        j = i * 4;
        var kr = 232 / (bgA[i] > 3 ? bgA[i] : 1);
        d[j] = adj(d[j] * kr); d[j + 1] = adj(d[j + 1] * kr); d[j + 2] = adj(d[j + 2] * kr);
      }
    } else {
      var mid = new Uint8ClampedArray(n);
      for (i = 0; i < n; i++) mid[i] = adj(flatG[i]);
      if (sharpen > 0.02) {
        var amt = sharpen * 1.1, tmp = new Uint8ClampedArray(n);
        for (y = 0; y < h; y++) {
          for (x = 0; x < w; x++) {
            var id = y * w + x, s = 0, cnt = 0;
            for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
              var xx = x + dx, yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
              s += mid[yy * w + xx]; cnt++;
            }
            var sv = mid[id] + amt * (mid[id] - s / cnt);
            tmp[id] = sv < 0 ? 0 : (sv > 255 ? 255 : sv);
          }
        }
        mid = tmp;
      }
      if (mode === 'bw') {
        /* أبيض وأسود: الحد عند نسبة من أبيض الورق (الوسيط) عشان الحبر الفاتح مايضيعش */
        var hb = new Float64Array(256), i2;
        for (i = 0; i < n; i++) hb[mid[i]]++;
        var acc2 = 0, med = 235;
        for (i2 = 0; i2 < 256; i2++) { acc2 += hb[i2]; if (acc2 >= n * 0.5) { med = i2; break; } }
        var tv = Math.max(120, Math.min(225, med * 0.87 - (o.bright || 0) * 1.2));
        for (i = 0; i < n; i++) mid[i] = (mid[i] < tv) ? 0 : 255;
      }
      for (i = 0; i < n; i++) { j = i * 4; d[j] = d[j + 1] = d[j + 2] = mid[i]; d[j + 3] = 255; }
    }
    ctx.putImageData(img, 0, 0);
    bkWhitenPaper(cv);
    return cv;
  }
  /* ممنوع أي سواد على الحواف: أي منطقة غامقة متصلة بحرف الصورة تتحول أبيض (بحد أقصى 2% من العرض) */
  function bkCleanEdges(cv, bandFrac, thrLum) {
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, j;
    var lum = new Uint8Array(n);
    for (i = 0; i < n; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var band = Math.max(3, Math.round(Math.min(w, h) * (bandFrac || 0.02)));
    var TL = thrLum || 120;
    var vis = new Uint8Array(n), stack = [], x, y, k;
    function push(i2) {
      if (vis[i2] || lum[i2] >= TL) return;
      x = i2 % w; y = (i2 - x) / w;
      if (x >= band && x < w - band && y >= band && y < h - band) return;
      vis[i2] = 1; stack.push(i2);
    }
    for (x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (stack.length) {
      k = stack.pop();
      if (k % w > 0) push(k - 1);
      if (k % w < w - 1) push(k + 1);
      if (k >= w) push(k - w);
      if (k < n - w) push(k + w);
    }
    var cnt = 0;
    for (i = 0; i < n; i++) if (vis[i]) { j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; cnt++; }
    if (cnt) ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* تبييض الورق: أي خلفية رمادية/ظل تتحول أبيض 100% من غير ما يمسح النص أو الخطوط الفاتحة */
  function bkWhitenPaper(cv) {
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, j;
    var lum = new Float32Array(n), hist = new Float64Array(256), L;
    for (i = 0; i < n; i++) { j = i * 4; L = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114; lum[i] = L; hist[Math.round(L)]++; }
    var acc = 0, P = 235;
    for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= n * 0.85) { P = i; break; } }
    if (P < 120) P = 235;
    var t0 = P * 0.80, t1 = P * 0.93;
    for (i = 0; i < n; i++) {
      L = lum[i];
      if (L <= t0) continue;
      var m = L >= t1 ? 1 : (L - t0) / (t1 - t0);
      m = m * m * (3 - 2 * m);
      j = i * 4;
      d[j] += (255 - d[j]) * m;
      d[j + 1] += (255 - d[j + 1]) * m;
      d[j + 2] += (255 - d[j + 2]) * m;
    }
    /* تمريرة تانية: أي مساحة فاضية بعيدة عن الحبر تتحول أبيض صريح */
    var ink = new Uint8Array(n), tInk = P * 0.75;
    for (i = 0; i < n; i++) ink[i] = lum[i] < tInk ? 1 : 0;
    var near = new Uint8Array(n), rad2 = 5;
    for (var yy = 0; yy < h; yy++) {
      for (var xx = 0; xx < w; xx++) {
        if (!ink[yy * w + xx]) continue;
        for (var dy = -rad2; dy <= rad2; dy++) {
          var y2 = yy + dy; if (y2 < 0 || y2 >= h) continue;
          for (var dx = -rad2; dx <= rad2; dx++) {
            var x2 = xx + dx; if (x2 < 0 || x2 >= w) continue;
            near[y2 * w + x2] = 1;
          }
        }
      }
    }
    for (i = 0; i < n; i++) {
      if (near[i]) continue;
      j = i * 4;
      var Lw = d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114;
      if (Lw >= 210) { d[j] = 255; d[j + 1] = 255; d[j + 2] = 255; }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* كشف الورقة كأكبر بقعة فاتحة (الورق أبيض على خلفية غامقة) */
  function bkFindQuadBright(base) {
    var sc = Math.min(1, 400 / Math.max(base.width, base.height));
    var w = Math.max(1, Math.round(base.width * sc)), h = Math.max(1, Math.round(base.height * sc));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var cx = cv.getContext('2d'); cx.drawImage(base, 0, 0, w, h);
    var d = cx.getImageData(0, 0, w, h).data, n = w * h, i, x, y, j;
    var lum = new Uint8Array(n);
    for (i = 0; i < n; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var T = bkOtsu(lum);
    if (T < 70) T = 70;
    var mask = new Uint8Array(n);
    for (i = 0; i < n; i++) mask[i] = lum[i] > T ? 1 : 0;
    var seen = new Uint8Array(n), best = null, bestN = 0;
    var stack = new Int32Array(n);
    for (i = 0; i < n; i++) {
      if (!mask[i] || seen[i]) continue;
      var sp = 0; stack[sp++] = i; seen[i] = 1;
      var pts = [], minx = w, maxx = 0, miny = h, maxy = 0;
      while (sp) {
        var k = stack[--sp]; pts.push(k);
        x = k % w; y = (k - x) / w;
        if (x < minx) minx = x; if (x > maxx) maxx = x;
        if (y < miny) miny = y; if (y > maxy) maxy = y;
        if (x > 0 && mask[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; stack[sp++] = k - 1; }
        if (x < w - 1 && mask[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; stack[sp++] = k + 1; }
        if (y > 0 && mask[k - w] && !seen[k - w]) { seen[k - w] = 1; stack[sp++] = k - w; }
        if (y < h - 1 && mask[k + w] && !seen[k + w]) { seen[k + w] = 1; stack[sp++] = k + w; }
      }
      if (pts.length > bestN) { bestN = pts.length; best = { pts: pts, box: [minx, miny, maxx, maxy] }; }
    }
    if (!best) return null;
    var area = bestN / n;
    if (area < 0.12) return null;
    if (best.box[0] <= 1 && best.box[1] <= 1 && best.box[2] >= w - 2 && best.box[3] >= h - 2) return null;
    var tl = null, tr = null, br = null, bl = null, s1 = 1e9, s2 = -1e9, s3 = -1e9, s4 = 1e9;
    for (var q = 0; q < best.pts.length; q++) {
      var kk = best.pts[q], xx = kk % w, yy = (kk - xx) / w;
      var a1 = xx + yy, a2 = xx - yy, a3 = -xx + yy, a4 = -xx - yy;
      if (a1 < s1) { s1 = a1; tl = [xx, yy]; }
      if (a2 > s2) { s2 = a2; tr = [xx, yy]; }
      if (a3 > s3) { s3 = a3; bl = [xx, yy]; }
      if (a4 > s4) { s4 = a4; br = [xx, yy]; }
    }
    if (!tl || !tr || !br || !bl) return null;
    var k2 = 1 / sc;
    return [{ x: tl[0] * k2, y: tl[1] * k2 }, { x: tr[0] * k2, y: tr[1] * k2 }, { x: br[0] * k2, y: br[1] * k2 }, { x: bl[0] * k2, y: bl[1] * k2 }];
  }
  /* تحميل الصورة على كانفس موحّد (نفس مقاس المحرر) */
  function bkLoadBase(file) {
    return new Promise(function (res) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var W0 = im.naturalWidth || im.width, H0 = im.naturalHeight || im.height;
        var sc = Math.min(1, 1700 / Math.max(W0, H0));
        var cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(W0 * sc)); cv.height = Math.max(1, Math.round(H0 * sc));
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        res(cv);
      };
      im.onerror = function () { URL.revokeObjectURL(url); res(null); };
      im.src = url;
    });
  }
  /* ثقة كشف الحواف: 0..1 */
  function bkQuadConfidence(base, q) {
    if (!q) return 0;
    var area = Math.abs((q[1].x - q[0].x) * (q[3].y - q[0].y) - (q[3].x - q[0].x) * (q[1].y - q[0].y));
    var ratio = area / (base.width * base.height);
    var s = 1;
    if (ratio < 0.35) s -= (0.35 - ratio) * 2;
    if (ratio > 0.97) s -= (ratio - 0.97) * 6;
    var dd = function (a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); };
    var w1 = dd(q[0], q[1]), w2 = dd(q[3], q[2]), h1 = dd(q[0], q[3]), h2 = dd(q[1], q[2]);
    var skewW = Math.abs(w1 - w2) / Math.max(w1, w2), skewH = Math.abs(h1 - h2) / Math.max(h1, h2);
    if (skewW > 0.35) s -= 0.3;
    if (skewH > 0.35) s -= 0.3;
    for (var i = 0; i < 4; i++) {
      if (q[i].x < 2 || q[i].y < 2 || q[i].x > base.width - 3 || q[i].y > base.height - 3) s -= 0.15;
    }
    return Math.max(0, Math.min(1, s));
  }
  /* تصحيح ميل النص (زاوية صغيرة) بقياس أعلى تباين في مسقط الصفوف */
  function bkDeskew(cv, maxDeg) {
    maxDeg = maxDeg || 7;
    var w = cv.width, h = cv.height;
    var sc = Math.min(1, 480 / Math.max(w, h));
    var sw = Math.max(1, Math.round(w * sc)), sh = Math.max(1, Math.round(h * sc));
    var sm = document.createElement('canvas'); sm.width = sw; sm.height = sh;
    var scx = sm.getContext('2d');
    function score(deg) {
      scx.save();
      scx.setTransform(1, 0, 0, 1, 0, 0);
      scx.fillStyle = '#fff'; scx.fillRect(0, 0, sw, sh);
      scx.translate(sw / 2, sh / 2); scx.rotate(deg * Math.PI / 180); scx.translate(-sw / 2, -sh / 2);
      scx.drawImage(cv, 0, 0, sw, sh);
      scx.restore();
      var d = scx.getImageData(0, 0, sw, sh).data;
      var rows = new Float64Array(sh), i, y;
      for (y = 0; y < sh; y++) {
        var s2 = 0;
        for (i = 0; i < sw; i++) { var j = (y * sw + i) * 4; s2 += (255 - (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114)); }
        rows[y] = s2;
      }
      var mean = 0, k;
      for (k = 0; k < sh; k++) mean += rows[k] / sh;
      var v = 0;
      for (k = 1; k < sh - 1; k++) { var d2 = rows[k] - (rows[k - 1] + rows[k + 1]) / 2; v += d2 * d2; }
      return v;
    }
    var v0 = score(0), best = 0, bestV = v0, deg;
    for (deg = -maxDeg; deg <= maxDeg + 0.001; deg += 1) { var v2 = score(deg); if (v2 > bestV) { bestV = v2; best = deg; } }
    for (deg = best - 0.8; deg <= best + 0.8 + 0.001; deg += 0.4) { var v3 = score(deg); if (v3 > bestV) { bestV = v3; best = deg; } }
    /* نلف بس لو الفرق واضح والزاوية صغيرة */
    if (Math.abs(best) < 1.2 || Math.abs(best) > 5 || bestV < v0 * 1.08) return cv;
    var rad = Math.abs(best) * Math.PI / 180;
    var nw = Math.round(w * Math.cos(rad) + h * Math.sin(rad)), nh = Math.round(w * Math.sin(rad) + h * Math.cos(rad));
    var out = document.createElement('canvas');
    out.width = nw; out.height = nh;
    var c = out.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, nw, nh);
    c.translate(nw / 2, nh / 2); c.rotate(best * Math.PI / 180); c.translate(-w / 2, -h / 2);
    c.drawImage(cv, 0, 0);
    out._angle = best;
    return out;
  }
  /* إعادة تحويل الأبيض والأسود بعد التبييض: مافيش نقط سودا معزولة */
  function bkRebinarize(cv) {
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, j, x, y;
    var lum = new Uint8Array(n);
    for (i = 0; i < n; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var T = Math.max(110, Math.min(210, bkOtsu(lum)));
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (lum[i] >= T) { j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; continue; }
        var mn = 255, mx = 0, xx, yy, v;
        for (yy = y > 0 ? y - 1 : 0; yy <= (y < h - 1 ? y + 1 : y); yy++) {
          for (xx = x > 0 ? x - 1 : 0; xx <= (x < w - 1 ? x + 1 : x); xx++) {
            v = lum[yy * w + xx]; if (v < mn) mn = v; if (v > mx) mx = v;
          }
        }
        j = i * 4;
        if (mx - mn >= 55) { d[j] = d[j + 1] = d[j + 2] = 0; }
        else { d[j] = d[j + 1] = d[j + 2] = 255; }
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* شيل أي بقعة غامقة ملموسة على الحدود (مش ورق) */
  function bkDropBorderBlobs(cv, minAreaFrac) {
    minAreaFrac = minAreaFrac || 0.0015;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, j, x, y;
    var lum = new Uint8Array(n);
    for (i = 0; i < n; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var seen = new Uint8Array(n), stack = new Int32Array(n), minA = Math.max(30, Math.round(n * minAreaFrac));
    var removed = 0;
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (seen[i] || lum[i] >= 140) continue;
        var sp = 0; stack[sp++] = i; seen[i] = 1;
        var comp = [], touch = false;
        while (sp) {
          var k = stack[--sp]; comp.push(k);
          var kx = k % w, ky = (k - kx) / w;
          if (kx <= 1 || ky <= 1 || kx >= w - 2 || ky >= h - 2) touch = true;
          if (kx > 0 && !seen[k - 1] && lum[k - 1] < 140) { seen[k - 1] = 1; stack[sp++] = k - 1; }
          if (kx < w - 1 && !seen[k + 1] && lum[k + 1] < 140) { seen[k + 1] = 1; stack[sp++] = k + 1; }
          if (ky > 0 && !seen[k - w] && lum[k - w] < 140) { seen[k - w] = 1; stack[sp++] = k - w; }
          if (ky < h - 1 && !seen[k + w] && lum[k + w] < 140) { seen[k + w] = 1; stack[sp++] = k + w; }
        }
        if (touch && comp.length >= minA) {
          for (var q = 0; q < comp.length; q++) { var jj = comp[q] * 4; d[jj] = d[jj + 1] = d[jj + 2] = 255; }
          removed++;
        }
      }
    }
    if (removed) ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* إطار أبيض صريح حوالين الصفحة: صفر سواد على الحواف */
  function bkWhiteFrame(cv, frac) {
    frac = frac || 0.008;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, x, y, j;
    var bx = Math.max(1, Math.round(w * frac)), by = Math.max(1, Math.round(h * frac));
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        if (x >= bx && x < w - bx && y >= by && y < h - by) continue;
        j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* تبييض أي شريط غامق داخل الإطار (مش ورق): صف/عمود معظمه غامق */
  function bkKillBands(cv, bandFrac, darkFrac) {
    bandFrac = bandFrac || 0.18; darkFrac = darkFrac || 0.45;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, x, y, i, j;
    var lum = new Uint8Array(w * h);
    for (i = 0; i < w * h; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var rowDark = new Int32Array(h), colDark = new Int32Array(w);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (lum[y * w + x] < 150) { rowDark[y]++; colDark[x]++; }
    var tb = Math.round(h * bandFrac), lb = Math.round(w * bandFrac), changed = 0;
    for (y = 0; y < h; y++) {
      if (y > tb && y < h - tb) continue;
      if (rowDark[y] >= w * darkFrac) { for (x = 0; x < w; x++) { j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = 255; } changed++; }
    }
    for (x = 0; x < w; x++) {
      if (x > lb && x < w - lb) continue;
      if (colDark[x] >= h * darkFrac) { for (y = 0; y < h; y++) { j = (y * w + x) * 4; d[j] = d[j + 1] = d[j + 2] = 255; } changed++; }
    }
    if (changed) ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* قص على الورق الأبيض بعد المعالجة: أي شريط غامق بره الورق يتشال */
  function bkTrimWhite(cv, minFrac) {
    minFrac = minFrac || 0.5;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var d = ctx.getImageData(0, 0, w, h).data, x, y, i, j;
    var rowCnt = new Int32Array(h), colCnt = new Int32Array(w);
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x; j = i * 4;
        if ((d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) >= 200) { rowCnt[y]++; colCnt[x]++; }
      }
    }
    var top = 0, bot = h - 1, left = 0, right = w - 1;
    while (top < h - 1 && rowCnt[top] < w * minFrac) top++;
    while (bot > top && rowCnt[bot] < w * minFrac) bot--;
    while (left < w - 1 && colCnt[left] < h * minFrac) left++;
    while (right > left && colCnt[right] < h * minFrac) right--;
    if (bot - top < h * 0.45 || right - left < w * 0.45) return cv;
    if (top === 0 && left === 0 && bot === h - 1 && right === w - 1) return cv;
    var out = document.createElement('canvas');
    out.width = right - left + 1; out.height = bot - top + 1;
    out.getContext('2d').drawImage(cv, -left, -top);
    return out;
  }
  /* قص نهائي على حدود الحبر: يشيل أي شرايط رمادية أو حواف المكتب */
  function bkTrimInk(cv, padFrac) {
    padFrac = padFrac == null ? 0.035 : padFrac;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var d = ctx.getImageData(0, 0, w, h).data, x, y, i, j;
    var rowInk = new Int32Array(h), colInk = new Int32Array(w), any = 0;
    var needR = Math.max(6, Math.round(w * 0.06)), needC = Math.max(6, Math.round(h * 0.06));
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x; j = i * 4;
        if ((d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) < 110) { rowInk[y]++; colInk[x]++; any++; }
      }
    }
    if (any < w * h * 0.001) return cv;
    var top = 0, bot = h - 1, left = 0, right = w - 1;
    while (top < h - 1 && rowInk[top] < needR) top++;
    while (bot > top && rowInk[bot] < needR) bot--;
    while (left < w - 1 && colInk[left] < needC) left++;
    while (right > left && colInk[right] < needC) right--;
    if (typeof window !== 'undefined') window.__inkBox = [left, top, right, bot, w, h];
    if (bot - top < h * 0.4 || right - left < w * 0.4) return cv;
    var ph = Math.max(3, Math.round(h * padFrac)), pw = Math.max(3, Math.round(w * padFrac));
    var x0 = left - pw, y0 = top - ph, x1 = right + pw, y1 = bot + ph;
    var out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    var oc = out.getContext('2d');
    oc.fillStyle = '#fff'; oc.fillRect(0, 0, out.width, out.height);
    oc.drawImage(cv, -x0, -y0);
    return out;
  }
  /* تبييض الخلفية الرمادية: أي بكسلة ناعمة (تباين منخفض) وفاتحة تبقى أبيض صريح */
  function bkFlattenBg(cv, thr) {
    thr = thr || 45;
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = w * h, i, x, y, j;
    var lum = new Uint8Array(n);
    for (i = 0; i < n; i++) { j = i * 4; lum[i] = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) | 0; }
    var out = new Uint8Array(n);
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (lum[i] < 130) { out[i] = lum[i]; continue; }
        var mn = 255, mx = 0, xx, yy, v;
        for (yy = y > 0 ? y - 1 : 0; yy <= (y < h - 1 ? y + 1 : y); yy++) {
          for (xx = x > 0 ? x - 1 : 0; xx <= (x < w - 1 ? x + 1 : x); xx++) {
            v = lum[yy * w + xx]; if (v < mn) mn = v; if (v > mx) mx = v;
          }
        }
        out[i] = (mx - mn < thr) ? 255 : lum[i];
      }
    }
    for (i = 0; i < n; i++) { j = i * 4; if (out[i] === 255) { d[j] = d[j + 1] = d[j + 2] = 255; } }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
  /* صورة → صفحة ممسوحة */
  /* ===== كشف حواف عام (بطاقة/ورقة) بتحليل التدرّج — بيرجع null لو مش واثق ===== */
  function bkEdgeQuad(base) {
    try {
      var mw = 420, s = Math.min(1, mw / Math.max(base.width, base.height));
      var w = Math.max(1, Math.round(base.width * s)), h = Math.max(1, Math.round(base.height * s));
      if (w < 40 || h < 40) return null;
      var sm = document.createElement('canvas'); sm.width = w; sm.height = h;
      sm.getContext('2d').drawImage(base, 0, 0, w, h);
      var g = bkGrayOf(sm);
      var b = new Uint8ClampedArray(w * h); b.set(g);          /* الحواف لازم تاخد قيمها من g مش صفر */
      var x, y, i;
      for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
        i = y * w + x;
        b[i] = (g[i - w - 1] + g[i - w] + g[i - w + 1] + g[i - 1] + g[i] + g[i + 1] + g[i + w - 1] + g[i + w] + g[i + w + 1]) / 9 | 0;
      }
      var mag = new Float32Array(w * h), mx = 0, m;
      for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
        i = y * w + x;
        var gx = -b[i - w - 1] - 2 * b[i - 1] - b[i + w - 1] + b[i - w + 1] + 2 * b[i + 1] + b[i + w + 1];
        var gy = -b[i - w - 1] - 2 * b[i - w] - b[i - w + 1] + b[i + w - 1] + 2 * b[i + w] + b[i + w + 1];
        m = Math.abs(gx) + Math.abs(gy); mag[i] = m;
        if (m > mx) mx = m;
      }
      if (mx < 90) return null;                                 /* صورة ناعمة/مظلمة: مفيش حواف واضحة */
      var thr = Math.max(60, mx * 0.28), k, n = 0;
      var best = [{ v: 1e9, x: 0, y: 0 }, { v: -1e9, x: 0, y: 0 }, { v: -1e9, x: 0, y: 0 }, { v: 1e9, x: 0, y: 0 }];
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x; if (mag[i] < thr) continue; n++;
        var a1 = x + y, a2 = x - y;
        if (a1 < best[0].v) { best[0] = { v: a1, x: x, y: y }; }
        if (a2 > best[1].v) { best[1] = { v: a2, x: x, y: y }; }
        if (a1 > best[2].v) { best[2] = { v: a1, x: x, y: y }; }
        if (a2 < best[3].v) { best[3] = { v: a2, x: x, y: y }; }
      }
      if (n < (w * h) * 0.004) return null;
      var tl = best[0], tr = best[1], br = best[2], bl = best[3];
      var d = function (p, q) { return Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)); };
      var W1 = d(tl, tr), W2 = d(bl, br), H1 = d(tl, bl), H2 = d(tr, br);
      if (Math.min(W1, W2, H1, H2) < 40 * s) return null;
      if (Math.max(W1, W2) / Math.max(1, Math.min(W1, W2)) > 1.45) return null;
      if (Math.max(H1, H2) / Math.max(1, Math.min(H1, H2)) > 1.45) return null;
      var ratio = Math.max(W1, W2) / Math.max(1, Math.max(H1, H2));
      if (ratio < 0.4 || ratio > 2.6) return null;
      var area = Math.abs((tr.x - tl.x) * (bl.y - tl.y) - (bl.x - tl.x) * (tr.y - tl.y)) / 2
               + Math.abs((tr.x - br.x) * (bl.y - br.y) - (bl.x - br.x) * (tr.y - br.y)) / 2;
      var frac = area / (w * h);
      if (frac < 0.10 || frac > 0.96) return null;
      var mm = 0.008 * Math.min(w, h), cs = [tl, tr, br, bl];
      for (k = 0; k < 4; k++) {
        if (cs[k].x < mm || cs[k].y < mm || cs[k].x > w - 1 - mm || cs[k].y > h - 1 - mm) return null;
      }
      var inv = 1 / s;
      return cs.map(function (p) { return { x: p.x * inv, y: p.y * inv }; });
    } catch (e) { return null; }
  }
  function bkScanFile(file, o) {
    o = o || {};
    return bkLoadBase(file).then(function (loaded) {
      if (!loaded) return null;
      var base = loaded;
      if (o.rot) base = bkRotateCv(base, o.rot);
      var quad = null, conf = 0;
      if (o.quad && o.quad.length === 4) {
        quad = o.quad;
        if (o.rot) quad = quad.map(function (p) { return { x: p.x, y: p.y }; });
        conf = 1;
      } else {
        quad = bkEdgeQuad(base);
        if (quad) conf = 0.95;
        else {
          quad = bkFindQuadBright(base);
          if (quad) conf = 0.9;
          else { quad = bkFindQuad(base); conf = bkQuadConfidence(base, quad); }
        }
        if (conf < 0.45) quad = quad && conf >= 0.25 ? quad : null;
      }
      var out = (quad ? bkWarp(base, quad) : null) || base;
      out = bkTrimPage(out);
      if (o.deskew !== false) out = bkDeskew(out);
      bkProcess(out, o);
      bkCleanEdges(out, 0.02, 120);
      bkCleanEdges(out, 0.06, 90);
      bkFlattenBg(out);
      bkKillBands(out, 0.18, 0.45);
      bkCleanEdges(out, 0.06, 150);
      out = bkTrimWhite(out, 0.5);
      bkFlattenBg(out, 60);
      out = bkTrimInk(out);
      bkFlattenBg(out, 60);
      bkDropBorderBlobs(out, 0.0015);
      bkWhiteFrame(out, (o.mode || 'gray') === 'bw' ? 0.014 : 0.011);
      var b64 = out.toDataURL('image/jpeg', 0.9).split(',')[1] || '';
      return b64 ? { w: out.width, h: out.height, b64: b64, quad: !!quad, q: quad, conf: conf, angle: out._angle || 0 } : null;
    });
  }
  /* وش + ظهر في صفحة واحدة (الوش فوق والظهر تحت) */
  function bkPairPages(pages) {
    var chain = Promise.resolve(), out = [];
    for (var i = 0; i < pages.length; i += 2) {
      (function (a, b) {
        chain = chain.then(function () {
          if (!b) { out.push(a); return; }
          var W = Math.max(a.w, b.w), gap = Math.round(W * 0.012), H = a.h + b.h + gap;
          var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          var c = cv.getContext('2d');
          c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
          function load(pg, y) {
            return new Promise(function (r) {
              var im = new Image();
              im.onload = function () { c.drawImage(im, Math.round((W - pg.w) / 2), y); r(); };
              im.onerror = function () { r(); };
              im.src = 'data:image/jpeg;base64,' + pg.b64;
            });
          }
          return load(a, 0).then(function () { return load(b, a.h + gap); }).then(function () {
            out.push({ w: W, h: H, b64: cv.toDataURL('image/jpeg', 0.86).split(',')[1] || '' });
          });
        });
      })(pages[i], pages[i + 1]);
    }
    return chain.then(function () { return out; });
  }

  function bkB64Bytes(b64) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  /* صفحات [{w,h,b64}] → PDF واحد */
  function bkPagesToPdf(pages) {
    return new Promise(function (res, rej) {
      pages = (pages || []).filter(Boolean);
      if (!pages.length) { rej(new Error('مفيش صفحات')); return; }
      var chunks = [], len = 0, offs = [], i;
      function asc(s) { var u = new Uint8Array(s.length); for (var k = 0; k < s.length; k++) u[k] = s.charCodeAt(k) & 0xff; return u; }
      function put(x) { var u = typeof x === 'string' ? asc(x) : x; chunks.push(u); len += u.length; }
      var N = pages.length, kids = [];
      for (i = 0; i < N; i++) kids.push((3 + 3 * i) + ' 0 R');
      put('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');
      offs[1] = len; put('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
      offs[2] = len; put('2 0 obj\n<< /Type /Pages /Count ' + N + ' /Kids [' + kids.join(' ') + '] >>\nendobj\n');
      for (i = 0; i < N; i++) {
        var p = pages[i], po = 3 + 3 * i, co = po + 1, io = po + 2;
        var pw = p.pw || p.w, ph = p.ph || p.h;
        offs[po] = len;
        put(po + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 ' + io + ' 0 R >> >> /Contents ' + co + ' 0 R >>\nendobj\n');
        var cs = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /Im0 Do Q';
        offs[co] = len; put(co + ' 0 obj\n<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream\nendobj\n');
        var img = bkB64Bytes(p.b64);
        offs[io] = len;
        put(io + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.length + ' >>\nstream\n');
        put(img); put('\nendstream\nendobj\n');
      }
      var size = 3 * N + 3, xref = len;
      var x = 'xref\n0 ' + size + '\n0000000000 65535 f \n';
      for (i = 1; i < size; i++) x += ('0000000000' + (offs[i] || 0)).slice(-10) + ' 00000 n \n';
      x += 'trailer\n<< /Size ' + size + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
      put(x);
      var out = new Uint8Array(len), pos = 0;
      chunks.forEach(function (c) { out.set(c, pos); pos += c.length; });
      res(new Blob([out], { type: 'application/pdf' }));
    });
  }
  /* صور الكاميرا → صفحات ممسوحة (بخيارات الصورة) → PDF واحد */
  function bkImagesToPdf(files, o, say, quads) {
    var pages = [], i = 0;
    o = o || {};
    return new Promise(function (res, rej) {
      function step() {
        if (i >= files.length) {
          var fin = o.pair ? bkPairPages(pages) : Promise.resolve(pages);
          fin.then(function (ps) { bkPagesToPdf(ps).then(res, rej); }, rej);
          return;
        }
        if (say) say('⏳ بعدّل صورة ' + (i + 1) + ' من ' + files.length + '…');
        var oi = { mode: o.mode, sharpen: o.sharpen, bright: o.bright, contrast: o.contrast, rot: o.rot, pair: o.pair };
        if (quads && quads[i]) oi.quad = quads[i];
        bkScanFile(files[i], oi).then(function (p) {
          if (p) pages.push(p);
          i++;
          setTimeout(step, 20);
        }, function () { i++; setTimeout(step, 20); });
      }
      if (!files.length) { rej(new Error('مفيش صور')); return; }
      step();
    });
  }
  /* 📤 ابعتها لانستنكت: PDF واحد → invoices/ في المستودع → استنى السطور */
  function bkCamUpload(list, o, isCard, quads) {
    var st = document.getElementById('bkPhStatus');
    var dir = isCard ? 'cards/' : 'invoices/';
    var pre = isCard ? 'card-' : 'inv-';
    function say(h) { if (st) st.innerHTML = h; bkUpStatus(h); }
    say('⏳ بجهز الصفحات…');
    bkImagesToPdf(list, o, say, quads).then(function (blob) {
      say('⏳ برفع الـPDF (' + Math.round(blob.size / 1024) + ' ك.ب)…');
      return blob.arrayBuffer().then(function (buf) {
        var name = pre + bkuStamp() + '.pdf';
        return bkGhPut(dir + name, b64bytes(new Uint8Array(buf)), 'invoice photos ' + name).then(function (r) {
          if (!r.ok) { say('❌ مش اترفع: ' + esc(r.message || '') + '<br>راجع إعداد 📤 (مفتاح/مستودع).'); return; }
          if (isCard) { say('✅ اترفعت: <b>' + esc(name) + '</b><br>البطاقة في مجلد cards — هتقرأ عندي.'); toast('البطاقة اترفعت — هتقرأ عندي', 'ok', 9000); return; }
          bkGhList('invoices').then(function (L) {
            if (!L.ok || !r.sha) { afterUploadNew(name); return; }
            var same = L.items.filter(function (f) { return /\.pdf$/i.test(f.name) && f.sha === r.sha && f.name !== name; });
            if (!same.length) { afterUploadNew(name); return; }
            bkGhGet('invoices/' + same[0].name + '.rows.json').then(function (g) {
              if (!g.ok) { afterUploadNew(name); return; }
              bkGhDelete('invoices/' + name, r.sha);
              var po = document.getElementById('bkPhOv'); if (po) po.remove();
              toast('دي نفس الفاتورة اللي اتقرأت قبل كده — فتحتلك سطورها', 'ok', 9000);
              applyRowsJson(g.text, same[0].name);
            });
          });
        });
      });
    }).catch(function (e) { say('❌ ' + esc(e && e.message ? e.message : e)); });
  }
  /* اقراها هنا: نفس الصفحات الممسوحة تتحط جوه القارئ المحلي */
  function bkCamReadLocal(list, o, quads) {
    var po = document.getElementById('bkPhOv'); if (po) po.remove();
    openReader();
    bkImagesToPdf(list, o, null, quads).then(function (blob) {
      var fr = document.getElementById('bkReaderFrame');
      var f = new File([blob], 'cam-' + bkuStamp() + '.pdf', { type: 'application/pdf' });
      var tries = 0;
      function inject() {
        try {
          var win = fr.contentWindow, doc = win.document;
          var inp = doc.getElementById('fPdf');
          if (!inp) return false;
          var dt = new DataTransfer(); dt.items.add(f);
          inp.files = dt.files;
          inp.dispatchEvent(new win.Event('change', { bubbles: true }));
          return true;
        } catch (e) { return false; }
      }
      (function loop() {
        tries++;
        inject();
        setTimeout(function () {
          var n = 0;
          try { n = fr.contentDocument.querySelectorAll('#strip .ph').length; } catch (e) {}
          if (n > 0) {
            try { fr.contentDocument.getElementById('btnGo').click(); } catch (e) {}
            toast('بقرا ' + list.length + ' صورة هنا… (أول مرة بتاخد وقت)', 'ok', 9000);
            return;
          }
          if (tries < 14) loop();
          else toast('مش عارف أبدأ القراءة المحلية — جرّب «📤 ابعتها لانستنكت»', 'warn', 12000);
        }, 450);
      })();
    }).catch(function (e) { toast('مش عارف أجهز الصور: ' + (e && e.message ? e.message : ''), 'warn', 9000); });
  }
  /* نافذة الصور + خيارات الصورة (زي كام سكانر) */
  /* ✏️ محرر الأركان: اسحب 4 أركان على حواف الورقة */
  function bkQuadEditor(file, initQuad, rot, cb) {
    bkLoadBase(file).then(function (base) {
      if (!base) { cb(null); return; }
      if (rot) base = bkRotateCv(base, rot);
      var old = document.getElementById('bkQuadOv'); if (old) old.remove();
      var ov = document.createElement('div'); ov.id = 'bkQuadOv';
      ov.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(15,23,42,.94);z-index:99998;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;direction:rtl;font-family:Cairo,sans-serif';
      var maxW = Math.min(window.innerWidth - 20, 460);
      var maxH = Math.max(220, window.innerHeight - 210);
      var sc = Math.min(maxW / base.width, maxH / base.height);
      var W = Math.round(base.width * sc), H = Math.round(base.height * sc);
      var def = [{ x: 0.06, y: 0.06 }, { x: 0.94, y: 0.06 }, { x: 0.94, y: 0.94 }, { x: 0.06, y: 0.94 }];
      var pts = (initQuad && initQuad.length === 4 ? initQuad : def.map(function (d) { return { x: base.width * d.x, y: base.height * d.y }; }))
        .map(function (p) { return { x: p.x * sc, y: p.y * sc }; });
      ov.innerHTML = '<div style="color:#e2e8f0;font-weight:900;font-size:13px;margin-bottom:6px;text-align:center;line-height:1.6">اسحب الأركان الأربعة على حواف الورقة<br><span style="font-size:10.5px;color:#94a3b8">١ فوق يمين · ٢ فوق شمال · ٣ تحت شمال · ٤ تحت يمين</span></div>' +
        '<div id="bkQWrap" style="position:relative;width:' + W + 'px;height:' + H + 'px;touch-action:none;flex:0 0 auto">' +
        '<canvas id="bkQImg" width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;border-radius:8px"></canvas>' +
        '<canvas id="bkQLine" width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none"></canvas>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-top:12px;width:' + W + 'px">' +
        '<button type="button" id="bkQOk" style="flex:2;border:0;border-radius:12px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:15px;padding:14px">تم ✓</button>' +
        '<button type="button" id="bkQX" style="flex:1;border:1.5px solid #64748b;border-radius:12px;background:transparent;color:#e2e8f0;font-family:inherit;font-weight:900;font-size:13px;padding:14px">إلغاء</button>' +
        '</div>';
      document.body.appendChild(ov);
      var imgC = ov.querySelector('#bkQImg').getContext('2d');
      imgC.drawImage(base, 0, 0, W, H);
      var lc = ov.querySelector('#bkQLine').getContext('2d');
      var wrap = ov.querySelector('#bkQWrap');
      var handles = [];
      function drawLines() {
        lc.clearRect(0, 0, W, H);
        lc.beginPath(); lc.moveTo(pts[0].x, pts[0].y);
        for (var k = 1; k < 4; k++) lc.lineTo(pts[k].x, pts[k].y);
        lc.closePath();
        lc.fillStyle = 'rgba(34,197,94,.13)'; lc.fill();
        lc.strokeStyle = '#22c55e'; lc.lineWidth = 3; lc.stroke();
      }
      function place() {
        for (var k = 0; k < 4; k++) { handles[k].style.left = (pts[k].x - 22) + 'px'; handles[k].style.top = (pts[k].y - 22) + 'px'; }
        drawLines();
      }
      for (var k = 0; k < 4; k++) {
        (function (k) {
          var h = document.createElement('div');
          h.style.cssText = 'position:absolute;width:44px;height:44px;border-radius:50%;background:rgba(34,197,94,.3);border:3px solid #22c55e;box-sizing:border-box;touch-action:none;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;font-size:13px;text-shadow:0 1px 2px #000';
          h.textContent = String(k + 1);
          var drag = false;
          function move(e) {
            if (!drag) return;
            var r = wrap.getBoundingClientRect();
            var x = e.clientX - r.left, y = e.clientY - r.top;
            pts[k].x = Math.max(0, Math.min(W, x)); pts[k].y = Math.max(0, Math.min(H, y));
            place();
            if (e.cancelable) e.preventDefault();
          }
          h.addEventListener('pointerdown', function (e) { drag = true; try { h.setPointerCapture(e.pointerId); } catch (er) {} if (e.cancelable) e.preventDefault(); });
          h.addEventListener('pointermove', move);
          h.addEventListener('pointerup', function () { drag = false; });
          h.addEventListener('pointercancel', function () { drag = false; });
          h.addEventListener('touchmove', function (e) { if (!drag) return; var t = e.touches[0]; if (!t) return; move({ clientX: t.clientX, clientY: t.clientY, cancelable: true }); }, { passive: false });
          h.addEventListener('touchend', function () { drag = false; });
          wrap.appendChild(h); handles[k] = h;
        })(k);
      }
      place();
      ov.querySelector('#bkQOk').onclick = function () {
        ov.remove();
        cb(pts.map(function (p) { return { x: p.x / sc, y: p.y / sc }; }));
      };
      ov.querySelector('#bkQX').onclick = function () { ov.remove(); cb(null); };
    });
  }
  function photoPreview(files, cardMode) {
    cardMode = !!cardMode;
    var SO = { mode: 'gray', sharpen: 55, bright: 0, contrast: 0 };
    try {
      var sv = JSON.parse(localStorage.getItem('bkScanOpts') || 'null');
      if (sv) { for (var kk in SO) if (sv[kk] != null) SO[kk] = sv[kk]; }
    } catch (e) {}
    var S = { files: files.slice(), card: cardMode, quads: [], det: {}, sel: 0, asked: {}, o: { mode: SO.mode, sharpen: SO.sharpen, bright: SO.bright, contrast: SO.contrast, rot: 0, pair: cardMode } };
    var old = document.getElementById('bkPhOv'); if (old) old.remove();
    var ov = document.createElement('div'); ov.id = 'bkPhOv';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.7);z-index:99995;display:flex;align-items:flex-start;justify-content:center;padding:10px;direction:rtl;font-family:Cairo,sans-serif;overflow:auto';
    var tmr = null;
    function chip(m, label) {
      var on = S.o.mode === m;
      return '<button type="button" data-mode="' + m + '" style="flex:1;border:' + (on ? '0' : '1.5px solid #cbd5e1') + ';border-radius:10px;background:' + (on ? '#0f766e' : '#fff') + ';color:' + (on ? '#fff' : '#475569') + ';font-family:inherit;font-weight:900;font-size:12.5px;padding:9px 3px">' + label + '</button>';
    }
    function preview() {
      var el = ov.querySelector('#bkPhPrev');
      if (!el) return;
      if (!S.files.length) { el.innerHTML = ''; return; }
      var pi = Math.min(S.sel, S.files.length - 1);
      el.innerHTML = '<span style="font-size:11px;font-weight:900;color:#94a3b8">بجهز المعاينة…</span>';
      var po = { mode: S.o.mode, sharpen: S.o.sharpen, bright: S.o.bright, contrast: S.o.contrast, rot: S.o.rot };
      if (S.quads[pi]) po.quad = S.quads[pi];
      bkScanFile(S.files[pi], po).then(function (p) {
        var el2 = ov.querySelector('#bkPhPrev');
        if (!el2) return;
        if (!p) { el2.innerHTML = '<span style="color:#b45309;font-weight:900;font-size:11px">مش عارف أجهز المعاينة</span>'; return; }
        el2.innerHTML = '<img src="data:image/jpeg;base64,' + p.b64 + '" style="max-height:250px;max-width:100%;border:1px solid #cbd5e1;border-radius:8px;display:block;margin:0 auto">';
        if (!S.quads[pi] && p.q) S.det[pi] = p.q;
        var lbl = ov.querySelector('#bkPhPrevLbl');
        if (lbl) lbl.textContent = 'معاينة ' + (S.card ? (pi === 0 ? 'الوش' : 'الظهر') : 'صفحة ' + (pi + 1));
        if (p.conf < 0.45 && !S.quads[pi] && !S.asked[pi] && (S.files.length === 1 || pi === 0)) {
          S.asked[pi] = 1;
          editQuad(pi);
        }
      });
    }
    function editQuad(i) {
      var pi = Math.min(i == null ? S.sel : i, S.files.length - 1);
      S.sel = pi;
      bkQuadEditor(S.files[pi], S.quads[pi] || S.det[pi], S.o.rot, function (q) {
        if (!q) return;
        S.quads[pi] = q;
        preview();
      });
    }
    function later() { if (tmr) clearTimeout(tmr); tmr = setTimeout(preview, 320); }
    function draw() {
      var th = S.files.map(function (f, i) {
        var on = i === S.sel;
        return '<div style="position:relative;flex:0 0 auto;width:82px"><img data-sel="' + i + '" src="' + URL.createObjectURL(f) + '" style="width:82px;height:104px;object-fit:cover;border-radius:9px;border:3px solid ' + (on ? '#0f766e' : '#fff') + '">' +
          '<button type="button" data-rm="' + i + '" style="position:absolute;top:-6px;left:-6px;width:22px;height:22px;border-radius:50%;border:0;background:#ef4444;color:#fff;font-weight:900;font-size:12px">✕</button>' +
          '<button type="button" data-edit="' + i + '" style="position:absolute;bottom:16px;right:-4px;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:#0f766e;color:#fff;font-weight:900;font-size:13px">✏️</button>' +
          '<div style="text-align:center;font-size:9.5px;font-weight:900;color:#334155;margin-top:2px">' + (S.card ? (i === 0 ? 'الوش' : 'الظهر') : 'صفحة ' + (i + 1)) + (S.quads[i] ? ' ✓' : '') + '</div></div>';
      }).join('');
      ov.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:12px">' +
        '<div style="font-weight:900;color:#065f46;font-size:15px;margin-bottom:4px">' + (S.card ? '🪪 صورة بطاقة (' + S.files.length + '/2)' : '📷 صور الفاتورة (' + S.files.length + ')') + '</div>' +
        (S.card ? '<div style="font-size:11px;color:#64748b;font-weight:800;line-height:1.7;margin-bottom:6px">صوّر الوش الأول وبعده الظهر — هيتعملوا صفحة واحدة، الوش فوق والظهر تحت.</div>' : '') +
        '<div style="display:flex;gap:8px;overflow-x:auto;padding:4px 0">' + th + '</div>' +
        '<button type="button" id="bkPhAdd" style="width:100%;margin-top:6px;border:1.5px solid #cbd5e1;border-radius:11px;background:#f8fafc;color:#475569;font-family:inherit;font-weight:900;font-size:12.5px;padding:10px">＋ صورة كمان</button>' +
        '<div style="border-top:1px dashed #cbd5e1;margin-top:10px;padding-top:9px">' +
        '<div style="font-size:11.5px;font-weight:900;color:#334155;margin-bottom:5px">الوضع</div>' +
        '<div style="display:flex;gap:6px">' + chip('color', 'ملوّن') + chip('gray', 'رمادي') + chip('bw', 'أبيض وأسود') + '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;margin-top:9px"><span style="font-size:11.5px;font-weight:900;color:#334155;flex:0 0 52px">توضيح</span><input type="range" id="bkPhSh" min="0" max="100" value="' + S.o.sharpen + '" style="flex:1;accent-color:#0f766e"></div>' +
        '<div style="display:flex;align-items:center;gap:8px;margin-top:5px"><span style="font-size:11.5px;font-weight:900;color:#334155;flex:0 0 52px">سطوع</span><input type="range" id="bkPhBr" min="-40" max="40" value="' + S.o.bright + '" style="flex:1;accent-color:#0f766e"></div>' +
        '<div style="display:flex;align-items:center;gap:8px;margin-top:5px"><span style="font-size:11.5px;font-weight:900;color:#334155;flex:0 0 52px">تباين</span><input type="range" id="bkPhCt" min="-40" max="40" value="' + S.o.contrast + '" style="flex:1;accent-color:#0f766e"></div>' +
        '<div style="display:flex;gap:6px;margin-top:9px;align-items:center">' +
        '<button type="button" id="bkPhRot" style="flex:1;border:1.5px solid #cbd5e1;border-radius:10px;background:#fff;color:#334155;font-family:inherit;font-weight:900;font-size:12px;padding:9px 10px">↻ لف ٩٠°</button></div>' +
        '<div style="display:flex;align-items:center;gap:6px;margin:9px 2px 4px"><span id="bkPhPrevLbl" style="font-size:10.5px;color:#64748b;font-weight:800;flex:1">معاينة الصفحة</span>' +
        '<button type="button" id="bkPhEdit" style="border:1.5px solid #0f766e;border-radius:9px;background:#fff;color:#0f766e;font-family:inherit;font-weight:900;font-size:11.5px;padding:7px 9px">✏️ ظبط الحواف</button></div>' +
        '<div id="bkPhPrev" style="min-height:40px;display:flex;align-items:center;justify-content:center"></div>' +
        '</div>' +
        '<button type="button" id="bkPhSend" style="width:100%;margin-top:10px;border:0;border-radius:12px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:15px;padding:14px">📤 ابعتها لانستنكت</button>' +
        '<div style="font-size:10.5px;color:#64748b;font-weight:800;margin:3px 2px 0">بتترفع على المستودع، أنا أقراها وأرجّع السطور لوحدها.</div>' +
        '<div id="bkPhStatus" style="font-size:11.5px;font-weight:900;color:#334155;line-height:1.8;margin-top:7px"></div>' +
        '<div style="border-top:1px dashed #cbd5e1;margin-top:9px;padding-top:8px">' +
        '<button type="button" id="bkPhHere" style="width:100%;border:1.5px solid #94a3b8;border-radius:12px;background:#fff;color:#0f172a;font-family:inherit;font-weight:900;font-size:13px;padding:11px">اقراها هنا</button>' +
        '<div style="font-size:10.5px;color:#64748b;font-weight:800;margin:3px 2px 0">قراءة على تليفونك — بتاخد وقت، وأول مرة بتنزّل ٢٥ ميجا.</div></div>' +
        '<button type="button" id="bkPhX" style="width:100%;margin-top:9px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#64748b;font-family:inherit;font-weight:900;font-size:13px;padding:10px">إلغاء</button></div>';
      bind();
      preview();
    }
    function bind() {
      function saveOpts() {
        try { localStorage.setItem('bkScanOpts', JSON.stringify({ mode: S.o.mode, sharpen: S.o.sharpen, bright: S.o.bright, contrast: S.o.contrast })); } catch (e) {}
      }
      ov.querySelectorAll('[data-mode]').forEach(function (b) {
        b.onclick = function () { S.o.mode = b.getAttribute('data-mode'); saveOpts(); draw(); };
      });
      ov.querySelectorAll('[data-sel]').forEach(function (b) {
        b.onclick = function () { S.sel = Number(b.getAttribute('data-sel')); draw(); };
      });
      ov.querySelectorAll('[data-edit]').forEach(function (b) {
        b.onclick = function () { editQuad(Number(b.getAttribute('data-edit'))); };
      });
      var eb = ov.querySelector('#bkPhEdit');
      if (eb) eb.onclick = function () { editQuad(S.sel); };
      ov.querySelectorAll('[data-rm]').forEach(function (b) {
        b.onclick = function () { S.files.splice(Number(b.getAttribute('data-rm')), 1); if (!S.files.length) { ov.remove(); return; } draw(); };
      });
      ov.querySelector('#bkPhX').onclick = function () { ov.remove(); };
      ov.querySelector('#bkPhAdd').onclick = function () {
        var i2 = document.getElementById('bkCamInput');
        if (!i2) { pickPhotos(); return; }
        i2.onchange = function () {
          Array.prototype.forEach.call(i2.files || [], function (f) { S.files.push(f); });
          i2.value = ''; draw();
        };
        i2.click();
      };
      ov.querySelector('#bkPhSh').oninput = function () { S.o.sharpen = Number(this.value); saveOpts(); later(); };
      ov.querySelector('#bkPhBr').oninput = function () { S.o.bright = Number(this.value); saveOpts(); later(); };
      ov.querySelector('#bkPhCt').oninput = function () { S.o.contrast = Number(this.value); saveOpts(); later(); };
      ov.querySelector('#bkPhRot').onclick = function () { S.o.rot = (S.o.rot + 90) % 360; preview(); };
      ov.querySelector('#bkPhSend').onclick = function () { bkCamUpload(S.files, S.o, S.card, S.quads); };
      ov.querySelector('#bkPhHere').onclick = function () { bkCamReadLocal(S.files, S.o, S.quads); };
    }
    draw();
    document.body.appendChild(ov);
  }

  function finishRows(orows, label) {
    /* لو الأكسيل لسه ماحمّلش، نستنى ونعيد المحاولة بدل ما السطور تطلع «مش لاقي» */
    if (!data().length && (NV._tries = (NV._tries || 0) + 1) <= 4) {
      toast('بنحمّل الأكسيل… لحظة', 'ok', 3000);
      setTimeout(function () { finishRows(orows, label); }, 700);
      return;
    }
    NV._tries = 0;
    NV.aiLabel = label || '';
    var _needMatch = !data().length;
    var out = [];
    var BMf = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    (orows || []).forEach(function (r) {
      var it = findItem(r);
      r.match = it;
      /* مفيش مطابقة واثقة؟ السطر بيتعلّم «محتاج اختيار» — مفيش اسم بيتخترع */
      r.needPick = !it && !String(r.code || '').trim();
      if (!it && BMf) {
        try {
          var mres = BMf.matchLine({ code: r.code, name: r.name }, data());
          if (mres.tie && mres.tie.length) r.tieNames = mres.tie.map(function (x) { return BMf.displayName(x); });
        } catch (eMR) {}
      } else { r.tie = null; }
      /* رقم الفاتورة الأصلي (سعر الناشر المطبوع) مرجع ثابت للمقارنة */
      if (r.invoicePub == null || String(r.invoicePub) === '') r.invoicePub = (r.pub == null ? '' : r.pub);
      /* اسم السطر جاي من الفاتورة: يتخزن بالحرف ومايتغيّرش من الكومبو */
      if (String(r.name || '').trim()) r.fromInvoice = true;
      if (it) {
        if (!r.name) r.name = BMf ? BMf.displayName(it) : String(it.rawName || it.title || '');
        r.pubName = it.publisher || ''; r.subjName = subjNorm(it.subject || ''); r.gradeName = it.grade || it.grade2 || '';
        if (/لافي|لافى/.test(r.pubName)) r.subjName = '';
        r.disc = (it.publisherDiscount != null) ? it.publisherDiscount : null;
        /* السعرين من الأكسيل لو مش مكتوبين */
        var exPub = it.purchasePrice || it.priceBefore || it.priceAfter || '';
        var exCov = it.priceAfter || it.coverPriceInput || it.rawPriceAfter || '';
        if (!r.pub && exPub !== '' && isFinite(Number(exPub))) r.pub = fmt2(exPub);
        if (!r.cov && exCov !== '' && isFinite(Number(exCov))) r.cov = fmt2(exCov);
      } else {
        var g = guessCombo(r.name);
        if (!r.pubName) r.pubName = g.pub || '';
        if (!r.subjName) r.subjName = g.subj || '';
        if (!r.gradeName) r.gradeName = g.grade || '';
      }
      /* «غير محدد» و«عام» قيم فاضية في الشيت — مايظهروش كاسم دار نشر أو مادة */
      if (BMf) {
        ['pubName', 'subjName'].forEach(function (k) { if (r[k] && BMf.isPlaceholderWord(r[k])) r[k] = ''; });
      }
      /* الغلاف مايتحسبش من نسبة خصم — يا من الفاتورة يا من الأكسيل يا يتكتب بإيده */
      out.push(r);
    });
    if (out.length > 300) out = out.slice(0, 300);
    NV.rows = out.length ? out : [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
    try { NV.lockedCol = ''; } catch (eLC2) {}   /* بنود جديدة = عمود جديد، مش تحديث فاتورة مفتوحة */
    NV.colName = buildColName(NV.rows, []);
    renderPanel();
    /* لو الأكسيل لسه ماحمّلش وقت اللصق: نكمّل المطابقة أول ما يوصل */
    if (_needMatch) {
      var guard = 0;
      if (NV._fillIv) clearInterval(NV._fillIv);
      NV._fillIv = setInterval(function () {
        guard++;
        if (data().length) {
          clearInterval(NV._fillIv); NV._fillIv = null;
          finishRows(out.map(function (r) { return r; }), label);
        } else if (guard > 90) { clearInterval(NV._fillIv); NV._fillIv = null; }
      }, 800);
    }
    var okN = out.filter(function (r) { return r.flag === 'ok'; }).length;
    var miss = out.filter(function (r) { return !r.match; }).map(function (r) { return String(r.code || '؟'); });
    var extra = miss.length ? ' — مش لاقي في الأكسيل: ' + miss.slice(0, 6).join(', ') : '';
    toast(label + ': ' + out.length + ' سطر (' + okN + ' واضح)' + extra, out.length ? (miss.length ? 'warn' : 'ok') : 'warn', 12000);
  }

  function loadFile(file) {
    if (!file) return;
    NV.fileName = file.name || '';
    var isPdf = /\.pdf$/i.test(NV.fileName) || file.type === 'application/pdf';
    toast('بقرا الفاتورة…', 'ok', 4000);
    if (!isPdf) {
      NV.rows = [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
      NV.colName = buildColName([]);
      try { NV.lockedCol = ''; } catch (eLC) {}
      renderPanel();
      toast('الملف مش PDF — ضيف الأسطر يدوي', 'warn', 9000);
      return;
    }
    file.arrayBuffer().then(function (buf) { NV.buf = buf; return pdfLines(buf); }).then(function (lines) {
      NV.lines = lines;
      NV.invTotals = bkScanInvoiceTotals(lines);
      var rows = [];
      lines.forEach(function (ln) {
        var r = parseLine(ln);
        if (r) rows.push(r);
      });
      if (rows.length > 300) rows = rows.slice(0, 300);
      rows.forEach(function (r) {
        var it = findItem(r);
        r.match = it;
        r.needPick = !it && !String(r.code || '').trim();
        r.pdfName = r.name;
        if (it && !r.name) r.name = (window.BookMatch ? window.BookMatch.displayName(it) : String(it.rawName || it.title || ''));
        if (it) {
          /* الاسم اللي طلع من الـPDF ممكن يكون معكوس الترتيب — نختار الأقرب لاسم الأكسيل */
          var a = nvNorm(r.name), b = nvNorm(it.rawName || '');
          var rev = nvNorm(String(r.name).split('').reverse().join(''));
          if (b && a !== b) {
            var score = function (x) {
              var wa = x.split(' '), wb = b.split(' '), sh = 0;
              wa.forEach(function (w) { if (w && wb.indexOf(w) !== -1) sh++; });
              return sh;
            };
            if (score(rev) > score(a)) r.name = String(r.name).split('').reverse().join('');
          }
        }
        r.pubName = it ? (it.publisher || '') : '';
        r.subjName = it ? (it.subject || '') : '';
        r.gradeName = it ? (it.grade || '') : '';
        r.disc = (it && it.publisherDiscount != null) ? it.publisherDiscount : null;
      });
      if (rows.length) { NV.rows = rows; NV.colName = buildColName(rows, lines); renderPanel(); return; }
      NV.ocrMode = true;
      NV.rows = [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
      NV.colName = buildColName([], lines);
      try { NV.lockedCol = ''; } catch (eLC) {}
      renderPanel();
      toast('فاتورة صورة — بقراها بالقراءة البصرية… (أول مرة بتاخد وقت)', 'ok', 9000);
      return file.arrayBuffer().then(function (b2) {
        /* بلوك الإجماليات: قراءة بصرية لآخر صفحة — تشتغل في الخلفية ومتوقفش قراءة الأصناف */
        try {
          ocrTotalsPdf(b2).then(function (tres) { try { bkApplyOcrTotals(tres); } catch (eT3) {} },
                                 function (eT4) { console.warn('totals ocr', eT4); });
        } catch (eT5) {}
        return ocrPdf(b2);
      }).then(function (orows) {
        finishRows(orows, 'القراءة البصرية');
      }).catch(function (e) {
        try { console.error('OCR FAIL', e && e.message); } catch(_) {}
        toast('القراءة البصرية مش شغالة: ' + (e && e.message ? e.message : ''), 'warn', 12000);
        renderPanel();
      });
    }).catch(function (e) {
      toast('مش قادر أقرا الفاتورة: ' + (e && e.message ? e.message : ''), 'warn', 12000);
      NV.rows = [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
      NV.colName = buildColName([]);
      renderPanel();
    });
  }


  /* ================= قارئ الفواتير المستقل (reader.html) ================= */
  function readerItems() {
    var list = data() || [];
    return list.map(function (i) {
      if (!i) return null;
      return {
        code: i.itemCode == null ? '' : String(i.itemCode),
        rawName: i.rawName || '', title: i.title || '',
        publisher: i.publisher || '', subject: i.subject || '',
        grade: i.grade || '', grade2: i.grade2 || '',
        publisherDiscount: i.publisherDiscount != null ? i.publisherDiscount : null
      };
    }).filter(Boolean);
  }
  function openReader() {
    var ov = document.getElementById('bkReaderOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'bkReaderOv';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:99996;display:flex;align-items:stretch;justify-content:center;padding:8px';
      ov.innerHTML = '<div style="background:#f8fafc;border-radius:16px;width:100%;max-width:520px;display:flex;flex-direction:column;overflow:hidden">' +
        '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:#fff;border-bottom:1.5px solid #e2e8f0">' +
        '<b style="font-size:13px;color:#065f46">قارئ الفواتير</b>' +
        '<button type="button" id="bkReaderX" style="margin-inline-start:auto;border:0;background:#f1f5f9;color:#475569;border-radius:10px;padding:6px 12px;font-family:inherit;font-weight:900;font-size:13px">إغلاق</button></div>' +
        '<iframe id="bkReaderFrame" src="reader.html" style="flex:1;width:100%;border:0;background:#f8fafc"></iframe></div>';
      document.body.appendChild(ov);
      document.getElementById('bkReaderX').onclick = function () { ov.style.display = 'none'; };
      window.addEventListener('message', function (ev) {
        var d = ev.data || {};
        if (d.bk === 'rows') {
          ov.style.display = 'none';
          NV.ocrMode = true;
          finishRows(d.rows || [], 'القراءة البصرية');
        }
        if (d.bk === 'error') { toast('القراءة مش شغالة: ' + (d.message || ''), 'warn', 12000); }
      });
    }
    ov.style.display = 'flex';
    var fr = document.getElementById('bkReaderFrame');
    var send = function () {
      try {
        fr.contentWindow.postMessage({ bk: 'open', items: readerItems(), admin: adminOn() }, '*');
        /* الأدمن شغال في الصفحة الأم؟ القارئ يبقى أدمن على طول — من غير مربع مفتاح */
        fr.contentWindow.postMessage({ bk: 'admin', on: !!adminOn() }, '*');
      } catch (e) {}
    };
    if (fr.dataset.ready === '1') send(); else { fr.onload = function () { fr.dataset.ready = '1'; send(); }; }
  }


  /* ================= برومبت الفواتير (نفس نافذة القارئ) ================= */
  function openPrompt() {
    openReader();
    var tries = 0;
    var t = setInterval(function () {
      var fr = document.getElementById('bkReaderFrame');
      tries++;
      if (fr && fr.dataset.ready === '1') {
        clearInterval(t);
        try { fr.contentWindow.postMessage({ bk: 'prompt' }, '*'); } catch (e) {}
      } else if (tries > 40) { clearInterval(t); }
    }, 250);
  }

  /* ================= إدخال بالكود (مسار مضمون) ================= */
  /* ================= لصق السطور (المسار الأساسي) ================= */


  /* ================= آخر الفواتير المقروءة ================= */
  /* ===== الفواتير على الدرايف بدل مستودع جيت هب (لما الاتصال متسجل) ===== */
  function bkDriveReady() {
    try { return !!(window.bkDrive && window.bkDrive.ready && window.bkDrive.ready()); } catch (e) { return false; }
  }
  function bkD(op, params) {
    return new Promise(function (res) {
      try { window.bkDrive.post(op, params || {}, res); } catch (e) { res({ ok: false, message: String(e) }); }
    });
  }
  function bkDriveFolder(path) { return /^cards/i.test(String(path)) ? '\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062a' : '\u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631'; }
  function bkBaseName(path) { var s = String(path || ''); return s.split('/').pop(); }
  function bkUtf8FromB64(b64) {
    try { var raw = atob(String(b64 || '')); try { return decodeURIComponent(escape(raw)); } catch (e) { return raw; } } catch (e) { return ''; }
  }
  function bkGhList(path) {
    if (bkDriveReady()) {
      return bkD('listFiles', { folder: bkDriveFolder(path) }).then(function (r) {
        if (!r || !r.ok) return { ok: false, message: (r && (r.error || r.message)) || 'مش عارف أقرا قايمة الفواتير من الدرايف' };
        var items = (r.items || []).map(function (f) { return { name: f.name, id: f.id, size: f.size, mime: f.mime, updated: f.updated, sha: '' }; });
        return { ok: true, items: items };
      }, function (e) { return { ok: false, message: String(e && e.message || e) }; });
    }
    return Promise.resolve({ ok: false, message: 'الدرايف مش متصل — سجّل الاتصال من زر 🔑 المفاتيح ← ☁️ اتصال الدرايف' });
  }
  /* ===== قايمة اختيار مخصصة (بدل قايمة النظام اللي بتتقسم صفحات على الموبايل) ===== */
  function bkPickList(title, options, current, onPick) {
    var old = document.getElementById('bkListOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'bkListOv';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:99999;display:flex;align-items:flex-end;justify-content:center;padding:8px;direction:rtl;font-family:Cairo,sans-serif';
    ov.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:460px;max-height:82vh;display:flex;flex-direction:column;overflow:hidden">' +
      '<div style="padding:10px 12px;background:#0f766e;color:#fff;font-weight:900;font-size:14px;display:flex;justify-content:space-between;align-items:center"><span>' + esc(title) + '</span><span id="bkListX" style="cursor:pointer;font-size:16px">✕</span></div>' +
      '<div style="padding:8px"><input id="bkListQ" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="ابحث…" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px;font-family:inherit;font-weight:800;font-size:13px;direction:rtl"></div>' +
      '<div id="bkListBody" style="overflow:auto;-webkit-overflow-scrolling:touch;padding:0 8px 10px"></div></div>';
    document.body.appendChild(ov);
    function render(q) {
      var body = document.getElementById('bkListBody');
      if (!body) return;
      var list = (options || []).filter(function (o) { return !q || nvNorm(o).indexOf(nvNorm(q)) > -1; });
      body.innerHTML = list.map(function (o) {
        var sel = String(o) === String(current);
        var lbl = (o === '__new') ? '＋ جديد…' : o;
        var st2 = (o === '__new') ? 'border:1.5px dashed #0f766e;background:#f0fdfa;color:#0f766e;' : 'border:1.5px solid ' + (sel ? '#10b981' : '#e2e8f0') + ';background:' + (sel ? '#ecfdf5' : '#fff') + ';color:#0f172a;';
        return '<button type="button" data-v="' + esc(o) + '" style="display:block;width:100%;text-align:right;' + st2 + 'border-radius:10px;font-family:inherit;font-weight:900;font-size:13.5px;padding:12px;margin:6px 0">' + esc(lbl) + (sel ? ' ✓' : '') + '</button>';
      }).join('') || '<div style="padding:12px;text-align:center;color:#94a3b8;font-weight:800">مفيش نتايج</div>';
      [].slice.call(body.querySelectorAll('[data-v]')).forEach(function (b) {
        b.onclick = function () { try { onPick(b.getAttribute('data-v')); } catch (e) {} ov.remove(); };
      });
    }
    render('');
    var x = document.getElementById('bkListX'); if (x) x.onclick = function () { ov.remove(); };
    /* مفيش focus() هنا: الكيبورد ما يفتحش غير لما المستخدم يدوس جوه الخانة بنفسه */
    var q2 = document.getElementById('bkListQ');
    if (q2) q2.addEventListener('input', function () { render(q2.value); });
  }
  /* أي select للصف/الدار/المادة يفتح القايمة المخصصة بدل قايمة النظام */
  document.addEventListener('pointerdown', function (ev) {
    var sel = ev.target && ev.target.closest ? ev.target.closest('select[data-k="pub"],select[data-k="subj"],select[data-k="grade"],select#ai_grade,select#ai_pub') : null;
    if (!sel) return;
    ev.preventDefault();
    var opts = [].slice.call(sel.options || []).map(function (o) { return String(o.value); }).filter(function (v) { return v !== ''; });
    var title = (sel.getAttribute && sel.getAttribute('data-k') === 'pub') || sel.id === 'ai_pub' ? 'دار النشر'
      : ((sel.getAttribute && sel.getAttribute('data-k') === 'subj') ? 'المادة' : 'الصف الدراسي');
    bkPickList(title, opts, sel.value, function (v) {
      sel.value = v;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }, true);

  /* لقطة الفاتورة زي ما اتسجلت — ترجع بنفس القيم عند إعادة الفتح */
  async function bkInboxSaveSnapshot(colName) {
    var src = '';
    try { src = localStorage.getItem('bkLastInvFile') || ''; } catch (e0) {}
    if (!src) return;
    var rows = (NV.rows || []).filter(function (r) { return String(r.name || '').trim(); }).map(function (r) {
      return { code: r.code || '', name: r.name || '', pubName: r.pubName || '', subjName: r.subjName || '',
               gradeName: r.gradeName || '', qty: r.qty == null ? '' : r.qty, pub: r.pub == null ? '' : r.pub,
               cov: r.cov == null ? '' : r.cov, ip: r.invoicePub == null ? '' : r.invoicePub,
               disc: r.disc == null ? '' : r.disc };
    });
    var when = String(NV.invWhen || '');
    var payload = { code: NV.invCode || '', date: (when.split(' ')[0] || ''), time: (when.split(' ')[1] || ''),
                    savedColumn: colName || '', savedAt: new Date().toISOString(), rows: rows };
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
    await bkGhPut('invoices/' + src + '.saved.json', b64, 'saved invoice ' + src + ' → ' + colName);
  }
  /* اللقطة بتتنادى من كود الحفظ اللي في بلوك تاني — لازم تبقى متاحة على window */
  try { window.bkInboxSaveSnapshot = bkInboxSaveSnapshot; } catch (eExp) {}
  /* ===== إكسل الفاتورة: تاب مستقل + تاب جوه شيت الأكسيل ===== */
  function bkInvP2(n) { return ('0' + n).slice(-2); }
  function bkInvNf(n) { var v = Number(n); if (!isFinite(v)) return ''; v = Math.round(v * 100) / 100; return String(v); }
  function bkInvToast(msg, cls, ms) { try { if (typeof bkToast === 'function') bkToast(msg, cls, ms); } catch (eT) {} }
  function bkInvStatus(msg) { try { if (typeof bkUpStatus === 'function') bkUpStatus(msg); } catch (eS) {} }
  function bkInvTabName() {
    var when = String(NV.invWhen || '');
    var m = when.match(/(\d{1,2})\s*\/\s*(\d{1,2})/);
    var dd, mm;
    if (m) { dd = parseInt(m[1], 10); mm = parseInt(m[2], 10); }
    else { var d0 = new Date(); dd = d0.getDate(); mm = d0.getMonth() + 1; }
    var y = new Date().getFullYear();
    return bkInvP2(dd) + '-' + bkInvP2(mm) + '-' + y;
  }
  function bkInvSheetData() {
    var rows = (NV.rows || []).filter(function (r) { return String(r.name || '').trim(); }).map(function (r, i) {
      var qty = Number(String(r.qty == null ? 1 : r.qty).replace(/[^0-9.\-]/g, '')) || 0;
      var pr = String((r.invoicePub != null && String(r.invoicePub) !== '') ? r.invoicePub : r.pub).replace(/[^0-9.\-]/g, '');
      var price = Number(pr) || 0;
      price = Math.round(price * 10) / 10;   /* السعر المطبوع عشري واحد */
      return { seq: i + 1, code: String(r.code || '').trim(), name: String(r.name || '').trim(),
               qty: qty, price: price, total: Math.round(qty * price * 100) / 100,
               tie: String(r.tie == null ? '' : r.tie) };
    });
    if (!rows.length) return { ok: false, message: 'مفيش سطور فاتورة — مش هبني تاب.' };
    var sum = Math.round(rows.reduce(function (a, r) { return a + r.total; }, 0) * 100) / 100;
    var T = NV.totals || {};
    var printed = Number(T.total);
    var disc = Number(T.disc); if (!isFinite(disc)) disc = 0;
    var net = Number(T.net); if (!isFinite(net)) net = Math.round((sum - disc) * 100) / 100;
    var notes = [], bad = [];
    if (isFinite(printed) && Math.abs(sum - printed) > 0.005) {
      bad.push('مجموع السطور ' + bkInvNf(sum) + ' ≠ الإجمالي ' + bkInvNf(printed) + ' (فرق ' + bkInvNf(Math.round((sum - printed) * 100) / 100) + ')');
    }
    rows.forEach(function (r) {
      if (!(r.price > 0)) bad.push('سطر ' + r.seq + ' «' + r.name + '»: السعر مش مقروء');
      if (!(r.qty > 0)) bad.push('سطر ' + r.seq + ' «' + r.name + '»: الكمية مش مقروءة');
      if (!r.code) notes.push('سطر ' + r.seq + ': الكود فاضي');
    });
    if (isFinite(printed) && Math.abs(sum - printed) > 0.005) notes.push(bad[0]);
    if (Math.abs((sum - disc) - net) > 0.005) notes.push('الصافي ' + bkInvNf(net) + ' ≠ الإجمالي − الخصم (' + bkInvNf(Math.round((sum - disc) * 100) / 100) + ')');
    try {
      var delRows = (window.__bkDeletedRows || []).slice();
      if (delRows.length) notes.push('اتحذف من الشيت بالكود: صفوف ' + delRows.join(' · '));
    } catch (eDelN) {}
    if (!notes.length) notes.push('مفيش ملاحظات — كل الخانات مقروءة ومجموع السطور مطابق للإجمالي.');
    return { ok: bad.length === 0, checksOk: bad.length === 0, bad: bad, rows: rows, sum: sum,
             total: isFinite(printed) ? printed : sum, disc: disc, net: net,
             notes: notes.join(' · '), tabName: bkInvTabName(), code: String(NV.invCode || ''),
             message: bad.length ? ('مش هكتب تاب الفاتورة: ' + bad.join(' · ')) : '' };
  }
  /* XML لورقة الفاتورة (نصوص مضمّنة، من اليمين للشمال، من غير فواصل آلاف) */
  function bkInvSheetXml(data) {
    var escX = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var colL = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    var out = [], rn = 0;
    function row(cells) {
      rn++;
      var s = '<row r="' + rn + '">';
      cells.forEach(function (v, i) {
        if (v == null || v === '') return;
        var ref = colL[i] + rn;
        if (typeof v === 'number' && isFinite(v)) s += '<c r="' + ref + '"><v>' + v + '</v></c>';
        else s += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + escX(v) + '</t></is></c>';
      });
      return s + '</row>';
    }
    out.push(row(['المسلسل', 'الكود', 'الاسم', 'الكمية', 'السعر', 'الإجمالي', 'الربطة']));
    data.rows.forEach(function (r) { out.push(row([r.seq, r.code, r.name, r.qty, r.price, r.total, r.tie])); });
    out.push(row([]));
    out.push(row(['', '', 'الإجمالي', '', '', data.total, '']));
    out.push(row(['', '', 'الخصم', '', '', data.disc, '']));
    out.push(row(['', '', 'الصافي', '', '', data.net, '']));
    out.push(row([]));
    out.push(row(['', '', 'ملاحظات المراجعة', '', '', data.notes, '']));
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      '<cols><col min="1" max="1" width="9" customWidth="1"/><col min="2" max="2" width="11" customWidth="1"/>' +
      '<col min="3" max="3" width="44" customWidth="1"/><col min="4" max="4" width="8" customWidth="1"/>' +
      '<col min="5" max="6" width="11" customWidth="1"/><col min="7" max="7" width="10" customWidth="1"/></cols>' +
      '<sheetData>' + out.join('') + '</sheetData></worksheet>';
  }
  /* الملف المستقل: تاب «الاجمالي» + تاب بتاريخ الفاتورة */
  /* ===== ملف الفاتورة المستقل: PDF (بدل الإكسل) =====
     الفاتورة بتتحفظ ملف PDF واحد بنفس نظام أسماء فولدر «الفواتير» على الدرايف
     (كود-تاريخ.pdf زي S283-29-12-2026.pdf)، ومحتواه هو نفسه اللي كان في الإكسل:
     بيانات الفاتورة + سطورها + الإجماليات.
     الرسم بيتعمل على canvas (عشان العربي يطلع متشكّل صح)، وبعدها الصفحات
     بتتحول لـPDF واحد بخط bkPagesToPdf. */
  function bkInvPdfStamp(data) {
    var when = String((data && data.when) || NV.invWhen || '');
    var m = when.match(/(\d{1,2})\s*\/\s*(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/);
    var y = new Date().getFullYear();
    if (m) {
      return { date: ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + y,
               time: m[3] ? (('0' + m[3]).slice(-2) + ':' + m[4]) : '' };
    }
    var t = String((data && data.tabName) || bkInvTabName());
    var md = t.match(/(\d{1,2})-(\d{1,2})-(\d{2,4})/);
    if (md) {
      var yy = String(md[3]).length === 2 ? ('20' + md[3]) : String(md[3]);
      return { date: ('0' + md[1]).slice(-2) + '/' + ('0' + md[2]).slice(-2) + '/' + yy, time: '' };
    }
    return { date: t, time: '' };
  }
  /* اسم ملف الفاتورة: S283-29-12-2026.pdf */
  function bkInvPdfFileName(data) {
    var code = String((data && data.code) || '').trim().replace(/^#\s*/, '')
      .replace(/[\/\\:*?"<>|]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    var tab = String((data && data.tabName) || bkInvTabName()).replace(/[^\d\-]/g, '');
    return (code ? code + '-' : 'فاتورة-') + tab + '.pdf';
  }
  /* صفحات الفاتورة: canvas لكل صفحة A4 (150 نقطة/بوصة) */
  function bkInvPdfPages(data) {
    var PW = 1240, PH = 1754, M = 64;
    var fam = '"Cairo","Noto Sans Arabic",sans-serif';
    var rows = (data && data.rows) || [];
    var stamp = bkInvPdfStamp(data);
    var code = String((data && data.code) || '').trim();
    var rowH = 34, headH = 48;
    var firstTop = 296, nextTop = 158, bottomReserve = 268, plainReserve = 150;
    /* بنملا كل صفحة لآخرها: الصفحة اللي مش أخيرة مش محتاجة مكان الإجماليات */
    var capOf = function (isFirst, isLast) {
      var top = isFirst ? firstTop : nextTop;
      var reserve = isLast ? bottomReserve : plainReserve;
      return Math.max(1, Math.floor((PH - reserve - top - headH) / rowH));
    };
    var chunks = [], rest = rows.slice(), isFirstPage = true;
    while (rest.length) {
      if (rest.length <= capOf(isFirstPage, true)) { chunks.push(rest); rest = []; break; }
      var take = capOf(isFirstPage, false);
      chunks.push(rest.slice(0, take));
      rest = rest.slice(take);
      isFirstPage = false;
    }
    if (!chunks.length) chunks.push([]);
    var tableW = PW - 2 * M;
    var cols = [
      { k: 'seq', l: 'م', w: 62, a: 'center' },
      { k: 'code', l: 'الكود', w: 118, a: 'center' },
      { k: 'name', l: 'اسم الصنف', w: tableW - 62 - 118 - 92 - 128 - 158, a: 'right' },
      { k: 'qty', l: 'الكمية', w: 92, a: 'center' },
      { k: 'price', l: 'السعر', w: 128, a: 'center' },
      { k: 'total', l: 'الإجمالي', w: 158, a: 'center' }
    ];
    function nf(v) {
      var n = Number(v);
      if (!isFinite(n)) return '';
      return (Math.round(n * 100) / 100).toFixed(2);
    }
    function cv() {
      var c = document.createElement('canvas');
      c.width = PW; c.height = PH;
      var x = c.getContext('2d');
      try { x.direction = 'rtl'; } catch (eD) {}
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, PW, PH);
      x.textBaseline = 'middle';
      return { c: c, x: x };
    }
    function rr(x, X, Y, W, H, r) {
      var rad = Math.min(r, W / 2, H / 2);
      x.beginPath();
      x.moveTo(X + rad, Y);
      x.lineTo(X + W - rad, Y); x.quadraticCurveTo(X + W, Y, X + W, Y + rad);
      x.lineTo(X + W, Y + H - rad); x.quadraticCurveTo(X + W, Y + H, X + W - rad, Y + H);
      x.lineTo(X + rad, Y + H); x.quadraticCurveTo(X, Y + H, X, Y + H - rad);
      x.lineTo(X, Y + rad); x.quadraticCurveTo(X, Y, X + rad, Y);
      x.closePath();
    }
    function fit(x, s, maxW, size) {
      var t = String(s == null ? '' : s);
      if (x.measureText(t).width <= maxW) return t;
      var cut = t;
      while (cut.length > 1 && x.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
      return cut + '…';
    }
    function put(x, s, X, Y, o) {
      o = o || {};
      x.font = (o.weight || 700) + ' ' + (o.size || 17) + 'px ' + fam;
      x.fillStyle = o.color || '#0f172a';
      x.textAlign = o.align || 'right';
      x.fillText(String(s == null ? '' : s), X, Y);
    }
    var out = [];
    for (var pi = 0; pi < chunks.length; pi++) {
      var o = cv(), x = o.x;
      var pageNo = pi + 1, pageCount = chunks.length;
      /* شريط العنوان */
      x.fillStyle = '#0f766e';
      rr(x, M, M, tableW, pi === 0 ? 100 : 66, 14); x.fill();
      put(x, 'مكتبة مكس MKTBTmix', PW - M - 26, M + (pi === 0 ? 42 : 33), { weight: 900, size: pi === 0 ? 34 : 26, color: '#ffffff', align: 'right' });
      put(x, pi === 0 ? 'فاتورة شراء' : ('فاتورة شراء — تكملة (' + pageNo + '/' + pageCount + ')'),
        M + 26, M + (pi === 0 ? 40 : 33), { weight: 900, size: pi === 0 ? 30 : 22, color: '#d1fae5', align: 'left' });
      if (pi === 0) {
        put(x, 'نسخة PDF من الفاتورة', PW - M - 26, M + 78, { weight: 700, size: 17, color: '#a7f3d0', align: 'right' });
        /* بيانات الفاتورة */
        var iy = M + 118, ih = 84;
        x.fillStyle = '#f0fdfa';
        rr(x, M, iy, tableW, ih, 12); x.fill();
        x.strokeStyle = '#99f6e4'; x.lineWidth = 2; x.stroke();
        var cells = [
          { l: 'كود الفاتورة', v: code || '—' },
          { l: 'التاريخ', v: stamp.date || '—' },
          { l: 'الساعة', v: stamp.time || '—' },
          { l: 'عدد الأصناف', v: String(rows.length) }
        ];
        var cw = tableW / cells.length;
        cells.forEach(function (cl, ci) {
          var cxr = PW - M - ci * cw;                 /* حد الخانة من اليمين */
          var cx = cxr - cw / 2;
          put(x, cl.l, cx, iy + 28, { weight: 700, size: 16, color: '#0f766e', align: 'center' });
          put(x, cl.v, cx, iy + 58, { weight: 900, size: 22, color: '#0f172a', align: 'center' });
          if (ci < cells.length - 1) {
            x.strokeStyle = '#ccfbf1'; x.lineWidth = 1.5;
            x.beginPath(); x.moveTo(cxr - cw, iy + 16); x.lineTo(cxr - cw, iy + ih - 16); x.stroke();
          }
        });
      }
      /* جدول السطور */
      var top = pi === 0 ? firstTop : nextTop;
      var xr = PW - M;
      x.fillStyle = '#0f766e';
      x.fillRect(M, top, tableW, headH);
      cols.forEach(function (c) {
        var left = xr - c.w;
        put(x, c.l, c.a === 'right' ? left + c.w - 12 : left + c.w / 2, top + headH / 2,
          { weight: 900, size: 18, color: '#ffffff', align: c.a === 'right' ? 'right' : 'center' });
        xr = left;
      });
      var y = top + headH;
      chunks[pi].forEach(function (r, ri) {
        if (ri % 2 === 1) { x.fillStyle = '#f8fafc'; x.fillRect(M, y, tableW, rowH); }
        x.strokeStyle = '#e2e8f0'; x.lineWidth = 1;
        x.beginPath(); x.moveTo(M, y + rowH); x.lineTo(PW - M, y + rowH); x.stroke();
        var cx2 = PW - M;
        cols.forEach(function (c) {
          var left = cx2 - c.w;
          var val = r[c.k];
          var align = c.a === 'right' ? 'right' : 'center';
          var tx = align === 'right' ? left + c.w - 12 : left + c.w / 2;
          var shown = c.k === 'price' || c.k === 'total' ? nf(val) : val;
          x.font = '800 17px ' + fam;
          var w2 = c.w - (align === 'right' ? 22 : 14);
          put(x, fit(x, shown, w2), tx, y + rowH / 2, { weight: 800, size: 17, color: '#0f172a', align: align });
          cx2 = left;
        });
        y += rowH;
      });
      /* الإجماليات (آخر صفحة) */
      if (pi === chunks.length - 1) {
        var by = y + 26, bw = 520, bh = 168;
        x.fillStyle = '#f0fdfa';
        rr(x, M, by, bw, bh, 12); x.fill();
        x.strokeStyle = '#0f766e'; x.lineWidth = 2.5; x.stroke();
        var lines = [
          { l: 'الإجمالي', v: nf(data.total), w: 700, s: 20, c: '#0f172a' },
          { l: 'الخصم', v: nf(data.disc), w: 700, s: 20, c: '#0f172a' },
          { l: 'الصافي', v: nf(data.net), w: 900, s: 24, c: '#065f46' }
        ];
        lines.forEach(function (ln, li) {
          var ly = by + 34 + li * 50;
          put(x, ln.l, M + bw - 22, ly, { weight: ln.w, size: ln.s, color: ln.c, align: 'right' });
          put(x, ln.v, M + 26, ly, { weight: ln.w, size: ln.s, color: ln.c, align: 'left' });
          if (li < lines.length - 1) {
            x.strokeStyle = '#ccfbf1'; x.lineWidth = 1.5;
            x.beginPath(); x.moveTo(M + 18, ly + 25); x.lineTo(M + bw - 18, ly + 25); x.stroke();
          }
        });
        /* ملاحظات المراجعة (لو فيه) */
        var note = String(data.notes || '');
        if (note && note.indexOf('مفيش ملاحظات') !== 0) {
          x.font = '700 15px ' + fam;
          var nlines = [], cur = '';
          note.split('·').forEach(function (seg) {
            var t2 = (cur ? cur + ' · ' : '') + String(seg).trim();
            if (x.measureText(t2).width > bw - 44 && cur) { nlines.push(cur); cur = String(seg).trim(); }
            else cur = t2;
          });
          if (cur) nlines.push(cur);
          nlines.slice(0, 3).forEach(function (ln2, li2) {
            put(x, fit(x, ln2, bw - 44), M + bw - 22, by + bh + 28 + li2 * 24, { weight: 700, size: 15, color: '#64748b', align: 'right' });
          });
        }
      }
      /* تذييل */
      x.strokeStyle = '#e2e8f0'; x.lineWidth = 1.5;
      x.beginPath(); x.moveTo(M, PH - 84); x.lineTo(PW - M, PH - 84); x.stroke();
      put(x, 'مكتبة مكس MKTBTmix' + (code ? ' — فاتورة شراء ' + code : ''), PW - M, PH - 58,
        { weight: 800, size: 15, color: '#64748b', align: 'right' });
      put(x, 'صفحة ' + pageNo + ' من ' + pageCount, M, PH - 58, { weight: 800, size: 15, color: '#64748b', align: 'left' });
      out.push(o.c);
    }
    return out;
  }
  /* الصفحات → PDF واحد */
  function bkInvPdfBlob(data) {
    return new Promise(function (res, rej) {
      var go = function () {
        try {
          var pages = bkInvPdfPages(data);
          var imgs = [];
          pages.forEach(function (c) {
            var b64 = '', w = c.width, h = c.height;
            try { b64 = String(c.toDataURL('image/jpeg', 0.86)).split(',')[1] || ''; } catch (eD) {}
            /* بنفضّي الصفحة من الذاكرة بعد ما اتحولت صورة — الفواتير الكبيرة على الموبايل */
            try { c.width = 0; c.height = 0; } catch (eFree) {}
            if (b64) imgs.push({ w: w, h: h, pw: 595.28, ph: 841.89, b64: b64 });
          });
          if (!imgs.length) { rej(new Error('مش عارف أرسم صفحات الفاتورة')); return; }
          bkPagesToPdf(imgs).then(res, rej);
        } catch (e) { rej(e); }
      };
      var ready = Promise.resolve();
      try {
        if (document.fonts) {
          if (document.fonts.load) { try { document.fonts.load('900 32px Cairo'); document.fonts.load('700 17px Cairo'); } catch (eL) {} }
          if (document.fonts.ready) ready = document.fonts.ready;
        }
      } catch (eF) {}
      ready.then(go, go);
    });
  }
  /* الحفظ: بينزّل ملف PDF باسم الفاتورة (نفس مكان ملف الإكسل قبل كده) */
  async function bkInvoicePdfSave(silent) {
    var data = bkInvSheetData();
    if (!data || !data.checksOk) {
      try { bkUpStatus('⚠️ ' + ((data && data.message) || 'الفاتورة مش جاهزة')); } catch (eS0) {}
      bkInvToast('⚠️ ' + ((data && data.message) || 'الفاتورة مش جاهزة'), 'warn', 12000);
      return data;
    }
    data.code = String(NV.invCode || data.code || '').trim();
    data.when = String(NV.invWhen || '');
    var name = bkInvPdfFileName(data);
    bkInvToast('⏳ بجهّز ملف PDF للفاتورة…', 'saving', 0);
    try {
      var blob = await bkInvPdfBlob(data);
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (eR2) {} }, 5000);
      data.pdfName = name;
      data.pdfSize = blob.size;
      bkInvToast('📥 نزّل ملف PDF للفاتورة: ' + name + ' (' + Math.max(1, Math.round(blob.size / 1024)) + ' ك.ب)', 'ok', 12000);
      return data;
    } catch (e) {
      bkInvToast('⚠️ مش عارف أجهّز ملف PDF للفاتورة: ' + ((e && e.message) || e), 'warn', 14000);
      return { ok: false, message: 'فشل تجهيز PDF' };
    }
  }
  try { window.__bkOcrTotals = ocrTotalsPdf; window.__bkParseTotals = bkParseTotalsText; window.__bkApplyOcrTotals = bkApplyOcrTotals; } catch (eIT0) {}
  try {
    window.bkInvoiceSheetData = bkInvSheetData;
    window.bkInvoiceSheetXml = bkInvSheetXml;
    window.bkInvoiceState = function () { return NV; };
    window.bkInvDateFromLines = invDateFromLines;
    window.bkInvCodeFromLines = invCodeFromLines;
  /* [fix] كود الفاتورة الحالي — بيستخدمه الحفظ عشان يسمّي العمود بكود الفاتورة بدل اسم افتراضي مكرر */
  window.bkInvCodeNow = function () {
    try { return String(NV.invCode || invCodeFromLines(NV.lines || []) || '').trim(); } catch (e) { return ''; }
  };
  } catch (eI1) {}
  try { window.bkInvoicePdfSave = bkInvoicePdfSave; window.bkInvoicePdfBlob = bkInvPdfBlob; window.bkInvoicePdfPages = bkInvPdfPages; window.bkInvoicePdfFileName = bkInvPdfFileName; } catch (eI2) {}
  /* الاسم القديم بقى بيعمل PDF — عشان أي صفحة قديمة لسه بتنادي عليه */
  try { window.bkInvoiceExcelDownload = bkInvoicePdfSave; } catch (eI3) {}
  function applySnapshot(txt, pdfName) {
    var j = null;
    try { j = JSON.parse(txt); } catch (e) { bkUpStatus('⚠️ اللقطة مش JSON سليم.'); return; }
    try { bkOcrTotalsFromRepo(pdfName); } catch (eOF2) {}
    var rows = (j.rows || []).map(function (r) {
      return { code: String(r.code || ''), name: String(r.name || ''), qty: String(r.qty == null ? '1' : r.qty),
        pub: r.pub == null ? '' : fmt2(r.pub), cov: r.cov == null ? '' : fmt2(r.cov),
        invoicePub: (r.ip != null && String(r.ip) !== '') ? String(r.ip) : (r.pub == null ? '' : r.pub),
        pubName: r.pubName || '', subjName: r.subjName || '', gradeName: r.gradeName || '',
        disc: (r.disc == null || r.disc === '' ? 18 : Number(r.disc)), match: null, flag: 'ok', fromSnapshot: true };
    });
    if (!rows.length) { bkUpStatus('⚠️ اللقطة فاضية.'); return; }
    if (j.code) NV.invCode = String(j.code);
    NV.rows = rows;
    NV.colName = String(j.savedColumn || '') || buildColName(rows, []);
    renderPanel();
    bkInvToast('فاتورة محفوظة — القيم زي ما اتسجلت (عمود ' + NV.colName + ')', 'ok', 9000);
  }
  /* ===== الفواتير المحفوظة في ملف الأكسيل نفسه (مش من ذاكرة المتصفح) ===== */
  /* [merge-17] نقرا نفس ملف الأكسيل اللي شاشة الفواتير بتقراه (الدرايف لو متصل، وإلا مستودع جيت هب)،
     وإلا نسخة الموقع — عشان قايمة الفواتير المحفوظة تبقى واحدة في كل الشاشات. */
  function bkFreshSheetBytes() {
    var site = function () {
      return fetch('BookClac.xlsx?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('مش قادر أقرا ملف الأكسيل (' + r.status + ')');
        return r.arrayBuffer();
      });
    };
    var IO = window.__bkSheetIO;
    if (IO && IO.readSheetBytes) {
      try {
        return IO.readSheetBytes().then(function (r) {
          if (r && r.ok && r.bytes && r.bytes.length) return r.bytes;
          return site();
        }, function () { return site(); });
      } catch (eIO) {}
    }
    return site();
  }
  function bkNumOf(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; }
  function bkRound2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  /* [fix 1/1] أرقام الفاتورة: خانات التاب لو فيها أرقام، واللي ناقص/أصفار يتكمّل من السطور.
     الصافي = الإجمالي − الخصم، والمتبقي = الصافي + الرصيد السابق − المدفوع.
     (المستخدم، 1/1/2027: «نعتمد الأرقام الصحيحة بتاعتنا».) */
  function bkNormalizeInvTotals(inv) {
    if (!inv) return inv;
    var t = inv.totals || (inv.totals = {});
    var sum = 0;
    (inv.items || []).forEach(function (x) { sum += bkRound2((Number(x.qty) || 0) * (Number(x.price) || 0)); });
    sum = bkRound2(sum);
    inv.sumLines = sum;
    /* خانات التاب فاضية/أصفار (زي S283) → نحسب كل حاجة من السطور.
       لو التاب فيه أرقام (حتى خصم 0 زي صورة فاتورة S148) بنحترمها وما نخترعش خصم. */
    var total0 = bkNumOf(t['الإجمالي']), net0 = bkNumOf(t['الصافي']);
    var emptyBlock = !total0 && !net0;
    var total = total0 || sum;
    if (emptyBlock && total) { t['الإجمالي'] = total; }
    var disc = bkNumOf(t['خصم 2%'] != null ? t['خصم 2%'] : t['الخصم']);
    if (emptyBlock) { disc = total ? bkRound2(total * 0.02) : 0; if (total) t['خصم 2%'] = disc; }
    var netCalc = bkRound2(total - disc);
    var net = net0;
    var netFixed = false;
    if (total && (!net || Math.abs(net - netCalc) > 0.5)) { net = netCalc; t['الصافي'] = net; netFixed = true; }
    var paid = bkNumOf(t['المدفوع']), prev = bkNumOf(t['رصيد سابق']);
    var restCalc = bkRound2(net + prev - paid);
    var rest = bkNumOf(t['المتبقي']);
    if (total && (!rest || netFixed || Math.abs(rest - restCalc) > 0.5)) t['المتبقي'] = restCalc;
    return inv;
  }
  /* كل تاب فاتورة شراء في الملف → رقمه وتاريخه وعميله وسطوره وأرقامه */
  function bkParseSavedInvoices(wb) {
    var out = [];
    (wb.SheetNames || []).forEach(function (nm) {
      if (String(nm).indexOf('شراء') !== 0) return;
      var ws = wb.Sheets[nm]; if (!ws) return;
      var rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: '' });
      var inv = { tab: String(nm), no: '', date: '', time: '', branch: '', client: '', items: [], totals: {} };
      var startItem = -1;
      for (var i = 0; i < rows.length; i++) {
        var r = (rows[i] || []).map(function (x) { return String(x == null ? '' : x).trim(); });
        if (startItem < 0 && r[0] === 'م' && (r[1] === 'كود' || r[2] === 'اسم الصنف')) { startItem = i + 1; continue; }
        if (startItem < 0) {
          if (r[0] === 'رقم الفاتورة') { inv.no = r[1] || ''; inv.date = r[4] || ''; }
          else if (r[0] === 'الساعة') { inv.time = r[1] || ''; inv.branch = r[4] || ''; }
          else if (r[0] === 'العميل') inv.client = r[1] || '';
          continue;
        }
        var lab = r[0] || '';
        if (lab === 'الإجمالي' || lab === 'الصافي' || lab === 'المدفوع' || lab === 'رصيد سابق' || lab === 'المتبقي' || lab === 'فرق الرصيد' || lab.indexOf('خصم') === 0) {
          inv.totals[lab] = bkNumOf(r[5]);
          continue;
        }
        if (!r[2]) continue;
        inv.items.push({ code: r[1] || '', name: r[2], qty: bkNumOf(r[3]), price: bkNumOf(r[4]) });
      }
      if (inv.items.length) { try { bkNormalizeInvTotals(inv); } catch (eNT) {} out.push(inv); }
    });
    out.sort(function (a, b) {
      var na = parseInt(String(a.no).replace(/\D/g, ''), 10) || 0, nb = parseInt(String(b.no).replace(/\D/g, ''), 10) || 0;
      if (nb !== na) return nb - na;
      return String(b.tab).localeCompare(String(a.tab), 'ar');
    });
    return out;
  }
  /* فتح فاتورة من الملف المحفوظ: السطور والأسعار والكميات والتصنيف من الملف نفسه */
  function bkOpenSavedInvoice(inv) {
    if (!inv) return;
    var catByCode = {}, catByName = {};
    data().forEach(function (it) {
      if (!it) return;
      var c = String(it.itemCode == null ? '' : it.itemCode).trim(); if (c) catByCode[c] = it;
      var n1 = nvNorm(it.rawName || ''), n2 = nvNorm(it.title || '');
      if (n1) catByName[n1] = it;
      if (n2 && !catByName[n2]) catByName[n2] = it;
    });
    var rows = (inv.items || []).map(function (x) {
      var it = catByCode[String(x.code || '').trim()] || catByName[nvNorm(x.name)] || null;
      var price = Math.round((Number(x.price) || 0) * 10) / 10;
      return {
        code: String(x.code || ''), name: String(x.name || ''), qty: String(x.qty == null ? '' : x.qty),
        pub: price, cov: '', invoicePub: price,
        pubName: it ? String(it.publisher || '') : '',
        subjName: it ? String(it.subject || '') : '',
        gradeName: it ? String(it.grade || '') : '',
        disc: (it && it.publisherDiscount != null) ? Number(it.publisherDiscount) : '',
        match: it || null, flag: 'ok', fromSavedFile: true
      };
    });
    var before = (NV.rows || []).filter(function (r) { return String((r && r.name) || '').trim(); }).length;
    NV.rows = rows;
    NV.colName = String(inv.tab);
    /* [fix] تسجيل اسم الفاتورة زي loadFile — عشان عارض صورة الفاتورة يلاقي صورتها في درايف «الفواتير» */
    try { NV.fileName = String(inv.fileName || inv.tab || inv.no || ''); } catch (eFN) {}
    var __codeFor = String(inv.no || '').trim();
    if (!__codeFor) { var __mmC = String(inv.tab).match(/([A-Za-z]*-?\d+)\s*$/); __codeFor = __mmC ? __mmC[1] : ''; }
    try { NV.invCode = __codeFor; } catch (e0) {}
    renderPanel();
    if (String(NV.colName || '') !== String(inv.tab)) NV.colName = String(inv.tab);
    var t = inv.totals || {};
    var setv = function (id, v) {
      var el = document.getElementById(id);
      if (!el || v == null || !isFinite(Number(v))) return;
      try {
        var d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        d.set.call(el, String(v));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (eS) {}
    };
    setv('bkTotTotal', t['الإجمالي']); setv('bkTotDisc', t['خصم 2%'] || t['الخصم']); setv('bkTotNet', t['الصافي']);
    setv('bkTotPaid', t['المدفوع']); setv('bkTotPrev', t['رصيد سابق']); setv('bkTotRest', t['المتبقي']);
    var msg = '📄 ' + inv.tab + ' من الملف المحفوظ — ' + rows.length + ' صنف';
    if (before && before !== rows.length) msg += ' (كان في المتصفح ' + before + ' سطر — المحفوظ في الأكسيل هو اللي اتعرض)';
    try { bkInvToast(msg, 'ok', 15000); } catch (eT) {}
  }
  function bkNvFillSavedList(el) {
    if (!el) return;
    el.innerHTML = 'بجيب الفواتير من الملف المحفوظ…';
    (async function () {
      var wb = null;
      try {
        try { await window.__bkLib('xlsx'); } catch (eL) {}
        if (!window.XLSX) throw new Error('قارئ الأكسيل مش متحمّل');
        var buf = await bkFreshSheetBytes();
        wb = window.XLSX.read(buf, { type: 'array' });
      } catch (e) {
        el.innerHTML = '<div style="font-weight:900;color:#b45309">⚠️ مش قادر أقرا الملف المحفوظ: ' + esc(String((e && e.message) || e)) + '</div>';
        return;
      }
      var list = [];
      try { list = bkParseSavedInvoices(wb); } catch (eP2) { list = []; }
      if (!list.length) { el.innerHTML = '<div style="font-weight:800;color:#b45309">مفيش تاب فاتورة محفوظ في الملف لحد دلوقتي.</div>'; return; }
      el.innerHTML = list.map(function (x, i) {
        var t = x.totals || {};
        var meta = [];
        if (x.no) meta.push('#' + x.no);
        if (x.date) meta.push('📅 ' + x.date);
        meta.push(x.items.length + ' صنف');
        if (t['الصافي']) meta.push('صافي ' + t['الصافي']);
        if (t['المتبقي']) meta.push('متبقي ' + t['المتبقي']);
        return '<button type="button" data-saved="' + i + '" style="display:block;width:100%;text-align:right;border:1.5px solid #6ee7b7;border-radius:12px;background:#f0fdf4;font-family:inherit;font-weight:900;font-size:13px;padding:11px;margin-bottom:8px;color:#0f172a">'
          + '<span style="color:#065f46">' + esc(x.tab) + '</span>'
          + '<span style="display:block;font-size:10.5px;color:#64748b;font-weight:800;margin-top:3px">' + esc(meta.join(' · ')) + (x.client ? ' · عميل: ' + esc(x.client) : '') + '</span></button>';
      }).join('');
      el.querySelectorAll('[data-saved]').forEach(function (b) {
        b.onclick = function () {
          var inv = list[Number(b.getAttribute('data-saved'))];
          try { if (window.__bkCloseLast38) window.__bkCloseLast38(); } catch (eC38) {}
          try { localStorage.setItem('bkLastInvName', String(inv.tab)); } catch (eLS) {}
          try { bkOpenSavedInvoice(inv); } catch (eO) { try { bkToast('مش قادر أفتح الفاتورة: ' + ((eO && eO.message) || ''), 'warn', 9000); } catch (e2) {} }
        };
      });
    })();
  }
  /* القايمة: الأول الفواتير المحفوظة في الأكسيل، وتحتها ملفات القراءة القديمة */
  function bkFillLastList() {
    var listEl = document.getElementById('bkLastList');
    if (!listEl) return;
    listEl.innerHTML = '<div style="font-weight:900;color:#065f46;margin-bottom:6px">📄 فواتير محفوظة في ملف الأكسيل</div>'
      + '<div id="bkLastSaved" style="font-size:12px;font-weight:800;color:#475569">بجيب الفواتير من الملف المحفوظ…</div>'
      + '<div style="border-top:1px dashed #cbd5e1;margin:10px 0 8px"></div>'
      + '<div style="font-weight:900;color:#334155;margin-bottom:6px">📥 ملفات قراءة (اختياري)</div>'
      + '<div id="bkLastFiles" style="font-size:12px;font-weight:800;color:#475569"></div>';
    bkNvFillSavedList(document.getElementById('bkLastSaved'));
    try { bkFillLastFiles(document.getElementById('bkLastFiles')); } catch (eF) {}
  }
  /* [merge-17] زرار «📂 آخر فاتورة» بقى يفتح نافذة 38 — النافذة الواحدة اللي فيها آخر 3 فواتير
     وكل الفواتير المحفوظة في الأكسيل وقسم «ملفات قراءة». نافذة 17 اتشالت خلاص. */
  function openLastInvoices() {
    try {
      if (window.bkAiSwitch && window.bkAiSwitch.open) { window.bkAiSwitch.open(); return; }
    } catch (eO38) {}
    try { bkToast('نافذة آخر الفواتير مش جاهزة — حدّث الصفحة', 'warn', 9000); } catch (eO39) {}
  }
  /* بناء/تحديث قايمة «آخر الفواتير» — بتتنادى وقت الفتح وكل مرة نخلص حفظ فاتورة */
  /* حذف ملف قراءة من مخزنه (الدرايف لو متصل، وإلا مستودع الفواتير على GitHub) */
  function bkDeleteReadingFile(name) {
    var nm = String(name || '').trim();
    if (!nm) return Promise.resolve({ ok: false, message: 'اسم الملف فاضي' });
    if (!bkDriveReady()) return Promise.resolve({ ok: false, message: 'الدرايف مش متصل — سجّل الاتصال من 🔑 المفاتيح' });
    /* الفواتير بقت على الدرايف: بنجرب deleteFile، ولو الجسر مش بيدعمها بنفضّي المحتوى ونسجّله منسي */
    return bkD('deleteFile', { folder: bkDriveFolder('invoices'), name: nm }).then(function (r) {
      if (r && r.ok) { bkNvForgetLocalInvoice(nm); return { ok: true, where: 'drive' }; }
      var err = String((r && (r.error || r.message)) || '');
      return bkD('writeRows', { name: nm, json: '{"rows":[],"deleted":true,"clearedAt":"' + Date.now() + '"}' }).then(function (w) {
        bkNvForgetLocalInvoice(nm);
        if (w && w.ok) return { ok: true, where: 'drive-blank', note: err };
        return { ok: false, message: err || (w && (w.error || w.message)) || 'الدرايف ماردّش' };
      }, function (e) { return { ok: false, message: err || String((e && e.message) || e) }; });
    }, function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }
  /* نسيان أي أثر محلي لملف فاتورة معيّن */
  function bkNvForgetLocalInvoice(name) {
    var nm = String(name || '').trim();
    var base = nm.replace(/\.(saved|pdf)?\.?rows\.json$/i, '').replace(/\.saved\.json$/i, '');
    try {
      var f = String(localStorage.getItem('bkLastInvFile') || '');
      var n = String(localStorage.getItem('bkLastInvName') || '');
      if (!nm || f === base || f === nm || n === base || n === nm) {
        localStorage.removeItem('bkLastInvFile');
        localStorage.removeItem('bkLastInvName');
      }
    } catch (e) {}
    try {
      var cl = JSON.parse(localStorage.getItem('bkInvClearedNames') || '[]') || [];
      cl.push(base); cl.push(nm);
      localStorage.setItem('bkInvClearedNames', JSON.stringify(cl.slice(-200)));
    } catch (e2) {}
  }
  /* كل مفاتيح الفاتورة في المتصفح — مع الحفاظ على مفاتيح الاتصال والإعدادات */
  var BK_KEEP_KEYS = ['bkDriveUrl', 'bkDriveKey', 'bkInboxRepo', 'bkInboxToken', 'offersGhToken', 'bkPubDisc',
    'bkSettings', 'bkAfterReset', 'bkAdminDisc', 'bkImgPct2', 'bkScanOpts', 'editToolsFolded', 'mktb_cart'];
  function bkNvClearInvoiceKeys() {
    var removed = [];
    try {
      var keep = {};
      BK_KEEP_KEYS.forEach(function (k) { keep[k] = 1; });
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
      keys.forEach(function (k) {
        if (!k) return;
        if (keep[k]) return;
        var isInv = /^bk/i.test(k) || /rows\.json/i.test(k);
        if (!isInv) return;
        try { localStorage.removeItem(k); removed.push(k); } catch (e) {}
      });
    } catch (e2) {}
    return removed;
  }
  /* مفتاح مقارنة أسماء الفواتير (من غير امتداد، ومن غير فروق الهمزات/التاء) */
  function bkInvKey(n) {
    return String(n == null ? '' : n)
      .replace(/\.(pdf|xlsx|xls|jpe?g|png)$/i, '')
      .replace(/[\u200e\u200f\u061c\u0640\u00a0]/g, '')
      .replace(/[\u0623\u0625\u0622]/g, '\u0627')
      .replace(/\u0649/g, '\u064a').replace(/\u0629/g, '\u0647')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  /* اسم الفاتورة من غير الامتداد: S283-29-12-2026 (من .pdf أو .xlsx أو .rows.json) */
  function bkInvBaseOf(n) {
    return String(n == null ? '' : n)
      .replace(/\.rows\.json$/i, '').replace(/\.saved\.json$/i, '')
      .replace(/\.(pdf|xlsx|xls|jpe?g|png)$/i, '');
  }
  /* كود الفاتورة وتاريخها من اسم الملف: S283-29-12-2026 */
  function bkInvNameParts(n) {
    var b = bkInvBaseOf(n).replace(/^inv-/, '').replace(/^فاتورة\s*/, '');
    /* الوقت في آخر الاسم (زي S352-01-01-2027-0407) بيتشال قبل تفكيك التاريخ —
       عشان تقدر تجيب أكتر من فاتورة في نفس اليوم، والكود والتاريخ يتقروا صح */
    b = b.replace(/[-_\s]+\d{3,4}$/, '');
    var m = b.match(/^(.*?)[-_\s]*?(\d{1,2})-(\d{1,2})-(\d{4})$/);
    if (m) return { code: String(m[1]).replace(/[-_\s]+$/, '') || b, when: ('0' + m[2]).slice(-2) + '/' + ('0' + m[3]).slice(-2) + '/' + m[4] };
    return { code: b, when: '' };
  }
  /* فتح ملف الفاتورة (PDF) اللي في «الفواتير» */
  function bkOpenInvoicePdf(name) {
    var nm = String(name || '').trim();
    if (!nm) return;
    var getb = window.__bkGhBytes;
    if (!getb) { try { bkToast('عارض الـPDF مش متاح هنا — افتح الفاتورة من زرار الصورة', 'warn', 9000); } catch (e0) {} return; }
    try { bkToast('⏳ بجيب ملف الفاتورة…', 'saving', 0); } catch (e1) {}
    getb('invoices/' + nm).then(function (g) {
      if (!g || !g.ok) { try { bkToast('مش عارف أحمّل الـPDF: ' + ((g && g.message) || ''), 'warn', 10000); } catch (e2) {} return; }
      var blob = new Blob([g.bytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e3) {} }, 2000);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e4) {} }, 120000);
      try { bkToast('📄 ' + nm, 'ok', 7000); } catch (e5) {}
    }, function (e) { try { bkToast('مش عارف أحمّل الـPDF: ' + String((e && e.message) || e), 'warn', 10000); } catch (e6) {} });
  }
  function bkFillLastFiles(listEl) {
    if (!listEl) return;
    listEl.innerHTML = 'بجيب القائمة…';
    bkGhList('invoices').then(function (r) {
      if (!r.ok) { listEl.innerHTML = '⚠️ ' + esc(r.message || 'مش عارف أقرا القائمة') + '<br>راجع إعداد 📤 (المستودع/المفتاح).'; return; }
      /* ملف الفاتورة بقى PDF: القايمة بتعرض كل ملفات الفواتير اللي في «الفواتير» —
         ملف الـPDF نفسه، ولو معاه ملف قراءة (‎.rows.json) بيتلمّوا في سطر واحد.
         سطور الفواتير المسجّلة (‎.saved.json) بتتشال من العرض زي الأول. */
      var savedNames = [];
      /* «إعادة مصنع» بتمسح القايمة منطقيًا: أي فاتورة كانت موجودة وقت الإعادة بتتشال من العرض
         (الملفات نفسها ممكن تكون على الدرايف اللي الحذف منه مش متاح) */
      var gone = {};
      /* قاعدة المستخدم: طول ما ملف الفاتورة موجود، الفاتورة تفضل ظاهرة —
         الإخفاء يبقى للحذف الفعلي بس. فقايمة «الممسوح» مش بتخفي أي ملف لسه موجود. */
      var goneApplies = true;
      if (goneApplies) {
        try { (JSON.parse(localStorage.getItem('bkInvClearedNames') || '[]') || []).forEach(function (n) { gone[String(n)] = 1; }); } catch (eG) {}
      }
      savedNames = savedNames.filter(function (f) { return !gone[f.name]; });
      var allFiles = (r.items || []).filter(function (f) { return !gone[f.name]; });
      var pdfFiles = allFiles.filter(function (f) { return /\.pdf$/i.test(f.name) && !/^card-/i.test(f.name); });
      var rowsFiles = allFiles.filter(function (f) { return /\.rows\.json$/i.test(f.name); });
      var pdfByBase = {}, pdfItem = {};
      pdfFiles.forEach(function (f) { pdfByBase[bkInvKey(bkInvBaseOf(f.name))] = f.name; pdfItem[bkInvKey(bkInvBaseOf(f.name))] = f; });
      var entries = [], seenBase = {};
      rowsFiles.forEach(function (f) {
        var b = bkInvKey(bkInvBaseOf(f.name));
        seenBase[b] = 1;
        entries.push({ rows: f.name, pdf: pdfByBase[b] || '', sort: f.name, updated: (pdfItem[b] && pdfItem[b].updated) || f.updated || '' });
      });
      pdfFiles.forEach(function (f) {
        var b = bkInvKey(bkInvBaseOf(f.name));
        if (seenBase[b]) return;
        seenBase[b] = 1;
        entries.push({ rows: '', pdf: f.name, sort: f.name, updated: f.updated || '' });
      });
      /* الأحدث الأول (وقت آخر تعديل الملف)، ولو مفيش تاريخ نرتب بالاسم */
      entries.sort(function (a, b) {
        var ta = a.updated ? Date.parse(a.updated) : NaN, tb = b.updated ? Date.parse(b.updated) : NaN;
        if (isFinite(ta) && isFinite(tb) && ta !== tb) return tb - ta;
        return a.sort < b.sort ? 1 : -1;
      });
      var names = entries.slice(0, 6);
      if (!names.length && !savedNames.length) {
        var where = bkDriveReady() ? 'الدرايف' : 'مستودع GitHub';
        var extra = bkDriveReady()
          ? 'الدرايف متصل والقايمة رجعت ' + (r.items ? r.items.length : 0) + ' ملف، بس مفيش فيها ملفات فواتير (.pdf أو .rows.json).'
          : 'اتصال الدرايف مش متسجل على الجهاز. سجّله مرة واحدة: زر «🔑 المفاتيح» (وضع الأدمن) → قسم «☁️ اتصال الدرايف» → الصق رابط السكريبت (بينتهي بـ /exec) والمفتاح → «💾 حفظ» → «🔌 اختبار الاتصال». بعدها القايمة والصورة بيشتغلوا.';
        listEl.innerHTML = '<div style="font-weight:900;color:#b45309;margin-bottom:6px">مفيش فواتير في المخزن (' + where + ')</div><div style="font-size:11px;line-height:1.8">' + esc(extra) + '</div>';
        return;
      }
      var chain = Promise.resolve(), out = [];
      savedNames.forEach(function (f) {
        chain = chain.then(function () {
          return bkGhGet('invoices/' + f.name).then(function (g) {
            var info = { name: f.name, text: g.ok ? g.text : '', code: '', when: '', n: 0, saved: true, col: '', pdf: '', rows: f.name };
            if (g.ok) {
              try {
                var j = JSON.parse(g.text);
                info.code = j.code || ''; info.n = (j.rows || []).length;
                info.when = (j.date || '') + (j.time ? ' ' + j.time : '');
                info.col = j.savedColumn || '';
              } catch (e) {}
            }
            out.push(info);
          }, function () { out.push({ name: f.name, text: '', code: '', when: '', n: 0, saved: true, col: '', pdf: '', rows: f.name }); });
        });
      });
      names.forEach(function (f) {
        chain = chain.then(function () {
          var nm = f.rows || f.pdf;
          var parts = bkInvNameParts(nm);
          if (!f.rows) {
            /* ملف فاتورة PDF من غير ملف قراءة — بيتعرض ويتفتح زي ما هو */
            out.push({ name: f.pdf, text: '', code: parts.code, when: parts.when, n: 0, saved: false, col: '', pdf: f.pdf, rows: '' });
            return;
          }
          return bkGhGet('invoices/' + f.rows).then(function (g) {
            var info = { name: f.rows, text: g.ok ? g.text : '', code: '', when: '', n: 0, saved: false, col: '', pdf: f.pdf || '', rows: f.rows };
            if (g.ok) {
              try {
                var j = JSON.parse(g.text);
                info.code = j.code || ''; info.n = (j.rows || []).length;
                info.when = (j.date || '') + (j.time ? ' ' + j.time : '');
              } catch (e) {}
            }
            if (!info.code) info.code = parts.code;
            if (!info.when) info.when = parts.when;
            out.push(info);
          }, function () { out.push({ name: f.rows, text: '', code: parts.code, when: parts.when, n: 0, saved: false, col: '', pdf: f.pdf || '', rows: f.rows }); });
        });
      });
      chain.then(function () {
        listEl.innerHTML = out.map(function (x, i) {
          var title = (x.code ? x.code : bkInvBaseOf(x.name));
          var badge = x.saved
            ? '<span style="display:inline-block;margin-inline-start:6px;font-size:10px;font-weight:900;color:#065f46;background:#d1fae5;border:1px solid #6ee7b7;border-radius:8px;padding:1px 6px">✓ تم التسجيل' + (x.col ? ': ' + esc(x.col) : '') + '</span>'
            : (x.pdf ? '<span style="display:inline-block;margin-inline-start:6px;font-size:10px;font-weight:900;color:#7c2d12;background:#ffedd5;border:1px solid #fdba74;border-radius:8px;padding:1px 6px">📄 PDF' + (x.rows ? '' : ' — من غير قراءة') + '</span>' : '');
          var sub = (x.pdf ? x.pdf : x.name) + (x.n ? ' — ' + x.n + ' صنف' : '');
          var del = x.pdf
            ? ''   /* ملف الفاتورة نفسه مش بيتحذف من هنا */
            : '<button type="button" data-del="' + i + '" title="حذف ملف القراءة نهائيًا" style="flex:0 0 40px;border:1.5px solid #fca5a5;border-radius:12px;background:#fef2f2;color:#b91c1c;font-family:inherit;font-weight:900;font-size:15px;cursor:pointer">✕</button>';
          return '<div style="display:flex;gap:6px;align-items:stretch;margin-bottom:8px">'
            + '<button type="button" data-last="' + i + '" style="flex:1;min-width:0;text-align:right;border:1.5px solid ' + (x.saved ? '#6ee7b7' : (x.pdf ? '#fdba74' : '#94a3b8')) + ';border-radius:12px;background:' + (x.saved ? '#f0fdf4' : '#fff') + ';font-family:inherit;font-weight:900;font-size:13px;padding:11px;color:#0f172a">' +
            '<span style="color:#065f46">' + esc(title) + '</span>' + (x.when ? ' — ' + esc(x.when) : '') + badge +
            '<span style="display:block;font-size:10.5px;color:#64748b;font-weight:800;margin-top:3px">' + esc(sub) + '</span></button>'
            + del + '</div>';
        }).join('');
        listEl.querySelectorAll('[data-last]').forEach(function (b) {
          b.onclick = function () {
            var x = out[Number(b.getAttribute('data-last'))];
            if (!x) return;
            var base = bkInvBaseOf(x.name);
            try { localStorage.setItem('bkLastInvFile', base); } catch (eLS) {}
            try { localStorage.setItem('bkLastInvName', base); } catch (eLS2) {}
            /* ملف قراءة موجود: نفتح سطوره زي الأول (وبنجيب إجماليات الـPDF بتاعه) */
            if (x.text) {
              try { if (window.__bkCloseLast38) window.__bkCloseLast38(); } catch (eC39) {}
              if (x.saved) { applySnapshot(x.text, x.pdf || (base + '.pdf')); }
              else { applyRowsJson(x.text, x.pdf || (base + '.pdf')); }
              return;
            }
            /* مفيش قراءة: نفتح ملف الفاتورة نفسه (PDF) */
            if (x.pdf) { bkOpenInvoicePdf(x.pdf); return; }
            listEl.innerHTML = '⚠️ مش عارف أحمّل الملف.';
          };
        });
        listEl.querySelectorAll('[data-del]').forEach(function (db) {
          db.onclick = function (ev) {
            if (ev) { ev.preventDefault(); ev.stopPropagation(); }
            var x = out[Number(db.getAttribute('data-del'))];
            if (!x) return;
            var okd = false;
            try { okd = window.confirm('هيتشال «' + x.name + '» من مخزن الفواتير نهائيًا. متأكد؟'); } catch (eD0) { okd = false; }
            if (!okd) return;
            db.disabled = true; db.textContent = '…';
            bkDeleteReadingFile(x.name).then(function (r) {
              if (!r || !r.ok) { try { bkToast('مش قادر أحذف الملف: ' + ((r && r.message) || ''), 'warn', 10000); } catch (eD1) {} db.disabled = false; db.textContent = '✕'; return; }
              bkNvForgetLocalInvoice(String(x.name));
              try { bkToast('🗑 اتشال الملف: ' + x.name, 'ok', 9000); } catch (eD2) {}
              try { bkFillLastList(); } catch (eD3) {}
            });
          };
        });
      });
    });
  }
  /* تحديث القايمة لو مفتوحة + إعادة تحميل صورة الفاتورة بعد الحفظ */
  window.__bkRefreshLastList = function () {
    try {
      var open38 = !!(window.bkAiSwitch && window.bkAiSwitch.isOpen && window.bkAiSwitch.isOpen());
      if (open38 && document.getElementById('bkLastList')) bkFillLastList();
    } catch (e) {}
  };
  window.__bkReloadInvImage = function (nm) {
    try {
      if (nm) { try { delete IMG.pathCache[nm]; } catch (e1) {} }
      var p = document.getElementById('bkNiImgPane');
      if (p && p.style.display !== 'none') { IMG.ready = false; IMG.name = ''; IMG.doc = null; loadImg(nm || imgName()); }
    } catch (e) {}
  };

  /* ================= رفع الفاتورة للمراجعة (PDF → المستودع → ملف السطور) ================= */
  function bkGhPut(path, b64, msg) {
    if (bkDriveReady()) {
      var dName = bkBaseName(path), dFolder = bkDriveFolder(path);
      if (/\.json$/i.test(dName)) {
        return bkD('writeRows', { name: dName, json: bkUtf8FromB64(b64) }).then(function (r) {
          if (!r || !r.ok) return { ok: false, message: (r && (r.error || r.message)) || 'فشل الحفظ على الدرايف' };
          return { ok: true, sha: '', id: r.id };
        }, function (e) { return { ok: false, message: String(e && e.message || e) }; });
      }
      var dOp = (dFolder === '\u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062a') ? 'uploadCard' : 'uploadInvoice';
      var dMime = /\.pdf$/i.test(dName) ? 'application/pdf' : 'image/jpeg';
      return bkD(dOp, { name: dName, b64: b64, mime: dMime }).then(function (r) {
        if (!r || !r.ok) return { ok: false, message: (r && (r.error || r.message)) || 'فشل الرفع على الدرايف' };
        return { ok: true, sha: '', id: r.id };
      }, function (e) { return { ok: false, message: String(e && e.message || e) }; });
    }
    return Promise.resolve({ ok: false, message: 'الدرايف مش متصل — سجّل الاتصال من زر 🔑 المفاتيح ← ☁️ اتصال الدرايف' });
  }
  function bkGhGet(path) {
    if (bkDriveReady()) {
      return bkD('getFile', { folder: bkDriveFolder(path), name: bkBaseName(path) }).then(function (r) {
        if (!r || !r.ok) {
          var msg = (r && (r.error || r.message)) || 'الملف مش موجود على الدرايف';
          return { ok: false, missing: /مش موجود/.test(String(msg)), message: msg };
        }
        return { ok: true, text: bkUtf8FromB64(r.b64), size: r.size };
      }, function (e) { return { ok: false, message: String(e && e.message || e) }; });
    }
    return Promise.resolve({ ok: false, message: 'الدرايف مش متصل — سجّل الاتصال من زر 🔑 المفاتيح ← ☁️ اتصال الدرايف' });
  }
  /* ===== نسخة احتياطية في مستودع bookclac-inbox (الدرايف هو الأساس) ===== */
  var BK_BACKUP_REPO = 'mktbmix/bookclac-inbox';
  var BK_BACKUP_ST = { warned: 0, repoOk: null };
  function bkBackupTok() { try { return localStorage.getItem('bkInboxToken') || localStorage.getItem('offersGhToken') || ''; } catch (e) { return ''; } }
  function bkBackupSkip(name) {
    var n = String(name || '');
    return /temp/i.test(n) || /__bk_probe__/i.test(n);
  }
  function bkBackupHdr(extra) {
    var h = { 'Authorization': 'Bearer ' + bkBackupTok(), 'Accept': 'application/vnd.github+json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function bkBackupWarn(m) {
    try { if (BK_BACKUP_ST.warned) return; BK_BACKUP_ST.warned = 1; bkToast('⚠️ النسخة الاحتياطية على bookclac-inbox مش شغالة: ' + (m || ''), 'warn', 15000); } catch (e) {}
  }
  /* المستودع لازم يكون خاص — لو مش موجود بننشئه private */
  function bkEnsureBackupRepo() {
    if (!bkBackupTok()) return Promise.resolve({ ok: false, message: 'مفيش مفتاح للمستودع' });
    return fetch('https://api.github.com/repos/' + BK_BACKUP_REPO, { headers: bkBackupHdr(), cache: 'no-store' })
      .then(function (r) {
        if (r.ok) return r.json().then(function (j) { BK_BACKUP_ST.repoOk = true; return { ok: true, created: false, isPrivate: !!(j && j.private) }; }, function () { return { ok: true }; });
        if (r.status !== 404) return { ok: false, message: 'HTTP ' + r.status };
        return fetch('https://api.github.com/user/repos', {
          method: 'POST', headers: bkBackupHdr({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ name: 'bookclac-inbox', private: true, description: 'نسخة احتياطية تلقائية لملفات مكتبة مكس (الأساس على الدرايف)', auto_init: true })
        }).then(function (r2) {
          if (r2.ok) { BK_BACKUP_ST.repoOk = true; return { ok: true, created: true, isPrivate: true }; }
          return r2.text().then(function (t) { return { ok: false, message: 'مش قادر أنشئ المستودع: ' + String(t).slice(0, 120) }; });
        });
      }, function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }
  /* نسخ ملف واحد للمستودع (مش بنوقف الحفظ لو فشلت) */
  function bkBackupPut(path, b64, msg) {
    if (bkBackupSkip(path)) return Promise.resolve({ ok: true, skipped: true });
    if (!bkBackupTok()) return Promise.resolve({ ok: false, message: 'مفيش مفتاح' });
    return bkEnsureBackupRepo().then(function (e0) {
      if (!e0.ok) { bkBackupWarn(e0.message); return e0; }
      var api = 'https://api.github.com/repos/' + BK_BACKUP_REPO + '/contents/' + path;
      return fetch(api + '?ref=main&t=' + Date.now(), { headers: bkBackupHdr(), cache: 'no-store' })
        .then(function (g) {
          var body = { message: msg || ('backup ' + path), content: b64, branch: 'main' };
          return g.ok ? g.json().then(function (j) { if (j && j.sha) body.sha = j.sha; return body; }, function () { return body; }) : body;
        })
        .then(function (body) {
          return fetch(api, { method: 'PUT', headers: bkBackupHdr({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) });
        })
        .then(function (r) {
          if (r.ok) return { ok: true };
          return r.text().then(function (t) { bkBackupWarn('HTTP ' + r.status + ' ' + String(t).slice(0, 80)); return { ok: false, message: 'HTTP ' + r.status }; });
        }, function (e) { bkBackupWarn(String((e && e.message) || e)); return { ok: false, message: String((e && e.message) || e) }; });
    });
  }
  /* ===== النسخة الاحتياطية الأسبوعية: صباح الجمعة (بتوقيت القاهرة) — مش بعد كل حفظ ===== */
  var BK_BACKUP_LAST_KEY = 'bkLastBackupAt';
  function bkIsFridayMorning() {
    try {
      var now = new Date();
      var cairo = new Date(now.toLocaleString('en-US', { timeZone: 'Africa/Cairo' }));
      return cairo.getDay() === 5 && cairo.getHours() >= 6;   /* الجمعة من 6 الصبح */
    } catch (e) {
      var d = new Date();
      return d.getDay() === 5 && d.getHours() >= 6;
    }
  }
  function bkBackupDue() {
    var last = 0;
    try { last = parseInt(localStorage.getItem(BK_BACKUP_LAST_KEY) || '0', 10) || 0; } catch (e) { last = 0; }
    if (last && (Date.now() - last) < 6.5 * 24 * 3600 * 1000) return false;   /* اتعملت خلال الأسبوع */
    return bkIsFridayMorning();
  }
  function bkBytesToB64b(u8) {
    var out = '', chunk = 0x8000;
    for (var i = 0; i < u8.length; i += chunk) out += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    return btoa(out);
  }
  function bkWeeklyBackup(force) {
    if (!bkBackupTok()) return Promise.resolve({ ok: false, message: 'مفيش مفتاح' });
    if (!force && !bkBackupDue()) return Promise.resolve({ ok: true, skipped: true });
    var done = 0, failed = 0, skipped = 0;
    return bkEnsureBackupRepo().then(function (e0) {
      if (!e0.ok) { bkBackupWarn(e0.message); return { ok: false, message: e0.message }; }
      /* ملفات الفواتير من الدرايف */
      return bkD('listFiles', { folder: bkDriveFolder('invoices') }).then(function (r) {
        var items = (r && r.ok && r.items) ? r.items : [];
        var chain = Promise.resolve();
        items.forEach(function (f) {
          var nm = String((f && f.name) || '');
          if (!nm) return;
          if (bkBackupSkip(nm)) { skipped++; return; }
          chain = chain.then(function () {
            return bkD('getFile', { folder: bkDriveFolder('invoices'), name: nm }).then(function (g) {
              if (!g || !g.ok) { failed++; return; }
              return bkBackupPut('invoices/' + nm, String(g.b64 || ''), 'backup weekly ' + nm).then(function (res) {
                if (res && res.ok) done++; else failed++;
              });
            });
          });
        });
        /* ملف الأكسيل اللي في الصفحة */
        return chain.then(function () {
          var bytes = (typeof originalExcelData !== 'undefined' && originalExcelData) ? originalExcelData : null;
          if (!bytes || !bytes.length) return null;
          return bkBackupPut('BookClac.xlsx', bkBytesToB64b(new Uint8Array(bytes)), 'backup weekly workbook').then(function (res) {
            if (res && res.ok) done++; else failed++;
          });
        });
      });
    }).then(function () {
      try { localStorage.setItem(BK_BACKUP_LAST_KEY, String(Date.now())); } catch (eL) {}
      try { bkToast('☁️ النسخة الاحتياطية الأسبوعية: ' + done + ' ملف اترفع' + (skipped ? ' · ' + skipped + ' temp مستثنى' : '') + (failed ? ' · ' + failed + ' فشل' : ''), 'ok', 15000); } catch (eT) {}
      return { ok: true, done: done, failed: failed, skipped: skipped };
    });
  }
  try { window.bkFillLastList = bkFillLastList; window.bkNormalizeInvTotals = bkNormalizeInvTotals; } catch (eLL) {}
  try { window.bkPubDiscOf = bkPubDiscOf; window.bkPubDiscMap = bkPubDiscMap; window.bkPubDiscSeed = bkPubDiscSeed; } catch (ePD3) {}
  try { window.__bkWeeklyBackup = bkWeeklyBackup; } catch (eWB) {}
  try { window.__bkBackupPut = bkBackupPut; window.__bkEnsureBackupRepo = bkEnsureBackupRepo; } catch (eBK) {}
  /* نسخة بترجّع الملف base64 زي ما هو (لازم للـPDF — النص العادي بيبوّظ الملفات الثنائية) */
  function bkGhGetB64(path) {
    if (bkDriveReady()) {
      return bkD('getFile', { folder: bkDriveFolder(path), name: bkBaseName(path) }).then(function (r) {
        if (!r || !r.ok) {
          var msg = (r && (r.error || r.message)) || 'الملف مش موجود على الدرايف';
          return { ok: false, missing: /مش موجود/.test(String(msg)), message: msg };
        }
        return { ok: true, b64: String(r.b64 || '') };
      }, function (e) { return { ok: false, message: String(e && e.message || e) }; });
    }
    return Promise.resolve({ ok: false, message: 'الدرايف مش متصل — سجّل الاتصال من زر 🔑 المفاتيح ← ☁️ اتصال الدرايف' });
  }
  function bkGhDelete(path, sha) {
    return Promise.resolve({ ok: false, message: 'الحذف مش متاح على الدرايف — النسخة المكررة بتتساب' });
  }
  function bkuStamp() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  /* آخر فاتورة كانت إيه واللي جاية هتبقى رقم كام */
  function bkSeqNote() {
    var el = document.getElementById('bkUpSeq');
    if (!el) return;
    try {
      if (typeof originalExcelData === 'undefined' || !originalExcelData) { el.textContent = ''; return; }
      if (typeof XLSX === 'undefined') { el.textContent = ''; window.__bkLib('xlsx').then(function () { try { bkSeqNote(); } catch (eSN) {} }, function () {}); return; }
      var wb = XLSX.read(new Uint8Array(originalExcelData), { type: 'array' });
      var names = [];
      var sum = wb.Sheets['ملخص الفواتير'];
      if (sum) {
        var a = XLSX.utils.sheet_to_json(sum, { header: 1, raw: true });
        for (var i = 1; i < a.length; i++) {
          var n = String((a[i] || [])[0] || '').trim();
          if (n && bkIsInvName(n) && names.indexOf(n) === -1) names.push(n);
        }
      }
      var main = wb.Sheets[wb.SheetNames[0]];
      if (main) {
        var hd = (XLSX.utils.sheet_to_json(main, { header: 1, raw: true })[0]) || [];
        hd.forEach(function (x) { x = String(x || '').trim(); if (bkIsInvName(x) && names.indexOf(x) === -1) names.push(x); });
      }
      /* [fix 1/1] الترقيم كان بيعد أعمدة الجدول وملخص الفواتير بس — التابات كانت بتتساب،
         فكان كل حفظ يولّد اسم جديد «شراء1-<تاريخ الوقت>» ويعمل تاب مكرر. (شكوى المستخدم 31/12 #4) */
      (wb.SheetNames || []).forEach(function (nm) {
        var n3 = String(nm || '').trim();
        if (n3 && bkIsInvName(n3) && names.indexOf(n3) === -1) names.push(n3);
      });
      var maxNum = 0, last = '';
      names.forEach(function (nm) {
        var m = String(nm).match(/(?:فاتورة شراء|شراء)\s*-?\s*(\d+)/);
        if (m) { var v = parseInt(m[1], 10); if (v >= maxNum) { maxNum = v; last = nm; } }
      });
      var nextNo = maxNum + 1;
      el.textContent = names.length
        ? ('آخر فاتورة كانت: ' + last + ' — اللي جاية هتبقى شراء' + nextNo)
        : 'مفيش فواتير لسه — دي هتبقى شراء1';
      window.__bkNextNo = nextNo;
      var nmEl = document.getElementById('bkUpName');
      if (nmEl && !window.__bkNameEdited) nmEl.value = 'شراء' + nextNo + '-' + bkInvStamp();
    } catch (e) { el.textContent = ''; }
  }
  function openUpload(force) {
    var ov = document.getElementById('bkUpOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'bkUpOv';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:99997;display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl;font-family:Cairo,sans-serif';
      ov.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:430px;padding:12px">' +
        '<div style="font-weight:900;color:#065f46;font-size:15px;margin-bottom:4px">📤 ارفع الفاتورة للمراجعة</div>' +
        '<div style="font-size:11px;color:#64748b;font-weight:800;line-height:1.7;margin-bottom:8px">اختار ملف الفاتورة (PDF أو صورة). بيتحفظ في المستودع، وأنا بقراه وأرجّع السطور هنا لوحدها.</div>' +
        '<input type="file" id="bkUpFile" accept="application/pdf,image/*" style="width:100%;font-family:inherit;font-size:12px;font-weight:800;padding:8px;border:1.5px dashed #94a3b8;border-radius:10px;background:#f8fafc">' +
        '<div id="bkUpPromptNote" style="margin-top:7px;border:1.5px solid #a5b4fc;background:#eef2ff;border-radius:10px;padding:7px 9px">' +
          '<div style="font-size:11px;font-weight:900;color:#3730a3;display:flex;align-items:center;gap:6px;flex-wrap:wrap">📎 البرومبت بيتبعت مع الملف تلقائي<span id="bkUpPromptSt" style="font-weight:800;color:#475569;font-size:10px">…</span></div>' +
          '<div id="bkUpPromptPrev" style="font-size:10px;color:#334155;font-weight:800;line-height:1.6;margin-top:4px;white-space:pre-wrap;max-height:52px;overflow:hidden"></div>' +
          '<div style="display:flex;gap:6px;margin-top:5px">' +
            '<button type="button" id="bkUpPromptMore" style="border:1px solid #6366f1;background:#fff;color:#4338ca;border-radius:8px;font-family:inherit;font-weight:900;font-size:10.5px;padding:3px 8px">👁 اعرض البرومبت كامل</button>' +
            '<button type="button" id="bkUpPromptCopy" style="border:1px solid #6366f1;background:#fff;color:#4338ca;border-radius:8px;font-family:inherit;font-weight:900;font-size:10.5px;padding:3px 8px">📋 نسخ</button>' +
          '</div>' +
        '</div>' +
        '<div id="bkUpSeq" style="font-size:10.5px;color:#64748b;font-weight:800;margin-top:5px;line-height:1.7"></div>' +
        '<div style="font-size:11px;font-weight:900;color:#334155;margin-top:7px">اسم الفاتورة (بيتولّد لوحده — تقدر تعدّله)</div>' +
        '<input id="bkUpName" type="text" autocomplete="off" spellcheck="false" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:9px;padding:8px;font-family:inherit;font-size:12.5px;font-weight:900;margin-top:4px;direction:ltr;text-align:left">' +
        '<div id="bkUpStatus" style="font-size:12px;font-weight:900;margin-top:9px;color:#334155;line-height:1.8"></div>' +
        '<div id="bkUpBarWrap" style="display:none;margin-top:8px">' +
          '<div style="height:13px;background:#e2e8f0;border-radius:8px;overflow:hidden">' +
            '<div id="bkUpBarFill" style="height:100%;width:0%;background:linear-gradient(90deg,#0f766e,#14b8a6);transition:width .3s ease"></div>' +
          '</div>' +
          '<div id="bkUpPct" style="font-size:11px;font-weight:900;color:#0f766e;margin-top:4px;text-align:center"></div>' +
        '</div>' +
        '<div style="display:flex;gap:7px;margin-top:9px">' +
        '<button type="button" id="bkUpGo" style="flex:1;border:0;border-radius:12px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px">ارفع</button>' +
        '<button type="button" id="bkUpWait" style="flex:1;border:0;border-radius:12px;background:#0ea5e9;color:#fff;font-family:inherit;font-weight:900;font-size:13px;padding:11px">📤 ارفع وأنا أقرأها</button>' +
        '<button type="button" id="bkUpCfg" style="flex:0 0 auto;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#475569;font-family:inherit;font-weight:900;font-size:12px;padding:11px 10px">⚙️ إعداد</button>' +
        '<button type="button" id="bkUpX" style="flex:0 0 auto;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#64748b;font-family:inherit;font-weight:900;font-size:13px;padding:11px 14px">إغلاق</button></div>' +
        '<div id="bkUpCfgBox" style="display:none;margin-top:9px;border-top:1px dashed #cbd5e1;padding-top:8px">' +
        '<div style="font-size:11.5px;font-weight:900;color:#0f766e;line-height:1.8">☁️ الفواتير بتتحفظ في درايفك جوّه فولدر «الفواتير» — مفيش مستودع.</div>' +
        '<div id="bkUpDriveSt" style="font-size:11px;font-weight:800;color:#475569;margin-top:4px"></div>' +
        '<button type="button" id="bkUpSaveCfg" style="width:100%;margin-top:8px;border:0;border-radius:10px;background:#334155;color:#fff;font-family:inherit;font-weight:900;font-size:13px;padding:9px">🔑 فتح إعداد اتصال الدرايف</button></div>' +
        '</div>';
      document.body.appendChild(ov);
      document.getElementById('bkUpX').onclick = function () { ov.style.display = 'none'; };
      document.getElementById('bkUpCfg').onclick = function () {
        var box = document.getElementById('bkUpCfgBox');
        box.style.display = box.style.display === 'none' ? 'block' : 'none';
        var st = document.getElementById('bkUpDriveSt');
        if (st) st.innerHTML = bkDriveReady()
          ? '✅ الدرايف متصل — الفواتير هتتحفظ في فولدر «الفواتير».'
          : '⚠️ الدرايف مش متصل — لازم تسجّله الأول عشان الرفع والقراءة يشتغلوا.';
      };
      document.getElementById('bkUpSaveCfg').onclick = function () {
        var kb = document.getElementById('bkKeysBtn') || document.querySelector('[id*="eyBtn"]');
        if (kb) { try { kb.click(); return; } catch (eK) {} }
        document.getElementById('bkUpStatus').innerHTML = 'افتح «🔑 المفاتيح» من الصفحة → قسم «☁️ اتصال الدرايف».';
      };
      document.getElementById('bkUpGo').onclick = function () { window.__bkWaitForRows = false; doUpload(); };
      var __waitBtn = document.getElementById('bkUpWait');
      if (__waitBtn) __waitBtn.onclick = function () { window.__bkWaitForRows = true; doUpload(); };
      var pm = document.getElementById('bkUpPromptMore');
      if (pm) pm.onclick = function () {
        var pv = document.getElementById('bkUpPromptPrev');
        if (!pv) return;
        var open = pv.style.maxHeight === 'none';
        pv.style.maxHeight = open ? '52px' : 'none';
        pm.textContent = open ? '👁 اعرض البرومبت كامل' : '🙈 اقفل البرومبت';
      };
      var pc = document.getElementById('bkUpPromptCopy');
      if (pc) pc.onclick = function () { bkCopyUpPrompt(); pc.textContent = '✅ اتنسخ'; setTimeout(function () { pc.textContent = '📋 نسخ'; }, 1600); };
    }
    ov.style.display = 'flex';
    document.getElementById('bkUpStatus').innerHTML = '';
    try { bkLoadUpPrompt(); } catch (eP0) {}
    try {
      window.__bkNameEdited = false;
      var nmInp = document.getElementById('bkUpName');
      if (nmInp && !nmInp.__bkBound) {
        nmInp.__bkBound = 1;
        nmInp.addEventListener('input', function () { window.__bkNameEdited = true; });
      }
      bkSeqNote();
    } catch (eSeq) {}
    if (!force) openUploadCheck();
    else bkUpStatus('ارفع الفاتورة الجديدة من تحت.');
  }
  /* عند فتح النافذة: لو أحدث فاتورة سطورها جاهزة نفتحها على طول، ولو مستنية نتابعها */
  function openUploadCheck() {
    if (!bkDriveReady()) return;
    bkGhList('invoices').then(function (r) {
      if (!r.ok) return;
      var pdfs = r.items.filter(function (f) { return /\.pdf$/i.test(f.name); })
        .sort(function (a, b) { return a.name < b.name ? 1 : -1; });
      if (!pdfs.length) return;
      var newest = pdfs[0].name;
      bkGhGet('invoices/' + newest + '.rows.json').then(function (g) {
        if (g.ok) {
          var uo = document.getElementById('bkUpOv'); if (uo) uo.style.display = 'none';
          toast('الفاتورة ' + newest.replace(/^inv-/, '').replace(/\.pdf$/, '') + ' اتقرأت خلاص — دي سطورها', 'ok', 8000);
          applyRowsJson(g.text, newest);
          return;
        }
        bkUpStatus('📄 فيه فاتورة مرفوعة قبل كده من غير سطور: <b>' + esc(newest) + '</b><br>القراءة بقت على جهازك — اختار الملف من تحت واضغط «ارفع».');
      });
    });
  }
  function bkUpProg(pct, label) {
    var w = document.getElementById('bkUpBarWrap');
    if (!w) return;
    if (pct == null) { w.style.display = 'none'; return; }
    w.style.display = 'block';
    var f = document.getElementById('bkUpBarFill'), t = document.getElementById('bkUpPct');
    var v = Math.max(0, Math.min(100, Math.round(pct)));
    if (f) f.style.width = v + '%';
    if (t) t.textContent = (label ? label + ' — ' : '') + v + '%';
  }
  function bkUpStatus(html) { var el = document.getElementById('bkUpStatus'); if (el) el.innerHTML = html; var e2 = document.getElementById('bkPhStatus'); if (e2) e2.innerHTML = html; }
  /* ===== البرومبت المرفق مع كل ملف PDF بيترفع ===== */
  var BK_UP_PROMPT = { text: '', key: 'nahda' };
  function bkLoadUpPrompt() {
    var st = document.getElementById('bkUpPromptSt');
    var prev = document.getElementById('bkUpPromptPrev');
    if (BK_UP_PROMPT.text) { bkPaintUpPrompt(); return; }
    fetch('prompts.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var rec = (j && j[BK_UP_PROMPT.key]) || null;
        var t = rec ? ((typeof rec === 'string') ? rec : (rec.text || '')) : '';
        BK_UP_PROMPT.text = t || '';
        bkPaintUpPrompt();
        /* نسخة احتياطية من prompts.json على الدرايف — مرة واحدة، والتحميل نفسه فاضل من جيت هب */
        try {
          var cp = '';
          try { cp = localStorage.getItem('bkPromptsCopy') || ''; } catch (eC) {}
          if (!cp && bkDriveReady() && j) {
            bkD('writeRows', { name: 'prompts.json', json: JSON.stringify(j) }).then(function (w) {
              if (w && w.ok) { try { localStorage.setItem('bkPromptsCopy', String(Date.now())); } catch (e2) {} }
            });
          }
        } catch (e3) {}
      })
      .catch(function () { if (st) st.textContent = '⚠️ مش قادر أحمّل البرومبت'; });
  }
  function bkPaintUpPrompt() {
    var st = document.getElementById('bkUpPromptSt');
    var prev = document.getElementById('bkUpPromptPrev');
    var t = BK_UP_PROMPT.text || '';
    if (st) st.textContent = t ? ('✅ جاهز — ' + t.length + ' حرف، هيترفع مع الملف') : '⚠️ مفيش برومبت محفوظ';
    if (prev) prev.textContent = t;
  }
  function bkCopyUpPrompt() {
    var t = BK_UP_PROMPT.text || '';
    if (!t) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); return; }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
    } catch (e2) {}
  }
  function bkAttachPromptToUpload(name) {
    var t = BK_UP_PROMPT.text || '';
    if (!t) return Promise.resolve({ ok: false, message: 'مفيش برومبت' });
    var path = 'invoices/' + name + '.prompt.txt';
    return bkGhPut(path, b64bytes(new TextEncoder().encode(t)), 'prompt attached: ' + name);
  }
  function bkFileSha256(buf) {
    try {
      if (!(window.crypto && window.crypto.subtle)) return Promise.resolve('');
      return window.crypto.subtle.digest('SHA-256', buf).then(function (d) {
        var b = new Uint8Array(d), out = '';
        for (var i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2);
        return out;
      }, function () { return ''; });
    } catch (e) { return Promise.resolve(''); }
  }
  /* نفس الفاتورة مرفوعة قبل كده؟ نفس الاسم، أو نفس البصمة، أو نفس الحجم خلال ١٠ دقايق */
  function bkFindSameInvoice(name, size, sha) {
    return bkGhList('invoices').then(function (L) {
      if (!L || !L.ok) return null;
      var now = Date.now(), TEN = 10 * 60 * 1000;
      var pdfs = (L.items || []).filter(function (x) { return /\.pdf$/i.test(String(x.name || '')); });
      var hit = pdfs.filter(function (x) {
        if (x.name === name) return true;
        if (sha && x.sha && x.sha === sha) return true;
        if (!(Number(x.size) === Number(size))) return false;
        var t = x.updated ? Date.parse(x.updated) : NaN;
        return !isFinite(t) || (now - t) < TEN;
      });
      return hit.length ? hit[0] : null;
    }, function () { return null; });
  }
  /* ===== قراءة الفاتورة على الجهاز نفسه (مسار القراءة الأساسي) ===== */
  function bkReadInvoiceLocally(file) {
    var isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    if (isPdf) {
      return file.arrayBuffer().then(function (buf) {
        /* pdf.js بيحرّق الـArrayBuffer جوّه الـworker — كل قارئ بياخد نسخة لوحده */
        var bTot = buf.slice(0), bLines = buf.slice(0), bOcr = buf.slice(0);
        /* بلوك الإجماليات في الخلفية — مش شرط لقراءة السطور */
        try {
          ocrTotalsPdf(bTot).then(function (tres) { try { bkApplyOcrTotals(tres); } catch (eT3) {} },
                                 function (eT4) { console.warn('totals ocr', eT4); });
        } catch (eT5) {}
        return pdfLines(bLines).then(function (lines) {
          var rows = [];
          (lines || []).forEach(function (ln) { var r = parseLine(ln); if (r) rows.push(r); });
          if (rows.length > 300) rows = rows.slice(0, 300);
          if (rows.length) return { rows: rows, lines: lines, how: 'نص الـPDF' };
          /* الـPDF مش فيه نص (صورة) → قراءة بصرية محلية */
          return ocrPdf(bOcr).then(function (orows) { return { rows: orows || [], lines: lines, how: 'القراءة البصرية' }; });
        });
      });
    }
    return ocrImages([file]).then(function (orows) { return { rows: orows || [], lines: [], how: 'القراءة البصرية للصورة' }; });
  }
  function bkUploadManualFallback(msg) {
    bkUpStatus('⚠️ ' + esc(msg) + '<br><b>ضيف السطور بنفسك دلوقتي</b> — مفيش انتظار:'
      + '<br><button type="button" id="bkUpManual" style="margin-top:8px;border:0;border-radius:11px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:13.5px;padding:11px 14px">✍️ إدخال السطور يدوي</button>');
    var mb = document.getElementById('bkUpManual');
    if (mb) mb.onclick = function () {
      var uo = document.getElementById('bkUpOv'); if (uo) uo.style.display = 'none';
      try { openPaste(); } catch (e) { try { bkToast('افتح «لصق سطور» من بار الفاتورة', 'warn', 9000); } catch (e2) {} }
    };
  }
  function doUpload() {
    var f = (document.getElementById('bkUpFile') || {}).files;
    var file = f && f[0];
    if (!file) { bkUpStatus('اختار ملف الأول.'); return; }
    var ext2 = /\.pdf$/i.test(file.name) ? '.pdf' : (/\.(jpe?g|png)$/i.test(file.name) ? file.name.replace(/.*(\.[a-z]+)$/i, '$1').toLowerCase() : '.bin');
    var typed = String((document.getElementById('bkUpName') || {}).value || '').trim();
    typed = typed.replace(/\.(pdf|jpe?g|png)$/i, '').replace(/[\/\\:*?"<>|]/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
    var name = (typed || ('شراء' + bkuStamp())) + ext2;
    bkUpProg(10, 'قراءة على جهازك');
    bkUpStatus('📖 بقرا الفاتورة على جهازك…');
    var t0 = Date.now();
    /* (1) القراءة المحلية — الأساس */
    bkReadInvoiceLocally(file).then(function (res) {
      var rows = (res && res.rows) || [];
      var secs = Math.round((Date.now() - t0) / 1000);
      /* بوابة جودة: مانملاش الكروت بسطور مش مؤكدة (سعر/اسم) — الأفضل نقول للمستخدم يدخلها بنفسه */
      var good = rows.filter(function (r) {
        var pr = parseFloat(String(r && r.pub != null ? r.pub : '').replace(/[^\d.]/g, ''));
        return isFinite(pr) && pr > 0 && nameSane(r && r.name);
      });
      var enough = rows.length > 0 && good.length >= Math.max(3, Math.ceil(rows.length * 0.6));
      if (rows.length && !enough) {
        try { window.__bkLastLocalRead = { rows: rows.length, good: good.length, secs: secs, how: res.how || '', rejected: true }; } catch (eQ) {}
        bkUpProg(null);
        bkUploadManualFallback('القراءة المحلية طلعت ' + rows.length + ' سطر بس ' + good.length + ' منهم بسعر واسم واضحين (' + secs + ' ثانية) — مش دقيقة كفاية.');
        return;
      }
      if (rows.length) {
        try { finishRows(rows, res.how || 'قراءة محلية'); } catch (eF) {}
        var uo = document.getElementById('bkUpOv'); if (uo) uo.style.display = 'none';
        bkUpProg(100, 'تم');
        setTimeout(function () { bkUpProg(null); }, 800);
        try { bkToast('✅ اتقرأت ' + rows.length + ' سطر على جهازك في ' + secs + ' ثانية (' + (res.how || '') + ')', 'ok', 12000); } catch (eT6) {}
        try { window.__bkLastLocalRead = { rows: rows.length, secs: secs, how: res.how || '' }; } catch (eT7) {}
      } else {
        bkUpProg(null);
        bkUploadManualFallback('القراءة المحلية مطلعتش سطور (' + secs + ' ثانية).');
      }
    }).catch(function (e) {
      bkUpProg(null);
      bkUploadManualFallback('القراءة المحلية وقفت: ' + ((e && e.message) || e));
    });
    /* (2) الرفع للمستودع — اختياري، في الخلفية، ومايوقفش القراءة */
    try {
      file.arrayBuffer().then(function (buf) {
        return bkFileSha256(buf).then(function (sha) {
          return bkFindSameInvoice(name, file.size, sha).then(function (same) {
            if (same) return { dup: true, name: same.name };
            return bkGhPut('invoices/' + name, b64bytes(new Uint8Array(buf)), 'invoice upload ' + name).then(function (r) {
              if (r && r.ok) {
                try { bkAttachPromptToUpload(name); } catch (eP) {}
                return { ok: true, name: name };
              }
              return { ok: false, message: (r && r.message) || '' };
            });
          });
        });
      }).then(function (ur) {
        window.__bkUploadResult = ur;
        if (ur && !ur.ok) { try { bkToast('⚠️ الرفع للدرايف مش حصل: ' + (ur.message || ''), 'warn', 12000); } catch (eUF) {} }
        /* مسار «ارفع وأنا أقراها»: نتابع ملف السطور كل 10 ثواني لحد دقيقتين */
        if (ur && ur.ok && window.__bkWaitForRows) {
          try { afterUploadNew(ur.name || name); } catch (eW) {}
          try { startPoll(ur.name || name); } catch (eP2) {}
        }
      }, function (eU) { window.__bkUploadResult = { ok: false, message: String((eU && eU.message) || eU) }; });
    } catch (eUp) { window.__bkUploadResult = { ok: false, message: String((eUp && eUp.message) || eUp) }; }
  }
  function afterUploadNew(name) {
    try { if (name) localStorage.setItem('bkLastInvName', String(name).replace(/\.pdf$/i, '')); } catch (e) {}
    try { if (name && window.__bkLinkAtt) window.__bkLinkAtt(String(name), 'invoices/' + name); } catch (e) {}
    bkUpStatus('✅ اترفع للمراجعة (اختياري): <b>' + esc(name) + '</b><br>القراءة بتتم على جهازك — مفيش انتظار.');
  }
  var BK_POLL = { iv: null, name: '', t0: 0, n: 0 };
  function startPoll(name) {
    try { localStorage.setItem('bkLastInvFile', String(name || '')); } catch (e0) {}
    if (BK_POLL.iv) clearInterval(BK_POLL.iv);
    BK_POLL = { iv: null, name: name, t0: Date.now(), n: 0 };
    var MAX_TICKS = (window.__bkPollMaxTicks || 12);   /* 12 × 10 ثواني = دقيقتين */
    var tick = function () {
      BK_POLL.n++;
      bkGhGet('invoices/' + name + '.rows.json').then(function (r) {
        if (r.ok) {
          clearInterval(BK_POLL.iv); BK_POLL.iv = null;
          if (BK_POLL.vis) { document.removeEventListener('visibilitychange', BK_POLL.vis); window.removeEventListener('focus', BK_POLL.vis); BK_POLL.vis = null; }
          bkUpStatus('✅ السطور وصلت — راجعها');
          bkUpProg(100, 'وصلت');
          var uo2 = document.getElementById('bkUpOv'); if (uo2) uo2.style.display = 'none';
          setTimeout(function () { bkUpProg(null); }, 900);
          var _po = document.getElementById('bkPhOv'); if (_po) _po.remove();
          applyRowsJson(r.text, name);
          try { bkToast('✅ السطور وصلت — راجعها قبل الحفظ', 'ok', 12000); } catch (eT) {}
          return;
        }
        if (r.missing) {
          var left = Math.max(0, MAX_TICKS - BK_POLL.n);
          bkUpStatus('📄 بستنى قراءة الفاتورة… (فاضل ' + Math.round(left * 10) + ' ثانية)');
          bkUpProg(40 + Math.min(50, BK_POLL.n * 4), 'بستنى القراءة');
          if (BK_POLL.n >= MAX_TICKS) {
            clearInterval(BK_POLL.iv); BK_POLL.iv = null;
            bkUpProg(null);
            bkUpStatus('⏳ القراءة لسه شغالة — تقدر تسيبها وتفتحها بعدين من «آخر فاتورة».'
              + '<br><button type="button" id="bkPollAgain" style="margin-top:8px;border:0;border-radius:11px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:13.5px;padding:11px 14px">🔄 دور تاني</button>'
              + '<button type="button" id="bkPollLocal2" style="margin:8px 6px 0 0;border:1.5px solid #0f766e;border-radius:11px;background:#fff;color:#0f766e;font-family:inherit;font-weight:900;font-size:13.5px;padding:11px 14px">📋 الصق السطور دلوقتي</button>');
            var ag = document.getElementById('bkPollAgain');
            if (ag) ag.onclick = function () { startPoll(name); };
            var lp = document.getElementById('bkPollLocal2');
            if (lp) lp.onclick = function () { var uo3 = document.getElementById('bkUpOv'); if (uo3) uo3.style.display = 'none'; try { openPaste(); } catch (eP) {} };
          }
          return;
        }
        bkUpStatus('⚠️ مش عارف أقرا النتيجة: ' + esc(r.message || ''));
      });
    };
    tick();
    BK_POLL.iv = setInterval(tick, 10000);
    if (!BK_POLL.vis) {
      BK_POLL.vis = function () {
        if (document.hidden || !BK_POLL.iv) return;
        try { tick(); } catch (e) {}
      };
      document.addEventListener('visibilitychange', BK_POLL.vis);
      window.addEventListener('focus', BK_POLL.vis);
    }
  }
  function applyRowsJson(txt, pdfName) {
    var j = null;
    try { j = JSON.parse(txt); } catch (e) { bkUpStatus('⚠️ ملف النتيجة مش JSON سليم.'); return; }
    /* إجماليات الفاتورة من صورتها الأصلية في المستودع (المربعات الفاضية بس) */
    try { bkOcrTotalsFromRepo(pdfName); } catch (eOF) {}
    var rows = (j.rows || []).map(function (r) {
      return { code: String(r.code || ''), name: String(r.name || ''), qty: String(r.qty == null ? '1' : r.qty),
        pub: r.pub == null ? '' : fmt2(r.pub), cov: r.cov == null ? '' : fmt2(r.cov),
        pubName: r.pubName || '', subjName: r.subjName || '', gradeName: r.gradeName || '', disc: '', match: null, flag: 'ok' };
    });
    try {
      /* [fix 1/1] لو الفاتورة كودها معروف، الاسم يبقى «شراء+الكود» — عشان الحفظ التاني
         يكتب في نفس التاب بدل ما يعمل تاب جديد باسم افتراضي مكرر. */
      var codeNm = String(j.code || NV.invCode || '').trim().replace(/^#\s*/, '');
      var nmC = document.getElementById('bkUpName');
      if (codeNm && nmC && !window.__bkNameEdited) nmC.value = 'شراء' + codeNm;
      if (!codeNm && j.date && !window.__bkNameEdited) {
        var dpart = String(j.date).match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]?\s*(\d{2,4})?/);
        var tpart = String(j.time || '').match(/(\d{1,2}):(\d{2})/);
        if (dpart) {
          var yy2 = dpart[3] ? (String(dpart[3]).length === 2 ? '20' + dpart[3] : dpart[3]) : String(new Date().getFullYear());
          var stamp2 = pad2(Number(dpart[1])) + pad2(Number(dpart[2])) + yy2 + '-' + (tpart ? pad2(Number(tpart[1])) + tpart[2] : '0000');
          var nm2 = document.getElementById('bkUpName');
          if (nm2) nm2.value = 'شراء' + (window.__bkNextNo || 1) + '-' + stamp2;
        }
      }
    } catch (eNm) {}
    if (j.code) NV.invCode = String(j.code);
    if (j.date) {
      var dm = String(j.date).match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})/);
      var tm = String(j.time || '').match(/(\d{1,2}):(\d{2})/);
      if (dm) NV.invWhen = pad2(parseInt(dm[1], 10)) + '/' + pad2(parseInt(dm[2], 10)) + ' ' + (tm ? pad2(parseInt(tm[1], 10)) + ':' + tm[2] : '00:00');
    }
    if (!rows.length) { bkUpStatus('⚠️ ملف النتيجة فاضي.'); return; }
    finishRows(rows, 'قراءة الفاتورة');
  }

  function openPaste() {
    var ov = document.getElementById('bkPasteOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'bkPasteOv';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:99997;display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl;font-family:Cairo,sans-serif';
      ov.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:440px;padding:12px">' +
        '<div style="font-weight:900;color:#065f46;font-size:15px;margin-bottom:4px">📋 لصق السطور</div>' +
        '<div style="font-size:11px;color:#64748b;font-weight:800;line-height:1.7;margin-bottom:8px">سطر أول اختياري: <b># S148 22/12/2026 01:07</b> (كود الفاتورة وتاريخها وساعتها).<br>وبعده سطر لكل صنف: <b>كود | اسم | كمية | سعر ناشر | غلاف</b><br>الفاصل أي حاجة: مسافة، |، tab، أو فاصلة.</div>' +
        '<div style="display:flex;gap:7px;align-items:center;margin-bottom:7px">' +
        '<button type="button" id="bkPasteMic" style="border:1.5px solid #7c3aed;border-radius:999px;background:#f5f3ff;color:#6d28d9;font-family:inherit;font-weight:900;font-size:12.5px;padding:7px 14px;cursor:pointer">🎤 اتكلم بالسطور</button>' +
        '<span id="bkPasteMicMsg" style="font-size:11px;font-weight:800;color:#64748b"></span></div>' +
        '<textarea id="bkPasteTa" rows="9" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px;font-family:inherit;font-weight:800;font-size:12px;direction:rtl;text-align:right" placeholder="# S148 22/12/2026 01:07\n58 | سلاح دين ب5 | 5 | 127.88 | 155\n57 | سلاح دين ب4 | 5 | 124.75 | 150"></textarea>' +
        '<div style="display:flex;gap:7px;margin-top:9px">' +
        '<button type="button" id="bkPasteGo" style="flex:1;border:0;border-radius:12px;background:#16a34a;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px">حلّل السطور</button>' +
        '<button type="button" id="bkPasteX" style="flex:0 0 auto;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#64748b;font-family:inherit;font-weight:900;font-size:13px;padding:11px 14px">إلغاء</button></div>' +
        '<div id="bkPasteMsg" style="font-size:11px;font-weight:800;color:#b45309;margin-top:7px"></div></div>';
      document.body.appendChild(ov);
      document.getElementById('bkPasteX').onclick = function () { ov.style.display = 'none'; };
      /* المايك: نفس محرك المتصفح اللي في البحث وخدمات الطلاب (مفيش محرك جديد) */
      (function () {
        var micBtn = document.getElementById('bkPasteMic');
        var micMsg = document.getElementById('bkPasteMicMsg');
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!micBtn) return;
        if (!SR) { micBtn.textContent = '⌨️ الصوت مش متاح — اكتب'; micBtn.style.opacity = '.75'; micMsg.textContent = 'المتصفح ده مش بيدعم تحويل الكلام لنص.'; return; }
        var rec = null;
        micBtn.onclick = function () {
          var ta = document.getElementById('bkPasteTa');
          if (rec) { try { rec.stop(); } catch (e) {} rec = null; micBtn.textContent = '🎤 اتكلم بالسطور'; return; }
          rec = new SR(); rec.lang = 'ar-EG'; rec.continuous = true; rec.interimResults = true;
          var base = String(ta.value || '');
          rec.onstart = function () { micBtn.textContent = '⏹️ وقف التسجيل'; micMsg.textContent = 'بسمع…'; };
          rec.onresult = function (ev) {
            var t = '';
            for (var i2 = ev.resultIndex; i2 < ev.results.length; i2++) t += ev.results[i2][0].transcript + ' ';
            ta.value = (base + ' ' + t).replace(/\s+/g, ' ').trim();
          };
          rec.onerror = function (ev2) { micMsg.textContent = 'المايك وقف: ' + ((ev2 && ev2.error) || '') + ' — تقدر تكتب عادي.'; };
          rec.onend = function () { rec = null; micBtn.textContent = '🎤 اتكلم بالسطور'; micMsg.textContent = 'خلص التسجيل — راجع النص واضغط «حلّل السطور».'; };
          try { rec.start(); } catch (e3) { micMsg.textContent = 'مش عارف أشغّل المايك — اكتب السطور عادي.'; rec = null; }
        };
      })();
      document.getElementById('bkPasteGo').onclick = function () {
        var txt = String((document.getElementById('bkPasteTa') || {}).value || '');
        NV.invCode = ''; NV.invWhen = '';
        var rows = /[|\u0665\t]|\n/.test(txt) ? parsePaste(txt) : parseContinuous(txt);
        if (!rows.length) rows = parsePaste(txt);
        if (!rows.length) { document.getElementById('bkPasteMsg').textContent = 'مفيش سطور مفهومة — راجع الشكل.'; return; }
        ov.style.display = 'none';
        NV.ocrMode = false;
        finishRows(rows, 'لصق السطور');
      };
    }
    ov.style.display = 'flex';
    var ta = document.getElementById('bkPasteTa'); if (ta) { ta.value = ''; }
  }

  /* ===== تقسيم كلام متواصل لسطور أصناف: أطول اسم صنف موجود في الكلام، وبعده الأرقام ===== */
  function voiceNameIndex() {
    var BM = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    var out = [], seen = {};
    (data() || []).forEach(function (it) {
      if (!it) return;
      var names = [];
      try { if (BM) { var dn = BM.displayName(it); if (dn) names.push(dn); } } catch (e0) {}
      names.push(String(it.rawName || ''), String(it.title || ''));
      names.forEach(function (nm) {
        var toks = (BM ? BM.tokens(nm) : String(nm || '').split(/\s+/).filter(Boolean))
          .filter(function (t) { return !/^\d+(\.\d+)?$/.test(t); });
        if (!toks.length) return;
        var key = toks.join(' ');
        if (seen[key]) return;
        seen[key] = 1;
        out.push({ it: it, toks: toks, name: nm });
      });
    });
    /* الأطول الأول عشان نلاقي أطول اسم عند كل موضع */
    out.sort(function (a, b) { return b.toks.length - a.toks.length; });
    return out;
  }
  function parseContinuous(txt) {
    var BM = (typeof window !== 'undefined' && window.BookMatch) ? window.BookMatch : null;
    var raw = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!raw) return [];
    var words = raw.split(' ');

    /* كلمات → توكنات: كل رقم منطوق (حتى لو على كذا كلمة) بيتحول توكن رقمي واحد */
    var T = [], V = [];
    for (var wi = 0; wi < words.length; wi++) {
      var n0 = BM ? BM.norm(words[wi]) : String(words[wi]).toLowerCase();
      var val = BM ? BM.arWordsToNumber(words[wi]) : null;
      if (val !== null) {
        var joined = words[wi], k2 = wi + 1;
        while (k2 < words.length && (k2 - wi) < 7) {
          var nxt = words[k2];
          var nn = BM ? BM.norm(nxt) : String(nxt).toLowerCase();
          var isDigitTok = /^[\d\u0660-\u0669]/.test(String(nxt));
          /* رقمين ورا بعض = رقمين مختلفين (كمية وسعر) — مايتجمعوش في رقم واحد */
          var numish = !isDigitTok && (/^و/.test(nn) || /^(جنيه|جنية|قرش|قروش|نص|ربع|تلت|الف|الاف)$/.test(nn) || (BM && BM.wordVal(nn) !== null));
          if (!numish) break;
          var trial = BM.arWordsToNumber(joined + ' ' + nxt);
          if (trial === null) break;
          joined += ' ' + nxt; val = trial; k2++;
        }
        T.push(''); V.push(val);
        wi = k2 - 1;
        continue;
      }
      T.push(n0); V.push(null);
    }

    var names = voiceNameIndex();
    var rows = [], leftover = [];

    function matchAt(pos) {
      for (var k = 0; k < names.length; k++) {
        var nm = names[k], n = nm.toks.length;
        if (!n || pos + n > T.length) continue;
        if (n < 2 && nm.toks[0].length < 4) continue;
        var ok = true;
        for (var q = 0; q < n; q++) { if (T[pos + q] !== nm.toks[q]) { ok = false; break; } }
        if (ok) return nm;
      }
      return null;
    }
    function flushLeftover() {
      var t = leftover.join(' ').trim();
      leftover = [];
      if (t && /[\u0621-\u064aA-Za-z]/.test(t)) {
        rows.push({ code: '', name: t, qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '',
                    disc: '', match: null, needPick: true, flag: 'check', fromVoice: true, voiceLeftover: true });
      }
    }

    var i = 0;
    while (i < T.length) {
      if (V[i] !== null) { leftover.push(String(V[i])); i++; continue; }
      var m = matchAt(i);
      if (!m) { leftover.push(words[i]); i++; continue; }
      flushLeftover();
      var j = i + m.toks.length, nums = [], scan = j, guard = 0;
      while (scan < T.length && guard < 4) {
        if (V[scan] === null && matchAt(scan)) break;
        if (V[scan] !== null) { nums.push(V[scan]); scan++; guard++; continue; }
        break;
      }
      var qty = '', pub = '';
      if (nums.length === 1) {
        if (nums[0] === Math.round(nums[0]) && nums[0] > 0 && nums[0] <= 999) qty = String(nums[0]);
        else pub = fmt2(nums[0]);
      } else if (nums.length >= 2) {
        qty = String(nums[0]); pub = fmt2(nums[1]);
      }
      rows.push({ code: '', name: (BM ? BM.displayName(m.it) : m.name), qty: qty || '1', pub: pub, cov: '',
                  pubName: m.it.publisher || '', subjName: m.it.subject || '', gradeName: m.it.grade || m.it.grade2 || '',
                  disc: (m.it.publisherDiscount != null) ? m.it.publisherDiscount : null,
                  match: m.it, needPick: false, fromVoice: true });
      i = scan;
    }
    flushLeftover();
    return rows;
  }

  try { window.__bkVoiceParse = parseContinuous; } catch (eVP) {}

  /* سطر أول اختياري: # S148 22/12/2026 01:07  → كود الفاتورة وتاريخها وساعتها */
  function parsePasteHeader(line) {
    var t = String(line || '').trim().replace(/^#\s*/, '').replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    if (!t) return false;
    var tm = t.match(/(\d{1,2}):(\d{2})/);
    var dm = t.match(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*\d{2,4})?/);
    var code = t.replace(/(\d{1,2}):(\d{2})/, ' ').replace(/(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*\d{2,4})?/, ' ').replace(/\s+/g, ' ').trim();
    if (!tm && !dm && !code) return false;
    if (code) NV.invCode = code.split(' ')[0];
    if (dm) NV.invWhen = pad2(parseInt(dm[1], 10)) + '/' + pad2(parseInt(dm[2], 10)) + ' ' + (tm ? pad2(parseInt(tm[1], 10)) + ':' + tm[2] : '00:00');
    else if (tm) { var d = new Date(); NV.invWhen = pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + ' ' + pad2(parseInt(tm[1], 10)) + ':' + tm[2]; }
    return true;
  }
  function parsePaste(txt) {
    var out = [];
    var allLines = String(txt || '').split(/[\n\r]+/);
    /* سطر العناوين لو موجود */
    for (var li = 0; li < allLines.length; li++) {
      var L = String(allLines[li] || '').trim();
      if (!L) continue;
      if (/^#/.test(L) && parsePasteHeader(L)) { allLines.splice(li, 1); }
      break;
    }
    allLines.forEach(function (line) {
      var raw = String(line).replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).trim();
      if (!raw) return;
      if (/^(كود|م\b|#)/.test(raw) && !/\d/.test(raw)) return; /* سطر عناوين */
      var cells = raw.split(/\t|\||;|،|,|\s{2,}/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (cells.length < 2) cells = raw.split(/\s+/);
      var nums = [], words = [];
      cells.forEach(function (c) {
        if (/^\d+(?:\.\d+)?$/.test(c)) nums.push({ v: Number(c), s: c });
        else words.push(c);
      });
      if (!words.length && nums.length < 2) return;
      var code = '', name = words.join(' ').replace(/\s+/g, ' ').trim();
      var rest = nums.slice();
      /* الكود: أول رقم صحيح طويل في أول السطر */
      if (rest.length && cells.length && /^\d+$/.test(cells[0])) { code = cells[0]; rest.shift(); }
      var qty = '', pub = '', cov = '';
      var qi = -1, pi = -1, ci = -1, i2;
      /* الكمية = أول رقم صحيح صغير */
      for (i2 = 0; i2 < rest.length; i2++) { if (qi < 0 && rest[i2].v === Math.round(rest[i2].v) && rest[i2].v > 0 && rest[i2].v < 1000) qi = i2; }
      /* سعر الناشر = أول رقم بعده (عشري أو صحيح) */
      for (i2 = 0; i2 < rest.length; i2++) { if (i2 !== qi && pi < 0 && rest[i2].v > 0) pi = i2; }
      /* سعر الغلاف = الرقم اللي بعده */
      for (i2 = 0; i2 < rest.length; i2++) { if (i2 !== qi && i2 !== pi && ci < 0 && rest[i2].v > 0) ci = i2; }
      if (qi >= 0) qty = String(rest[qi].v);
      if (pi >= 0) pub = fmt2(rest[pi].v);
      if (ci >= 0) cov = fmt2(rest[ci].v);
      if (!name && !code) return;
      out.push({ code: code, qty: qty || '1', pub: pub, cov: cov, name: name, pubName: '', subjName: '', gradeName: '', disc: '', match: null, flag: 'ok' });
    });
    return out;
  }

  function openCodeEntry() {
    var ov = document.getElementById('bkCodeOv');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'bkCodeOv';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.72);z-index:99997;display:flex;align-items:center;justify-content:center;padding:10px;direction:rtl;font-family:Cairo,sans-serif';
      ov.innerHTML = '<div style="background:#fff;border-radius:16px;width:100%;max-width:420px;padding:12px">' +
        '<div style="font-weight:900;color:#065f46;font-size:15px;margin-bottom:4px">⌨️ إدخال بالكود</div>' +
        '<div style="font-size:11px;color:#64748b;font-weight:800;line-height:1.6;margin-bottom:8px">اكتب كل صنف في سطر: <b>الكود</b> وبعده <b>الكمية</b> (وممكن سعر الناشر كمان).<br>مثال: <code>644 5</code> — أو اكتب أول كلمات الاسم: <code>معاصر ماث كج1 2</code>. والتطبيق يجيب الاسم والسعرين والدار/المادة/الصف من الأكسيل.</div>' +
        '<textarea id="bkCodeTa" rows="8" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px;font-family:inherit;font-weight:800;font-size:13px;direction:ltr;text-align:left" placeholder="58 5\n57 5\n1144 2 140"></textarea>' +
        '<div style="display:flex;gap:7px;margin-top:9px">' +
        '<button type="button" id="bkCodeGo" style="flex:1;border:0;border-radius:12px;background:#16a34a;color:#fff;font-family:inherit;font-weight:900;font-size:14px;padding:11px">اقرأ الأكواد</button>' +
        '<button type="button" id="bkCodeX" style="flex:0 0 auto;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;color:#64748b;font-family:inherit;font-weight:900;font-size:13px;padding:11px 14px">إلغاء</button></div>' +
        '<div id="bkCodeMsg" style="font-size:11px;font-weight:800;color:#b45309;margin-top:7px"></div></div>';
      document.body.appendChild(ov);
      document.getElementById('bkCodeX').onclick = function () { ov.style.display = 'none'; };
      document.getElementById('bkCodeGo').onclick = function () {
        var txt = String((document.getElementById('bkCodeTa') || {}).value || '');
        var rows = parseCodeLines(txt);
        if (!rows.length) { document.getElementById('bkCodeMsg').textContent = 'مفيش أسطر فيها أكواد.'; return; }
        ov.style.display = 'none';
        NV.ocrMode = false;
        finishRows(rows, 'إدخال بالكود');
      };
    }
    ov.style.display = 'flex';
    var ta = document.getElementById('bkCodeTa'); if (ta) { ta.value = ''; setTimeout(function () { try { ta.focus(); } catch (e) {} }, 200); }
  }
  function parseCodeLines(txt) {
    var out = [];
    String(txt || '').split(/[\n\r]+/).forEach(function (line) {
      var raw = String(line).trim();
      if (!raw) return;
      var t = raw.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
      var toks = t.split(/[\s،,;؛|]+/).filter(Boolean);
      if (!toks.length) return;
      var hasAr = /[\u0621-\u064A]/.test(t);
      var code = '', qty = 1, price = '';
      if (!hasAr) {
        /* سطر أرقام: الكود = أطول رقم صحيح، الكمية = رقم صغير، السعر = العشري */
        var nums = toks.map(Number).filter(function (v) { return isFinite(v); });
        var ints = nums.filter(function (v) { return v === Math.round(v); });
        var decs = nums.filter(function (v) { return v !== Math.round(v); });
        if (!ints.length) return;
        ints.sort(function (a, b) { return String(b).length - String(a).length; });
        code = String(ints.shift());
        if (decs.length) price = fmt2(decs[decs.length - 1]);
        var rest = ints.filter(function (v) { return v > 0 && v < 1000; });
        if (rest.length) qty = rest[rest.length - 1];
      } else {
        /* سطر فيه اسم: ناخد آخر رقم ككمية (أو سعر لو عشري)، والباقي اسم */
        var nums2 = [];
        toks.forEach(function (w, i) {
          if (/^\d+(?:\.\d+)?$/.test(w)) nums2.push({ i: i, v: Number(w) });
        });
        var keep = toks.slice();
        if (nums2.length) {
          var last = nums2[nums2.length - 1];
          if (last.v !== Math.round(last.v)) price = fmt2(last.v);
          else qty = last.v;
          keep.splice(last.i, 1);
          /* لو فيه رقمين في الآخر: الأول كمية والتاني سعر */
          if (nums2.length > 1 && last.v === Math.round(last.v)) {
            var prev = nums2[nums2.length - 2];
            if (prev.v === Math.round(prev.v) && prev.v > 0 && prev.v < 1000 && !price) qty = last.v;
          }
        }
        var nameGuess = keep.join(' ').replace(/\s+/g, ' ').trim();
        out.push({ code: '', qty: String(qty || 1), pub: price, cov: '', name: nameGuess, pubName: '', subjName: '', gradeName: '', disc: '', match: null, flag: 'ok' });
        return;
      }
      out.push({ code: code, qty: String(qty || 1), pub: price, cov: '', name: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null, flag: 'ok' });
    });
    return out;
  }
  function pickFile() { try { bkNvResetInvoiceState(); } catch (eP0) {} openReader(); }


  /* فتح المسار المطلوب من رابط القارئ على الموبايل: ?cam=1 / ?pdf=1 / ?paste=1 */
  (function () {
    function openFromQuery() {
      var q = '';
      try { q = String(location.search || ''); } catch (e) { return; }
      var want = /[?&]cam=1/.test(q) ? 'cam' : (/[?&]pdf=1/.test(q) ? 'pdf' : (/[?&]paste=1/.test(q) ? 'paste' : (/[?&]upload=1/.test(q) ? 'upload' : '')));
      if (!want) return;
      var tries = 0;
      var tick = function () {
        tries++;
        var ready = !!(document.getElementById('bkPasteBtn') && window.__bkNewInvoice);
        if (!ready && tries < 40) { setTimeout(tick, 500); return; }
        try {
          if (want === 'cam') { if (window.__bkNewInvoice && window.__bkNewInvoice.cam) window.__bkNewInvoice.cam(); else pickPhotos(false); }
          else if (want === 'pdf') { window.__bkWaitForRows = false; openUpload(true); }
          else if (want === 'upload') {
            window.__bkWaitForRows = true;
            openUpload(true);
            try {
              bkUpStatus('📤 اختار الفاتورة واضغط «ارفع وأنا أقرأها» — هرفعها وأتابع القراءة لحد دقيقتين.');
              var wb2 = document.getElementById('bkUpWait');
              if (wb2) wb2.style.boxShadow = '0 0 0 3px #bae6fd';
            } catch (eUW) {}
          }
          else { openPaste(); }
        } catch (e) { try { bkToast('مش قادر أفتح المسار: ' + ((e && e.message) || ''), 'warn', 9000); } catch (e2) {} }
        try {
          if (history && history.replaceState) {
            var u = String(location.pathname || '') + String(location.hash || '');
            history.replaceState(null, '', u);
          }
        } catch (e3) {}
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 600); });
      else setTimeout(tick, 600);
    }
    openFromQuery();
  })();
  /* فحص النسخة الاحتياطية الأسبوعية عند فتح الصفحة (لو الجمعة صباحًا ولسه ماعملهاش) */
  (function () {
    function later() {
      setTimeout(function () {
        try { if (window.__bkWeeklyBackup) window.__bkWeeklyBackup(false); } catch (e) {}
      }, 12000);   /* بعد ما الصفحة تحمّل الكتالوج وتستقر */
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later);
    else later();
  })();
  function mountBtn() {
    var bar = document.getElementById('bkSwitchBar');
    if (!bar) return;
    if (!document.getElementById('bkNewInvBtn')) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'bkNewInvBtn'; b.textContent = '📄 الفاتورة الجديدة';
      b.addEventListener('click', pickFile);
      bar.appendChild(b);
    }
    if (!document.getElementById('bkCamBtn')) {
      var cb = document.createElement('button');
      cb.type = 'button'; cb.id = 'bkCamBtn'; cb.textContent = '📷';
      cb.title = 'صوّر وش وظهر الفاتورة في صفحة واحدة (وتقرا سطورها)';
      cb.style.cssText = 'border:0;border-radius:11px;background:#0f766e;color:#fff;font-family:inherit;font-weight:900;font-size:13px;padding:7px 11px;cursor:pointer;margin-inline-start:6px;box-shadow:0 0 0 3px #ccfbf1';
      cb.addEventListener('click', function () { pickPhotos(true); });
      bar.appendChild(cb);
    }
    if (!document.getElementById('bkLastBtn')) {
      var lb = document.createElement('button');
      lb.type = 'button'; lb.id = 'bkLastBtn'; lb.textContent = '📂 آخر فاتورة';
      lb.title = 'افتح مراجعة آخر فاتورة اتقرأت';
      lb.style.cssText = 'border:1.5px solid #334155;border-radius:999px;background:#f1f5f9;color:#1e293b;font-family:inherit;font-weight:900;font-size:12px;padding:6px 13px;cursor:pointer;display:inline-flex;align-items:center;gap:6px';
      lb.addEventListener('click', openLastInvoices);
      /* جنب «اقرأ بعينك» في نفس سطر بار الأدمن لو الخانة موجودة، وإلا في بار الفاتورة زي الأول */
      var slot = document.getElementById('bkLastSlot');
      (slot || bar).appendChild(lb);
    }
    if (!document.getElementById('bkUpBtn')) {
      var ub = document.createElement('button');
      ub.type = 'button'; ub.id = 'bkUpBtn'; ub.textContent = '📤 رفع فاتورة';
      ub.title = 'ارفع PDF الفاتورة وأنا أرجّع السطور';
      ub.style.cssText = 'border:0;border-radius:11px;background:#0ea5e9;color:#fff;font-family:inherit;font-weight:900;font-size:12px;padding:8px 11px;cursor:pointer;margin-inline-start:6px;box-shadow:0 0 0 3px #e0f2fe';
      ub.addEventListener('click', function () { openUpload(false); });
      bar.appendChild(ub);
    }
    if (!document.getElementById('bkPasteBtn')) {
      var pb = document.createElement('button');
      pb.type = 'button'; pb.id = 'bkPasteBtn'; pb.textContent = '📋 لصق سطور';
      pb.title = 'الصق سطور الفاتورة نص — الأسرع والأضمن';
      pb.style.cssText = 'border:1.5px solid #065f46;border-radius:999px;background:#ecfdf5;color:#065f46;font-family:inherit;font-weight:900;font-size:12px;padding:6px 13px;cursor:pointer;display:inline-flex;align-items:center;gap:6px';
      pb.addEventListener('click', openPaste);
      var slotP = document.getElementById('bkLastSlot');
      if (slotP) { slotP.appendChild(pb); } else { bar.appendChild(pb); }
      try { bar.style.flexWrap = 'wrap'; bar.style.rowGap = '6px'; } catch (e) {}
    }
    if (!document.getElementById('bkCodeBtn')) {
      var kb = document.createElement('button');
      kb.type = 'button'; kb.id = 'bkCodeBtn'; kb.textContent = '⌨️ كود';
      kb.title = 'إدخال الكود والكمية بس — الاسم والسعر من الأكسيل';
      kb.style.cssText = 'border:0;border-radius:11px;background:#7c3aed;color:#fff;font-family:inherit;font-weight:900;font-size:12px;padding:7px 10px;cursor:pointer;margin-inline-start:6px;box-shadow:0 0 0 3px #ede9fe';
      kb.addEventListener('click', openCodeEntry);
      bar.appendChild(kb);
    }
  }
  setInterval(mountBtn, 1200);
  document.addEventListener('DOMContentLoaded', mountBtn);
  /* تحميل بنود فاتورة محفوظة في شاشة الفاتورة (تفتح بنفس الاختيارات اللي اتسجلت) */
  /* ===== حالة واحدة بين جدول الفاتورة والكروت (بند 23) ===== */
  var __bkSyncing = false;
  function syncRowFromCard(it) {
    if (__bkSyncing || !it) return;
    try {
      if (!NV || !NV.rows || !NV.rows.length) return;
      var norm = window.__bkNormName || function (v) { return String(v == null ? '' : v); };
      var code = String(it.itemCode == null ? '' : it.itemCode).trim();
      var nm = norm(it.rawName || it.title || '');
      for (var i = 0; i < NV.rows.length; i++) {
        var r = NV.rows[i] || {};
        var rc = String(r.code == null ? '' : r.code).trim();
        var hit = code ? (rc === code) : (nm && norm(r.name || '') === nm);
        if (hit) {
          r.qty = String(Number(it.qty) || 0);
          __bkSyncing = true;
          try { renderPanel(); } catch (eRP) {}
          __bkSyncing = false;
          return;
        }
      }
    } catch (eSC) { __bkSyncing = false; }
  }
  function syncCardsFromRows() {
    if (__bkSyncing) return;
    try {
      if (!NV || !NV.rows || !NV.rows.length) return;
      var all = (window.__bkAllItems ? window.__bkAllItems() : []) || [];
      if (!all.length) return;
      var norm = window.__bkNormName || function (v) { return String(v == null ? '' : v); };
      var byCode = {}, byName = {};
      NV.rows.forEach(function (r) {
        var c = String(r.code == null ? '' : r.code).trim();
        if (c) byCode[c] = r;
        var n = norm(r.name || '');
        if (n) byName[n] = r;
      });
      __bkSyncing = true;
      all.forEach(function (it) {
        var c = String(it.itemCode == null ? '' : it.itemCode).trim();
        var r = null;
        if (c && byCode[c]) r = byCode[c];
        if (!r) { var n = norm(it.rawName || it.title || ''); if (n && byName[n]) r = byName[n]; }
        if (r) { it.qty = Number(r.qty) || 0; it.selected = it.qty > 0; }
      });
      try { if (typeof renderStore === 'function') renderStore((typeof bkMode !== 'undefined' ? bkMode : 'grade')); } catch (eRS2) {}
      try { calculateTotals(); } catch (eCT2) {}
    } catch (eSR) {} finally { __bkSyncing = false; }
  }
  try { window.bkInvSyncFromCard = syncRowFromCard; } catch (eSCX) {}
  try { window.bkInvSyncCardsFromRows = syncCardsFromRows; } catch (eSCY) {}

  function loadSavedRows(rows, colName) {
    try {
      var out = (rows || []).map(function (r) {
        return { code: String(r.code == null ? '' : r.code), name: String(r.name == null ? '' : r.name),
                 qty: String(Number(r.qty) || 0), pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null };
      });
      NV.rows = out.length ? out : [{ code: '', name: '', qty: '1', pub: '', cov: '', pubName: '', subjName: '', gradeName: '', disc: '', match: null }];
      if (colName) { NV.colName = String(colName); NV.lockedCol = String(colName); }   /* فاتورة مفتوحة = تحديث في نفس التاب */
      try { if (typeof renderPanel === 'function') renderPanel(); } catch (eR) {}
      return { ok: true, rows: NV.rows.length, col: NV.colName };
    } catch (e) { return { ok: false, message: String((e && e.message) || e) }; }
  }
  try { window.bkInvLoadSavedRows = loadSavedRows; } catch (eLSR) {}

  window.__bkNewInvoice = { open: pickFile, load: loadFile, rows: function () { return NV.rows; }, apply: applyInvoice, col: function () { return NV.colName; },
    loadSaved: loadSavedRows,
    reader: openReader,
    upload: function () { openUpload(false); },
    cam: function () { pickPhotos(false); },
    prompt: openPrompt,
    save: applyInvoice,
    edit: function () { if (NV.rows && NV.rows.length) renderPanel(); },
    info: function () { return { file: NV.fileName || '', label: NV.aiLabel || '', rows: (NV.rows || []).length }; }
  };
})();
