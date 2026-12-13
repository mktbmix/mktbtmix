# -*- coding: utf-8 -*-
"""Word + PowerPoint upload for print.html (item 2).

Idempotent: exits without writing when the office block is already there.
Staged on print-test.html first; OVFIX_TARGET=print.html promotes it.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'

OFFICE_JS = '/* ---------- Word / PowerPoint: تحويل لـ PDF ---------- */\n/* المكتبات بتتحمل وقت الحاجة بس، عشان الصفحة تفضل خفيفة لحد ما يرفع ملف Office */\nvar OFFLIB = {};\nfunction loadLib(url, key){\n  if (OFFLIB[key]) return OFFLIB[key];\n  OFFLIB[key] = new Promise(function(res, rej){\n    var s = document.createElement(\'script\');\n    s.src = url;\n    s.onload = function(){ res(); };\n    s.onerror = function(){ OFFLIB[key] = null; rej(new Error(\'مكتبة التحويل مش راضية تحمل — اتأكد من الاتصال بالإنترنت\')); };\n    document.head.appendChild(s);\n  });\n  return OFFLIB[key];\n}\nfunction ensureOfficeLibs(need){\n  var jobs = [];\n  if (need.indexOf(\'zip\') >= 0 && !window.JSZip) jobs.push(loadLib(\'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js\',\'zip\'));\n  if (need.indexOf(\'docx\') >= 0 && !window.mammoth) jobs.push(loadLib(\'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js\',\'docx\'));\n  if (need.indexOf(\'h2c\') >= 0 && !window.html2canvas) jobs.push(loadLib(\'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js\',\'h2c\'));\n  return Promise.all(jobs);\n}\n\n/* صفحات الـ docx: HTML من mammoth ثم تقطيع لصفحات A4 مرسومة على canvas */\nfunction docxPages(buf){\n  return ensureOfficeLibs([\'docx\',\'h2c\']).then(function(){\n    return mammoth.convertToHtml({ arrayBuffer: buf });\n  }).then(function(r){\n    return htmlToPages(r && r.value ? r.value : \'\');\n  });\n}\nfunction htmlToPages(html){\n  var W = 794, H = 1123, PAD = 56, INNER = H - PAD * 2;\n  var host = document.createElement(\'div\');\n  host.setAttribute(\'dir\',\'rtl\');\n  host.style.cssText = \'position:fixed;left:-20000px;top:0;width:\' + W + \'px;background:#fff;color:#000;\' +\n    "font-family:\'Cairo\',Arial,sans-serif;font-size:15px;line-height:1.75;padding:0;";\n  host.innerHTML = html;\n  document.body.appendChild(host);\n  return new Promise(function(res){\n    var imgs = [].slice.call(host.querySelectorAll(\'img\'));\n    var pending = imgs.length;\n    if (!pending) { res(); return; }\n    var t = setTimeout(res, 4000);\n    imgs.forEach(function(im){\n      im.onload = im.onerror = function(){ if (--pending <= 0){ clearTimeout(t); res(); } };\n    });\n  }).then(function(){\n    var blocks = [].slice.call(host.children);\n    var pages = [], cur = [], used = 0;\n    blocks.forEach(function(b){\n      var cs = getComputedStyle(b);\n      var h = b.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);\n      if (used > 0 && used + h > INNER){ pages.push(cur); cur = []; used = 0; }\n      cur.push(b); used += h;\n    });\n    if (cur.length) pages.push(cur);\n    if (!pages.length) pages = [[]];\n    var canvases = [], chain = Promise.resolve();\n    pages.forEach(function(list){\n      chain = chain.then(function(){\n        var page = document.createElement(\'div\');\n        page.setAttribute(\'dir\',\'rtl\');\n        page.style.cssText = \'position:fixed;left:-20000px;top:0;width:\' + W + \'px;height:\' + H + \'px;background:#fff;\' +\n          \'padding:\' + PAD + \'px;box-sizing:border-box;overflow:hidden;\' +\n          "font-family:\'Cairo\',Arial,sans-serif;font-size:15px;line-height:1.75;color:#000;";\n        list.forEach(function(b){ page.appendChild(b); });\n        document.body.appendChild(page);\n        return html2canvas(page, { scale:2, backgroundColor:\'#ffffff\', width:W, height:H, windowWidth:W, windowHeight:H, logging:false })\n          .then(function(cv){ canvases.push(cv); document.body.removeChild(page); })\n          .catch(function(){ document.body.removeChild(page); });\n      });\n    });\n    return chain.then(function(){\n      if (host.parentNode) document.body.removeChild(host);\n      return canvases;\n    });\n  });\n}\n\n/* صفحات الـ pptx: بنقرا الشكل والنص من XML الشرائح ونرسمها على canvas */\nfunction pptxPages(buf){\n  return ensureOfficeLibs([\'zip\']).then(function(){\n    return JSZip.loadAsync(buf);\n  }).then(function(zip){\n    return zip.file(\'ppt/presentation.xml\').async(\'string\').then(function(pres){\n      var doc = new DOMParser().parseFromString(pres, \'application/xml\');\n      var szEl = doc.getElementsByTagName(\'p:sldSz\')[0] || doc.getElementsByTagName(\'sldSz\')[0];\n      var cx = szEl ? parseInt(szEl.getAttribute(\'cx\'), 10) : 9144000;\n      var cy = szEl ? parseInt(szEl.getAttribute(\'cy\'), 10) : 6858000;\n      var ids = [].slice.call(doc.getElementsByTagName(\'p:sldId\')).map(function(e){ return e.getAttribute(\'r:id\'); });\n      var relsP = zip.file(\'ppt/_rels/presentation.xml.rels\');\n      var relsReady = relsP ? relsP.async(\'string\') : Promise.resolve(\'\');\n      return relsReady.then(function(rels){\n        var map = {};\n        if (rels){\n          var rdoc = new DOMParser().parseFromString(rels, \'application/xml\');\n          [].slice.call(rdoc.getElementsByTagName(\'Relationship\')).forEach(function(r){\n            map[r.getAttribute(\'Id\')] = r.getAttribute(\'Target\');\n          });\n        }\n        var files = [];\n        ids.forEach(function(id){\n          var t = map[id];\n          if (!t) return;\n          t = t.replace(/^\\.\\.\\//, \'\').replace(/^\\//, \'\');\n          if (t.indexOf(\'ppt/\') !== 0) t = \'ppt/\' + t;\n          files.push(t);\n        });\n        if (!files.length){\n          files = Object.keys(zip.files).filter(function(n){ return /^ppt\\/slides\\/slide\\d+\\.xml$/.test(n); })\n            .sort(function(a, b){ return parseInt(a.replace(/\\D+/g, \'\'), 10) - parseInt(b.replace(/\\D+/g, \'\'), 10); });\n        }\n        var out = [], chain = Promise.resolve();\n        files.forEach(function(f){\n          chain = chain.then(function(){\n            var entry = zip.file(f);\n            if (!entry) return;\n            return entry.async(\'string\').then(function(xml){ out.push(slideCanvas(xml, cx, cy)); });\n          });\n        });\n        return chain.then(function(){ return out; });\n      });\n    });\n  });\n}\nfunction slideCanvas(xml, cx, cy){\n  var CW = 1280, K = CW / cx, CH = Math.round(cy * K);\n  var cv = document.createElement(\'canvas\');\n  cv.width = CW; cv.height = CH;\n  var ctx = cv.getContext(\'2d\');\n  ctx.fillStyle = \'#fff\'; ctx.fillRect(0, 0, CW, CH);\n  var doc = new DOMParser().parseFromString(xml, \'application/xml\');\n  var shapes = doc.getElementsByTagName(\'p:sp\');\n  for (var i = 0; i < shapes.length; i++){\n    var sp = shapes[i];\n    var xfrm = sp.getElementsByTagName(\'a:xfrm\')[0];\n    var off = xfrm ? xfrm.getElementsByTagName(\'a:off\')[0] : null;\n    var ext = xfrm ? xfrm.getElementsByTagName(\'a:ext\')[0] : null;\n    var x = off ? parseInt(off.getAttribute(\'x\'), 10) * K : 0;\n    var y = off ? parseInt(off.getAttribute(\'y\'), 10) * K : 0;\n    var w = ext ? parseInt(ext.getAttribute(\'cx\'), 10) * K : CW;\n    var spPr = sp.getElementsByTagName(\'p:spPr\')[0];\n    if (spPr){\n      var fill = spPr.getElementsByTagName(\'a:solidFill\')[0];\n      if (fill){\n        var clr = fill.getElementsByTagName(\'a:srgbClr\')[0];\n        if (clr){ ctx.fillStyle = \'#\' + clr.getAttribute(\'val\'); ctx.fillRect(x, y, w, ext ? parseInt(ext.getAttribute(\'cy\'), 10) * K : CH); }\n      }\n    }\n    var ps = sp.getElementsByTagName(\'a:p\'), lines = [];\n    for (var p = 0; p < ps.length; p++){\n      var para = ps[p];\n      var pPr = para.getElementsByTagName(\'a:pPr\')[0];\n      var algn = pPr ? (pPr.getAttribute(\'algn\') || \'l\') : \'l\';\n      var runs = para.getElementsByTagName(\'a:r\');\n      var text = \'\', size = 0, bold = false, color = \'#000000\';\n      for (var r = 0; r < runs.length; r++){\n        var run = runs[r];\n        var t = run.getElementsByTagName(\'a:t\')[0];\n        text += t ? t.textContent : \'\';\n        var rPr = run.getElementsByTagName(\'a:rPr\')[0];\n        if (rPr){\n          if (rPr.getAttribute(\'sz\')) size = Math.max(size, parseInt(rPr.getAttribute(\'sz\'), 10));\n          if (rPr.getAttribute(\'b\') === \'1\') bold = true;\n          var c2 = rPr.getElementsByTagName(\'a:srgbClr\')[0];\n          if (c2) color = \'#\' + c2.getAttribute(\'val\');\n        }\n      }\n      if (!text) continue;\n      if (!size) size = 1800;\n      lines.push({ text:text, px:size * 12700 * K, bold:bold, color:color, align:algn });\n    }\n    var top = y + 8, maxW = (w || CW) - 16;\n    lines.forEach(function(ln){\n      ctx.font = (ln.bold ? \'bold \' : \'\') + Math.max(9, Math.round(ln.px)) + "px Cairo, Arial, sans-serif";\n      ctx.fillStyle = ln.color;\n      var words = ln.text.split(/\\s+/), line = \'\', out = [];\n      words.forEach(function(word){\n        var test = line ? line + \' \' + word : word;\n        if (ctx.measureText(test).width > maxW && line){ out.push(line); line = word; }\n        else line = test;\n      });\n      if (line) out.push(line);\n      out.forEach(function(row){\n        var lh = Math.round(ln.px * 1.28);\n        top += lh;\n        var tw = ctx.measureText(row).width, tx = x + 8;\n        if (ln.align === \'ctr\') tx = x + (w - tw) / 2;\n        else if (ln.align === \'r\') tx = x + w - tw - 8;\n        ctx.fillText(row, Math.max(4, tx), top);\n      });\n    });\n  }\n  return cv;\n}\n\nfunction canvasesToPdf(canvases){\n  var doc = null;\n  var chain = PDFLib.PDFDocument.create().then(function(d){ doc = d; });\n  canvases.forEach(function(cv){\n    chain = chain.then(function(){\n      return new Promise(function(res){\n        if (!cv.toBlob){ res(null); return; }\n        cv.toBlob(function(b){ res(b); }, \'image/jpeg\', 0.85);\n      });\n    }).then(function(blob){\n      if (!blob) return;\n      return blob.arrayBuffer().then(function(buf){ return doc.embedJpg(buf); }).then(function(emb){\n        var W = 595.28, H = W * (emb.height / emb.width);\n        var page = doc.addPage([W, H]);\n        page.drawImage(emb, { x:0, y:0, width:W, height:H });\n      });\n    });\n  });\n  return chain.then(function(){ return doc.save(); });\n}\n\nfunction addOfficeBatch(list){\n  var chain = Promise.resolve();\n  list.forEach(function(item){\n    chain = chain.then(function(){ return officeOne(item.file, item.kind); });\n  });\n  return chain;\n}\nfunction officeOne(file, kind){\n  var rec = { id: ++state.seq, name:(cleanName(file.name) || (\'ملف \' + state.seq)), pages:0, pdf:null, error:null, cfg:newCfg() };\n  state.files.push(rec);\n  renderCards(); syncCard(rec);\n  setStatus(\'info\', \'جاري تحويل «\' + file.name + \'» لملف PDF…\');\n  setProgress(0);\n  var bufP = file.arrayBuffer ? file.arrayBuffer() : new Promise(function(res, rej){\n    var fr = new FileReader();\n    fr.onload = function(){ res(fr.result); };\n    fr.onerror = function(){ rej(new Error(\'الملف مش مقروء\')); };\n    fr.readAsArrayBuffer(file);\n  });\n  return bufP.then(function(buf){\n    return (kind === \'pptx\' ? pptxPages(buf) : docxPages(buf));\n  }).then(function(canvases){\n    if (!canvases || !canvases.length) throw new Error(\'الملف فاضي — مفيش صفحات تتحول\');\n    return canvasesToPdf(canvases);\n  }).then(function(bytes){\n    var blob = new Blob([bytes], { type:\'application/pdf\' });\n    return blob.arrayBuffer();\n  }).then(function(buf){\n    return pdfjsLib.getDocument({ data:new Uint8Array(buf) }).promise;\n  }).then(function(pdf){\n    rec.pdf = pdf;\n    rec.pages = pdf.numPages;\n    rec.error = null;\n    setProgress(null);\n    renderCards(); syncCardsAll(); refresh();\n    setStatus(\'ok\', \'اتحول «\' + rec.name + \'» لملف PDF فيه \' + rec.pages + \' صفحة.\');\n    return renderPreview();\n  }).catch(function(err){\n    rec.error = (kind === \'pptx\' ? \'تعذّر تحويل ملف PowerPoint — \' : \'تعذّر تحويل ملف Word — \') + ((err && err.message) ? err.message : \'خطوة غير معروفة\');\n    setProgress(null);\n    renderCards(); refresh();\n    setStatus(\'err\', rec.error);\n  });\n}\n'

FILEKIND_ANCHOR = "    var d = { build:BUILD, name:name, type:(type || '\u0628\u062f\u0648\u0646'), size:(file.size || 0), head:hexHead(b), kind:'' };"

FILEKIND_ADD = (
    "\n    var low = name.toLowerCase();"
    "\n    if (/.docx$/.test(low)) { d.kind = 'docx'; lastDiag[name] = d; return 'docx'; }"
    "\n    if (/.pptx$/.test(low)) { d.kind = 'pptx'; lastDiag[name] = d; return 'pptx'; }"
    "\n    if (/.doc$/.test(low) || /.ppt$/.test(low)) { d.kind = 'legacy'; lastDiag[name] = d; return 'legacy'; }"
)

OLD_PICKED = """  return Promise.all(arr.map(fileKind)).then(function(kinds){
    var pdfs = [], imgs = [];
    arr.forEach(function(f, i){ (kinds[i] === 'image' ? imgs : pdfs).push(f); });
    var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();
    if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });
    return chain;
  });"""

NEW_PICKED = """  return Promise.all(arr.map(fileKind)).then(function(kinds){
    var pdfs = [], imgs = [], office = [], legacy = 0;
    arr.forEach(function(f, i){
      var k = kinds[i];
      if (k === 'image') imgs.push(f);
      else if (k === 'docx' || k === 'pptx') office.push({ file:f, kind:k });
      else if (k === 'legacy') legacy++;
      else pdfs.push(f);
    });
    var chain = Promise.resolve();
    if (legacy) chain = chain.then(function(){
      setStatus('err', '\u0645\u0644\u0641\u0627\u062a Word \u0623\u0648 PowerPoint \u0627\u0644\u0642\u062f\u064a\u0645\u0629 (.doc / .ppt) \u0645\u0634 \u0645\u062f\u0639\u0648\u0645\u0629 \u0647\u0646\u0627. \u0627\u0641\u062a\u062d \u0627\u0644\u0645\u0644\u0641 \u0648\u0627\u062d\u0641\u0638\u0647 \u0628\u0635\u064a\u063a\u0629 .docx \u0623\u0648 .pptx \u0648\u0627\u0631\u0641\u0639\u0647 \u062a\u0627\u0646\u064a.');
    });
    if (pdfs.length) chain = chain.then(function(){ return addFiles(pdfs); });
    if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });
    if (office.length) chain = chain.then(function(){ return addOfficeBatch(office); });
    return chain;
  });"""

ACCEPT_OLD = 'accept="application/pdf,.pdf,image/*"'
ACCEPT_NEW = ('accept="application/pdf,.pdf,image/*,.docx,.pptx,'
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document,'
              'application/vnd.openxmlformats-officedocument.presentationml.presentation"')

HINT_OLD = '- PDF \u0627\u0648 \u0635\u0648\u0631 jpeg\u060c jpg \u0648 png'
HINT_NEW = ('- PDF \u0627\u0648 \u0635\u0648\u0631 jpeg\u060c jpg \u0648 png '
            '\u0627\u0648 Word \u0648PowerPoint (.docx / .pptx)')


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'function addOfficeBatch' in src:
        print('already patched, nothing to do')
        return 0

    anchor = '/*printseq-js-end*/'
    assert src.count(anchor) == 1, 'js anchor: %d' % src.count(anchor)
    src = src.replace(anchor, OFFICE_JS + '\n' + anchor)

    assert src.count(FILEKIND_ANCHOR) == 1, 'fileKind anchor: %d' % src.count(FILEKIND_ANCHOR)
    src = src.replace(FILEKIND_ANCHOR, FILEKIND_ANCHOR + FILEKIND_ADD)

    assert src.count(OLD_PICKED) == 1, 'addPicked body: %d' % src.count(OLD_PICKED)
    src = src.replace(OLD_PICKED, NEW_PICKED)

    assert src.count(ACCEPT_OLD) == 2, 'accept attr: %d' % src.count(ACCEPT_OLD)
    src = src.replace(ACCEPT_OLD, ACCEPT_NEW)

    assert src.count(HINT_OLD) == 2, 'drop hint: %d' % src.count(HINT_OLD)
    src = src.replace(HINT_OLD, HINT_NEW)

    open(TARGET, 'w', encoding='utf-8').write(src)
    if TARGET == 'print.html' and os.path.exists('print-test.html'):
        os.remove('print-test.html')
        print('removed print-test.html')
    print('wrote %s (%d bytes): Word + PowerPoint upload' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
