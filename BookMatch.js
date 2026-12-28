/* BookMatch — مطابقة أسماء الأصناف + الاسم المعروض (مشترك بين BookClac.html و reader.html و BookClac-invoice.js)
   الفكرة: اسم الصنف اللي بيتعرض وبيتحفظ = «بيان الأصناف» الحقيقي من الشيت،
   والنص المولّد (دار + مادة + صف) ما يبقاش اسم صنف إلا لو الاسم الحقيقي ناقص — ووقتها يتعلّم إنه ناقص. */
(function (root) {
  'use strict';

  var STOP = { 'من': 1, 'في': 1, 'على': 1, 'الى': 1, 'الي': 1, 'او': 1, 'و': 1, 'مع': 1, 'the': 1, 'of': 1 };
  /* كلمات مش أسماء: بتتولد لما خانة فاضية في الشيت، مش اسم صنف */
  var PLACEHOLDER = { 'غير محدد': 1, 'غيرمحدد': 1, 'عام': 1, 'اخري': 1, 'أخرى': 1, 'اخرى': 1, 'بدون': 1, 'ناقص الاسم': 1 };

  function str(v) { return String(v == null ? '' : v); }

  /* قاموس المرادفات — للمقارنة بس، مش للعرض */
  function syn(s) {
    s = s.replace(/(^|\s)(القمه|قمه)(?=\s|$)/g, '$1توب');
    s = s.replace(/(^|\s)(بلاس|بلص)(?=\s|$)/g, '$1بلس');
    s = s.replace(/رياضيات|رياضه|رياضة/g, 'حساب');   /* ماث/ماس اتشالوا: بيفضلوا زي ما هم */
    s = s.replace(/إنجليزي|انجليزى|انجليزي/gi, 'انجليزي');
    s = s.replace(/bit\s*by\s*bit|bitbybit|\bbit\b|بنت/gi, 'بت');
    s = s.replace(/(^|\s)(جيم|gem)(?=\s|$)/gi, '$1انجليزي');
    s = s.replace(/(^|\s)(مواد|المواد)(?=\s|$)/g, '$1دراسات');   /* مواد = دراسات */
    s = s.replace(/\benglish\b|\beng\b/gi, 'انجليزي');
    var _t = s.split(/\s+/), _seen = {}, _o = [];
    for (var _i = 0; _i < _t.length; _i++) { if (!_t[_i]) continue; if (_seen[_t[_i]]) continue; _seen[_t[_i]] = 1; _o.push(_t[_i]); }
    s = _o.join(' ');
    s = s.replace(/لافي\s*الكتب\s*رو[ويى]/g, 'لافي').replace(/لافى\s*الكتب\s*رو[ويى]/g, 'لافي');
    return s;
  }

  /* تطبيع: تشكيل · همزات · تاء مربوطة · ألف مقصورة · أرقام عربية · علامات ترقيم · مسافات */
  function norm(x) {
    var s = str(x);
    s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    s = s.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');
    s = s.replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A')
         .replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0621/g, '');
    s = s.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    s = s.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    s = s.replace(/[\u2B05\uFE0F\u2190-\u21FF\u2600-\u27BF]/g, ' ');   /* ⬅️ وعلامات السعر في الاسم */
    s = syn(s);
    s = s.replace(/[^\w\u0621-\u064A0-9 ]/g, ' ');
    s = s.toLowerCase().replace(/\s+/g, ' ').trim();
    /* «ترم أول/تاني/ثالث» مش جزء من اسم الصنف */
    s = s.replace(/ترم\s*(اول|تاني|تانى|ثاني|ثانى|ثالث|1|2|3)(?=\s|$)/g, ' ');
    s = s.replace(/(^|\s)(اول|تاني|تانى|ثاني|ثانى|ثالث)\s*ترم(?=\s|$)/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }

  function words(n) { return n ? n.split(' ').filter(function (w) { return w && w.length > 1 && !STOP[w]; }) : []; }
  function tokens(x) { return words(norm(x)); }

  function isPlaceholderWord(w) { return !!PLACEHOLDER[norm(w)]; }

  /* الاسم كله كلمات مولّدة؟ («غير محدد» / «عام» / «أخرى» …) */
  function isPlaceholderName(x) {
    var ws = words(norm(x));
    if (!ws.length) return true;
    for (var i = 0; i < ws.length; i++) { if (!PLACEHOLDER[ws[i]]) return false; }
    return true;
  }

  function itemCode(item) {
    if (!item) return '';
    var c = item.itemCode != null ? item.itemCode : item.code;
    return str(c).trim();
  }
  function rawOf(item) { return item ? str(item.rawName) : ''; }
  function bookNameOf(item) { return item ? str(item.bookName || item.rawBookName) : ''; }
  function publisherOf(item) { return item ? str(item.publisher || item.pub) : ''; }
  function subjectOf(item) { return item ? str(item.subject || item.subj) : ''; }
  function gradeOf(item) { return item ? str(item.grade || item.grade2) : ''; }

  /* نص مولّد من الأعمدة — للعرض بس لما الاسم الحقيقي ناقص، ومن غير الكلمات الفاضية */
  function labelOf(item) {
    var parts = [publisherOf(item), subjectOf(item), gradeOf(item)].filter(function (p) {
      var t = str(p).trim();
      return t && !isPlaceholderWord(t);
    });
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  /* تنظيف اسم العرض للعميل: نقطع عند السهم «⬅/➡»، نشيل الإيموجي، نشيل «خلص/خلصان» من الآخر، ونضم المسافات.
     عرض بس — القيمة المحفوظة في الشيت ما بتتغيّرش. */
  function cleanName(x) {
    var t = str(x == null ? '' : x);
    if (!t) return '';
    var cut = t.search(/[\u2B05\u27A1\u2190\u2192\u2794\u27A1]/);
    if (cut >= 0) t = t.slice(0, cut);
    t = t.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ');
    t = t.replace(/[\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF\uFE0F\u200D]/g, ' ');
    t = t.replace(/\s*(خلصان|خلص)\s*$/g, '');
    return t.replace(/\s+/g, ' ').trim();
  }

  /* الاسم الحقيقي بس (بيان الأصناف أو اسم الكتاب) — من غير النص المولّد */
  function realName(item) {
    if (!item) return '';
    var raw = str(rawOf(item)).replace(/\s+/g, ' ').trim();
    var subj = str(subjectOf(item)).trim();
    if (raw && raw !== '(' + subj + ')' && !isPlaceholderName(raw)) return cleanName(raw) || raw;
    var bn = str(bookNameOf(item)).replace(/\s+/g, ' ').trim();
    if (bn && !isPlaceholderName(bn)) return cleanName(bn) || bn;
    return '';
  }

  /* اسم العميل = الناشر + المادة + الصف (زي ما طلب صاحب المكتبة)، كل جزء منظّف.
     لو واحد من التلاتة فاضي: نرجع لاسم الشيت المنظّف عشان الاسم ما يطلعش ناقص. */
  function composeName(item) {
    if (!item) return '';
    /* الصف في اسم العميل = الاسم الكامل اللي صفحة العميل بتجمّع بيه (grade2) — مش الكود (ب1/كج1) */
    /* الصف بكوده زي ما هو في عمود «الصف الدراسي» (ب1/ع1/كج1) — عمود «لقب العمود» مش داخل في الاسم */
    var gradeCode = cleanName(String((item && item.grade) || '').trim());
    var parts = [publisherOf(item), subjectOf(item), gradeCode].map(function (p) { return cleanName(p); })
      .filter(function (t) { return t && !isPlaceholderWord(t); });
    /* لازم التلاتة كاملين — أي جزء ناقص معناها اسم ناقص، فنرجع لاسم الشيت المنظّف */
    if (parts.length === 3) return parts.join(' ').replace(/\s+/g, ' ').trim();
    var rn = cleanName(rawOf(item));
    if (rn && !isPlaceholderName(rn)) return rn;
    var bn = cleanName(bookNameOf(item));
    if (bn && !isPlaceholderName(bn)) return bn;
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  /* الاسم اللي بيتعرض للعميل = الدار + المادة + الصف (من غير الترم) — منظّفين.
     لو أقل من جزئين: نرجع لاسم الشيت المنظّف عشان ما يطلعش اسم ناقص. */
  function displayName(item) {
    if (!item) return '';
    var cn = composeName(item);
    if (cn) return cn;
    var rn = realName(item);
    if (rn) return rn;
    return labelOf(item) || '';
  }

  /* هل الصنف ده ناقص الاسم في البيانات؟ */
  function nameMissing(item) {
    if (!item) return true;
    var raw = str(rawOf(item)).replace(/\s+/g, ' ').trim();
    var subj = str(subjectOf(item)).trim();
    if (raw && raw !== '(' + subj + ')' && !isPlaceholderName(raw)) return false;
    var bn = str(bookNameOf(item)).trim();
    if (bn && !isPlaceholderName(bn)) return false;
    return true;
  }

  /* عنوان الكارت عند التحميل: الاسم الحقيقي، وأي اسم ناقص يتعلّم بوضوح إنه ناقص */
  function titleFor(o) {
    o = o || {};
    var fake = { rawName: o.rawName, bookName: o.bookName, publisher: o.publisher, subject: o.subject, grade: o.grade };
    var cn = composeName(fake);
    if (cn) return { title: cn, nameMissing: false };
    var rn = realName(fake);
    if (rn) return { title: rn, nameMissing: false };
    return { title: '⚠ ناقص الاسم', nameMissing: true };
  }

  /* ===== الأرقام المنطوقة المصرية → رقم ===== */
  var AR_ONES = { 'واحد': 1, 'واحده': 1, 'اتنين': 2, 'اثنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تمانيه': 8, 'تسعه': 9, 'عشره': 10 };
  var AR_TEENS = { 'حداشر': 11, 'اتناشر': 12, 'تلاتاشر': 13, 'اربعتاشر': 14, 'خمستاشر': 15, 'ستاشر': 16, 'سبعتاشر': 17, 'تمنتاشر': 18, 'تسعتاشر': 19 };
  var AR_TENS = { 'عشرين': 20, 'تلاتين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'تمانين': 80, 'تسعين': 90 };
  var AR_HUND = { 'ميه': 100, 'مايه': 100, 'ميتين': 200, 'تلتميه': 300, 'اربعميه': 400, 'خمسميه': 500, 'ستميه': 600, 'سبعميه': 700, 'تمنميه': 800, 'تسعميه': 900 };
  var AR_FRAC = { 'نص': 0.5, 'نصف': 0.5, 'ربع': 0.25, 'تلت': 0.3333, 'ثلث': 0.3333 };

  function wordVal(w) {
    if (!w) return null;
    if (AR_ONES[w] != null) return AR_ONES[w];
    if (AR_TEENS[w] != null) return AR_TEENS[w];
    if (AR_TENS[w] != null) return AR_TENS[w];
    if (AR_HUND[w] != null) return AR_HUND[w];
    if (AR_FRAC[w] != null) return AR_FRAC[w];
    if (/^\d+(\.\d+)?$/.test(w)) return parseFloat(w);
    return null;
  }
  function isCurrency(w) { return /^(جنيه|جنية|جنيهات|قرش|قروش|ج\.م|egp|pt)$/.test(w || ''); }

  /* «مية واحد وخمسين جنيه وسبعين قرش» = 151.7 · «ألف وميتين» = 1200 */
  function arWordsToNumber(txt) {
    var s = norm(txt);
    if (!s) return null;
    var toks = s.split(' '), total = 0, cur = 0, frac = 0, inFrac = false, any = false;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (!t) continue;
      if (t === 'و' ) continue;
      if (t.charAt(0) === 'و' && t.length > 2 && wordVal(t.slice(1)) !== null) t = t.slice(1);
      if (t === 'و') continue;
      if (isCurrency(t)) { if (/جنيه|egp|ج\.م/.test(t)) inFrac = true; continue; }
      if (t === 'الف' || t === 'الاف' || t === 'الفين') {
        cur = (cur || 1) * (t === 'الفين' ? 2000 : 1000);
        total += cur; cur = 0; any = true; continue;
      }
      var v = wordVal(t);
      if (v === null) continue;
      if (inFrac) { frac += v; any = true; continue; }
      cur += v; any = true;
    }
    var out = total + cur;
    if (inFrac && frac) out = out + frac / 100;
    return any ? Math.round(out * 100) / 100 : null;
  }

  /* نسبة التشابه 0..1 */
  function ratio(a, b) {
    a = a || ''; b = b || '';
    if (a === b) return 1;
    var m = a.length, n = b.length;
    if (!m || !n) return 0;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      for (j = 0; j <= n; j++) prev[j] = cur[j];
    }
    return 1 - prev[n] / Math.max(m, n);
  }

  /* كل كلمات السطر موجودة في كلمات الاسم بنفس الترتيب؟ */
  function inOrder(needle, hay) {
    var k = 0;
    for (var i = 0; i < hay.length && k < needle.length; i++) {
      if (hay[i] === needle[k]) k++;
    }
    return k === needle.length;
  }
  function allWords(needle, hay) {
    for (var i = 0; i < needle.length; i++) { if (hay.indexOf(needle[i]) === -1) return false; }
    return true;
  }

  var SIM_MIN = 0.75;      /* أقل تشابه مقبول كآخر حل */
  var SIM_TIE = 0.02;      /* فرق أقل من كده = تعادل */
  var MAX_TIE = 6;         /* أكتر من كده = مطابقات كتير، محتاج اختيار يدوي */

  /* نصوص الاسم اللي بنطابق عليها — من غير النصوص المولّدة الفاضية */
  function nameTexts(item) {
    var out = [], seen = {};
    var lbl = norm(labelOf(item));
    function add(t, weak) {
      var v = str(t).replace(/\s+/g, ' ').trim();
      if (!v || isPlaceholderName(v)) return;
      var k = norm(v);
      if (!k || seen[k]) return;
      seen[k] = 1; out.push({ raw: v, n: k, w: words(k), weak: !!weak });
    }
    add(rawOf(item), false);
    add(bookNameOf(item), false);
    var ttl = str(item && item.title).replace(/\s+/g, ' ').trim();
    /* النص المولّد (دار + مادة + صف) اسمه مش اسم صنف: يتقارن بالظبط/بالتشابه بس، مش بتغطية الكلمات */
    add(ttl, !!lbl && norm(ttl) === lbl);
    add(labelOf(item), true);
    return out;
  }

  /* نتيجة واحدة: صنف واحد مطابق، أو تعادل (tie)، أو مفيش مطابقة */
  function matchLine(line, items) {
    line = line || {};
    items = items || [];
    var code = str(line.code).trim();
    var nm = str(line.name).replace(/\s+/g, ' ').trim();
    var res = { item: null, tier: 'none', score: 0, tie: [], reason: '' };

    if (code) {
      for (var c = 0; c < items.length; c++) {
        if (items[c] && itemCode(items[c]) === code) {
          return { item: items[c], tier: 'code', score: 1, tie: [], reason: 'كود' };
        }
      }
    }
    if (!nm) { res.reason = 'مفيش اسم في السطر'; return res; }

    var n = norm(nm);
    var wt = words(n);
    if (!wt.length) { res.reason = 'الاسم مش مقروء'; return res; }

    var cands = [];
    items.forEach(function (it) {
      if (!it) return;
      var texts = nameTexts(it);
      if (!texts.length) return;
      cands.push({ it: it, texts: texts });
    });

    function collect(test, strongOnly) {
      var hit = [];
      cands.forEach(function (c) {
        for (var i = 0; i < c.texts.length; i++) {
          var t = c.texts[i];
          if (strongOnly && t.weak) continue;
          if (test(t)) { hit.push(c.it); return; }
        }
      });
      return dedupe(hit);
    }

    /* (أ) الاسم بالظبط بعد التطبيع */
    var exact = collect(function (t) { return t.n === n; }, false);
    if (exact.length === 1) return { item: exact[0], tier: 'exact', score: 1, tie: [], reason: 'الاسم بالظبط' };
    if (exact.length > 1) return tieResult(exact, 'exact', 1, 'الاسم بالظبط عند أكتر من صنف');

    /* (ب) كل كلمات السطر بنفس الترتيب */
    if (wt.length >= 2 || (wt.length === 1 && wt[0].length >= 4)) {
      var ordered = collect(function (t) { return t.w.length >= wt.length && inOrder(wt, t.w); }, true);
      if (ordered.length === 1) return { item: ordered[0], tier: 'order', score: 1, tie: [], reason: 'كل الكلمات بنفس الترتيب' };
      if (ordered.length > 1) return tieResult(ordered, 'order', 1, 'كل الكلمات بنفس الترتيب عند أكتر من صنف');

      /* (ج) كل كلمات السطر بأي ترتيب */
      var anyOrder = collect(function (t) { return t.w.length >= wt.length && allWords(wt, t.w); }, true);
      if (anyOrder.length === 1) return { item: anyOrder[0], tier: 'words', score: 1, tie: [], reason: 'كل الكلمات بأي ترتيب' };
      if (anyOrder.length > 1) return tieResult(anyOrder, 'words', 1, 'كل الكلمات بأي ترتيب عند أكتر من صنف');
    }

    /* (د) أعلى تشابه — ولو ضعيف نسيبه غير مطابق بدل ما نحط اسم غلط */
    var best = [], bestS = 0;
    cands.forEach(function (c) {
      var s = 0;
      for (var i = 0; i < c.texts.length; i++) s = Math.max(s, ratio(n, c.texts[i].n));
      if (s > bestS + 1e-9) { bestS = s; best = [c.it]; }
      else if (Math.abs(s - bestS) <= SIM_TIE) { if (best.indexOf(c.it) === -1) best.push(c.it); }
    });
    if (bestS >= SIM_MIN) {
      if (best.length === 1) return { item: best[0], tier: 'similar', score: Math.round(bestS * 100) / 100, tie: [], reason: 'تشابه ' + Math.round(bestS * 100) + '%' };
      return tieResult(best, 'similar', Math.round(bestS * 100) / 100, 'تشابه متساوي عند أكتر من صنف');
    }
    res.tier = 'none';
    res.score = Math.round(bestS * 100) / 100;
    res.reason = bestS > 0 ? 'أقرب حاجة ' + Math.round(bestS * 100) + '% — أقل من الحد (' + Math.round(SIM_MIN * 100) + '%)' : 'مفيش أي تشابه';
    return res;
  }

  function dedupe(arr) {
    var out = [], seen = [];
    arr.forEach(function (x) { if (seen.indexOf(x) === -1) { seen.push(x); out.push(x); } });
    return out;
  }

  function tieResult(list, tier, score, reason) {
    if (list.length > MAX_TIE) {
      return { item: null, tier: tier, score: score, tie: [], tooMany: true, reason: 'مطابقات كتير (' + list.length + ') — اختار يدوي' };
    }
    return { item: null, tier: tier, score: score, tie: list, reason: reason };
  }

  var api = {
    norm: norm, syn: syn, words: words, tokens: tokens, ratio: ratio,
    isPlaceholderName: isPlaceholderName, isPlaceholderWord: isPlaceholderWord,
    displayName: displayName, realName: realName, cleanName: cleanName, composeName: composeName, nameMissing: nameMissing, titleFor: titleFor,
    labelOf: labelOf, itemCode: itemCode, matchLine: matchLine, arWordsToNumber: arWordsToNumber, wordVal: wordVal,
    SIM_MIN: SIM_MIN, MAX_TIE: MAX_TIE
  };

  root.BookMatch = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
