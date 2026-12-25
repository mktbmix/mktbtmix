# -*- coding: utf-8 -*-
"""print.html: when the direct share fails, send a Drive link instead of asking for a manual attach.

Idempotent: skipped when waAfterShareFail is already wired.
"""
import sys

TARGET = 'print.html'

HELPER = """function waAfterShareFail(built, file, grp){
  var g = grp || built.grp;
  if (WA_UPLOAD){
    setStatus('info', 'جاري رفع الملف وتجهيز رابط التحميل…');
    return waUploadFile(file, g).then(function(link){
      setStatus(null);
      waOpenChat(built.caption + '\\nرابط تحميل الملف: ' + link);
      waNoteLink(g, file, link);
      return 'upload';
    }).catch(function(){
      setStatus(null);
      waSaveFile(file);
      waOpenChat(built.captionFallback);
      waNoteFallback(g, file, 'الرفع مش شغال دلوقتي، فالملف اتحمّل على جهازك — ابعته من 📎.', true);
      return 'fallback';
    });
  }
  setStatus(null);
  waSaveFile(file);
  waOpenChat(built.captionFallback);
  waNoteFallback(g, file, 'المتصفح مش عارف يبعت الملف نفسه، فالرسالة بس اللي بتوصل.', !!(navigator.share && navigator.canShare));
  return Promise.resolve('fallback');
}
function waShare(grp){"""

BLOCK_OLD = """    if (!canFiles){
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
      waSaveFile(file);
      waOpenChat(built.captionFallback);
      setStatus(null);
      waNoteFallback(grp, file,
        waNeedsChrome() ? 'إرسال الملف نفسه بيشتغل على كروم بس. المتصفح ده بيبعت الرسالة لوحدها من غير الملف.'
                        : 'المتصفح ده مش بيبعت الملف نفسه، فالرسالة بس اللي بتوصل.',
        !waNeedsChrome() && !!(navigator.share && navigator.canShare));
      return 'fallback';
    }"""

BLOCK_NEW = """    if (!canFiles){
      return waAfterShareFail(built, file, grp);
    }"""

CATCH_OLD = """      .catch(function(err){
        if (err && err.name === 'AbortError'){ setStatus(null); return 'cancelled'; }
        waSaveFile(file);
        waOpenChat(built.captionFallback);
        setStatus(null);
        waNoteFallback(grp, file, 'المتصفح مش عارف يبعت الملف نفسه، فالرسالة بس اللي بتوصل.', true);
        return 'fallback';
      });"""

CATCH_NEW = """      .catch(function(err){
        if (err && err.name === 'AbortError'){ setStatus(null); return 'cancelled'; }
        return waAfterShareFail(built, file, grp);
      });"""


def main():
    src = open(TARGET, encoding='utf-8').read()
    before = len(src.encode('utf-8'))
    if 'function waAfterShareFail' in src:
        print('already wired')
        return 0
    assert 'function waShare(grp){' in src, 'waShare anchor missing'
    src = src.replace('function waShare(grp){', HELPER, 1)
    assert BLOCK_OLD in src, 'canFiles block missing'
    src = src.replace(BLOCK_OLD, BLOCK_NEW, 1)
    assert CATCH_OLD in src, 'share catch block missing'
    src = src.replace(CATCH_OLD, CATCH_NEW, 1)
    assert src.count('function waShare(grp){') == 1
    assert sum(1 for l in src.split('\n') if l.startswith('<html')) == 1, 'print.html must hold one document'
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes, was %d): share failure now falls back to the Drive link' % (TARGET, len(src.encode('utf-8')), before))
    return 0


sys.exit(main())
