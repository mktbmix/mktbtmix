#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Print button like the reference page: one button, one file at a time, closing
the dialog starts the next, counter inside the page at the bottom.
Every file is rendered to sheets and printed through a hidden frame (a raw PDF frame
cannot be printed on mobile), one file at a time. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

NEW_HTML = '<div class="pseq" id="pseq">\n  <div class="pseq-row"><button type="button" class="btn primary" id="pseqPrint">🖨️ بدء الطباعة دفعة واحدة</button></div>\n</div>'

NEW_JS = '/*printfix-v6*/\nvar pseq = { busy:false, total:0, printed:0 };\n\n/* كل ملف لوحده، بترتيب الملفات، وكل واحد بإعداداته */\nfunction pseqFiles(){\n  var plan = state.plan || buildPlan();\n  return (plan.groups || []).filter(function(g){ return !g.error && g.sides && g.sides.length; });\n}\n\n/* العدّاد في آخر الصفحة: كم ملف طبع وكم فاضل */\nfunction pseqCounterEl(){\n  var el = document.getElementById(\'pseqCount\');\n  if (!el){\n    el = document.createElement(\'div\');\n    el.id = \'pseqCount\';\n    el.className = \'pseq-count\';\n    el.style.cssText = \'padding:12px 12px 28px;font-size:13px;font-weight:700;color:#065f46;text-align:center;\';\n    var host = document.querySelector(\'.card\') || document.querySelector(\'.ovwrap\') || document.body;\n    host.appendChild(el);\n  }\n  return el;\n}\n\nfunction pseqCountUpdate(){\n  var el = pseqCounterEl();\n  if (!pseq.total){ el.textContent = \'\'; el.hidden = true; return; }\n  var left = Math.max(0, pseq.total - pseq.printed);\n  el.hidden = false;\n  el.textContent = \'طبع \' + pseq.printed + \' من \' + pseq.total + \' ملف — فاضل \' + left;\n}\n\n/* مقاس الورقة لنافذة الطباعة */\nfunction pseqPageCss(cfg){\n  var paper = cfg.paper || \'A4\';\n  var size = (paper === \'F13\') ? \'216mm 330mm\' : (paper === \'A5\' ? \'A5\' : (paper === \'Letter\' ? \'letter\' : \'A4\'));\n  var orient = (cfg.orient === \'portrait\') ? \'portrait\' : \'landscape\';\n  if (cfg.sizing === \'booklet\') orient = \'landscape\';\n  return \'@page { size: \' + size + \' \' + orient + \'; margin: 0; }\';\n}\n\n/* ملف واحد: iframe مخفي، نكتب فيه ورقة لكل وجه، focus + print،\n   وأول ما نافذة الطباعة تتقفل نكمّل اللي بعده */\nfunction pseqPrintOne(g){\n  return new Promise(function(resolve){\n    var name = printFileBase(g.name, g.cfg) + \'.pdf\';\n\n    /* الحالة العادية (بطول الصفحة كامله): الملف الأصلي يروح للطابعة على طول،\n       من غير تجهيز ولا انتظار. التجهيز بيفضل للكتيب والمتعدد بس. */\n    var rec = fileById(g.id);\n    var plain = false; /* طباعة إطار PDF على طول مش شغالة على الموبايل، فالملف العادي بيترسم ويتطبع زي الكتيب */\n    if (plain){\n      var url = URL.createObjectURL(rec.file);\n      var frame = document.createElement(\'iframe\');\n      frame.style.cssText = \'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;\';\n      document.body.appendChild(frame);\n      var done = false, guard = null;\n      function finishDirect(){\n        if (done) return;\n        done = true;\n        window.removeEventListener(\'focus\', onFocusDirect);\n        if (guard) clearTimeout(guard);\n        setTimeout(function(){\n          try { document.body.removeChild(frame); } catch(e){}\n          try { URL.revokeObjectURL(url); } catch(e){}\n          resolve();\n        }, 500);\n      }\n      function onFocusDirect(){ setTimeout(finishDirect, 800); }\n      frame.onload = function(){\n        setTimeout(function(){\n          try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch(e){}\n          window.addEventListener(\'focus\', onFocusDirect);\n          guard = setTimeout(finishDirect, 4000);\n        }, 400);\n      };\n      frame.src = url;\n      return;\n    }\n    var iframe = document.createElement(\'iframe\');\n    iframe.style.cssText = \'position:fixed;right:0;bottom:0;width:0;height:0;border:0;\';\n    document.body.appendChild(iframe);\n\n    var doc = iframe.contentWindow.document;\n    doc.open();\n    doc.write(\'<html><head><meta charset="utf-8"><title>\' + esc(name.replace(/\\.pdf$/i, \'\')) + \'</title><style>\');\n    doc.write(pseqPageCss(g.cfg));\n    doc.write(\'html,body{margin:0;padding:0;background:#fff;}\');\n    doc.write(\'.sheet{page-break-after:always;display:block;width:100vw;height:100vh;}\');\n    doc.write(\'.sheet img{width:100%;height:100%;object-fit:contain;display:block;}\');\n    doc.write(\'.sheet:last-child{page-break-after:auto;}\');\n    doc.write(\'</style></head><body>\');\n    doc.close();\n\n    var total = g.sides.length, done = 0;\n    var chain = Promise.resolve();\n    g.sides.forEach(function(side){\n      chain = chain.then(function(){\n        var canvas = document.createElement(\'canvas\');\n        var o = { dpi:Math.min(g.cfg.dpi || 300, 200), sizing:g.cfg.sizing, dir:g.dir, staple:g.cfg.staple,\n                  paper:g.cfg.paper, orient:g.cfg.orient, blankMark:false, logo:g.cfg.logo, colour:g.cfg.colour };\n        return drawSide(canvas, side, o).then(function(){\n          var url = canvas.toDataURL(\'image/jpeg\', 0.92);\n          canvas.width = 0; canvas.height = 0;\n          var div = doc.createElement(\'div\');\n          div.className = \'sheet\';\n          var img = doc.createElement(\'img\');\n          img.src = url;\n          div.appendChild(img);\n          doc.body.appendChild(div);\n          done++;\n          setProgress(done / total);\n        });\n      });\n    });\n\n    chain.then(function(){\n      setProgress(null);\n      setTimeout(function(){\n        try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch(e){}\n        var finished = false;\n        function finish(){\n          if (finished) return;\n          finished = true;\n          window.removeEventListener(\'focus\', onFocus);\n          clearTimeout(guard);\n          setTimeout(function(){ try { document.body.removeChild(iframe); } catch(e){} resolve(); }, 500);\n        }\n        function onFocus(){ setTimeout(finish, 800); }\n        window.addEventListener(\'focus\', onFocus);\n        var guard = setTimeout(finish, 4000);\n      }, 1500);\n    }).catch(function(){\n      setProgress(null);\n      try { document.body.removeChild(iframe); } catch(e){}\n      resolve();\n    });\n  });\n}\n\n/* الزرار: يبدأ الطباعة لكل الملفات بالترتيب، وكل واحد لوحده */\nfunction pseqPrint(){\n  if (pseq.busy) return;\n  var grps = pseqFiles();\n  if (!grps.length){ setStatus(\'err\', \'لسه مفيش ملفات جاهزة للطباعة. ارفع ملف PDF الأول.\'); return; }\n  pseq.busy = true;\n  pseq.total = grps.length;\n  pseq.printed = 0;\n  var btn = $(\'#pseqPrint\');\n  if (btn) btn.disabled = true;\n  pseqCountUpdate();\n  var i = 0;\n  function step(){\n    if (i >= grps.length){\n      pseq.busy = false;\n      if (btn) btn.disabled = false;\n      setStatus(\'ok\', \'تم الانتهاء من طباعة جميع الملفات بنجاح!\');\n      pseqCountUpdate();\n      setTimeout(function(){ pseq.total = 0; pseq.printed = 0; pseqCountUpdate(); }, 4000);\n      return;\n    }\n    var g = grps[i];\n    setStatus(\'info\', \'جاري تجهيز وطباعة (\' + (i + 1) + \' من \' + grps.length + \'): \' + g.name);\n    pseqPrintOne(g).then(function(){\n      pseq.printed = i + 1; i++; pseqCountUpdate(); step();\n    }, function(){\n      pseq.printed = i + 1; i++; pseqCountUpdate(); step();\n    });\n  }\n  step();\n}\n'


