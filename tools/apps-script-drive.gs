/**
 * مكتبة مكس — استقبال ملف ZIP من صفحة الطباعة وحفظه في درايف خاص.
 *
 * Deploy (shop account, once):
 *   1. script.google.com → New project → paste this file as Code.gs.
 *   2. Project Settings → Script properties: add SECRET (a long random string),
 *      optionally FOLDER_NAME (default «طلبات الطباعة»).
 *   3. Run setup() once and accept the permissions prompt. It creates the
 *      private folder and an hourly trigger that runs cleanup().
 *   4. Deploy → New deployment → Web app: execute as «me», access «Anyone».
 *      Put the /exec URL into print.html as waZipUpload.
 *
 * What this gives, plainly:
 *   - Files land in a folder only the shop account can open. A forwarded link
 *     does not grant access; the reader must be signed in to the shop account.
 *   - The shared secret sits in the page source. It stops casual abuse, not a
 *     determined person: anyone who reads the page can post files until the
 *     secret is rotated. The size and daily caps below bound the damage.
 *   - cleanup() trashes files older than two days. It runs hourly, so a file
 *     lives two days plus up to an hour, and the trash keeps it until emptied.
 *     Nothing here deletes permanently.
 */

var MAX_BYTES = 40 * 1024 * 1024;
var MAX_PER_DAY = 40;
var KEEP_DAYS = 2;

function props_() { return PropertiesService.getScriptProperties(); }

function folder_() {
  var p = props_();
  var id = p.getProperty('FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var name = p.getProperty('FOLDER_NAME') || 'طلبات الطباعة';
  var it = DriveApp.getFoldersByName(name);
  var f = it.hasNext() ? it.next() : DriveApp.createFolder(name);
  f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  p.setProperty('FOLDER_ID', f.getId());
  return f;
}

function setup() {
  var f = folder_();
  var have = ScriptApp.getProjectTriggers().some(function(t) {
    return t.getHandlerFunction() === 'cleanup';
  });
  if (!have) ScriptApp.newTrigger('cleanup').timeBased().everyHours(1).create();
  if (!props_().getProperty('SECRET')) {
    props_().setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());
  }
  return 'folder ' + f.getName() + ' ready';
}

function dayKey_() { return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'); }

function allowed_() {
  var p = props_();
  var key = 'COUNT_' + dayKey_();
  var n = Number(p.getProperty(key) || 0);
  if (n >= MAX_PER_DAY) return false;
  p.setProperty(key, String(n + 1));
  return true;
}

function doPost(e) {
  var out = function (obj) {
    return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  };
  try {
    var body = (e && e.parameter) ? e.parameter : {};
    if (!body.secret || body.secret !== props_().getProperty('SECRET')) return out({ ok:false, error:'secret' });
    if (!allowed_()) return out({ ok:false, error:'daily-limit' });
    var name = String(body.name || 'ملفات.zip').replace(/[\\\/:*?"<>|]/g, '-').slice(0, 90);
    if (!body.data) return out({ ok:false, error:'no-data' });
    var bytes = Utilities.base64Decode(String(body.data));
    if (bytes.length > MAX_BYTES) return out({ ok:false, error:'too-big' });
    var file = folder_().createFile(Utilities.newBlob(bytes, 'application/zip', name));
    return out({ ok:true, id:file.getId(), url:file.getUrl() });
  } catch (err) {
    return out({ ok:false, error:String(err) });
  }
}

/* كل ساعة: يرمي الطلبات الأقدم من يومين في سلة المهملات */
function cleanup() {
  var limit = new Date().getTime() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  var it = folder_().getFiles();
  var moved = 0;
  while (it.hasNext()) {
    var f = it.next();
    if (f.getDateCreated().getTime() < limit) { f.setTrashed(true); moved++; }
  }
  return moved;
}
