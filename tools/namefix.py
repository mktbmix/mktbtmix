#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One PDF per print-method block, each file named by its own settings, for both
«تنزيل PDF» and «إرسال على واتساب». The page's own functions are replaced in
place, because page code lives in its own scope and an outside script cannot
reach it. Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

MARK = '/*namefix-v2*/'

HELPERS = MARK + r'''
/* كل طريقة طباعة = ملف واحد باسم إعداداته، سواء نزّلته أو بعتّه واتساب */
function nfPlan(){ return state.plan || buildPlan(); }
function nfCfgFor(id){
  var gs = (nfPlan().groups || []);
  for (var i = 0; i < gs.length; i++){ if (gs[i].id === id) return gs[i].cfg; }
  return DEF;
}
function nfBlocks(){
  var plan = nfPlan(), order = [], map = {};
  (plan.groups || []).forEach(function(g){
    if (g.error || !g.sides || !g.sides.length) return;
    var k = settingsSig(g.cfg);
    if (!map[k]){ map[k] = { key:k, ids:[], names:[], cfg:g.cfg, sheets:0, sides:0 }; order.push(k); }
    var b = map[k];
    b.ids.push(g.id);
    b.names.push(cleanName(g.name) || ('ملف ' + (b.names.length + 1)));
    b.sheets += (g.sheets || 0);
    b.sides += (g.sides.length || 0);
  });
  return order.map(function(k){ return map[k]; });
}
/* ملف لوحده: اسمه الأصلي + ذيل الإعدادات. أكتر من ملف: عدد N ملف + ذيل الإعدادات */
function nfBase(b){
  return (b.ids.length > 1) ? printSetBase(b.ids.length, b.cfg) : printFileBase(b.names[0], b.cfg);
}
'''

NEW_DL = r'''function dlAll(){
  if (state.busyDl) return;
  var blocks = nfBlocks();
  if (!blocks.length){ setStatus('err', 'لسه مفيش ملفات. ارفع ملف PDF الأول.'); return; }
  state.busyDl = true;
  setBusy(true);
  setProgress(0);
  var done = [], failed = [], i = 0;
  function step(){
    if (i >= blocks.length){
      state.busyDl = false;
      setBusy(false);
      setProgress(null);
      var msg = 'اتنزّل ' + done.length + ' من ' + blocks.length + ' ملف';
      if (failed.length) msg += ' · ' + failed.length + ' مش جاهز: ' + failed.join('، ');
      setStatus(done.length ? 'ok' : 'err', msg + '.');
      return;
    }
    var b = blocks[i++];
    var nm = nfBase(b);
    setStatus('info', 'جاري تجهيز «' + nm + '» (' + i + ' من ' + blocks.length + ')…');
    setProgress((i - 1) / blocks.length);
    buildPdf(b.ids).then(function(res){
      if (res.fails && res.fails.length) showFails(res.fails);
      var name = nm + '.pdf';
      dlSave(name, res.blob);
      done.push(name);
      setStatus('info', 'اتنزّل ' + done.length + ' من ' + blocks.length + '…');
      setTimeout(step, 700);
    }).catch(function(){
      failed.push(nm);
      setTimeout(step, 300);
    });
  }
  step();
}'''

NEW_WA = r'''function waFileName(grp){
  var cfg = grp.cfg || nfCfgFor(grp.ids[0]);
  var base = (grp.ids.length > 1) ? printSetBase(grp.ids.length, cfg) : printFileBase(grp.names[0], cfg);
  base = cleanName(base).replace(/[\\/:*?"<>|]+/g, '-').replace(/^[.\s]+|[.\s]+$/g, '');
  return (base || 'ملف الطباعة') + '.pdf';
}'''

NEW_SETS = r'''function outSets(){
  return nfBlocks().map(function(b){ return { key:b.key, ids:b.ids, name: nfBase(b) + '.pdf' }; });
}'''


def func_span(src, name):
    i = src.find('function ' + name + '(')
    if i < 0:
        return None
    j = src.find('{', i)
    if j < 0:
        return None
    depth = 0
    k = j
    while k < len(src):
        c = src[k]
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return (i, k + 1)
        k += 1
    return None


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src

    # drop an earlier out-of-scope version of this patch, if present
    src = re.sub(r'<script>\s*/\*namefix-v1\*/.*?<!--namefix-end-->\n', '', src, flags=re.S)

    for name, new in (('dlAll', NEW_DL), ('waFileName', NEW_WA), ('outSets', NEW_SETS)):
        span = func_span(src, name)
        if not span:
            sys.exit('print.html: %s() not found' % name)
        src = src[:span[0]] + new + src[span[1]:]

    if MARK not in src:
        i = src.find('function dlAll(')
        if i < 0:
            sys.exit('print.html: anchor for helpers not found')
        src = src[:i] + HELPERS + '\n' + src[i:]

    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: per-settings file names for download and WhatsApp')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
