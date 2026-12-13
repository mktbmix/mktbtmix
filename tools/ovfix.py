# -*- coding: utf-8 -*-
"""Item 7 (speed): show the first preview page immediately, keep the source-page
raster cache across settings changes, and let the rest fill in behind.

Idempotent.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'

R = []

# 1) swap helper inside renderPreview
R.append(("""  var plan = state.plan || buildPlan();
  var PREVIEW_DPI = 40, CAP = 80, shown = 0;
  var chain = Promise.resolve();
  var swaps = [];""",
"""  var plan = state.plan || buildPlan();
  var PREVIEW_DPI = 40, CAP = 80, shown = 0;
  var chain = Promise.resolve();
  var swaps = [];
  /* أول ورقة تظهر لوحدها على طول، والباقي يكمّل وراها من غير ما يقفل الصفحة */
  function swapGroup(sw){
    if (!sw || sw.done) return;
    sw.done = true;
    sw.grid.innerHTML = '';
    while (sw.stage.firstChild) sw.grid.appendChild(sw.stage.firstChild);
    sw.card.classList.remove('updating');
    if (sw.grid.__kick) sw.grid.__kick();
  }""", 2))

# 2) register the group before the pages are drawn so the first page can be swapped in early
R.append(("""    var cells = [];
    g.sides.forEach(function(side){""",
"""    var cells = [];
    var sw = { card:card, grid:grid, stage:stage, done:false };
    swaps.push(sw);
    g.sides.forEach(function(side, si){""", 2))

# 3) after the first page is drawn, put it on screen and drop the faded state
R.append(("""        });
      });
    });

    swaps.push({ card:card, grid:grid, stage:stage });""",
"""        });
      });
      if (si === 0) chain = chain.then(function(){ if (token === state.token) swapGroup(sw); });
    });""", 2))

# 4) final pass just finishes whatever is left
R.append(("""  return chain.then(function(){
    if (token !== state.token) return;
    swaps.forEach(function(sw){
      sw.grid.innerHTML = '';
      while (sw.stage.firstChild) sw.grid.appendChild(sw.stage.firstChild);
      sw.card.classList.remove('updating');
      if (sw.grid.__kick) sw.grid.__kick();
    });
  }, function(err){""",
"""  return chain.then(function(){
    if (token !== state.token) return;
    swaps.forEach(swapGroup);
  }, function(err){""", 2))

# 5) keep the raster cache across settings changes
R.append(("""function invalidate(){
  revokeBuilt();
  state.thumbs.clear();
}""",
"""function invalidate(){
  /* مش بنمسح كاش رسم صفحات المصدر هنا: تغيير الإعدادات مش بيغيّر البكسلات دي */
  revokeBuilt();
}""", 2))

# 6) key the raster cache by the file's stable id, not its position
R.append(("""function getPageCanvas(fileIdx, pageNo, dpi){
  var key = fileIdx + ':' + pageNo + ':' + dpi;""",
"""function getPageCanvas(fileIdx, pageNo, dpi){
  var f0 = state.files[fileIdx];
  var key = (f0 ? f0.id : fileIdx) + ':' + pageNo + ':' + dpi;""", 2))

# 7) free the cache when a file leaves
R.append(("""function removeFile(f){
  state.files = state.files.filter(function(o){ return o.id !== f.id; });""",
"""function removeFile(f){
  state.files = state.files.filter(function(o){ return o.id !== f.id; });
  state.thumbs.clear();""", 2))


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'function swapGroup(sw)' in src:
        print('already patched, nothing to do')
        return 0
    for old, new, want in R:
        n = src.count(old)
        assert n == want, 'expected %d copies of %r, found %d' % (want, old[:50], n)
        src = src.replace(old, new)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): faster preview' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
