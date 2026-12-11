import glob, re

BACK = re.compile(r'<button type="button" class="pnav-btn" aria-label="الصفحة السابقة".*?</button>', re.S)

BASKET = (
    '<a class="pnav-btn pnav-basket" href="basket.html" aria-label="سلة المشتريات">'
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" '
    'stroke-linecap="round" stroke-linejoin="round">'
    '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/>'
    '<circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>'
    '<span class="bcount">0</span>'
    '<span class="pnav-tip">سلة المشتريات</span></a>'
)

CSS = (
    '<style id="pnavbasketcss">'
    '.pnav-basket{position:relative;border:1.5px solid #16a34a;color:#16a34a;}''.pnav-basket:hover{background:#16a34a;color:#fff;}'
    '.pnav-basket .plus{position:absolute;bottom:-2px;left:-2px;width:16px;height:16px;border-radius:50%;'
    'background:#16a34a;color:#fff;font-size:13px;font-weight:700;line-height:16px;text-align:center;'
    "font-family:'Cairo',sans-serif;}"
    '.pnav-basket .bcount{position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;border-radius:999px;'
    'background:#dc2626;color:#fff;font-size:11px;font-weight:700;line-height:18px;text-align:center;'
    "padding:0 4px;display:none;font-family:'Cairo',sans-serif;}"
    '</style>'
)

JS = (
    '<script>'
    '(function(){try{var c=JSON.parse(localStorage.getItem("mktb_cart")||"[]");var n=0;'
    'for(var i=0;i<c.length;i++)n+=(c[i].q||1);'
    'var b=document.querySelector(".pnav-basket .bcount");'
    'if(b&&n>0){b.textContent=n;b.style.display="block";}}catch(e){}})();'
    '</script>'
)

changed = []
for path in sorted(glob.glob('*.html')):
    with open(path, encoding='utf-8') as fh:
        html = fh.read()
    if 'pnav-basket' in html:
        print('skip (already done):', path)
        continue
    new, n = BACK.subn(BASKET, html)
    if n == 0:
        print('skip (no back button):', path)
        continue
    if '</body>' in new:
        new = new.replace('</body>', CSS + JS + '\n</body>', 1)
    else:
        new = new + CSS + JS
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(new)
    changed.append(path)
    print('patched:', path, 'buttons replaced:', n)

print('done. files changed:', len(changed))

# second pass: the top-bar basket is a plain basket, no plus badge
PNAV_PLUS = re.compile(r'(<a class="pnav-btn pnav-basket".*?)<span class="plus">\+</span>', re.S)
stripped = []
for path in sorted(glob.glob('*.html')):
    with open(path, encoding='utf-8') as fh:
        html = fh.read()
    if 'pnav-basket' not in html:
        continue
    new, n = PNAV_PLUS.subn(r'\1', html)
    if n:
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(new)
        stripped.append(path)
        print('plus removed:', path)
print('files without plus:', len(stripped))
