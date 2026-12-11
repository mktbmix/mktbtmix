#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One PDF per print-method block, each file named by its own settings, for both
«تنزيل PDF» and «إرسال على واتساب». Single-file block keeps the file's own name
plus the settings tail; a block of several files is «عدد N ملف - …». Idempotent."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

JS = r'''
/*namefix-v1*/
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
/* اسم الملف من إعداداته هو: ملف واحد = اسمه الأصلي + ذيل الإعدادات، وأكتر من واحد = عدد N ملف */
function nfBase(b){
  return (b.ids.length > 1) ? printSetBase(b.ids.length, b.cfg) : printFileBase(b.names[0], b.cfg);
}

/* تنزيل: ملف واحد لكل طريقة طباعة، باسم إعداداته */
dlAll = function(){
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
};

/* واتساب: نفس التجميع، والاسم من إعدادات نفس الملف */
var nfWaGroupsOld = waGroups;
waGroups = function(){
  var gs = nfWaGroupsOld();
  gs.forEach(function(g){ g.cfg = nfCfgFor(g.ids[0]); });
  return gs;
};
waFileName = function(grp){
  var base = nfBase(grp);
  base = cleanName(base).replace(/[\\/:*?"<>|]+/g, '-').replace(/^[.\s]+|[.\s]+$/g, '');
  return (base || 'ملف الطباعة') + '.pdf';
};

/* نفس الاسم في نافذة الفتح والطباعة */
var nfOutSetsOld = outSets;
outSets = function(){
  var sets = nfOutSetsOld();
  sets.forEach(function(s){
    var nm = '';
    for (var i = 0; i < state.files.length; i++){ if (state.files[i].id === s.ids[0]){ nm = state.files[i].name; break; } }
    s.name = nfBase({ ids:s.ids, names:[cleanName(nm) || 'ملف'], cfg:nfCfgFor(s.ids[0]) }) + '.pdf';
  });
  return sets;
};
'''

BLOCK = '<script>\n' + JS.strip() + '\n</script>\n<!--namefix-end-->\n'


def main():
    with io.open(PAGE, 'r', encoding='utf-8') as f:
        src = f.read()
    before = src
    src = re.sub(r'<script>\s*/\*namefix-v1\*/.*?<!--namefix-end-->\n', '', src, flags=re.S)
    if '</body>' not in src:
        sys.exit('print.html: </body> not found')
    src = src.replace('</body>', BLOCK + '</body>', 1)
    if src != before:
        with io.open(PAGE, 'w', encoding='utf-8') as f:
            f.write(src)
        print('print.html: per-settings file names for download and WhatsApp')
    else:
        print('print.html: already applied')


if __name__ == '__main__':
    main()
