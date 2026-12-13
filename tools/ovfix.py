# -*- coding: utf-8 -*-
"""Item 2 follow-up: clean Arabic failure text + dedupe double-fired uploads.

Idempotent: exits without writing when both changes are already in place.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'

OLD_CATCH = """  }).catch(function(err){
    rec.error = (kind === 'pptx' ? '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0648\u064a\u0644 \u0645\u0644\u0641 PowerPoint \u2014 ' : '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0648\u064a\u0644 \u0645\u0644\u0641 Word \u2014 ') + ((err && err.message) ? err.message : '\u062e\u0637\u0648\u0629 \u063a\u064a\u0631 \u0645\u0639\u0631\u0648\u0641\u0629');"""

NEW_CATCH = """  }).catch(function(err){
    rec.error = (kind === 'pptx'
      ? '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0648\u064a\u0644 \u0645\u0644\u0641 PowerPoint. \u062c\u0631\u0651\u0628 \u062a\u062d\u0641\u0638\u0647 PDF \u0645\u0646 \u0627\u0644\u0643\u0645\u0628\u064a\u0648\u062a\u0631 \u0648\u062a\u0631\u0641\u0639\u0647.'
      : '\u062a\u0639\u0630\u0651\u0631 \u062a\u062d\u0648\u064a\u0644 \u0645\u0644\u0641 Word. \u062c\u0631\u0651\u0628 \u062a\u062d\u0641\u0638\u0647 PDF \u0645\u0646 \u0627\u0644\u0643\u0645\u0628\u064a\u0648\u062a\u0631 \u0648\u062a\u0631\u0641\u0639\u0647.');"""

OLD_PICK_HEAD = """function addPicked(list){
  var arr = Array.prototype.slice.call(list || []);
  if (!arr.length) return Promise.resolve();"""

NEW_PICK_HEAD = """/* \u0646\u0641\u0633 \u0627\u0644\u0645\u0644\u0641 \u0644\u0648 \u0627\u062a\u0631\u0641\u0639 \u0645\u0631\u062a\u064a\u0646 \u0641\u064a \u0646\u0641\u0633 \u0627\u0644\u0644\u062d\u0637\u0629 (\u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644 \u0628\u064a\u0628\u0639\u062a \u0627\u0644\u062a\u063a\u064a\u064a\u0631 \u0645\u0631\u062a\u064a\u0646) \u0628\u064a\u062a\u062d\u0633\u0628 \u0645\u0631\u0629 \u0648\u0627\u062d\u062f\u0629 */
var RECENT_PICK = {};
function dropDuplicatePicks(list){
  var now = Date.now(), out = [];
  list.forEach(function(f){
    var key = String(f.name || '') + '|' + String(f.size || 0);
    if (RECENT_PICK[key] && (now - RECENT_PICK[key]) < 4000) return;
    RECENT_PICK[key] = now;
    out.push(f);
  });
  return out;
}
function addPicked(list){
  var arr = dropDuplicatePicks(Array.prototype.slice.call(list || []));
  if (!arr.length) return Promise.resolve();"""


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'dropDuplicatePicks' in src and 'NEW_CATCH' not in src:
        pass
    done = ('dropDuplicatePicks' in src) and ("PowerPoint. \u062c\u0631\u0651\u0628" in src)
    if done:
        print('already patched, nothing to do')
        return 0
    assert src.count(OLD_CATCH) == 1, 'catch block: %d' % src.count(OLD_CATCH)
    src = src.replace(OLD_CATCH, NEW_CATCH)
    assert src.count(OLD_PICK_HEAD) == 1, 'addPicked head: %d' % src.count(OLD_PICK_HEAD)
    src = src.replace(OLD_PICK_HEAD, NEW_PICK_HEAD)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): clean Arabic errors + upload dedupe' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