NEW_WIRING = """/* زر الطباعة في القسم الخامس */
$('#btnOpen').onclick = function(){ pseqPrint(); };
if ($('#pseqPrint')) $('#pseqPrint').onclick = function(){ pseqPrint(); };

/* أي تغيير في الملفات أو الإعدادات يصفّر العدّاد */
var _pseqRefresh = refresh;
refresh = function(){
  _pseqRefresh.apply(null, arguments);
  if (!pseq.busy){ pseq.total = 0; pseq.printed = 0; pseqCountUpdate(); }
};"""

OLD_WIRING_RE = re.compile(
    r"\$\('#btnOpen'\)\.onclick = function\(\)\{ pseqOpen\(\); \};.*?if \(pseq\.on\)\{ pseq\.got = \{\}; pseqRender\(\); \}\n\};",
    re.S)


def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()

    # نحتفظ بالملف الأصلي مع كل سجل، عشان الطباعة المباشرة
    if 'file:file };' not in src:
        src = src.replace('cfg:newCfg() };', 'cfg:newCfg(), file:file };', 1)

    src = re.sub(r"<!--printseq-start-->.*?<!--printseq-end-->",
                 '<!--printseq-start-->\n' + NEW_HTML + '\n<!--printseq-end-->', src, count=1, flags=re.S)

    if '/*printfix-v6*/' not in src:
        j0 = src.find('var pseq = {')
        j1 = src.find('/* \u062c\u0633\u0631 \u0644\u0644\u0633\u0644\u0629:')
        if j0 < 0 or j1 < 0 or j1 < j0:
            sys.exit('pseq block not found')
        src = src[:j0] + NEW_JS + '\n' + src[j1:]

        if OLD_WIRING_RE.search(src):
            src = OLD_WIRING_RE.sub(NEW_WIRING, src, count=1)

    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html: reference-style print button')


if __name__ == '__main__':
    main()
