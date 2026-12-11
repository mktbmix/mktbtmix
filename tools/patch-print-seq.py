#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Print one file at a time on print.html.

Adds a step-by-step print panel: one file is the current one, its print window
opens on a tap, «الملف التالي» only appears after that file was opened, and a
counter says which file of how many. Safe to re-run: every piece is replaced
between its own markers.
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
.pseq-note{font-size:11.5px;color:#065f46;line-height:1.9;margin-top:9px;}
/*printseq-css-end*/
"""

HTML = """<!--printseq-start-->
<div class="pseq" id="pseq">
  <div class="pseq-h"><b id="pseqTitle"></b><span id="pseqSub"></span></div>
  <div class="pseq-name" id="pseqName"></div>
  <div class="pseq-meta" id="pseqMeta"></div>
  <div class="pseq-row"><button type="button" class="btn dark" id="pseqPrint">\U0001f5a8\ufe0f \u0627\u0641\u062a\u062d \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u0637\u0628\u0627\u0639\u0629</button></div>
  <div class="pseq-row" id="pseqNextRow" hidden><button type="button" class="btn primary" id="pseqNext">\u0627\u0644\u0645\u0644\u0641 \u0627\u0644\u062a\u0627\u0644\u064a \u2190</button></div>
  <div class="pseq-steps" id="pseqSteps"></div>
  <div class="pseq-note">\u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0645\u0644\u0641 \u0645\u0644\u0641: \u0643\u0644 \u0645\u0644\u0641 \u0628\u064a\u062a\u0641\u062a\u062d \u0644\u0648\u062d\u062f\u0647 \u0641\u064a \u0646\u0627\u0641\u0630\u0629 \u0637\u0628\u0627\u0639\u062a\u0647\u060c \u0648\u0645\u0634 \u0647\u064a\u0646\u0641\u0639 \u062a\u0641\u062a\u062d \u0627\u0644\u0644\u064a \u0628\u0639\u062f\u0647 \u063a\u064a\u0631 \u0644\u0645\u0627 \u062a\u062e\u0644\u0635\u0647.</div>
</div>
<!--printseq-end-->
"""

JS = r"""/*printseq-js-start*/
/* ---------- الطباعة ملف ملف بالترتيب ---------- */
var pseq = { on:false, i:0, done:{}, urls:{}, busy:false };

function pseqGroups(){
  var plan = state.plan || buildPlan();
  return (plan.groups || []).filter(function(g){ return !g.error && g.sides && g.sides.length; });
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
  var g = grps[pseq.i], n = grps.length, isDone = !!pseq.done[g.id];

  $('#pseqTitle').textContent = 'الملف ' + (pseq.i + 1) + ' من ' + n;
  $('#pseqSub').textContent = isDone ? '✅ اتفتح للطباعة' : 'جاهز للطباعة';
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
  pb.textContent = (isDone ? '🖨️ افتح نافذة الطباعة تاني' : '🖨️ افتح نافذة الطباعة');

  var nr = $('#pseqNextRow');
  if (isDone){
    nr.hidden = false;
    $('#pseqNext').textContent = (pseq.i + 1 < n)
      ? ('الملف التالي ← (' + (pseq.i + 2) + ' من ' + n + ')')
      : '✅ خلصت الطباعة';
  } else {
    nr.hidden = true;
  }

  var html = '';
  for (var i = 0; i < n; i++){
    var done = !!pseq.done[grps[i].id];
    var cls = done ? 'done' : (i === pseq.i ? 'now' : '');
    html += '<span class="' + cls + '">' + (done ? '✓ ' : '') + 'ملف ' + (i + 1) + '</span>';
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
  pseq.on = true; pseq.i = 0; pseq.done = {};
  setStatus('info', 'الطباعة بتمشي ملف ملف — الملف 1 من ' + grps.length + ' جاهز.');
  pseqRender();
  pseqScroll();
}

function pseqPrintNow(){
  if (pseq.busy) return;
  var grps = pseqGroups();
  var g = grps[pseq.i];
  if (!g){ setStatus('err', 'مفيش ملف جاهز في الخطوة دي.'); return; }

  /* النافذة تتفتح من نفس الضغطة عشان المتصفح ميمنعهاش */
  var win = window.open('', '_blank');
  pseq.busy = true;
  pseqRender();
  setStatus('info', 'جاري تجهيز «' + esc(g.name) + '» (' + (pseq.i + 1) + ' من ' + grps.length + ')…');

  buildPdf([g.id]).then(function(res){
    if (res.fails && res.fails.length) showFails(res.fails);
    if (pseq.urls[g.id]){ try { URL.revokeObjectURL(pseq.urls[g.id]); } catch(e){} }
    var url = URL.createObjectURL(res.blob);
    pseq.urls[g.id] = url;

    if (win){ try { win.location.href = url; } catch(e){ try { win.close(); } catch(e2){} win = null; } }

    if (win){
      setTimeout(function(){ try { win.focus(); win.print(); } catch(e){} }, 1400);
      setStatus('ok', 'فتحت «' + esc(g.name) + '» في نافذة الطباعة — ده الملف ' + (pseq.i + 1) + ' من ' + grps.length
        + '. اطبع الملف، وبعدها دوس «الملف التالي».');
    } else {
      var a = document.createElement('a');
      a.href = url; a.download = (cleanName(g.name) || 'ملف الطباعة') + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setStatus('err', 'المتصفح منع نافذة الطباعة، فالملف ' + (pseq.i + 1) + ' من ' + grps.length
        + ' اتنزّل على جهازك. اطبعه، وبعدها دوس «الملف التالي».');
    }
    pseq.done[g.id] = true;
    pseq.busy = false;
    pseqRender();
  }).catch(function(err){
    pseq.busy = false;
    if (win){ try { win.close(); } catch(e){} }
    setStatus('err', (err && err.message) ? esc(err.message) : 'تعذّر تجهيز الملف ده.');
    pseqRender();
  });
}

function pseqNext(){
  var grps = pseqGroups();
  if (!grps.length){ pseqClose(); return; }
  var g = grps[pseq.i];
  if (!g || !pseq.done[g.id]) return;   /* مش هينفع تعدي قبل ما الملف الحالي يتفتح */
  if (pseq.i + 1 >= grps.length){
    setStatus('ok', 'خلصت الطباعة — ' + grps.length + ' من ' + grps.length + ' ملف. تقدر تنزّل نسخة أو تبعت الطلب للمكتبة.');
    pseqClose(true);
    return;
  }
  pseq.i++;
  setStatus('info', 'الملف ' + (pseq.i + 1) + ' من ' + grps.length + ' جاهز للطباعة.');
  pseqRender();
  pseqScroll();
}

function pseqClose(keepStatus){
  pseq.on = false;
  var box = $('#pseq');
  if (box) box.classList.remove('on');
  Object.keys(pseq.urls).forEach(function(k){ try { URL.revokeObjectURL(pseq.urls[k]); } catch(e){} });
  pseq.urls = {}; pseq.done = {}; pseq.i = 0; pseq.busy = false;
  if (!keepStatus) setStatus(null);
}

/* زر «فتح وطباعة» بقى بيفتح الخطوة الأولى بس */
$('#btnOpen').onclick = function(){ pseqOpen(); };
if ($('#pseqPrint')) $('#pseqPrint').onclick = function(){ pseqPrintNow(); };
if ($('#pseqNext')) $('#pseqNext').onclick = function(){ pseqNext(); };

/* أي تغيير في الملفات أو الإعدادات يعيد رسم الخطوة الحالية */
var _pseqRefresh = refresh;
refresh = function(){
  _pseqRefresh.apply(null, arguments);
  if (pseq.on) pseqRender();
};
/*printseq-js-end*/
"""

OLD_HINT = 'هيتعمل ملف واحد فيه كل الملفات — نافذة طباعة واحدة.'
NEW_HINT = ('الطباعة بتمشي ملف ملف: كل ملف ليه نافذة طباعة لوحده، وبعد ما تخلصه دوس «الملف التالي». '
            '«تنزيل PDF» و«إرسال إلى واتساب» بيفضلوا ملف واحد مجمع للإرسال.')


def swap(src, start, end, block):
    i, j = src.find(start), src.find(end)
    if i >= 0 and j > i:
        return src[:i] + block.strip('\n') + '\n' + src[j + len(end):]
    return None


def main():
    with io.open(PAGE, encoding='utf-8') as f:
        src = f.read()
    orig = src

    # 1) CSS
    out = swap(src, '/*printseq-css-start*/', '/*printseq-css-end*/', CSS)
    if out is None:
        k = src.find('</style>')
        if k < 0:
            sys.exit('no </style> found')
        out = src[:k] + CSS + src[k:]
    src = out

    # 2) panel markup, right above the WhatsApp panel
    out = swap(src, '<!--printseq-start-->', '<!--printseq-end-->', HTML)
    if out is None:
        anchor = '<div class="wap" id="waPanel"></div>'
        k = src.find(anchor)
        if k < 0:
            sys.exit('no waPanel anchor found')
        out = src[:k] + HTML + src[k:]
    src = out

    # 3) the script, at the end of the page's main IIFE
    out = swap(src, '/*printseq-js-start*/', '/*printseq-js-end*/', JS)
    if out is None:
        k = src.rfind('})();')
        if k < 0:
            sys.exit('no closing IIFE found')
        out = src[:k] + JS + '\n' + src[k:]
    src = out

    # 4) the hint under the buttons no longer promises one print window
    if OLD_HINT in src:
        src = src.replace(OLD_HINT, NEW_HINT)

    if src == orig:
        print('nothing to change')
        return
    with io.open(PAGE, 'w', encoding='utf-8') as f:
        f.write(src)
    print('print.html patched: one file at a time')


if __name__ == '__main__':
    main()
