#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Containment fix + overflow diagnostic for print.html.
Idempotent: the block is replaced between its own markers."""

import io, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'print.html')

BLOCK = """<!--ovfix-start-->
<style id="ovfix-css">
html,body{width:100%;max-width:100%;overflow-x:hidden;-webkit-text-size-adjust:100%;text-size-adjust:100%;}
.ovwrap{display:flex;flex:1 1 100%;flex-direction:column;align-items:center;width:100%;max-width:100vw;min-width:0;overflow-x:hidden;position:relative;}
.ovwrap *{min-width:0;}
.ovwrap .file,.ovwrap .pcard,.ovwrap .preview,.ovwrap .status,.ovwrap .fails,.ovwrap .mergenote{max-width:100%;box-sizing:border-box;}
.ovwrap .preview{width:100%;max-width:100%;contain:paint;overflow-x:auto;}
.ovwrap .preview canvas,.ovwrap .preview img,.ovwrap .preview iframe{width:100%!important;max-width:100%!important;height:auto;}
CLEAN = '0f2caba'
def show(path):
    return subprocess.check_output(['git', 'show', '%s:%s' % (CLEAN, path)])
open('print.html', 'wb').write(show('print.html'))
open('tools/ovfix.py', 'wb').write(show('tools/ovfix.py'))
print('restored print.html and tools/ovfix.py from', CLEAN)
