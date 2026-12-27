/**
 * مكتبة مكس — استقبال ملف PDF من صفحة الطباعة وحفظه في فولدر temp على درايف المكتبة،
 * ويرجّع رابط تحميل يتحط في رسالة الواتساب. وتفريغ الفولدر كل جمعة الصبح.
 *
 * التشغيل (مرة واحدة من حساب جوجل المكتبة):
 *   1. افتح script.google.com → New project → الصق الملف ده في Code.gs.
 *   2. شغّل setup() مرة واحدة واقبل الصلاحيات (Drive + Triggers).
 *      setup() بيعمل فولدر temp لو مش موجود، وبيعمل SECRET،
 *      وبيعمل مؤقت أسبوعي كل جمعة ٧ الصبح يفضّي الفولدر.
 *   3. Deploy → New deployment → Web app:
 *      Execute as: Me — Who has access: Anyone.
 *   4. خد رابط /exec وحطه في print.html مكان WA_UPLOAD.
 *
 * اللي بيعمله بالظبط:
 *   - الملفات بتتحفظ في فولدر temp، والرابط بيتعمل «أي حد معاه الرابط يشوفه» عشان العميل يفتحه.
 *   - التفريغ: كل جمعة الصبح، أي حاجة أقدم من الخميس بتروح التراش (مش حذف نهائي).
 *     ملفات الخميس بتفضل زي ما هي.
 *   - سقف 40 ميجا للملف، و40 طلب في اليوم.
 *   - السيكرت موجود في كود الصفحة، فبيمنع العبث العابر مش الشخص المصمم.
 *
 * إضافة (٢٧/١٢/٢٠٢٦): أمر op=order لصفحة خدمات الطلاب — بيحفظ الطلب JSON في temp
 * (ملف خاص مش متشير) وبيبعت إيميل بالطلب + البرومبت على إيميل المكتبة نفسه.
 * بعد أي تعديل هنا لازم: Deploy → Manage deployments → Edit → New version،
 * وبعدها حط رابط /exec الجديد في print.html (WA_UPLOAD) و services-students.html (ORDER_UPLOAD).
 */

var MAX_BYTES = 40 * 1024 * 1024;
var MAX_PER_DAY = 40;            /* ملفات الطباعة المرفوعة في اليوم */
var MAX_ORDERS_PER_DAY = 200;    /* سجلات الطلبات — عدّاد منفصل عشان الطلبات ما تتوقفش بسبب ملفات الطباعة */
var TEMP_FOLDER_NAME = 'temp';
var DEFAULT_SECRET = 'b599b962c0155b053070a0e5f6e7f186d0074b41'; /* نفس القيمة اللي في print.html و services-students.html */
var TZ = 'Africa/Cairo';

function props_() { return PropertiesService.getScriptProperties(); }

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

/* التاريخ الميلادي لليوم/الشهر/السنة وسنة الأسبوع بدون أي حسابات توقيت */
function ymd_(y, m, d) {
  var t = new Date(Date.UTC(y, m - 1, d));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: t.getUTCDay() };
}

function cairoToday_() {
  var now = new Date();
  return {
    y: Number(Utilities.formatDate(now, TZ, 'yyyy')),
    m: Number(Utilities.formatDate(now, TZ, 'MM')),
    d: Number(Utilities.formatDate(now, TZ, 'dd'))
  };
}

function tempFolder_() {
  var p = props_();
  var id = p.getProperty('TEMP_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var it = DriveApp.getFoldersByName(TEMP_FOLDER_NAME);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(TEMP_FOLDER_NAME);
  p.setProperty('TEMP_FOLDER_ID', f.getId());
  return f;
}

function setup() {
  var f = tempFolder_();
  /* السيكرت مطابق للصفحات دايمًا */
  props_().setProperty('SECRET', DEFAULT_SECRET);
  /* نشيل أي ترايجر تنضيف قديم ونحط واحد كل ١٠ أيام */
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'cleanup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('cleanup').timeBased().everyDays(10).atHour(7).create();
  /* نداء بسيط لـUrlFetchApp عشان جوجل تطلب صلاحية script.external_request
     (الحذف النهائي محتاجها) — شغّل setup مرة واحدة ووافق على الصلاحية. */
  var probe = 'skipped';
  try {
    var r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/about?fields=user', {
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
    });
    probe = 'http ' + r.getResponseCode();
  } catch (e) { probe = 'need-scope: ' + String(e).slice(0, 120); }
  return 'temp folder ready: ' + f.getId() + ' | cleanup every 10 days | probe: ' + probe;
}

