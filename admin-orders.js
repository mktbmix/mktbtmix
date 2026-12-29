/* ============================================================
   قائمة الطلبات المفتوحة — زرار الأدمن المشترك
   ملف واحد بيتحمّل في كل صفحات الموقع.
   - الزرار مش بيظهر غير على جهاز فيه مفتاح الأدمن.
   - أول مرة: افتح أي صفحة بـ ?admin=1 (أو اضغط مطوّل على زرار الرئيسية)
     واكتب مفتاح الأدمن — بيتخزن على الجهاز وبعدها الزرار يظهر في كل الصفحات.
   - الطلبات بتتقرأ من orders.json على الدرايف: بيدوّر عليه في «الفواتير» و«الطلبات» و«بيانات البرنامج» وبعدها بـlistFiles، فالملف بيتقرا من أي فولدر هو فيه.
   ============================================================ */
(function () {
  'use strict';

  /* مصدر جيت هب بيُستخدم مرة واحدة بس: نقل أولي تلقائي لملف الطلبات والبرومبت */
  var ORDERS_URL = 'https://raw.githubusercontent.com/mktbmix/mktbtmix/main/orders.json';
  var PROMPTS_URL = 'https://raw.githubusercontent.com/mktbmix/mktbtmix/main/prompts.json';
  var KEY_LS = 'mktbOrdersKey';
  var API_CHECK = 'https://api.github.com/repos/mktbmix/mktbtmix';
  var Z = 99990;

  var orders = null, prompts = null, showDone = false, busy = false;
  var priv = {};
  var PRIV_FILE = 'orders-phones.json';

  function ls(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsset(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsdel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var SERVICE_AR = {
    game3y: 'بحث جامعي', madrasy: 'بحث مدرسي', project: 'مشروع', team: 'بحث فريق عمل',
    motawya: 'مطوية', cv: 'سيرة ذاتية', nahda: 'فاتورة', pdfclean: 'تنضيف فاتورة PDF',
    handwriting: 'خط اليد', printpage: 'طباعة'
  };
  function serviceAr(o) {
    var k = String((o && (o.promptKey || o.service)) || '').toLowerCase();
    if (SERVICE_AR[k]) return SERVICE_AR[k];
    var lab = String((o && (o.serviceLabel || o.service)) || '');
    return lab;
  }
  function privOf(o) { return (o && o.__priv) || {}; }
  function orderName(o) {
    var pv = privOf(o);
    return String(pv.name || (o && (o.customer || o.title)) || '').trim();
  }
  function orderPhone(o) {
    var pv = privOf(o);
    var ph = pv.phones || [];
    for (var i = 0; i < ph.length; i++) { if (ph[i] && ph[i].value) return String(ph[i].value); }
    return '';
  }
  function waLink(phone) {
    var d = String(phone || '').replace(/\D/g, '');
    if (!d) return 'https://wa.me/';
    if (d.indexOf('20') === 0) return 'https://wa.me/' + d;
    if (d.charAt(0) === '0') return 'https://wa.me/20' + d.slice(1);
    return 'https://wa.me/' + d;
  }
  function orderWhen(o) {
    var t = o && (o.at || o.ts || '');
    if (!t) return '';
    var d = new Date(t);
    if (isNaN(d.getTime())) return String(t);
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    var h = d.getHours(), ap = h >= 12 ? 'م' : 'ص', h12 = h % 12 || 12;
    return z(d.getDate()) + '/' + z(d.getMonth() + 1) + ' · ' + h12 + ':' + z(d.getMinutes()) + ' ' + ap;
  }

  function statusOf(o) {
    var s = String(o.status || '').trim().toLowerCase();
    if (s === 'تم' || s === 'done' || s === 'delivered' || s === 'مكتمل') return 'done';
    if (s === 'شغال' || s === 'working' || s === 'progress' || s === 'قيد التنفيذ') return 'work';
    return 'new';
  }
  var STATUS_LBL = { new: 'جديد', work: 'شغال', done: 'تم' };

  /* نطاق القائمة حسب الصفحة: كل صفحة بتعرض طلباتها بس */
  var SCOPES = {
    'reader.html': { label: 'طلبات الفواتير', keys: ['nahda', 'pdfclean'], words: ['فاتور', 'invoice', 'اكسل', 'excel', 'أكسيل', 'أكسيل'] },
    'bookclac.html': { label: 'طلبات الفواتير', keys: ['nahda', 'pdfclean'], words: ['فاتور', 'invoice', 'اكسل', 'excel', 'أكسيل'] },
    'services-students.html': { label: 'طلبات خدمات الطلاب', keys: ['madrasy', 'game3y', 'project', 'team', 'cv', 'motawya'], words: ['بحث', 'مدرس', 'جامع', 'سيرة', 'cv', 'مشروع', 'مطوي', 'فريق'] },
    'print.html': { label: 'طلبات الطباعة والخط', keys: ['handwriting', 'printpage'], words: ['خط اليد', 'خط يد', 'ورد', 'word', 'طباع'] }
  };

  function scopeFor() {
    var f = (location.pathname.split('/').pop() || '').toLowerCase();
    return SCOPES[f] || null;
  }

  function inScope(o, sc) {
    if (!sc) return true;
    var k = String(o.promptKey || '').trim().toLowerCase();
    if (k) return sc.keys.indexOf(k) !== -1;
    var s = String(o.service || '').toLowerCase();
    for (var i = 0; i < sc.words.length; i++) {
      if (s.indexOf(String(sc.words[i]).toLowerCase()) !== -1) return true;
    }
    return false;
  }

  /* ---------- CSS ---------- */
  function css() {
    var st = document.createElement('style');
    st.id = 'ao-css';
    st.textContent = [
      '.ao-btn{position:relative;}',
      '.ao-btn .ao-badge{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;border-radius:999px;background:#dc2626;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center;padding:0 4px;display:none;font-family:Cairo,sans-serif;}',
      '.ao-btn .ao-badge.on{display:block;}',
      '.ao-wrap{position:fixed;top:14px;right:62px;display:flex;gap:8px;z-index:' + Z + ';direction:rtl;}',
      '.ao-wrap .ao-btn{width:40px;height:40px;border-radius:50%;background:#fff;color:#0f172a;display:flex;align-items:center;justify-content:center;border:0;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.22);padding:0;}',
      '@media(max-width:520px){.ao-wrap{top:10px;right:56px;gap:6px}.ao-wrap .ao-btn{width:36px;height:36px}}',
      '.ao-panel{position:fixed;top:70px;right:14px;width:min(360px,94vw);max-height:74vh;overflow:auto;background:#fff;border:1.5px solid #cfe3d6;border-radius:16px;box-shadow:0 18px 44px rgba(15,23,42,.28);z-index:' + (Z - 1) + ';direction:rtl;font-family:Cairo,sans-serif;display:none;}',
      '.ao-panel.on{display:block;}',
      '@media(max-width:520px){.ao-panel{top:60px;right:8px;width:calc(100vw - 16px);max-height:78vh}}',
      '.ao-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#f2f8f4;border-bottom:1px solid #e2efe7;border-radius:16px 16px 0 0;position:sticky;top:0;}',
      '.ao-head b{font-size:14px;color:#14532d;flex:1;}',
      '.ao-hbtn{border:1px solid #cfe3d6;background:#fff;color:#166534;border-radius:9px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700;padding:5px 9px;cursor:pointer;}',
      '.ao-hbtn:active{background:#e8f5ee;}',
      '.ao-note{font-size:11px;color:#64748b;padding:7px 12px;border-bottom:1px solid #eef4f0;line-height:1.7;}',
      '.ao-row{padding:10px 12px;border-bottom:1px solid #eef4f0;font-size:13px;color:#0f172a;}',
      '.ao-row:last-child{border-bottom:0;}',
      '.ao-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;}',
      '.ao-id{font-weight:700;color:#166534;font-size:12px;direction:ltr;}',
      '.ao-chip{font-size:11px;font-weight:700;border-radius:999px;padding:2px 8px;}',
      '.ao-new{background:#fee2e2;color:#b91c1c;}',
      '.ao-work{background:#fef3c7;color:#92400e;}',
      '.ao-done{background:#dcfce7;color:#15803d;}',
      '.ao-demo{background:#e2e8f0;color:#475569;}',
      '.ao-svc{font-weight:700;font-size:13px;line-height:1.6;}',
      '.ao-cust{font-size:12px;color:#475569;margin-top:2px;}',
      '.ao-acts{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap;}',
      '.ao-a{border:1px solid #cfe3d6;background:#f8fdfa;color:#166534;border-radius:9px;font-family:Cairo,sans-serif;font-size:12px;font-weight:700;padding:5px 10px;cursor:pointer;text-decoration:none;display:inline-block;}',
      '.ao-a:active{background:#e8f5ee;}',
      '.ao-empty{padding:16px 12px;font-size:13px;color:#64748b;text-align:center;line-height:1.8;}',
      '.ao-mask{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:' + (Z + 5) + ';display:none;align-items:center;justify-content:center;padding:16px;direction:rtl;}',
      '.ao-mask.on{display:flex;}',
      '.ao-modal{background:#fff;border-radius:16px;width:min(520px,96vw);max-height:82vh;display:flex;flex-direction:column;font-family:Cairo,sans-serif;box-shadow:0 20px 50px rgba(15,23,42,.35);}',
      '.ao-mh{display:flex;align-items:center;padding:12px 14px;border-bottom:1px solid #eef4f0;}',
      '.ao-mh b{flex:1;font-size:14px;color:#14532d;}',
      '.ao-x{border:0;background:transparent;font-size:22px;line-height:1;color:#64748b;cursor:pointer;padding:0 4px;}',
      '.ao-mb{padding:14px;overflow:auto;}',
      '.ao-in{width:100%;border:1.5px solid #cfe3d6;border-radius:10px;padding:11px 12px;font-family:Cairo,sans-serif;font-size:14px;direction:ltr;text-align:left;box-sizing:border-box;}',
      '.ao-pre{white-space:pre-wrap;word-wrap:break-word;font-family:Cairo,sans-serif;font-size:13px;line-height:1.9;color:#0f172a;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin:0;}',
      '.ao-err{color:#b91c1c;font-size:12px;margin-top:8px;min-height:16px;}',
      '.ao-ok{color:#15803d;font-size:12px;margin-top:8px;}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ---------- elements ---------- */
  var btn, badge, panel, listBox, mask, modalTitle, modalBody, keyInput, keyErr, keyOk;

  function build() {
    if (document.getElementById('ao-btn')) { btn = document.getElementById('ao-btn'); return; }
    var nav = document.querySelector('.pnav');
    var holder = nav;
    if (!nav) {
      holder = document.createElement('div');
      holder.className = 'ao-wrap';
      document.body.appendChild(holder);
    }
    btn = document.createElement('button');
    btn.id = 'ao-btn';
    btn.type = 'button';
    btn.className = 'pnav-btn ao-btn';
    btn.setAttribute('aria-label', 'الطلبات المفتوحة');
    btn.title = 'الطلبات المفتوحة';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1z"/><path d="M8 6H6.5A1.5 1.5 0 0 0 5 7.5v12A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 17.5 6H16"/><path d="M8.5 11h7M8.5 15h5"/></svg><span class="ao-badge" id="ao-badge"></span>';
    btn.addEventListener('click', function (e) { e.preventDefault(); togglePanel(); });
    holder.appendChild(btn);
    badge = document.getElementById('ao-badge');

    panel = document.createElement('div');
    panel.className = 'ao-panel';
    panel.id = 'ao-panel';
    panel.innerHTML =
      '<div class="ao-head"><b>الطلبات المفتوحة</b>' +
      '<button class="ao-hbtn" type="button" id="ao-refresh">تحديث</button>' +
      '<button class="ao-hbtn" type="button" id="ao-lock" title="قفل الزرار على الجهاز">قفل</button>' +
      '</div>' +
      '<div class="ao-note" id="ao-note">بتتقرأ من orders.json على الدرايف.</div>' +
      '<div id="ao-list"></div>';
    document.body.appendChild(panel);
    listBox = document.getElementById('ao-list');

    mask = document.createElement('div');
    mask.className = 'ao-mask';
    mask.id = 'ao-mask';
    mask.innerHTML =
      '<div class="ao-modal">' +
      '<div class="ao-mh"><b id="ao-mtitle"></b><button class="ao-x" type="button" id="ao-mx" aria-label="إغلاق">×</button></div>' +
      '<div class="ao-mb" id="ao-mbody"></div>' +
      '</div>';
    document.body.appendChild(mask);
    modalTitle = document.getElementById('ao-mtitle');
    modalBody = document.getElementById('ao-mbody');

    document.getElementById('ao-mx').addEventListener('click', closeModal);
    mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
    document.getElementById('ao-refresh').addEventListener('click', function () { load(true); });
    document.getElementById('ao-lock').addEventListener('click', function () {
      lsdel(KEY_LS);
      hideAll();
      btn.style.display = 'none';
    });
  }

  function hideAll() { if (panel) panel.classList.remove('on'); closeModal(); }

  function openKeyModal(first) {
    modalTitle.textContent = 'مفتاح الأدمن';
    modalBody.innerHTML =
      '<p style="font-size:13px;color:#475569;line-height:1.9;margin:0 0 10px">' +
      'اكتب مفتاح الأدمن مرة واحدة على الجهاز ده. بيتخزن في المتصفح بس، ومش موجود في كود الصفحة.</p>' +
      '<input class="ao-in" id="ao-key" type="password" autocomplete="off" spellcheck="false" placeholder="مفتاح الأدمن">' +
      '<div class="ao-err" id="ao-kerr"></div>' +
      '<div class="ao-acts"><button class="ao-a" type="button" id="ao-kgo">تحقق ودخول</button>' +
      '<button class="ao-a" type="button" id="ao-kcancel">إلغاء</button></div>';
    mask.classList.add('on');
    keyInput = document.getElementById('ao-key');
    keyErr = document.getElementById('ao-kerr');
    setTimeout(function () { try { keyInput.focus(); } catch (e) {} }, 120);
    document.getElementById('ao-kcancel').addEventListener('click', closeModal);
    document.getElementById('ao-kgo').addEventListener('click', checkKey);
    keyInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') checkKey(); });
    if (first) {
      var last = ls('mktbOrdersKeyHint');
      if (last) keyInput.value = '';
    }
  }

  function checkKey() {
    var k = (keyInput.value || '').trim();
    if (!k) { keyErr.textContent = 'اكتب المفتاح الأول.'; return; }
    keyErr.textContent = 'بتحقق…';
    fetch(API_CHECK, { headers: { 'Authorization': 'Bearer ' + k, 'Accept': 'application/vnd.github+json' } })
      .then(function (r) {
        if (r.status === 200) {
          lsset(KEY_LS, k);
          closeModal();
          showButton();
          openPanel();
          return;
        }
        if (r.status === 401) throw new Error('المفتاح مش مقبول.');
        if (r.status === 403) throw new Error('المفتاح مش مقبول أو مفيش صلاحية.');
        throw new Error('مش عارف أتحقق (' + r.status + '). جرّب تاني.');
      })
      .catch(function (e) {
        keyErr.textContent = (e && e.message) ? e.message : 'مشكلة في الاتصال. جرّب تاني.';
      });
  }

  function closeModal() { if (mask) mask.classList.remove('on'); }

  /* ---------- panel ---------- */
  function togglePanel() {
    if (!panel) return;
    if (panel.classList.contains('on')) { panel.classList.remove('on'); return; }
    openPanel();
  }
  function placePanel() {
    if (!panel || !btn) return;
    var r = btn.getBoundingClientRect();
    var vw = window.innerWidth;
    var top = Math.round(r.bottom + 8);
    var w = Math.min(360, vw - 16);
    var left = Math.min(Math.max(8, Math.round(r.left)), Math.max(8, vw - w - 8));
    panel.style.top = top + 'px';
    panel.style.left = left + 'px';
    panel.style.right = 'auto';
    panel.style.width = w + 'px';
    panel.style.maxHeight = Math.max(180, window.innerHeight - top - 12) + 'px';
  }

  function openPanel() {
    if (!panel) return;
    panel.classList.add('on');
    placePanel();
    load(false);
  }

  function showButton() { if (btn) btn.style.display = ''; }

  /* ===== الطلبات على الدرايف (مفيش قراءة من جيت هب) ===== */
  var DRIVE_URL_K = 'bkDriveUrl', DRIVE_KEY_K = 'bkDriveKey';
  function drvReady() { return !!(ls(DRIVE_URL_K) && ls(DRIVE_KEY_K)); }
  function drvPost(op, params, timeoutMs) {
    return new Promise(function (res) {
      var u = ls(DRIVE_URL_K), k = ls(DRIVE_KEY_K);
      if (!u || !k) { res({ ok: false, error: 'الدرايف مش متصل' }); return; }
      var done = false;
      var fin = function (o) { if (done) return; done = true; res(o || { ok: false, error: 'رد فاضي' }); };
      var t = setTimeout(function () { fin({ ok: false, error: 'السكريبت ماردّش في وقته (' + op + ')' }); }, timeoutMs || 12000);
      var body = new URLSearchParams();
      body.set('key', k); body.set('op', op);
      for (var key in (params || {})) body.set(key, params[key]);
      fetch(u, { method: 'POST', body: body })
        .then(function (r) { return r.text(); })
        .then(function (tx) {
          var o; try { o = JSON.parse(tx); } catch (e) { o = { ok: false, error: 'رد غير مفهوم: ' + String(tx).slice(0, 60) }; }
          clearTimeout(t); fin(o);
        })
        .catch(function (e) { clearTimeout(t); fin({ ok: false, error: 'مش قادر أوصل للسكريبت: ' + String((e && e.message) || e).slice(0, 60) }); });
    });
  }
  /* بنجرّب كل الفولدرات المعروفة، وبعدها listFiles كخطة تانية — الملف بيتقرا من أي فولدر هو فيه */
  var ORD_FOLDERS = ['الفواتير', 'الطلبات', 'بيانات البرنامج', ''];
  var lastTried = [], lastErr = '';
  function drvFindFile(name) {
    lastTried = []; lastErr = '';
    function tryGet(folder) {
      var pr = folder ? { folder: folder, name: name } : { name: name };
      lastTried.push('getFile ' + (folder || '(بدون فولدر)'));
      return drvPost('getFile', pr).then(function (r) {
        if (r && r.ok && r.b64) return { ok: true, b64: r.b64, where: folder || '(بدون فولدر)' };
        if (r && r.error && r.error !== 'not found') lastErr = String(r.error);
        return null;
      }, function () { return null; });
    }
    function listStep(dirs, i) {
      if (i >= dirs.length) return Promise.resolve({ ok: false, missing: true, tried: lastTried.slice(), error: lastErr });
      var d = dirs[i];
      lastTried.push('listFiles ' + (d || '(بدون فولدر)'));
      var pr = d ? { folder: d } : {};
      return drvPost('listFiles', pr).then(function (r) {
        if (r && r.error && r.error !== 'not found') lastErr = String(r.error);
        var items = (r && (r.items || r.files)) || [];
        for (var k = 0; k < items.length; k++) {
          if (String(items[k].name || '') === name) {
            return tryGet(d).then(function (g) { return g || listStep(dirs, i + 1); });
          }
        }
        return listStep(dirs, i + 1);
      }, function () { return listStep(dirs, i + 1); });
    }
    var i = 0;
    function next() {
      if (i >= ORD_FOLDERS.length) return listStep(ORD_FOLDERS, 0);
      var f = ORD_FOLDERS[i++];
      return tryGet(f).then(function (g) { return g || next(); });
    }
    return next();
  }
  function drvGetOrders() { return drvFindFile('orders.json'); }
  function b64Text(b64) {
    try { var raw = atob(String(b64 || '')); try { return decodeURIComponent(escape(raw)); } catch (e) { return raw; } } catch (e) { return ''; }
  }
  /* ===== نسخة orders.json على جيت هب — بتتحدث مع كل حفظ (الأساس على الدرايف) ===== */
  function ghTok() { return ls('offersGhToken') || ls(KEY_LS); }
  function ghWriteOrders(obj) {
    var t = ghTok();
    if (!t) return Promise.resolve({ ok: false, message: 'مفيش توكن جيت هب على الجهاز' });
    var api = 'https://api.github.com/repos/mktbmix/mktbtmix/contents/orders.json';
    var h = { 'Authorization': 'Bearer ' + t, 'Accept': 'application/vnd.github+json' };
    function b64(txt) { try { return btoa(unescape(encodeURIComponent(txt))); } catch (e) { return ''; } }
    return fetch(api, { headers: h, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cur) {
        var body = {
          message: 'تحديث الطلبات — نسخة جيت هب (الأساس على الدرايف)',
          content: b64(JSON.stringify(obj || { orders: [] }, null, 2) + '\n')
        };
        if (cur && cur.sha) body.sha = cur.sha;
        return fetch(api, {
          method: 'PUT',
          headers: { 'Authorization': 'Bearer ' + t, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      })
      .then(function (r) { return r.ok ? { ok: true } : { ok: false, message: 'HTTP ' + r.status }; })
      .catch(function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }
  function drvWriteOrders(obj) {
    return drvPost('writeRows', { name: 'orders.json', json: JSON.stringify(obj) }).then(function (w) {
      if (w && w.ok) {
        try {
          ghWriteOrders(obj).then(function (g) {
            if (g && g.ok) { try { lsset('bkOrdersGhSync', String(Date.now())); } catch (e1) {} }
            else { try { lsset('bkOrdersGhErr', String((g && g.message) || 'فشل')); } catch (e2) {} }
          });
        } catch (e3) {}
      }
      return w;
    });
  }
  function driveMsg(html) {
    listBox.innerHTML = '<div class="ao-empty">' + html + '</div>';
  }
  function load(force) {
    if (busy) return;
    busy = true;
    listBox.innerHTML = '<div class="ao-empty">بيحمّل…</div>';
    if (!drvReady()) {
      busy = false;
      driveMsg('الطلبات بقت على الدرايف.<br>سجّل اتصال الدرايف مرة واحدة من صفحة الكتب: زر «🔑 المفاتيح» ← «☁️ اتصال الدرايف».');
      return;
    }
    drvGetOrders().then(function (g) {
      if (g.ok) {
        var d = null;
        try { d = JSON.parse(b64Text(g.b64)); } catch (e) { d = null; }
        orders = (d && d.orders) ? d.orders : [];
        /* الاسم والموبايل من الملف الخاص على الدرايف (مش في orders.json العام) */
        return drvFindFile(PRIV_FILE).then(function (pg) {
          priv = {};
          if (pg && pg.ok) { try { priv = JSON.parse(b64Text(pg.b64)) || {}; } catch (e2) { priv = {}; } }
          orders.forEach(function (o) { if (o && priv[o.id]) o.__priv = priv[o.id]; });
          render(d && d.updated ? d.updated : '');
          busy = false;
        }, function () {
          render(d && d.updated ? d.updated : '');
          busy = false;
        });
      }
      /* مفيش ملف طلبات على الدرايف → نقل أولي تلقائي مرة واحدة بس من نسخة جيت هب */
      var moved = '';
      try { moved = ls('bkOrdersMoved') || ''; } catch (e) {}
      if (moved) {
        busy = false;
        if (g && g.error) {
          driveMsg('مش قادر أقرأ الطلبات من الدرايف.<br>السبب: <b>' + esc(String(g.error).slice(0, 120)) + '</b><br>' +
            '<span style="font-size:10.5px;color:#64748b">العمليات اللي اتجربت: ' + esc(String((g.tried || []).join(' · ')).slice(0, 220)) + '</span><br>' +
            '<button class="ao-a" type="button" id="ao-retry" style="margin-top:8px">جرّب تاني</button>');
        } else {
          driveMsg('مفيش ملف طلبات على الدرايف لسه.<br>أول حفظ للطلبات هيعمله تلقائي.<br><button class="ao-a" type="button" id="ao-retry" style="margin-top:8px">جرّب تاني</button>');
        }
        var r0 = document.getElementById('ao-retry');
        if (r0) r0.addEventListener('click', function () { load(true); });
        return;
      }
      driveMsg('بنقل الطلبات للدرايف أول مرة…');
      var ctl = null, toId = null;
      try { ctl = new AbortController(); toId = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 10000); } catch (e0) {}
      fetch(ORDERS_URL + '?t=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { if (toId) clearTimeout(toId); if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (d) { return drvWriteOrders(d || { orders: [] }); })
        .then(function (w) {
          if (!w || !w.ok) throw new Error((w && (w.error || w.message)) || 'فشل النقل');
          try { lsset('bkOrdersMoved', String(Date.now())); } catch (e2) {}
          load(true);
        })
        .catch(function (e) {
          if (toId) clearTimeout(toId);
          var em = String((e && (e.name === 'AbortError' ? 'جيت هب ماردّش في 10 ثواني' : e.message)) || e);
          driveMsg('مش قادر أنقل الطلبات للدرايف: ' + esc(em) +
            '<br><button class="ao-a" type="button" id="ao-retry2" style="margin-top:8px">جرّب تاني</button>');
          var r2 = document.getElementById('ao-retry2');
          if (r2) r2.addEventListener('click', function () { load(true); });
        });
    }, function (e) {
      busy = false;
      driveMsg('مش قادر يقرأ الطلبات من الدرايف دلوقتي.<br>' +
        '<button class="ao-a" type="button" id="ao-retry" style="margin-top:8px">جرّب تاني</button>');
      var r = document.getElementById('ao-retry');
      if (r) r.addEventListener('click', function () { load(true); });
    });
  }

  /* تغيير حالة الطلب لـ«تم» + لينك الملف النهائي (بيتكتب على الدرايف وبينسخ على جيت هب) */
  function cleanOrder(o) {
    var c = {};
    for (var k in o) { if (k === '__priv' || k === 'title' || k === 'customer') continue; c[k] = o[k]; }
    return c;
  }
  function markDone(o, link) {
    if (!o || !o.id) return Promise.resolve({ ok: false });
    var arr = (orders || []).map(cleanOrder);
    var hit = null;
    arr.forEach(function (x) { if (String(x.id) === String(o.id)) hit = x; });
    if (!hit) return Promise.resolve({ ok: false, message: 'الطلب مش موجود' });
    hit.status = 'تم';
    hit.doneAt = new Date().toISOString();
    if (link) hit.file = link;
    return drvWriteOrders({ orders: arr, updated: new Date().toISOString() }).then(function (w) {
      if (w && w.ok) { load(true); return { ok: true }; }
      return { ok: false, message: (w && (w.error || w.message)) || 'فشل الحفظ' };
    }, function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }

  /* حذف طلب: من orders.json ومن الملف الخاص (الاسم/الموبايل) — وبينسخ على جيت هب */
  function deleteOrder(o) {
    if (!o || !o.id) return Promise.resolve({ ok: false });
    var sure = false;
    try { sure = window.confirm('تحذف الطلب #' + o.id + ' نهائيًا؟ مش هينفع ترجع.'); } catch (eC) { sure = true; }
    if (!sure) return Promise.resolve({ ok: false, canceled: true });
    var id = String(o.id);
    var arr = (orders || []).filter(function (x) { return String(x.id) !== id; }).map(cleanOrder);
    return drvWriteOrders({ orders: arr, updated: new Date().toISOString() }).then(function (w) {
      if (!w || !w.ok) return { ok: false, message: (w && (w.error || w.message)) || 'فشل حذف الطلب' };
      /* نشيل الاسم والرقم من الملف الخاص — بنقراه تاني عشان ما نمسحش حاجة تانية */
      return drvFindFile(PRIV_FILE).then(function (pg) {
        var map = {};
        if (pg && pg.ok) { try { map = JSON.parse(b64Text(pg.b64)) || {}; } catch (e) { map = {}; } }
        if (!map[id]) return { ok: true };
        delete map[id];
        return drvPost('writeRows', { name: PRIV_FILE, json: JSON.stringify(map, null, 1) }).then(function (r2) {
          return { ok: !!(r2 && r2.ok) };
        }, function () { return { ok: false, message: 'الطلب اتشال بس ملف الأسماء ما اتعدلش' }; });
      }, function () { return { ok: true }; });
    }).then(function (res) {
      if (res && res.ok) { load(true); }
      return res;
    }, function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }

  function render(updated) {
    var open = 0, html = '';
    var sc = scopeFor();
    var arr = orders.filter(function (o) {
      if (!inScope(o, sc)) return false;
      var st = statusOf(o);
      if (st !== 'done') open++;
      return showDone || st !== 'done';
    });
    if (btn && badge) {
      badge.textContent = open;
      if (open > 0) badge.classList.add('on'); else badge.classList.remove('on');
    }
    var note = document.getElementById('ao-note');
    if (note) {
      note.innerHTML = (sc ? 'بتظهر هنا: ' + esc(sc.label) + ' · ' : '') + 'بتتقرأ من orders.json' + (updated ? ' · آخر تحديث ' + esc(updated) : '') +
        ' · <a href="#" id="ao-donetoggle" style="color:#166534;font-weight:700">' +
        (showDone ? 'إخفاء المُسلَّم' : 'عرض المُسلَّم') + '</a>';
      var t = document.getElementById('ao-donetoggle');
      if (t) t.addEventListener('click', function (e) {
        e.preventDefault(); showDone = !showDone; render(updated);
      });
    }
    if (!arr.length) {
      html = '<div class="ao-empty">' + (sc ? 'مفيش طلبات مفتوحة هنا (' + esc(sc.label) + ').' : 'مفيش طلبات مفتوحة دلوقتي.') + '</div>';
      listBox.innerHTML = html;
      return;
    }
    arr.forEach(function (o, i) {
      var st = statusOf(o);
      var id = esc(o.id || '');
      html += '<div class="ao-row">' +
        '<div class="ao-top">' +
        (id ? '<span class="ao-id">#' + id + '</span>' : '') +
        '<span class="ao-chip ao-' + (st === 'done' ? 'done' : st === 'work' ? 'work' : 'new') + '">' + STATUS_LBL[st] + '</span>' +
        (o.demo ? '<span class="ao-chip ao-demo">تجريبي</span>' : '') +
        '</div>' +
        '<div class="ao-svc">' + esc(serviceAr(o)) + (orderWhen(o) ? ' · ' + esc(orderWhen(o)) : '') + '</div>' +
        (function () {
          var mk = '';
          (o.fields || []).forEach(function (f) { if (!mk && String((f && f.label) || '').indexOf('اقرأ البرومبت') === 0) mk = String((f && f.value) || ''); });
          if (!mk) return '';
          return '<div class="ao-mark" style="font-size:12px;font-weight:900;color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:5px 8px;margin:4px 0">📌 ' + esc(mk) + '</div>';
        })() +
        (orderName(o) ? '<div class="ao-cust">👤 ' + esc(orderName(o)) + '</div>' : '<div class="ao-cust" style="color:#94a3b8">بدون اسم</div>') +
        (orderPhone(o) ? '<div class="ao-cust" dir="ltr" style="text-align:right"><a href="' + esc(waLink(orderPhone(o))) + '" target="_blank" rel="noopener" style="color:#0f766e;font-weight:800">📱 ' + esc(orderPhone(o)) + '</a></div>' : '') +
        '<div class="ao-acts">' +
        (o.file ? '<a class="ao-a" href="' + esc(o.file) + '" target="_blank" rel="noopener">📄 الملف النهائي</a>' : '') +
        ((o.prompt || o.promptKey) ? '<button class="ao-a" type="button" data-p="' + i + '">📋 البرومبت</button>' : '') +
        (st !== 'done' ? '<button class="ao-a" type="button" data-done="' + i + '">✅ تم</button>' : '') +
        '<button class="ao-a" type="button" data-del="' + i + '" style="color:#b91c1c;border-color:#fecaca">🗑 حذف</button>' +
        '</div></div>';
    });
    listBox.innerHTML = html;
    Array.prototype.forEach.call(listBox.querySelectorAll('[data-done]'), function (b) {
      b.addEventListener('click', function () {
        var idx = +b.getAttribute('data-done');
        var o = arr[idx];
        if (!o) return;
        var link = '';
        try { link = window.prompt('لينك الملف النهائي (سيبه فاضي لو مفيش):', o.file || '') || ''; } catch (eP) { link = ''; }
        b.disabled = true; b.textContent = '…';
        markDone(o, link);
      });
    });
    Array.prototype.forEach.call(listBox.querySelectorAll('[data-del]'), function (b) {
      b.addEventListener('click', function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        var idx = +b.getAttribute('data-del');
        var o = arr[idx];
        if (!o) return;
        b.disabled = true; b.textContent = '…';
        deleteOrder(o).then(function (r) {
          if (r && r.canceled) { b.disabled = false; b.textContent = '🗑 حذف'; }
          else if (!r || !r.ok) { b.disabled = false; b.textContent = '🗑 حذف'; try { window.alert('مش قادر أحذف: ' + String((r && r.message) || '')); } catch (e) {} }
        });
      });
    });
    Array.prototype.forEach.call(listBox.querySelectorAll('[data-p]'), function (b) {
      b.addEventListener('click', function () {
        var idx = +b.getAttribute('data-p');
        showPrompt(arr[idx]);
      });
    });
  }

  function showPrompt(o) {
    modalTitle.textContent = 'برومبت الطلب #' + (o.id || '');
    if (o.prompt) {
      modalBody.innerHTML = '<pre class="ao-pre">' + esc(o.prompt) + '</pre>' +
        '<div class="ao-acts"><button class="ao-a" type="button" id="ao-copy">📋 نسخ</button></div>';
      mask.classList.add('on');
      bindCopy();
      return;
    }
    modalBody.innerHTML = '<div class="ao-empty">بيحمّل البرومبت…</div>';
    mask.classList.add('on');
    fetch(PROMPTS_URL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var t = d && d[o.promptKey] ? (d[o.promptKey].text || '') : '';
        if (!t) { modalBody.innerHTML = '<div class="ao-empty">البرومبت مش موجود في prompts.json (' + esc(o.promptKey) + ').</div>'; return; }
        modalBody.innerHTML = '<pre class="ao-pre">' + esc(t) + '</pre>' +
          '<div class="ao-acts"><button class="ao-a" type="button" id="ao-copy">📋 نسخ</button></div>';
        bindCopy();
      })
      .catch(function () {
        modalBody.innerHTML = '<div class="ao-empty">مش قادر يجيب البرومبت دلوقتي.</div>';
      });
  }

  /* ===== تسجيل طلب خدمة جديد في orders.json على الدرايف ===== */
  /* الرقم ممنوع يدخل orders.json (الملف ليه نسخة على مستودع عام) — بيروح لملف تاني على الدرايف بس */
  function isPhoneLabel(l) { return /موبايل|محمول|تليفون|هاتف|واتس|phone|mobile/i.test(String(l || '')); }
  function addOrder(o) {
    if (!drvReady()) return Promise.resolve({ ok: false, message: 'الدرايف مش متصل' });
    o = o || {};
    var fields = (o.fields || []).map(function (f) {
      return { label: String(f.label == null ? '' : f.label), value: String(f.value == null ? '' : f.value) };
    });
    /* أول سطر في كل طلب في الموقع: «اقرأ البرومبت أولًا» (لو الفورم ما حطّهوش) */
    var hasMark = fields.some(function (f) { return f.label.indexOf('اقرأ البرومبت') === 0; });
    if (!hasMark) fields.unshift({ label: 'اقرأ البرومبت أولًا', value: String(o.serviceLabel || o.service || '') });
    var phones = [], pname = String(o.title || '').trim();
    var safeFields = fields.map(function (f) {
      if (isPhoneLabel(f.label) && /\d{6,}/.test(f.value.replace(/[\s-]/g, ''))) {
        phones.push({ label: f.label, value: f.value });
        return { label: f.label, value: '(الرقم محفوظ على الدرايف بس)' };
      }
      if (/اسم|العميل|الطالب/.test(f.label) && f.value) {
        if (!pname) pname = f.value;
        return { label: f.label, value: '(الاسم محفوظ على الدرايف بس)' };
      }
      return f;
    });
    var id = 'o' + Date.now().toString(36);
    var rec = {
      id: id,
      service: String(o.service || ''),
      serviceLabel: String(o.serviceLabel || o.service || ''),
      promptKey: String(o.promptKey || o.service || ''),
      status: 'جديد',
      at: new Date().toISOString(),
      totalText: String(o.totalText || ''),
      fields: safeFields
    };
    return drvGetOrders().then(function (g) {
      var cur = { orders: [] };
      if (g && g.ok) {
        try { var d = JSON.parse(b64Text(g.b64)); if (d && Array.isArray(d.orders)) cur = d; } catch (e) {}
      }
      cur.orders = cur.orders || [];
      cur.orders.unshift(rec);
      cur.updated = new Date().toISOString();
      return drvWriteOrders(cur).then(function (w) {
        if (!w || !w.ok) return { ok: false, message: (w && (w.error || w.message)) || 'فشل حفظ الطلب' };
        if (phones.length) {
          try {
            drvFindFile(PRIV_FILE).then(function (pg) {
              var map = {};
              if (pg && pg.ok && pg.b64) { try { map = JSON.parse(b64Text(pg.b64)) || {}; } catch (e) {} }
              map[id] = { at: rec.at, service: rec.service, name: pname, phones: phones };
              return drvPost('writeRows', { name: PRIV_FILE, json: JSON.stringify(map, null, 1) });
            });
          } catch (e) {}
        }
        try { orders = cur.orders; } catch (e) {}
        try { if (panel && panel.classList.contains('on')) load(true); } catch (e) {}
        return { ok: true, id: id };
      });
    }, function (e) { return { ok: false, message: String((e && e.message) || e) }; });
  }
  window.bkAddOrder = addOrder;

  function bindCopy() {
    var c = document.getElementById('ao-copy');
    if (!c) return;
    c.addEventListener('click', function () {
      var pre = modalBody.querySelector('.ao-pre');
      if (!pre) return;
      var txt = pre.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { c.textContent = '✓ اتنسخ'; });
      } else {
        var ta = document.createElement('textarea');
        ta.value = txt; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); c.textContent = '✓ اتنسخ'; } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    css();
    build();
    if (!ls(KEY_LS)) {
      btn.style.display = 'none';
      /* مدخل مخفي: ?admin=1 أو ضغط مطوّل على زرار الرئيسية */
      var q = (location.search + location.hash).toLowerCase();
      if (q.indexOf('admin=1') !== -1 || q.indexOf('#admin') !== -1) openKeyModal(true);
      var nav = document.querySelector('.pnav-btn');
      if (nav) {
        var t = null;
        var start = function () { t = setTimeout(function () { openKeyModal(true); }, 1200); };
        var stop = function () { if (t) { clearTimeout(t); t = null; } };
        ['touchstart', 'mousedown'].forEach(function (ev) { nav.addEventListener(ev, start, { passive: true }); });
        ['touchend', 'touchmove', 'mouseup', 'mouseleave'].forEach(function (ev) { nav.addEventListener(ev, stop, { passive: true }); });
      }
    } else {
      showButton();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
