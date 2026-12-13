# -*- coding: utf-8 -*-
"""Item 2 follow-up 2: one card per upload.

- ignores a 0-byte file object (the file picker hands over the file before its
  bytes are attached, so the same pick can arrive twice)
- blocks the same file (name+size) while it is still being converted, and for a
  short window after it started
Idempotent.
"""
import os, sys

TARGET = 'print.html'
SRC = 'print.html'

OLD = """var RECENT_PICK = {};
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
  if (!arr.length) return Promise.resolve();
  return Promise.all(arr.map(fileKind)).then(function(kinds){"""

NEW = """var RECENT_PICK = {};
var INFLIGHT = {};
function pickKey(f){ return String(f.name || '') + '|' + String(f.size || 0); }
function dropDuplicatePicks(list){
  var now = Date.now(), out = [];
  list.forEach(function(f){
    if (!f.size) return;                                  /* ملف من غير بايتات: مش ملف حقيقي */
    var key = pickKey(f);
    if (INFLIGHT[key]) return;                            /* نفس الملف بيتحول دلوقتي */
    if (RECENT_PICK[key] && (now - RECENT_PICK[key]) < 12000) return;
    RECENT_PICK[key] = now;
    out.push(f);
  });
  return out;
}
function pickHold(arr){
  arr.forEach(function(f){ var k = pickKey(f); INFLIGHT[k] = (INFLIGHT[k] || 0) + 1; });
}
function pickRelease(arr){
  arr.forEach(function(f){
    var k = pickKey(f), n = (INFLIGHT[k] || 1) - 1;
    if (n <= 0) delete INFLIGHT[k]; else INFLIGHT[k] = n;
  });
}
function addPicked(list){
  var arr = dropDuplicatePicks(Array.prototype.slice.call(list || []));
  if (!arr.length){
    var all = Array.prototype.slice.call(list || []);
    if (all.length && all.every(function(f){ return !f.size; })){
      setStatus('err', '\u0627\u0644\u0645\u0644\u0641 \u0645\u0634 \u0645\u0642\u0631\u0648\u0621 \u2014 \u062c\u0631\u0651\u0628 \u062a\u0631\u0641\u0639\u0647 \u062a\u0627\u0646\u064a.');
    }
    return Promise.resolve();
  }
  pickHold(arr);
  var work = Promise.all(arr.map(fileKind)).then(function(kinds){"""

TAIL_OLD = """    if (office.length) chain = chain.then(function(){ return addOfficeBatch(office); });
    return chain;
  });
}"""

TAIL_NEW = """    if (office.length) chain = chain.then(function(){ return addOfficeBatch(office); });
    return chain;
  });
  return work.then(function(r){ pickRelease(arr); return r; }, function(e){ pickRelease(arr); throw e; });
}"""


def main():
    src = open(SRC, encoding='utf-8').read()
    if 'pickHold' in src:
        print('already patched, nothing to do')
        return 0
    assert src.count(OLD) == 1, 'dedupe block: %d' % src.count(OLD)
    src = src.replace(OLD, NEW)
    assert src.count(TAIL_OLD) == 1, 'addPicked tail: %d' % src.count(TAIL_OLD)
    src = src.replace(TAIL_OLD, TAIL_NEW)
    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes): one card per upload' % (TARGET, len(src.encode('utf-8'))))
    return 0


sys.exit(main())