function dayKey_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

function allowed_(kind) {
  var p = props_();
  var isOrder = (kind === 'order');
  var key = (isOrder ? 'ORD_' : 'COUNT_') + dayKey_();
  var cap = isOrder ? MAX_ORDERS_PER_DAY : MAX_PER_DAY;
  var n = Number(p.getProperty(key) || 0);
  if (n >= cap) return false;
  p.setProperty(key, String(n + 1));
  return true;
}

/* أرقام العدّادات النهاردة (من غير ما تزوّد) — للتشخيص */
function counters_() {
  var p = props_(), d = dayKey_();
  return {
    prints: Number(p.getProperty('COUNT_' + d) || 0),
    printsMax: MAX_PER_DAY,
    orders: Number(p.getProperty('ORD_' + d) || 0),
    ordersMax: MAX_ORDERS_PER_DAY
  };
}

/* قايمة معرّفات الملفات اللي في سلة المهملات.
   بنجمع من أكتر من مصدر (خدمة Drive المتقدمة + DriveApp) وبنشيل المكرر،
   لأن كل مصدر ممكن يشوف عدد مختلف شوية. REST آخر حل. */
function trashIds_(max) {
  var lim = max || 200, seen = {}, ids = [], vias = [], dErr = '';
  function add(id) {
    id = String(id || '');
    if (!id || seen[id] || ids.length >= lim) return;
    seen[id] = 1; ids.push(id);
  }
  try {
    if (typeof Drive !== 'undefined' && Drive.Files && Drive.Files.list) {
      var tok = null;
      do {
        var opt = { q: 'trashed = true', maxResults: 200 };
        if (tok) opt.pageToken = tok;
        var r = Drive.Files.list(opt) || {};
        var items = r.items || r.files || [];
        for (var i = 0; i < items.length; i++) add(items[i].id);
        tok = r.nextPageToken;
      } while (tok && ids.length < lim);
      if (ids.length) vias.push('drive-service');
    }
  } catch (e1) { dErr = String(e1).slice(0, 200); }
  try {
    var it = DriveApp.getTrashedFiles();
    while (it.hasNext() && ids.length < lim) add(it.next().getId());
    vias.push('driveapp');
  } catch (e2) {}
  if (ids.length) return { ids: ids, via: vias.join('+'), err: '' };
  var t = null;
  do {
    var url = 'https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent('trashed = true')
      + '&pageSize=200&fields=' + encodeURIComponent('files(id),nextPageToken')
      + (t ? ('&pageToken=' + encodeURIComponent(t)) : '');
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    var code = res.getResponseCode();
    if (code !== 200) return { ids: ids, via: 'rest', err: dErr || ('HTTP ' + code + ' ' + String(res.getContentText() || '').slice(0, 160)) };
    var j = {};
    try { j = JSON.parse(res.getContentText() || '{}'); } catch (e3) { j = {}; }
    var fl = j.files || [];
    for (var k = 0; k < fl.length; k++) add(fl[k].id);
    t = j.nextPageToken;
  } while (t && ids.length < lim);
  return { ids: ids, via: 'rest', err: dErr };
}

/* حذف نهائي (مش سلة مهملات) — المساحة على الدرايف ١٥ جيجا والسلة بتحسب عليها.
   بنجرّب خدمة Drive المتقدمة الأول (لو مفعّلة)، وبعدها النداء المباشر REST. */
