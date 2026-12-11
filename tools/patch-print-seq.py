#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Print one file at a time on print.html.

One file is in play at a time: it is prepared and downloaded on its own, the
print window is an optional extra, and «تمت الطباعة، التالي» is the only way to
reach the next file. Nothing is prepared for a file until the one before it was
confirmed. Safe to re-run: every piece is replaced between its own markers.
"""
import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

CSS = """/*printseq-css-start*/
.pseq{display:none;margin-top:12px;border:1.5px solid #16a34a;background:#f0fdf4;border-radius:14px;padding:12px 12px 10px;}
.pseq.on{display:block;}
.pseq-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;}
.pseq-h b{font-size:15px;color:#065f46;}
.pseq-h span{font-size:12px;color:#065f46;background:#fff;border:1px solid #bbf7d0;border-radius:999px;padding:3px 10px;white-space:nowrap;}
.pseq-name{font-size:14px;font-weight:700;color:#111827;margin-bottom:4px;word-break:break-word;line-height:1.7;}
.pseq-meta{font-size:12.5px;color:#374151;line-height:1.9;margin-bottom:6px;}
.pseq-row{display:flex;gap:8px;margin-top:8px;}
.pseq-row[hidden]{display:none;}
.pseq-row .btn{flex:1;min-width:0;font-size:15px;padding:12px 10px;}
.pseq-steps{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;}
.pseq-steps span{font-size:11.5px;border:1px solid #bbf7d0;background:#fff;color:#065f46;border-radius:999px;padding:3px 10px;}
.pseq-steps span.done{background:#16a34a;border-color:#16a34a;color:#fff;}
.pseq-steps span.now{border-color:#16a34a;background:#fff7ed;color:#065f46;font-weight:700;}
.pseq-steps span.lock{color:#9ca3af;border-color:#e5e7eb;}
.pseq-note{font-size:11.5px;color:#065f46;line-height:1.9;margin-top:9px;}
.pro .fr{display:flex;align-items:center;gap:8px;margin:0 0 8px;flex-wrap:nowrap;}
.pro .fr .fl{flex:0 0 auto;min-width:64px;font-size:11px;}
.pro .fr .seg{flex:1 1 auto;min-width:0;}
.pro .fl-logo{flex:0 0 auto;order:-1;max-width:86px;}
.pro .fl-logo label{display:flex;align-items:flex-start;gap:3px;font-size:9.5px;line-height:1.35;color:#065f46;white-space:normal;margin:0;}
.pro .fl-logo input{margin:2px 0 0;flex:0 0 auto;}
.pro .grid2,.pro .grid2 *{min-width:0;}
.pro .grid2{grid-template-columns:1fr 1fr;}
@media(max-width:700px){.pro .grid2{grid-template-columns:1fr 1fr;}}
.pro .grid2{gap:6px 8px;}
.pro .grid2 .lbl{font-size:9.5px;margin-bottom:2px;}
.pro .grid2 select,.pro .grid2 input[type=number]{width:100%;font-size:10px;height:26px;padding:0 4px;}
@media(max-width:520px){
  .pro .fr{flex-wrap:wrap;}
  .pro .fl-logo{order:-1;flex:1 1 100%;max-width:none;margin:0 0 4px;}
  .pro .fl-logo label{font-size:11px;}
  .pro .grid2{grid-template-columns:1fr;}
  .pro .grid2 .lbl{font-size:11px;}
  .pro .grid2 select,.pro .grid2 input[type=number]{font-size:12px;height:32px;padding:0 6px;}
  .pro .fr .seg button{font-size:11.5px;padding:6px 4px;}
}
.pro .fr .seg button{font-size:10px;padding:5px 2px;}
.pcard{border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;padding:8px 10px;margin:8px 0 4px;}
.pcard-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;font-size:12px;font-weight:700;color:#065f46;}
.pcard-b{padding-top:7px;}
.pcard-b[hidden]{display:none;}
.pcard .fr{display:flex;align-items:center;gap:8px;margin:0 0 6px;flex-wrap:nowrap;}
.pcard .fr .fl{flex:0 0 auto;min-width:70px;font-size:11px;}
.pcard .fr .seg{flex:1 1 auto;min-width:0;}
.pro.off .grid2,.pro.off .fr,.pro.off .fl-logo{display:none;}
.pseq-count{font-size:12px;font-weight:700;color:#065f46;text-align:center;margin-top:6px;}
.pvwrap{position:relative;}
.pvprog{position:absolute;left:10px;right:10px;top:10px;height:6px;border-radius:99px;background:#e2e8f0;overflow:hidden;z-index:5;}
.pvprog[hidden]{display:none;}
.pvprog i{display:block;height:100%;width:0;background:#16a34a;border-radius:99px;transition:width .25s ease;}
/*printseq-css-end*/
"""

HTML = """<!--printseq-start-->
<div class="pseq" id="pseq">
  <div class="pseq-h"><b id="pseqTitle"></b><span id="pseqSub"></span></div>
  <div class="pseq-name" id="pseqName"></div>
  <div class="pseq-meta" id="pseqMeta"></div>
  <div class="pseq-row"><button type="button" class="btn primary" id="pseqPrint">🖨️ اطبع الملف</button></div>
  <div class="pseq-count" id="pseqCount"></div>
  <div class="pseq-row" id="pseqWinRow" hidden><button type="button" class="btn dark" id="pseqWin">⬇️ نزّل الملف</button></div>
  <div class="pseq-row" id="pseqNextRow" hidden><button type="button" class="btn primary" id="pseqNext">✅ تمت الطباعة، التالي</button></div>
  <div class="pseq-steps" id="pseqSteps"></div>
  <div class="pseq-note">ملف واحد بس في الشغل في أي وقت. نزّل الملف الحالي، اطبعه، وبعدها اضغط «تمت الطباعة، التالي» — لغاية كده الملف اللي بعده مقفول ومش بيتجهّز.</div>
</div>
<!--printseq-end-->
"""

JS = r"""/*printseq-js-start*/
/* ---------- الطباعة ملف ملف بالترتيب ---------- */
var pseq = { on:false, i:0, got:{}, urls:{}, busy:false };

function pseqGroups(){
  var plan = state.plan || buildPlan();
  var gs = (plan.groups || []).filter(function(g){ return !g.error && g.sides && g.sides.length; });
  if (gs.length > 1){
    var sig = gs.map(function(g){
      return settingsSig(g.cfg) + '|' + (g.cfg.paper || 'A4') + '|' + (g.cfg.pageMode === 'range' ? String(g.cfg.range || '') : '');
    });
    if (sig.every(function(x){ return x === sig[0]; })){
      var ids = [], pages = 0, sides = 0, sheets = 0;
      gs.forEach(function(g){ ids.push(g.id); pages += (g.pageCount || 0); sides += (g.sides.length || 0); sheets += (g.sheets || 0); });
      return [{ id:'merged', ids:ids, name:('عدد ' + gs.length + ' ملف'), pageCount:pages, sides:new Array(sides), sheets:sheets, cfg:gs[0].cfg, merged:true }];
    }
  }
  return gs;
}

function pseqScroll(){
  var b = $('#pseq');
  if (!b) return;
  try { b.scrollIntoView({ behavior:'smooth', block:'center' }); } catch(e){}
}

function pseqRender(){
  var box = $('#pseq');
  if (!box) return;
  var grps = pseqGroups();
  if (!pseq.on || !grps.length){ box.classList.remove('on'); return; }
  if (pseq.i >= grps.length) pseq.i = grps.length - 1;
  if (pseq.i < 0) pseq.i = 0;
  var g = grps[pseq.i], n = grps.length, got = !!pseq.got[g.id];

  $('#pseqTitle').textContent = 'الملف ' + (pseq.i + 1) + ' من ' + n;
  $('#pseqSub').textContent = got ? '✅ اتفتح للطباعة — بعدها «تمت الطباعة، التالي»' : 'جاهز للطباعة';
  $('#pseqName').textContent = g.name;
  var m = [];
  m.push(g.pageCount + ' صفحة');
  m.push(g.sides.length + ' وجه');
  m.push(g.sheets + ' ورقة');
  m.push(g.cfg.colour === 'bw' ? 'أبيض وأسود' : 'ألوان');
  m.push(g.cfg.duplex === 'simplex' ? 'وجه واحد' : 'وش وظهر');
  m.push(sizingWord(g.cfg.sizing));
  m.push(money(cardTotal(g)) + ' جنيه');
  $('#pseqMeta').textContent = m.join(' • ');

  var pb = $('#pseqPrint');
  pb.disabled = !!pseq.busy;
  pb.textContent = got ? '🖨️ اطبع الملف تاني' : '🖨️ اطبع الملف';

  $('#pseqWinRow').hidden = false;

  var doneN = 0;
  grps.forEach(function(x){ if (pseq.got[x.id]) doneN++; });
  var leftN = Math.max(0, n - doneN);
  var cntEl = $('#pseqCount');
  if (cntEl) cntEl.textContent = 'هيطبع ' + n + ' ملف - فاضل ' + leftN;
  $('#pseqNextRow').hidden = !got;
  if (got){
    $('#pseqNext').textContent = (pseq.i + 1 < n) ? '✅ تمت الطباعة، التالي' : '✅ تمت الطباعة، خلصت';
  }

  var html = '';
  for (var i = 0; i < n; i++){
    var d = !!pseq.got[grps[i].id];
    var cls = d ? 'done' : (i === pseq.i ? 'now' : 'lock');
    var label = d ? ('✓ ملف ' + (i + 1)) : (i === pseq.i ? ('ملف ' + (i + 1)) : ('🔒 ملف ' + (i + 1)));
    html += '<span class="' + cls + '">' + label + '</span>';
  }
  $('#pseqSteps').innerHTML = html;
  box.classList.add('on');
}

function pseqOpen(){
  var grps = pseqGroups();
  if (!grps.length){
    setStatus('err', 'لسه مفيش ملفات جاهزة للطباعة. ارفع ملف PDF الأول.');
    return;
  }
  pseq.on = true; pseq.i = 0; pseq.got = {};
  setStatus('info', 'الطباعة بتمشي ملف ملف — الملف 1 من ' + grps.length + ': اضغط «اطبع الملف» وهو يفتح نافذة الطباعة.');
  pseqRender();
  pseqScroll();
}

/* التجهيز والتنزيل: ملف واحد بس، اللي هو الملف الحالي */
/* الطباعة: نافذة طباعة المتصفح على الملف الحالي بس — نفس طريقة صفحة حمدي المرجعية:
   iframe مخفي، نكتب فيه HTML بصورة لكل ورقة، وبعد 1.5 ثانية focus + print، وبعدها نشيله */
function pseqPageCss(cfg){
  var paper = cfg.paper || 'A4';
  var size = (paper === 'F13') ? '216mm 330mm' : (paper === 'A5' ? 'A5' : (paper === 'Letter' ? 'letter' : 'A4'));
  var orient = (cfg.orient === 'portrait') ? 'portrait' : 'landscape';
  if (cfg.sizing === 'booklet') orient = 'landscape';
  return '@page { size: ' + size + ' ' + orient + '; margin: 0; }';
}

function pseqPrint(){
  if (pseq.busy) return;
  var grps = pseqGroups();
  var g = grps[pseq.i];
  if (!g){ setStatus('err', 'مفيش ملف جاهز في الخطوة دي.'); return; }
  var plan = state.plan || buildPlan();
  var ids = g.ids || [g.id];
  var groups = (plan.groups || []).filter(function(x){ return !x.error && x.sides.length && ids.indexOf(x.id) >= 0; });
  if (!groups.length){ setStatus('err', 'مفيش صفحات جاهزة للطباعة.'); return; }

  var name = printFileBase(g.name, g.cfg) + '.pdf';
  pseq.busy = true;
  pseqRender();
  setStatus('info', 'جاري تجهيز «' + esc(g.name) + '» للطباعة (' + (pseq.i + 1) + ' من ' + grps.length + ')…');
  setProgress(0);

  var iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  var doc = iframe.contentWindow.document;
  doc.open();
  doc.write('<html><head><meta charset="utf-8"><title>' + esc(name.replace(/\.pdf$/i, '')) + '</title><style>');
  doc.write(pseqPageCss(groups[0].cfg));
  doc.write('html,body{margin:0;padding:0;background:#fff;}');
  doc.write('.sheet{page-break-after:always;display:block;width:100vw;height:100vh;}');
  doc.write('.sheet img{width:100%;height:100%;object-fit:contain;display:block;}');
  doc.write('.sheet:last-child{page-break-after:auto;}');
  doc.write('</style></head><body>');
  doc.close();

  var total = 0;
  groups.forEach(function(x){ total += x.sides.length; });
  var done = 0;
  var chain = Promise.resolve();

  groups.forEach(function(x){
    x.sides.forEach(function(side){
      chain = chain.then(function(){
        setStatus('info', 'تجهيز الطباعة: ' + (done + 1) + ' من ' + total + ' ورقة…');
        var canvas = document.createElement('canvas');
        var o = { dpi:Math.min(x.cfg.dpi || 300, 200), sizing:x.cfg.sizing, dir:x.dir, staple:x.cfg.staple,
                  paper:x.cfg.paper, orient:x.cfg.orient, blankMark:false, logo:x.cfg.logo, colour:x.cfg.colour };
        return drawSide(canvas, side, o).then(function(){
          var url = canvas.toDataURL('image/jpeg', 0.92);
          canvas.width = 0; canvas.height = 0;
          var div = doc.createElement('div');
          div.className = 'sheet';
          var img = doc.createElement('img');
          img.src = url;
          div.appendChild(img);
          doc.body.appendChild(div);
          done++;
          setProgress(done / total);
        });
      });
    });
  });

  chain.then(function(){
    setStatus('info', 'فتح نافذة الطباعة…');
    setTimeout(function(){
      try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch(e){}
      setTimeout(function(){ try { document.body.removeChild(iframe); } catch(e){} }, 3000);
    }, 1500);
    pseq.got[g.id] = true;
    pseq.busy = false;
    setProgress(null);
    setStatus('ok', 'فتحت نافذة الطباعة للملف «' + esc(name) + '» — ده الملف ' + (pseq.i + 1) + ' من ' + grps.length + '.');
    pseqRender();
  }).catch(function(err){
    pseq.busy = false;
    setProgress(null);
    try { document.body.removeChild(iframe); } catch(e){}
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تجهيز الطباعة.');
    pseqRender();
  });
}

function pseqDownload(){
  if (pseq.busy) return;
  var grps = pseqGroups();
  var g = grps[pseq.i];
  if (!g){ setStatus('err', 'مفيش ملف جاهز في الخطوة دي.'); return; }
  pseq.busy = true;
  pseqRender();
  setStatus('info', 'جاري تجهيز «' + esc(g.name) + '» (' + (pseq.i + 1) + ' من ' + grps.length + ')…');

  buildPdf(g.ids || [g.id]).then(function(res){
    if (res.fails && res.fails.length) showFails(res.fails);
    if (pseq.urls[g.id]){ try { URL.revokeObjectURL(pseq.urls[g.id]); } catch(e){} }
    var url = URL.createObjectURL(res.blob);
    pseq.urls[g.id] = url;
    var name = (cleanName(g.name) || ('ملف ' + (pseq.i + 1))).replace(/\.pdf$/i, '') + '.pdf';

    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();

    pseq.got[g.id] = true;
    pseq.busy = false;
    setStatus('ok', 'الملف ' + (pseq.i + 1) + ' من ' + grps.length + ' اتجهّز واتنزّل باسم «' + esc(name)
      + '». اطبعه، وبعدها دوس «تمت الطباعة، التالي».');
    pseqRender();
  }).catch(function(err){
    pseq.busy = false;
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تجهيز الملف ده.');
    pseqRender();
  });
}

/* نافذة الطباعة: زيادة كده، مش أساسية */
function pseqWindow(){
  var grps = pseqGroups();
  var g = grps[pseq.i];
  if (!g || !pseq.got[g.id] || !pseq.urls[g.id]){
    setStatus('err', 'نزّل الملف الحالي الأول، وبعدها تقدر تفتح نافذة الطباعة.');
    return;
  }
  var w = window.open(pseq.urls[g.id], '_blank');
  if (w) setStatus('info', 'فتحت نافذة الطباعة للملف ' + (pseq.i + 1) + ' من ' + grps.length + '.');
  else setStatus('err', 'المتصفح منع النافذة. افتح الملف اللي اتنزّل على جهازك واطبعه من هناك.');
}

/* الطريقة الوحيدة للتقدّم: تأكيد إنه طبع الملف الحالي */
function pseqNext(){
  var grps = pseqGroups();
  if (!grps.length){ pseqClose(); return; }
  var g = grps[pseq.i];
  if (!g || !pseq.got[g.id]){
    setStatus('err', 'لسه ما نزّلتش الملف ' + (pseq.i + 1) + '. جهّزه ونزّله الأول، وبعدها «تمت الطباعة، التالي».');
    return;
  }
  if (pseq.i + 1 >= grps.length){
    setStatus('ok', 'خلصت الطباعة — ' + grps.length + ' من ' + grps.length + ' ملف. تقدر تنزّل نسخة أو تبعت الطلب للمكتبة.');
    pseqClose(true);
    return;
  }
  pseq.i++;
  setStatus('info', 'الملف ' + (pseq.i + 1) + ' من ' + grps.length + ' — جهّزه ونزّله لما تبقى جاهز.');
  pseqRender();
  pseqScroll();
}

function pseqClose(keepStatus){
  pseq.on = false;
  var box = $('#pseq');
  if (box) box.classList.remove('on');
  pseq.got = {}; pseq.i = 0; pseq.busy = false;
  if (!keepStatus) setStatus(null);
}

/* جسر للسلة: بيدي زر السلة نفس أرقام الطباعة اللي على الشاشة، من غير تنزيل */
window.__mktbPrintLines = function(){
  var plan = state.plan || buildPlan();
  var order = [], map = {};
  (plan.groups || []).forEach(function(g){
    if (g.error || !g.sides || !g.sides.length) return;
    var rate = rateOf(g.cfg.sizing, g.cfg.colour, g.cfg.duplex);
    var simplex = isSimplex(g.cfg);
    var units = simplex ? (g.sides.length || 0) : (g.sheets || 0);
    if (!(rate > 0) || !(units > 0)) return;
    var k = g.cfg.sizing + '|' + g.cfg.colour + '|' + g.cfg.duplex + '|' + rate;
    if (!map[k]){
      map[k] = {
        key: 'print|' + k,
        pages: 0,
        sides: (g.cfg.duplex === 'simplex') ? 'وش فقط' : 'وش وظهر',
        colour: (g.cfg.colour === 'bw') ? 'أبيض وأسود' : 'ألوان',
        rate: rate,
        units: 0
      };
      order.push(k);
    }
    map[k].pages += (g.pageCount || units);
    map[k].units += units;
  });
  return order.map(function(k){
    var ln = map[k];
    ln.total = Math.round(ln.rate * ln.units * 100) / 100;
    return ln;
  });
};

/* تشخيص سريع لسلة الطباعة */
window.__mktbDebug = function(){
  var plan = state.plan || buildPlan();
  return {
    groups: (plan.groups || []).length,
    detail: (plan.groups || []).map(function(g){
      return { id:g.id, err:g.error || null, sides:(g.sides || []).length, sheets:g.sheets, pages:g.pageCount,
               cfg:g.cfg ? (g.cfg.sizing + '/' + g.cfg.colour + '/' + g.cfg.duplex) : null,
               rate:g.cfg ? rateOf(g.cfg.sizing, g.cfg.colour, g.cfg.duplex) : null };
    })
  };
};

/* زر «فتح وطباعة» بقى بيفتح الخطوة الأولى بس */
$('#btnOpen').onclick = function(){ pseqOpen(); };
if ($('#pseqPrint')) $('#pseqPrint').onclick = function(){ pseqPrint(); };
if ($('#pseqWin')) $('#pseqWin').onclick = function(){ pseqDownload(); };
if ($('#pseqNext')) $('#pseqNext').onclick = function(){ pseqNext(); };

/* أي تغيير في الملفات أو الإعدادات يرجّع الخطوة الحالية لمستني التجهيز */
var _pseqRefresh = refresh;
refresh = function(){
  _pseqRefresh.apply(null, arguments);
  if (pseq.on){ pseq.got = {}; pseqRender(); }
};

/* ترتيب قسم «ثانيا» زي ما اتطلب */
(function(){
  function ready(fn){ if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  ready(function(){
    var set = document.getElementById('bulkSet');
    if (!set) return;
    var rows = {};
    Array.prototype.slice.call(set.children).forEach(function(el){
      var lab = el.querySelector('.fl');
      if (lab) rows[lab.textContent.trim()] = el;
    });
    ['الألوان','الطباعة','تحجيم الصفحة','الصفحات'].forEach(function(t){
      if (rows[t]) set.appendChild(rows[t]);
    });

    var pro = document.querySelector('.pro');
    var grid = pro ? pro.querySelector('.grid2') : null;
    if (pro && grid){
      /* الإعدادات الإضافية تتحط جوه نفس القسم عشان الأزرار تفضل شغالة */
      set.appendChild(pro);
      ['اتجاه القراءة','اتجاه الورق'].forEach(function(t){
        if (rows[t]) pro.insertBefore(rows[t], grid);
      });
      if (typeof refresh === 'function') refresh();
      var fields = {};
      Array.prototype.slice.call(grid.children).forEach(function(el){
        var l = el.querySelector('.lbl');
        if (l) fields[l.textContent.trim()] = el;
      });
      ['مقاس الورق','هامش التدبيس (مم)','القلب عند الحافة','دقة الصور'].forEach(function(t){
        if (fields[t]) grid.appendChild(fields[t]);
      });
    }

    /* اللوجو في الصفحات الفاضية يتحط جنب اتجاه القراءة */
    var logo = document.getElementById('logoBlank');
    var host = rows['اتجاه القراءة'];
    if (logo && host && host.parentNode){
      var label = logo.closest ? logo.closest('label') : null;
      if (label && !host.contains(logo)){
        var box = document.createElement('span');
        box.className = 'fl-logo';
        box.appendChild(label);
        host.insertBefore(box, host.firstChild);
      }
    }
  });
})();
/* إظهار وإخفاء الإعدادات الإضافية جوه كارته الملف */
document.addEventListener('change', function(e){
  var t = e.target;
  if (!t || !t.classList || !t.classList.contains('padv')) return;
  var box = t.closest ? t.closest('.pcard') : null;
  var body = box ? box.querySelector('.pcard-b') : null;
  if (body) body.hidden = !t.checked;
});

/* شريط تقدم جوه معاينة الملف أثناء التجهيز */
var __pvBars = [];
var __setProgress0 = setProgress;
setProgress = function(frac){
  __setProgress0.apply(null, arguments);
  var w = (frac == null) ? null : Math.max(0, Math.min(1, frac));
  __pvBars.forEach(function(p){
    if (w == null){ p.hidden = true; p.firstElementChild.style.width = '0%'; }
    else { p.hidden = false; p.firstElementChild.style.width = Math.round(w * 100) + '%'; }
  });
  if (w == null) __pvBars = [];
};

var __buildPdf0 = buildPdf;
buildPdf = function(onlyIds){
  __pvBars = [];
  var ids = (onlyIds && onlyIds.length) ? onlyIds : state.files.map(function(f){ return f.id; });
  ids.forEach(function(id){
    var c = document.getElementById('card-' + id);
    var p = c ? c.querySelector('.pvprog') : null;
    if (p){ p.hidden = false; p.firstElementChild.style.width = '4%'; __pvBars.push(p); }
  });
  function clearBars(){
    __pvBars.forEach(function(p){ p.firstElementChild.style.width = '100%'; });
    setTimeout(function(){ __pvBars.forEach(function(p){ p.hidden = true; p.firstElementChild.style.width = '0%'; }); __pvBars = []; }, 500);
  }
  return __buildPdf0.apply(null, arguments).then(function(r){ clearBars(); return r; },
                                                 function(e){ __pvBars.forEach(function(p){ p.hidden = true; p.firstElementChild.style.width='0%'; }); __pvBars = []; throw e; });
};

/*printseq-js-end*/
"""

OLD_HINT = 'هيتعمل ملف واحد فيه كل الملفات — نافذة طباعة واحدة.'
NEW_HINT = ('الطباعة بتمشي ملف ملف: كل ملف بيتفتح في نافذة طباعة لوحده، ومش بيبدأ اللي بعده غير لما تأكد إنك طبعت اللي قبله. '
            '«تنزيل PDF» و«إرسال إلى واتساب» بيفضلوا ملف واحد مجمع للإرسال.')


def strip_block(src, start, end):
    i, j = src.find(start), src.find(end)
    if i >= 0 and j > i:
        return src[:i] + src[j + len(end):].lstrip('\n'), True
    return src, False


def main_iife_close(src):
    m = re.search(r'<script(?![^>]*src=)[^>]*>', src)
    if not m:
        return -1
    k = src.find('</script>', m.end())
    if k < 0:
        return -1
    return src.rfind('})();', m.end(), k)


NEW_CARD_HTML = r'''function cardHTML(f){
  var c = f.cfg || DEF;
  var h = '<div class="fhead"><span class="nm" title="' + esc(f.name) + '">' + esc(f.name) + '</span>';
  h += '<button type="button" class="x" data-act="rm" title="إزالة">✕</button></div>';
  if (f.error){ return h + '<div class="fhint bad">' + esc(f.error) + '</div>'; }
  h += '<div class="fset">';
  h += '<div class="fr"><span class="fl">تحجيم الصفحة</span>' + segHTML('sizing', [['fit','بطول الصفحة كامله'],['multiple','متعدد'],['booklet','كتيب']], c.sizing) + '</div>';
  h += '<div class="fld" data-show="multiple"><span class="fl-inline">عدد الصفحات في الورقة</span><select data-fld="nup">'
     + '<option value="1">1 في الورقة</option><option value="2">2 في الورقة</option><option value="4">4 في الورقة</option>'
     + '</select></div>';
  h += '<div class="fr"><span class="fl">الطباعة</span>' + segHTML('duplex', [['simplex','وجه واحد'],['duplex','وجه وظهر']], c.duplex) + '</div>';
  h += '<div class="fr"><span class="fl">الألوان</span>' + segHTML('colour', [['color','ألوان'],['bw','أبيض وأسود']], c.colour) + '</div>';
  h += '</div>';
  h += '<div class="pcard"><label class="pcard-h"><span>إعدادات إضافية للمحترفين</span><input type="checkbox" class="padv"></label>';
  h += '<div class="pcard-b" hidden>';
  h += '<div class="fr"><span class="fl">اتجاه القراءة</span>' + segHTML('dir', [['rtl','من اليمين'],['ltr','من الشمال']], (c.dir === 'ltr' ? 'ltr' : 'rtl')) + '</div>';
  h += '<div class="fr"><span class="fl">الصفحات</span>' + segHTML('pageMode', [['all','الكل'],['range','نطاق محدد']], (c.pageMode === 'range' ? 'range' : 'all')) + '<input type="text" class="rg-inline" data-fld="range" value="' + esc(c.range) + '" placeholder="مثال: 1-5, 8"' + (c.pageMode === 'range' ? '' : ' hidden') + '></div>';
  h += '<div class="fr"><span class="fl">اتجاه الورق</span>' + segHTML('orient', [['landscape','أفقي'],['portrait','رأسي']], (c.orient === 'portrait' ? 'portrait' : 'landscape')) + '</div>';
  h += '</div></div>';
  h += '<div class="pvbar"><span class="pvcnt"></span><div class="pvnav">'
     + '<button type="button" class="pvb" data-act="next" aria-label="التالي">\u2039</button>'
     + '<button type="button" class="pvb" data-act="prev" aria-label="السابق">\u203A</button>'
     + '</div></div>';
  h += '<div class="pvwrap"><div class="preview"></div><div class="pvprog" hidden><i></i></div></div>';
  h += '<div class="fsum">'
     + '<div class="fs-i"><b>0</b><span>إجمالي الصفحات</span></div>'
     + '<div class="fs-i"><b>0</b><span>عدد الأوجه</span></div>'
     + '<div class="fs-i"><b>0</b><span>عدد الورق من المكنة</span></div>'
     + '<div class="fs-row"><span class="fs-rate"></span><span class="fs-total"></span></div>'
     + '</div>';
  return h;
}
'''


def swap(src, start, end, block):
    i, j = src.find(start), src.find(end)
    if i >= 0 and j > i:
        return src[:i] + block.strip('\n') + '\n' + src[j + len(end):].lstrip('\n')
    return None


NAMES_JS = r"""/* ذيل الاسم: اللون - الطباعة - التحجيم، وبعدها المقاس أو النطاق لو مش افتراضي */
function printSettingsTail(cfg){
  cfg = cfg || {};
  var parts = [];
  parts.push(cfg.colour === 'bw' ? 'ابيض واسود' : 'ألوان');
  parts.push(cfg.duplex === 'simplex' ? 'وجه واحد' : 'وش وظهر');
  parts.push(sizingWord(cfg.sizing));
  if ((cfg.paper || 'A4') !== 'A4') parts.push(cfg.paper);
  if (cfg.pageMode === 'range' && String(cfg.range || '').trim()) parts.push('صفحات ' + String(cfg.range).trim());
  return parts.join(' - ');
}
/* ملف واحد لوحده: اسمه الأصلي وبعده إعداداته */
function printFileBase(name, cfg){
  var nm = cleanName(name) || 'ملف الطباعة';
  return nm.replace(/\.pdf$/i, '') + ' - ' + printSettingsTail(cfg);
}
/* ملف مجمع: عدد الملفات وبعده إعداداتها */
function printSetBase(count, cfg){
  return 'عدد ' + count + ' ملف - ' + printSettingsTail(cfg);
}
/* تركيب الملف المجمع: بلوك لكل إعدادات، وبداية كل بلوك بصفحته في الملف */
function mergedBlocks(){
  var plan = state.plan || buildPlan();
  var gs = (plan.groups || []).filter(function(g){ return !g.error && g.sides && g.sides.length; });
  var blocks = [];
  gs.forEach(function(g){
    var sig = settingsSig(g.cfg) + '|' + (g.cfg.paper || 'A4');
    var last = blocks[blocks.length - 1];
    if (last && last.sig === sig){ last.n++; last.sheets += (g.sheets || 0); }
    else blocks.push({ sig:sig, n:1, sheets:(g.sheets || 0), cfg:g.cfg });
  });
  return blocks;
}

function mergedComposition(){
  var blocks = mergedBlocks();
  if (!blocks.length) return '';
  var out = [], startSheet = 1;
  blocks.forEach(function(b, i){
    var tail = printSettingsTail(b.cfg);
    if (i === 0) out.push((i + 1) + '. عدد ' + b.n + ' ملف - ' + tail);
    else out.push((i + 1) + '. من صفحة ' + startSheet + ' - ' + b.n + ' ملف - ' + tail);
    startSheet += b.sheets;
  });
  return out.join('\n');
}

function mergedShortName(){
  var blocks = mergedBlocks();
  var files = state.files.filter(function(f){ return !f.error; });
  if (!blocks.length) return 'ملف الطباعة.pdf';
  if (files.length === 1) return printFileBase(files[0].name, blocks[0].cfg) + '.pdf';
  if (blocks.length === 1) return printSetBase(files.length, blocks[0].cfg) + '.pdf';
  return 'عدد ' + files.length + ' ملف - إعدادات مختلفة.pdf';
}
"""

DL_JS = r"""/* التنزيل: كل الملفات في ملف واحد دايمًا، بالترتيب، وكل ملف بإعداداته */
function dlSave(name, blob){
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
}

function dlAll(){
  if (state.busyDl) return;
  var files = state.files.filter(function(f){ return !f.error; });
  if (!files.length){ setStatus('err', 'لسه مفيش ملفات. ارفع ملف PDF الأول.'); return; }
  state.busyDl = true;
  setBusy(true);
  setStatus('info', 'جاري تجهيز ملف واحد فيه ' + files.length + ' ملفات…');
  setProgress(0);
  buildPdf(files.map(function(f){ return f.id; })).then(function(res){
    if (res.fails && res.fails.length) showFails(res.fails);
    var name = mergedShortName();
    var comp = mergedComposition();
    dlSave(name, res.blob);
    setProgress(null);
    state.busyDl = false;
    setBusy(false);
    var blocksN = mergedBlocks().length;
    setStatus('ok', 'اتنزّل ملف واحد باسم «' + esc(name) + '» فيه ' + files.length + ' ملفات.'
      + (blocksN > 1 ? ('<div style="margin-top:6px;font-size:12px;line-height:1.9;text-align:right;">التركيب:<br>' + esc(comp).replace(/\n/g, '<br>') + '</div>') : ''));
  }).catch(function(err){
    setProgress(null);
    state.busyDl = false;
    setBusy(false);
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تجهيز الملف.');
  });
}

$('#btnDl').onclick = function(){ dlAll(); };"""


IMG_JS = r"""/* ---------- رفع صور دفعة واحدة -> ملف PDF واحد ---------- */
function isImg(f){ return /^image\//i.test(f.type || '') || /\.(jpe?g|png|webp|bmp)$/i.test(f.name || ''); }

function addPicked(list){
  var arr = Array.prototype.slice.call(list || []);
  if (!arr.length) return Promise.resolve();
  var pdfs = [], imgs = [];
  arr.forEach(function(f){ (isImg(f) ? imgs : pdfs).push(f); });
  var chain = pdfs.length ? addFiles(pdfs) : Promise.resolve();
  if (imgs.length) chain = chain.then(function(){ return addImageBatch(imgs); });
  return chain;
}

function imgEl(file){
  return new Promise(function(res, rej){
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function(){ URL.revokeObjectURL(url); res(img); };
    img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error('صورة مش مقروءة')); };
    img.src = url;
  });
}

function imgCanvas(img, maxSide){
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  var k = Math.min(1, maxSide / Math.max(w, h));
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  var ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function addImageBatch(files){
  var rec = { id: ++state.seq, name:('عدد ' + files.length + ' صورة'), pages:0, pdf:null, error:null, cfg:newCfg() };
  state.files.push(rec);
  renderCards(); syncCard(rec);
  setStatus('info', 'جاري تحويل ' + files.length + ' صورة لملف PDF…');
  setProgress(0);
  var PDFLibRef = PDFLib;
  return PDFLibRef.PDFDocument.create().then(function(doc){
    var chain = Promise.resolve();
    files.forEach(function(file, idx){
      chain = chain.then(function(){
        setStatus('info', 'تحويل الصور: ' + (idx + 1) + ' من ' + files.length + '…');
        setProgress(idx / files.length);
        return imgEl(file).then(function(img){
          var c = imgCanvas(img, 2200);
          return new Promise(function(res){ c.toBlob(function(b){ res(b); }, 'image/jpeg', 0.82); });
        }).then(function(blob){
          return blob.arrayBuffer().then(function(buf){ return doc.embedJpg(buf); });
        }).then(function(emb){
          var W = 595.28, H = 841.89, M = 18;
          var k = Math.min((W - 2 * M) / emb.width, (H - 2 * M) / emb.height);
          var w = emb.width * k, h = emb.height * k;
          var page = doc.addPage([W, H]);
          page.drawImage(emb, { x:(W - w) / 2, y:(H - h) / 2, width:w, height:h });
        });
      });
    });
    return chain.then(function(){ return doc.save(); });
  }).then(function(bytes){
    var blob = new Blob([bytes], { type:'application/pdf' });
    return blob.arrayBuffer().then(function(buf){
      return pdfjsLib.getDocument({ data:new Uint8Array(buf) }).promise;
    });
  }).then(function(pdf){
    rec.pdf = pdf;
    rec.pages = pdf.numPages;
    rec.error = null;
    setProgress(null);
    renderCards(); syncCardsAll(); refresh();
    if (typeof renderPreview === 'function') renderPreview();
    setStatus('ok', 'اتعمل ملف PDF فيه ' + rec.pages + ' صورة باسم «' + rec.name + '».');
  }).catch(function(err){
    rec.error = 'تعذّر تحويل الصور';
    setProgress(null);
    renderCards(); refresh();
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تحويل الصور.');
  });
}
"""


JS = JS.replace('/*printseq-js-end*/', IMG_JS + '\n/*printseq-js-end*/')


WA_NAME_JS = r"""function waFileName(grp){
  var base = (grp.ids && grp.ids.length > 1)
    ? printSetBase(grp.ids.length, grp.cfg || {})
    : printFileBase(grp.names[0] || 'ملف', grp.cfg || {});
  base = cleanName(base).replace(/[\\/:*?"<>|]+/g, '-').replace(/^[.\s]+|[.\s]+$/g, '');
  return (base || 'ملف الطباعة') + '.pdf';
}

"""

WA_SEND_JS = r"""function waSend(){
  if (!state.files.length){ setStatus('err', 'لسه مفيش ملفات جاهزة للإرسال.'); return; }
  var files = state.files.filter(function(f){ return !f.error; });
  if (!files.length){ setStatus('err', 'لسه مفيش ملفات جاهزة للإرسال.'); return; }
  waNoteClear();
  setStatus('info', 'جاري تجهيز الملف للإرسال…');
  setProgress(0);
  buildPdf(files.map(function(f){ return f.id; })).then(function(res){
    setProgress(null);
    if (res.fails && res.fails.length) showFails(res.fails);
    var name = mergedShortName();
    var comp = mergedComposition();
    var blocksN = mergedBlocks().length;
    var caption = 'طلب طباعة — مكتبة مكس';
    if (blocksN > 1) caption += '\n' + comp;
    var _pl = state.plan || buildPlan();
    caption += '\nعدد الورق: ' + (_pl.totalSheets || 0) + ' ورقة (' + (_pl.totalSides || 0) + ' وجه)';
    var file = new File([res.blob], name, { type:'application/pdf' });
    var can = false;
    try { can = !!(navigator.canShare && navigator.canShare({ files:[file] })); } catch(e){ can = false; }
    if (can){
      navigator.share({ files:[file], text:caption, title:'طلب طباعة — مكتبة مكس' }).then(function(){
        setStatus('ok', 'اتفتحت قائمة المشاركة — الملف «' + esc(name) + '» مع التركيب في نفس الرسالة.');
      }).catch(function(err){
        if (err && err.name === 'AbortError'){ setStatus(null); return; }
        waSaveFile(file); waOpenChat(caption);
        setStatus('err', 'المشاركة مش مقبولة هنا — الملف اتنزّل، ارفقه في واتساب.');
      });
      return;
    }
    waSaveFile(file);
    waOpenChat(caption);
    setStatus('err', 'المتصفح ده مش بيشارك الملفات — الملف اتنزّل، ارفقه في واتساب.');
  }).catch(function(err){
    setProgress(null);
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تجهيز الملف.');
  });
}"""


WA_PANEL_JS = r"""function waPanelShow(grps){
  var p = $('#waPanel');
  if (!p) return;
  if (!grps.length){ p.classList.remove('on'); p.innerHTML = ''; return; }
  var multi = grps.length > 1;
  var html = '<div class="wah">' + (multi
      ? ('ده الملف 1 من ' + grps.length + ' — إعدادات الطباعة مختلفة، فكل ملف بيتبعت لوحده. ارجع للصفحة وابعت التاني.')
      : ('ده الملف الوحيد من ' + state.files.length + ' ملفات — إعدادات الطباعة واحدة، فالملفات كلها في ملف واحد.')) + '</div>';
  grps.forEach(function(grp, i){
    html += '<div class="war">'
         + '<div class="wainfo"><b>' + esc(waFileName(grp)) + '</b>'
         + '<span>' + grp.sheets + ' ورقة • ' + money(grp.amount) + ' جنيه</span></div>'
         + '<button type="button" class="btn wa sm" data-wa="' + i + '">📤 إرسال'
         + (multi ? (' الملف ' + (i + 1) + ' من ' + grps.length) : '') + '</button></div>';
  });
  p.innerHTML = html;
  p.classList.add('on');
  Array.prototype.forEach.call(p.querySelectorAll('[data-wa]'), function(b){
    b.onclick = function(){
      var i = parseInt(b.getAttribute('data-wa'), 10) || 0;
      waShare(grps[i]).catch(function(){});
    };
  });
}"""


def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()
    orig = src

    out = swap(src, '/*printseq-css-start*/', '/*printseq-css-end*/', CSS)
    if out is None:
        k = src.find('</style>')
        if k < 0:
            sys.exit('no </style> found')
        out = src[:k] + CSS + src[k:]
    src = out

    out = swap(src, '<!--printseq-start-->', '<!--printseq-end-->', HTML)
    if out is None:
        anchor = '<div class="wap" id="waPanel"></div>'
        k = src.find(anchor)
        if k < 0:
            sys.exit('no waPanel anchor found')
        out = src[:k] + HTML + src[k:]
    src = out

    # الكود لازم يكون جوه سكريبت الصفحة الأساسي (اللي فيه state)، مش جوه سكريبت السلة
    src, _ = strip_block(src, '/*printseq-js-start*/', '/*printseq-js-end*/')
    k = main_iife_close(src)
    if k < 0:
        sys.exit('no main script IIFE close found')
    src = src[:k] + JS.strip('\n') + '\n' + src[k:]

    # زر الواتساب بقى بيقول إنه بيبعت الملف نفسه من قائمة المشاركة
    src = src.replace('>📤 إرسال إلى واتساب المكتبة</button>', '>📤 ابعت الملف على واتساب</button>')

    # تنويه الدمج: بيتكلم عن الملف الواحد، وبيظهر مع أي أكتر من ملف
    src = src.replace('كل الملفات اندمجت في ملف واحد للإرسال، والمكتبة هتسلمك كل ملف لوحده عادي. ودا اوبشن سحري لمنع الأخطاء.',
                      'كل الملفات اندمجت في ملف واحد للإرسال، والمكتبة بتطبع كل ملف بإعداداته اللي جوه التركيب. ودا أوبشن سحري لمنع الأخطاء.')
    src = src.replace('el.hidden = !(ready.length > 1 && waGroups().length === 1);', 'el.hidden = !(ready.length > 1);')




    # الصور: القبول والتحويل لملف PDF واحد
    src = src.replace('accept="application/pdf,.pdf"', 'accept="application/pdf,.pdf,image/*"', 1)
    src = src.replace("addFiles(input.files).then(function(){ input.value = '';",
                      "addPicked(input.files).then(function(){ input.value = '';", 1)


    # ---- إرسال كل الملفات في رسالة واتساب واحدة + طابور لو المتصفح رفض ----
    old_map = """      map[k] = { key:k, ids:[], names:[], sheets:0, sides:0, amount:0, sizings:[],
                 duplex:(g.cfg.duplex === 'simplex' ? 'simplex' : 'duplex'),
                 colour:(g.cfg.colour === 'bw' ? 'bw' : 'color') };"""
    new_map = """      map[k] = { key:k, ids:[], names:[], sheets:0, sides:0, amount:0, sizings:[], cfg:g.cfg,
                 duplex:(g.cfg.duplex === 'simplex' ? 'simplex' : 'duplex'),
                 colour:(g.cfg.colour === 'bw' ? 'bw' : 'color') };"""
    if old_map in src:
        src = src.replace(old_map, new_map, 1)

    i_fn = src.find('function waFileName(grp){')
    if i_fn >= 0:
        j_fn = src.find('function waSaveFile(file){', i_fn)
        if j_fn > i_fn:
            src = src[:i_fn] + WA_NAME_JS + src[j_fn:]

    old_send = """function waSend(){
  var grps = waGroups();
  if (!grps.length){ setStatus('err', 'لسه مفيش ملفات جاهزة للإرسال.'); return; }
  waNoteClear();
  waPanelShow(grps);
  if (grps.length === 1) waShare(grps[0]).catch(function(){});
}"""
    if old_send in src:
        src = src.replace(old_send, WA_SEND_JS, 1)



    # تنظيف: شيل كود الطابور القديم لو موجود
    qs = src.find('var waQueue = { on:false, i:0, items:[] };')
    if qs >= 0:
        qadv = src.find('function waQueueAdvance(){', qs)
        if qadv > qs:
            qend = src.find('\n}\n', qadv)
            if qend > qadv:
                src = src[:qs] + WA_SEND_JS.strip('\n') + '\n' + src[qend + 3:]

    # كل ملف بزرار إرسال ظاهر تحت بعضه + ملاحظة فوقهم
    for fname in ('function waPanelShow(grps){', 'function waSend(){'):
        fi = src.find(fname)
        if fi >= 0:
            fe = src.find('\n}\n', fi)
            if fe > fi:
                repl = WA_PANEL_JS if 'waPanelShow' in fname else WA_SEND_JS
                src = src[:fi] + repl.strip('\n') + '\n' + src[fe + 3:]

    # ---- أسماء الملفات وزر التنزيل (بيتعادوا كل مرة من غير تكرار) ----
    src = re.sub(r"/\* تركيب الملف المجمع.*?function mergedShortName\(\)\{.*?\n\}\n", "", src, flags=re.S)
    for pat in (r"function printSettingsTail\(cfg\)\{.*?\n\}\n",
                r"function printFileBase\(name, cfg\)\{.*?\n\}\n",
                r"function printSetBase\(count, cfg\)\{.*?\n\}\n"):
        src = re.sub(pat, "", src, flags=re.S)
    for junk in ("/* اسم الملف: الاسم الأصلي - طريقة الطباعة - اللون - مقاس الورق - الصفحات لو نطاق */\n",
                 "/* ذيل الاسم: اللون - الطباعة - التحجيم، وبعدها المقاس أو النطاق لو مش افتراضي */\n",
                 "/* ملف واحد لوحده: اسمه الأصلي وبعده إعداداته */\n",
                 "/* ملف مجمع: عدد الملفات وبعده إعداداتها */\n"):
        src = src.replace(junk, "")

    names_anchor = "  return 'طباعه ' + colour + ' - ' + duplex + ' - ' + sizingWord(cfg.sizing);\n}"
    if names_anchor in src:
        src = src.replace(names_anchor, names_anchor + "\n" + NAMES_JS, 1)

    old_out = """    var base = settingsName(set.cfg);
    if (set.ids.length > 1) base = 'ملف مجمع به عدد ' + set.ids.length + ' ملف - ' + base;
    return { key:k, ids:set.ids, name: cleanName(base) + '.pdf' };"""
    new_out = """    var nm = '';
    for (var fi = 0; fi < state.files.length; fi++){ if (state.files[fi].id === set.ids[0]){ nm = state.files[fi].name; break; } }
    if (set.ids.length > 1) nm = (cleanName(nm).replace(/\.pdf$/i, '') || 'ملف') + ' + ' + (set.ids.length - 1) + ' ملف';
    return { key:k, ids:set.ids, name: printFileBase(nm, set.cfg) + '.pdf' };"""
    if old_out in src:
        src = src.replace(old_out, new_out, 1)

    old_pseq = """    var name = (cleanName(g.name) || ('ملف ' + (pseq.i + 1))).replace(/\.pdf$/i, '') + '.pdf';"""
    new_pseq = """    var name = printFileBase(g.name || ('ملف ' + (pseq.i + 1)), g.cfg) + '.pdf';"""
    if old_pseq in src:
        src = src.replace(old_pseq, new_pseq, 1)

    old_dl = """$('#btnDl').onclick = function(){
  ensureBuilt().then(function(b){
    var list = (state.builts && state.builts.length) ? state.builts : [b];
    list.forEach(function(item, i){
      setTimeout(function(){
        var a = document.createElement('a');
        a.href = item.url; a.download = item.name;
        document.body.appendChild(a); a.click(); a.remove();
      }, i * 800);
    });
  }).catch(function(){});
};"""

    dl_start = src.find('/* تنزيل')
    dl_marker = "$('#btnDl').onclick = function(){ dlAll(); };"
    dl_end = src.find(dl_marker)
    if dl_start >= 0 and dl_end > dl_start:
        src = src[:dl_start] + DL_JS + src[dl_end + len(dl_marker):]
    elif old_dl in src:
        src = src.replace(old_dl, DL_JS, 1)


    # ترتيب كارته الملف في «ثالثا» زي ما اتطلب
    start = src.find('function cardHTML(f){')
    if start >= 0:
        end = src.find('\n}\n', start)
        if end > start:
            src = src[:start] + NEW_CARD_HTML + src[end + 3:]

    if OLD_HINT in src:
        src = src.replace(OLD_HINT, NEW_HINT)
    else:
        src = re.sub(r'(<p class="hint" style="text-align:center;margin-top:12px;">)(?!' + re.escape(NEW_HINT) + r')(.*?)(</p>)',
                     lambda m: m.group(1) + NEW_HINT + m.group(3), src, count=1, flags=re.S)

    src = re.sub(r'\n{3,}', '\n\n', src)

    if src == orig:
        print('nothing to change')
        return
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html patched: one file at a time, next only after confirmation')


if __name__ == '__main__':
    main()
