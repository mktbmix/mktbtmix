# -*- coding: utf-8 -*-
"""print.html: try the real file share on every browser, and (once a Drive
upload endpoint is set) send a download link instead of asking for a manual attach.

Idempotent: every replacement is skipped when its result is already present.
"""
import sys

TARGET = 'print.html'

UPLOAD_BLOCK = """var WA_UPLOAD = ''; /* رابط Apps Script /exec بعد النشر */
var WA_UPLOAD_SECRET = 'mktb-print-2026';
function waUploadFile(file, grp){
  if (!WA_UPLOAD) return Promise.reject(new Error('no-endpoint'));
  return new Promise(function(resolve, reject){
    var fr = new FileReader();
    fr.onerror = function(){ reject(new Error('read')); };
    fr.onload = function(){
      var b64 = String(fr.result || '').split(',')[1] || '';
      fetch(WA_UPLOAD, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body: JSON.stringify({secret:WA_UPLOAD_SECRET, name:file.name, mime:'application/pdf', data:b64, caption:waCaption(grp)})})
        .then(function(r){ return r.json(); })
        .then(function(j){ if (j && j.ok && j.url) resolve(j.url); else reject(new Error((j && j.error) || 'upload-failed')); })
        .catch(reject);
    };
    fr.readAsDataURL(file);
  });
}
function waNoteLink(grp, file, link){
  var html = '<b>الملف اترفع، ورابط التحميل اتبعت في رسالة واتساب.</b>'
    + '<div class="wnfile">' + esc(file.name) + '</div>'
    + '<div>لو الرابط مش ظاهر في الرسالة: <a href="' + esc(link) + '" target="_blank">تحميل الملف</a></div>'
    + '<div>الرابط شغال يومين، وبعدها الملف بيتشال تلقائي.</div>'
    + '<div class="wnrow"><button type="button" class="btn dark sm" data-wn="save">تحميل عندي كمان</button></div>';
  waNoteShow(html, false);
  waNoteWire(grp);
}
"""

UPLOAD_HOOK_OLD = """    if (!canFiles){
      waSaveFile(file);"""

UPLOAD_HOOK_NEW = """    if (!canFiles){
      if (WA_UPLOAD){
        setStatus('info', 'جاري رفع الملف وتجهيز رابط التحميل…');
        return waUploadFile(file, grp).then(function(link){
          setStatus(null);
          waOpenChat(built.caption + '\\nرابط تحميل الملف: ' + link);
          waNoteLink(grp, file, link);
          return 'upload';
        }).catch(function(){
          setStatus(null);
          waSaveFile(file);
          waOpenChat(built.captionFallback);
          waNoteFallback(grp, file, 'الرفع مش شغال دلوقتي، فالملف اتحمّل على جهازك — ابعته من 📎.', !!(navigator.share && navigator.canShare));
          return 'fallback';
        });
      }
      waSaveFile(file);"""


def main():
    src = open(TARGET, encoding='utf-8').read()
    before = len(src.encode('utf-8'))
    notes = []

    # 1) stop pre-blocking browsers: let any browser that says it can share files try
    old1 = "    if (waNeedsChrome() || !canFiles){"
    if old1 in src:
        src = src.replace(old1, "    if (!canFiles){", 1)
        notes.append('share-attempt opened to every browser')
    elif "    if (!canFiles){" in src:
        notes.append('share-attempt already open')

    # 2) upload helper, added once
    if 'function waUploadFile' not in src:
        anchor = "function waNeedsChrome(){ return /SamsungBrowser|UCBrowser|Opera Mini|YaBrowser|MiuiBrowser/i.test(waUA()); }\n"
        assert anchor in src, 'waNeedsChrome anchor missing'
        src = src.replace(anchor, anchor + UPLOAD_BLOCK, 1)
        notes.append('upload helper added')

    # 3) upload path in the fallback branch, added once
    if 'waUploadFile(file, grp)' not in src.split('function waShare')[1].split('function waPanelShow')[0]:
        assert UPLOAD_HOOK_OLD in src, 'fallback anchor missing'
        src = src.replace(UPLOAD_HOOK_OLD, UPLOAD_HOOK_NEW, 1)
        notes.append('upload hook wired into waShare')
    else:
        notes.append('upload hook already wired')

    assert sum(1 for l in src.split('\n') if l.startswith('<html')) == 1, 'print.html must hold one document'
    assert src.count('</html>') == 1, 'unexpected </html> count'
    assert 'function waShare' in src and 'function setProgress' in src

    if src == open(TARGET, encoding='utf-8').read():
        print('nothing to change')
        return 0
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes, was %d): %s' % (TARGET, len(src.encode('utf-8')), before, '; '.join(notes)))
    return 0


sys.exit(main())