function hardDelete_(id) {
  var dErr = '';
  try {
    if (typeof Drive !== 'undefined' && Drive.Files && Drive.Files.remove) {
      Drive.Files.remove(id);
      return { ok: true, via: 'drive-service' };
    }
  } catch (e1) { dErr = String(e1).slice(0, 200); }
  try {
    var res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id), {
      method: 'delete',
      muteHttpExceptions: true,
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
    });
    var c = res.getResponseCode();
    if (c === 204 || c === 200) return { ok: true, via: 'rest' };
    return { ok: false, via: 'rest', code: c, body: String(res.getContentText() || '').slice(0, 220), driveErr: dErr };
  } catch (e) {
    return { ok: false, via: 'rest', code: 0, body: String(e).slice(0, 220), driveErr: dErr };
  }
}

/* طلب خدمة من صفحة خدمات الطلاب: يتخزن JSON في temp (خاص) + إيميل للمكتبة */
function saveOrder_(body, out) {
  if (!body.data) return out({ ok: false, error: 'no-data' });
  if (!allowed_('order')) return out({ ok: false, error: 'orders-limit' });
  var json = Utilities.newBlob(Utilities.base64Decode(String(body.data))).getDataAsString('UTF-8');
  var o;
  try { o = JSON.parse(json); } catch (err) { return out({ ok: false, error: 'bad-json' }); }
  var name = String(body.name || 'طلب.json').replace(/[\\\/:*?"<>|]/g, '-').slice(0, 90);
  var file = tempFolder_().createFile(Utilities.newBlob(json, 'application/json', name));
  try { file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (err) {}
  var url = 'https://drive.google.com/file/d/' + file.getId() + '/view';
  var mail = 'sent';
  try {
    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      subject: 'طلب خدمة جديد — ' + (o.serviceLabel || o.service || ''),
      body: orderText_(o),
      name: 'مكتبة مكس — الطلبات'
    });
  } catch (err) { mail = 'failed: ' + err; }
  return out({ ok: true, id: file.getId(), url: url, mail: mail });
}

function orderText_(o) {
  var L = [];
  L.push('طلب خدمة — مكتبة مكس');
  L.push('الخدمة: ' + (o.serviceLabel || o.service || ''));
  if (o.pages) L.push('عدد الصفحات: ' + o.pages);
  if (o.format) L.push('النوع: ' + o.format);
  if (o.totalText) L.push('الحساب التقديري: ' + o.totalText);
  if (o.at) L.push('الوقت: ' + o.at);
  L.push('');
  (o.fields || []).forEach(function (f, i) { L.push((i + 1) + ') ' + f.label + ': ' + f.value); });
  if (o.promptText) {
    L.push('');
    L.push('— البرومبت: ' + (o.promptTitle || o.promptKey || '') + ' —');
    L.push(o.promptText);
  }
  if (o.note) { L.push(''); L.push('ملاحظة: ' + o.note); }
  return L.join('\n');
}

/* قراءة الطلبات لجدول الأدمن في صفحة خدمات الطلاب (JSONP عشان يشتغل من غير CORS) */
function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  var cb = String(p.callback || '');
  function out(obj) {
    var js = JSON.stringify(obj);
    if (cb) return ContentService.createTextOutput(cb + '(' + js + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
    return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JSON);
  }
  try {
    if (!p.secret || p.secret !== props_().getProperty('SECRET')) return out({ ok: false, error: 'secret' });
    var op = String(p.op || '');
    if (op === 'info') {
      var trs = ScriptApp.getProjectTriggers().map(function (t) {
        return { fn: t.getHandlerFunction(), type: String(t.getEventType()), uid: t.getUniqueId().slice(0, 8) };
      });
      var itn = tempFolder_().getFiles(), cnt = 0;
      while (itn.hasNext()) { itn.next(); cnt++; }
      return out({ ok: true, triggers: trs, tempCount: cnt, folder: tempFolder_().getId(), counters: counters_(), build: 'v8-trash-merge' });
    }
    if (op === 'clearTemp') {
      var itc = tempFolder_().getFiles();
      var n = 0, bad = 0, names = [], errs = [];
      while (itc.hasNext()) {
        var fc = itc.next();
        names.push(fc.getName());
        var r = hardDelete_(fc.getId());
        if (r.ok) n++;
        else {
          bad++;
          if (errs.length < 3) errs.push({ name: fc.getName(), code: r.code, body: r.body, driveErr: r.driveErr || '' });
          try { fc.setTrashed(true); } catch (e2) {}   /* احتياطي: الفولدر يتفضى على الأقل */
        }
      }
      return out({ ok: true, deleted: n, failed: bad, names: names, errors: errs });
    }
    if (op === 'trashInfo') {
      var ti = trashIds_(500);
      return out({ ok: true, count: ti.ids.length, via: ti.via, err: ti.err || '', build: 'v8-trash-merge' });
    }
    if (op === 'emptyTrash') {
      var ei = trashIds_(200);
      if (ei.err && !ei.ids.length) return out({ ok: false, error: 'list', detail: ei.err });
      var dN = 0, dBad = 0, dErrs = [];
      for (var ii = 0; ii < ei.ids.length; ii++) {
        var rr = hardDelete_(ei.ids[ii]);
        if (rr.ok) dN++;
        else {
          dBad++;
          if (dErrs.length < 3) dErrs.push({ id: ei.ids[ii], code: rr.code, body: rr.body, driveErr: rr.driveErr || '' });
        }
      }
      var after = trashIds_(500);
      return out({ ok: true, deleted: dN, failed: dBad, remaining: after.count, errors: dErrs, build: 'v8-trash-merge' });
    }
    if (op !== 'listOrders') return out({ ok: false, error: 'op' });
    var it = tempFolder_().getFiles();
    var orders = [], files = [];
    while (it.hasNext()) {
      var f = it.next();
      var nm = f.getName() || '';
      var item = { id: f.getId(), name: nm, created: f.getDateCreated().toISOString(), url: 'https://drive.google.com/file/d/' + f.getId() + '/view' };
      if (/\.json$/i.test(nm)) {
        var rec = null;
        try { rec = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (err) { rec = null; }
        item.record = rec;
        orders.push(item);
      } else {
        files.push(item);
      }
    }
    orders.sort(function (a, b) { return a.created < b.created ? 1 : -1; });
    return out({ ok: true, orders: orders, files: files, build: 'v8-trash-merge' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var out = function (obj) {
    return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var body = (e && e.parameter) ? e.parameter : {};
    if (!body.secret || body.secret !== props_().getProperty('SECRET')) return out({ ok: false, error: 'secret' });
    if (String(body.op || 'uploadPrint') === 'order') return saveOrder_(body, out);
    if (!body.data) return out({ ok: false, error: 'no-data' });
    if (!allowed_('print')) return out({ ok: false, error: 'daily-limit' });
    var bytes = Utilities.base64Decode(String(body.data));
    if (bytes.length > MAX_BYTES) return out({ ok: false, error: 'too-big' });
    var name = String(body.name || 'طلب-طباعة.pdf').replace(/[\\\/:*?"<>|]/g, '-').slice(0, 90);
    var mime = String(body.mime || 'application/pdf');
    var file = tempFolder_().createFile(Utilities.newBlob(bytes, mime, name));
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) {}
    return out({ ok: true, id: file.getId(), name: file.getName(), url: 'https://drive.google.com/file/d/' + file.getId() + '/view' });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}

/* تنضيف أوتوماتيك كل ١٠ أيام: حذف نهائي لأي ملف في temp أقدم من ٢٤ ساعة */
function cleanup() {
  var it = tempFolder_().getFiles();
  var cut = new Date().getTime() - 24 * 60 * 60 * 1000;
  var n = 0, bad = 0, kept = 0;
  while (it.hasNext()) {
    var f = it.next();
    if (f.getDateCreated().getTime() >= cut) { kept++; continue; }
    var r2 = hardDelete_(f.getId());
    if (r2.ok) n++; else { bad++; try { f.setTrashed(true); } catch (e3) {} }
  }
  return { deleted: n, failed: bad, kept: kept };
}

/* اختبار سريع من محرر السكربت */
function testUpload() {
  return doPost({ parameter: {
    secret: props_().getProperty('SECRET'),
    name: 'تجربة.pdf',
    mime: 'application/pdf',
    data: Utilities.base64Encode('test')
  } });
}
