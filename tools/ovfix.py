import re, os, sys

TARGET = os.environ.get('OVFIX_TARGET', 'print-test.html')
SRC = 'print.html'

def main():
    src = open(SRC, encoding='utf-8').read()
    if 'class="fr szrow"' in src:
        print('already patched, nothing to do')
        return 0

    changed = []

    # 1) the static settings row in section 2 (the file has two copies of the markup)
    pat = re.compile(
        r'<div class="fr"><span class="fl">تحجيم الصفحة</span>'
        r'(<div class="seg" data-bact="sizing">.*?</div>)</div>'
        r'\s*\n\s*<div class="fld" id="bNupRow" hidden>(.*?)</div>'
    )
    def sub_bulk(m):
        return ('<div class="fr szrow"><span class="fl">تحجيم الصفحة</span>' + m.group(1) +
                '<span class="fld sznup" id="bNupRow" hidden>' + m.group(2) + '</span></div>')
    src, n = pat.subn(sub_bulk, src)
    assert n == 2, 'bulk row: expected 2, got %d' % n
    changed.append('bulk row x%d' % n)

    # 2) the per-file card template (two copies of cardHTML)
    old_open = '\'<div class="fr"><span class="fl">تحجيم الصفحة</span>\' + segHTML('
    new_open = '\'<div class="fr szrow"><span class="fl">تحجيم الصفحة</span>\' + segHTML('
    assert src.count(old_open) == 2, 'card open: %d' % src.count(old_open)

    old_nup_line = ('  h += \'<div class="fld" data-show="multiple"><span class="fl-inline">'
                    'عدد الصفحات في الورقة</span><select data-fld="nup">\'\n')
    assert src.count(old_nup_line) == 2, 'card nup line: %d' % src.count(old_nup_line)
    src = src.replace(old_nup_line, '')

    old_tail = '\'</div>\';'
    new_tail = ('\'<span class="fld sznup" data-show="multiple"><span class="fl-inline">'
                'عدد الصفحات في الورقة</span><select data-fld="nup">\'')
    assert src.count('], c.sizing) + ' + old_tail) == 2, 'card tail: %d' % src.count('], c.sizing) + ' + old_tail)
    src = src.replace('], c.sizing) + ' + old_tail, '], c.sizing) + ' + new_tail)
    src = src.replace(old_open, new_open)

    old_close = '\'</select></div>\';'
    assert src.count(old_close) == 2, 'card close: %d' % src.count(old_close)
    src = src.replace(old_close, '\'</select></span></div>\';')
    changed.append('card template x2')

    # 3) layout css for the merged row
    css = (
        '<style id="szrowcss">\n'
        '/* «عدد الصفحات في الورقة» بقى جوه سطر «تحجيم الصفحة» */\n'
        '.fr.szrow{margin-top:0;}\n'
        '.fr.szrow .sznup{margin-top:0;display:flex;align-items:center;gap:6px;flex:0 1 auto;min-width:0;}\n'
        '.fr.szrow .sznup .fl-inline{margin-inline-end:0;font-size:10px;white-space:nowrap;}\n'
        '.fr.szrow .sznup select{flex:0 1 auto;max-width:120px;min-width:0;height:28px;padding:0 6px;font-size:10.5px;}\n'
        '.fld.sznup[hidden]{display:none!important;}\n'
        '@media(max-width:520px){\n'
        '  .fr.szrow{display:flex;flex-wrap:wrap;gap:4px 8px;}\n'
        '  .fr.szrow .fl{order:0;flex:0 0 auto;font-size:10px;min-width:0;}\n'
        '  .fr.szrow .sznup{order:1;flex:1 1 auto;justify-content:flex-start;gap:4px;}\n'
        '  .fr.szrow .sznup .fl-inline{font-size:9px;}\n'
        '  .fr.szrow .sznup select{font-size:9.5px;height:26px;max-width:96px;padding:0 4px;}\n'
        '  .fr.szrow .seg{order:2;flex:1 1 100%;}\n'
        '}\n'
        '</style>\n'
    )
    anchor = '<!--ovfix-start-->'
    assert src.count(anchor) == 1, 'anchor: %d' % src.count(anchor)
    src = src.replace(anchor, css + anchor)
    changed.append('css')

    open(TARGET, 'w', encoding='utf-8').write(src)
    print('wrote %s (%d bytes); changes: %s' % (TARGET, len(src.encode('utf-8')), ', '.join(changed)))
    if TARGET == 'print.html' and os.path.exists('print-test.html'):
        os.remove('print-test.html')
        print('removed print-test.html')
    return 0

sys.exit(main())
