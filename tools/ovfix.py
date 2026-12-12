import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')
# Keep the established containment injection and add Office upload support in its source.
BLOCK = None

def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()
    src = re.sub(r'<style\b[^>]*\bid=["\']buildstamp["\'][^>]*>.*?</style>\s*', '\n', src, flags=re.S | re.I)
    src = re.sub(r'<div\b[^>]*\bid=["\']buildstamp["\'][^>]*>.*?</div>\s*', '\n', src, flags=re.S | re.I)
    src = re.sub(r'<!--ovfix-start-->.*?<!--ovfix-end-->\n?', '', src, flags=re.S)
    src = re.sub(r'<p class="sub">.*?</p>\s*', '', src, count=1, flags=re.S)
    src = re.sub(r'<p class="auto-line">.*?</p>\s*', '', src, count=1, flags=re.S)
    # Office libs are duplicated in the page's two HTML variants, as are the UI blocks.
    lib_anchor = '<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"></script>'
    libs = '\n'.join([
        '<script src="https://unpkg.com/jszip@3.10.1/dist/jszip.min.js"></script>',
        '<script src="https://unpkg.com/docx-preview@0.4.1/dist/docx-preview.min.js"></script>',
        '<script src="https://unpkg.com/@meshesha/pptxjs@2.0.0-alpha.0/dist/pptxjs.umd.js"></script>',
        '<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>'
    ])
    src = src.replace(lib_anchor, lib_anchor + '\n' + libs)
    src = src.replace('PDF او صور jpeg، jpg و png</div>', 'PDF او صور jpeg، jpg و png او DOCX و PPTX</div>')
    src = src.replace('accept="application/pdf,.pdf,image/*"', 'accept="application/pdf,.pdf,image/*,.docx,.pptx,.doc,.ppt"')
    src = src.replace('  <div class="fset" id="bulkSet">', '  <div class="note" style="margin:0 0 10px;">ملفات Word وPowerPoint البسيطة ممكن يتغير تنسيقها وقت الطباعة؛ لو التنسيق مهم، PDF أضمن. الملفات القديمة DOC وPPT غير مدعومة.</div>\n  <div class="fset" id="bulkSet">')
    old = '<div class="fr"><span class="fl">تحجيم الصفحة</span><div class="seg" data-bact="sizing"><button type="button" data-val="fit">بطول الصفحة كاملة 🧾</button><button type="button" data-val="multiple">متعدد 🔢</button><button type="button" data-val="booklet">حجم كراسة 📖</button></div></div>\n    <div class="fld" id="bNupRow" hidden><span class="fl-inline">عدد الصفحات في الورقة</span><select id="bNup">'
    new = '<div class="fr"><span class="fl">تحجيم الصفحة</span><div class="seg" data-bact="sizing"><button type="button" data-val="fit">بطول الصفحة كاملة 🧾</button><button type="button" data-val="multiple">متعدد 🔢</button><button type="button" data-val="booklet">حجم كراسة 📖</button></div><span class="fl-inline" id="bNupLabel" hidden>عدد الصفحات في الورقة</span><select id="bNup" hidden>'
    src = src.replace(old, new)
    src = src.replace("if ($('#bNupRow')) $('#bNupRow').hidden = (sz !== 'multiple');", "if ($('#bNupLabel')) $('#bNupLabel').hidden = (sz !== 'multiple');\n  if ($('#bNup')) $('#bNup').hidden = (sz !== 'multiple');")
    old = "  h += '<div class=\"fld\" data-show=\"multiple\"><span class=\"fl-inline\">عدد الصفحات في الورقة</span><select data-fld=\"nup\">'\n     + '<option value=\"1\">1 في الورقة</option><option value=\"2\">2 في الورقة</option><option value=\"4\">4 في الورقة</option>'\n     + '</select></div>';"
    new = "  h += '<span class=\"fl-inline\" data-show=\"multiple\">عدد الصفحات في الورقة</span><select data-fld=\"nup\" data-show=\"multiple\">'\n     + '<option value=\"1\">1 في الورقة</option><option value=\"2\">2 في الورقة</option><option value=\"4\">4 في الورقة</option>'\n     + '</select>';"
    src = src.replace(old, new)
    old = "    var pdfs = [], imgs = [];\n    arr.forEach(function(f, i){ (kinds[i] === 'image' ? imgs : pdfs).push(f); });\n    var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();\n    if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });\n    return chain;"
    new = "    var pdfs = [], imgs = [], office = [], rejected = [];\n    arr.forEach(function(f, i){\n      var ext = String(f.name || '').split('.').pop().toLowerCase();\n      if (kinds[i] === 'image') imgs.push(f);\n      else if (ext === 'docx' || ext === 'pptx') office.push(f);\n      else if (ext === 'doc' || ext === 'ppt') rejected.push(f);\n      else if (kinds[i] === 'pdf') pdfs.push(f);\n      else rejected.push(f);\n    });\n    if (rejected.length) setStatus('err', rejected.map(function(f){ var ext=String(f.name||'').split('.').pop().toLowerCase(); return (ext==='doc'||ext==='ppt') ? f.name+' — الملف القديم .'+ext.toUpperCase()+' غير مدعوم؛ احفظه بصيغة DOCX أو PPTX أو PDF.' : f.name+' — نوع الملف غير مدعوم؛ ارفع PDF أو صورة أو DOCX أو PPTX.'; }).join('؛ '));\n    var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();\n    if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });\n    office.forEach(function(file){ chain = chain.then(function(){ return addOfficeFile(file); }); });\n    return chain.then(function(){ if (!rejected.length) setStatus(null); });"
    src = src.replace(old, new)
    office = r'''function addOfficeFile(file){
  var rec={id:++state.seq,name:cleanName(file.name)||('ملف '+state.seq),pages:0,pdf:null,error:null,cfg:newCfg()};
  state.files.push(rec);renderCards();syncCard(rec);setStatus('info','جاري تحويل '+file.name+' إلى صفحات للطباعة…');setProgress(0);
  var ext=String(file.name||'').split('.').pop().toLowerCase(),work=ext==='docx'?renderDocxPdf(file):renderPptxPdf(file);
  return work.then(function(buf){return pdfjsLib.getDocument({data:new Uint8Array(buf)}).promise;}).then(function(pdf){rec.pdf=pdf;rec.pages=pdf.numPages;rec.error=null;setProgress(null);renderCards();syncCardsAll();refresh();return renderPreview();}).catch(function(err){rec.error='تعذّر تحويل الملف للطباعة — '+((err&&err.message)?String(err.message).slice(0,140):'صيغة غير مدعومة');rec.pages=0;setProgress(null);renderCards();refresh();renderPreview();setStatus('err',rec.error);});
}
function renderDocxPdf(file){
  if(typeof docx==='undefined'||!docx.renderAsync||typeof html2canvas!=='function')return Promise.reject(new Error('مكتبة تحويل Word غير متاحة'));
  var host=document.createElement('div');host.style.cssText='position:fixed;left:-12000px;top:0;width:816px;background:#fff;direction:rtl;';document.body.appendChild(host);
  return docx.renderAsync(file,host,host,{breakPages:true,ignoreLastRenderedPageBreak:false,renderHeaders:true,renderFooters:true,renderAltChunks:false}).then(function(){var wrap=host.querySelector('.docx-wrapper'),pages=wrap?Array.prototype.slice.call(wrap.querySelectorAll('section.docx')):[];if(!pages.length)throw new Error('لم يتم العثور على صفحات Word قابلة للطباعة');return rasterOfficePages(pages,816,1056);}).finally(function(){host.remove();});
}
function renderPptxPdf(file){
  if(typeof PPTXjs==='undefined'||!PPTXjs.PptxViewer||typeof html2canvas!=='function')return Promise.reject(new Error('مكتبة تحويل PowerPoint غير متاحة'));
  var host=document.createElement('div');host.style.cssText='position:fixed;left:-12000px;top:0;width:960px;background:#fff;';document.body.appendChild(host);var viewer=new PPTXjs.PptxViewer(host,{mode:'list',scale:1,textDirection:'auto',dir:'rtl',keyboard:false,incremental:false});
  return viewer.load(file).then(function(pres){var pages=[];for(var i=0;i<viewer.slideCount;i++)pages.push(viewer.getSlideElement(i));if(!pages.length)throw new Error('لم يتم العثور على شرائح قابلة للطباعة');return rasterOfficePages(pages,pres.width,pres.height);}).finally(function(){viewer.destroy();host.remove();});
}
function rasterOfficePages(elements,baseW,baseH){
  var docPromise=PDFLib.PDFDocument.create(),chain=Promise.resolve();elements.forEach(function(elm,index){chain=chain.then(function(){setProgress((index+0.25)/elements.length);return html2canvas(elm,{backgroundColor:'#fff',scale:2,useCORS:true,logging:false,windowWidth:Math.max(elm.scrollWidth||0,baseW||0,816)}).then(function(canvas){var data=canvas.toDataURL('image/jpeg',0.92).split(',')[1],bin=atob(data),bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);var pageW=(baseW||canvas.width/2)*0.75,pageH=(baseH||canvas.height/2)*0.75,w=canvas.width,h=canvas.height;return docPromise.then(function(doc){return doc.embedJpg(bytes).then(function(img){var page=doc.addPage([pageW,pageH]),k=Math.min(pageW/w,pageH/h),dw=w*k,dh=h*k;page.drawImage(img,{x:(pageW-dw)/2,y:(pageH-dh)/2,width:dw,height:dh});});});});});});return chain.then(function(){return docPromise;}).then(function(doc){return doc.save();});
}
'''
    src = src.replace('function imgEl(file){', office + '\nfunction imgEl(file){')
    # Fail closed if any expected transformation was not applied.
    if 'function renderDocxPdf' not in src or 'bNupRow' in src or 'else if (kinds[i] === \'pdf\') pdfs.push(f);' not in src:
        sys.exit('Office/page-count patch markers missing; refusing write')
    k=src.rfind('</body>')
    if k<0: sys.exit('no </body>')
    # Reuse the verified existing containment block from the script being replaced.
    current = io.open(PAGE, encoding='utf-8').read()
    m = re.search(r'<!--ovfix-start-->.*?<!--ovfix-end-->', current, flags=re.S)
    if not m: sys.exit('missing existing containment block')
    src=src[:k]+m.group(0)+'\n'+src[k:]
    with io.open(PAGE,'w',encoding='utf-8') as f:f.write(src)
    print('Office intake + page-count controls + containment applied')
if __name__=='__main__': main()
