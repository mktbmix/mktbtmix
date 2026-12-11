import glob, re, os

CART_SVG = ('<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" '
            'stroke-linecap="round" stroke-linejoin="round">'
            '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/>'
            '<circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>')

PNav = re.compile(r'<div class="pnav[^"]*">.*?</div>', re.S)
PIN = re.compile(r'(<div class="header-tools-side" title="تثبيت أو فك تثبيت الهيدر".*?</div>)', re.S)
HEADER = re.compile(r'<header[^>]*>')
CARD = re.compile(r'<div class="card"(\s[^>]*)?>')

CSS_EXTRA = (
    '<style id="pnavplacecss">'
    '.pnav.inbar{position:static;top:auto;right:auto;margin:0;flex:0 0 auto;}'
    '.pnav.inhead{position:absolute;top:6px;right:8px;z-index:50;}'
    'header{position:relative;}'
    '.pnav.incard{position:absolute;top:8px;right:8px;z-index:50;}'
    '.card{position:relative;}'
    '</style>'
)

BASKET_ADD_CSS = (
    '<style id="bkaddcss">'
    '.bkadd{width:38px;height:38px;flex:0 0 auto;border-radius:50%;background:#fff;border:1.5px solid #16a34a;'
    'color:#16a34a;display:inline-flex;align-items:center;justify-content:center;position:relative;cursor:pointer;'
    'margin-inline-start:8px;vertical-align:middle;}'
    '.bkadd .plus{position:absolute;bottom:-2px;left:-2px;width:15px;height:15px;border-radius:50%;background:#16a34a;'
    'color:#fff;font-size:12px;font-weight:700;line-height:15px;text-align:center;font-family:Cairo,sans-serif;}'
    '.bkadd.added{background:#16a34a;color:#fff;}'
    '.bkadd.added .plus{display:none;}'
    '</style>'
)

BASKET_ADD_JS = """<script id="bkaddjs">
function mktbImgURL(p){if(!p)return '';var u=String(p).trim();if(/^https?:/i.test(u))return u;
  return 'https://mktbmix.github.io/mktbtmix/'+u.replace(/^\\.\\.\\//,'').replace(/^\\.\\//,'').replace(/^\\//,'');}
function mktbPaintBadge(){try{var c=JSON.parse(localStorage.getItem('mktb_cart')||'[]'),n=0,i;
  for(i=0;i<c.length;i++)n+=(c[i].q||1);
  var b=document.querySelector('.pnav-basket .bcount');if(b&&n>0){b.textContent=n;b.style.display='block';}}catch(e){}}
function addSelectionToBasket(btn){
  var sel=(typeof globalExcelData!=='undefined'?globalExcelData:[]).filter(function(i){return i.selected&&i.qty>0});
  if(!sel.length){alert('اختار الكتب الأول من القائمة');return;}
  var cart=[];try{cart=JSON.parse(localStorage.getItem('mktb_cart')||'[]')}catch(e){cart=[]}
  sel.forEach(function(item){
    var id='bk'+item.id,found=null,i;
    for(i=0;i<cart.length;i++){if(cart[i].id===id){found=cart[i];break;}}
    var price=Number(item.discountPrice||item.originalPrice||0);
    if(found){found.q=item.qty;found.price=price;found.name=item.title;}
    else cart.push({id:id,name:item.title,price:price,img:'',q:item.qty,note:''});
  });
  try{localStorage.setItem('mktb_cart',JSON.stringify(cart))}catch(e){}
  mktbPaintBadge();
  if(btn){btn.classList.add('added');setTimeout(function(){btn.classList.remove('added');},1400);}
}
mktbPaintBadge();
</script>"""

ADD_BTN = ('<button type="button" class="bkadd" onclick="addSelectionToBasket(this)" aria-label="أضف للسلة">'
           + CART_SVG + '<span class="plus">+</span></button>')


def place_pnav(html, name):
    m = PNav.search(html)
    if not m:
        return html, 'no pnav'
    block = m.group(0)
    html = html[:m.start()] + html[m.end():]

    inner = re.sub(r'^<div class="pnav[^"]*">', '', block)[:-len('</div>')]

    if PIN.search(html):
        new = '<div class="pnav inbar">' + inner + '</div>'
        html = PIN.sub(lambda mm: new + '\n        ' + mm.group(1), html, count=1)
        mode = 'header bar (flex)'
    elif HEADER.search(html):
        new = '<div class="pnav inhead">' + inner + '</div>'
        html = HEADER.sub(lambda mm: mm.group(0) + new, html, count=1)
        mode = 'header (absolute)'
    else:
        new = '<div class="pnav incard">' + inner + '</div>'
        mm = CARD.search(html)
        if not mm:
            return html, 'no target found'
        tag = mm.group(0)
        if 'style=' in tag:
            newtag = tag.replace('style="', 'style="position:relative;', 1)
        else:
            newtag = tag[:-1] + ' style="position:relative">'
        html = html[:mm.start()] + newtag + new + html[mm.end():]
        mode = 'card (absolute)'
    if 'pnavplacecss' not in html:
        html = html.replace('</body>', CSS_EXTRA + '\n</body>', 1)
    return html, mode


def add_books_basket(html):
    if 'addSelectionToBasket' in html:
        return html, 'already'
    m = re.search(r'(<button class="btn-action btn-whatsapp[^>]*onclick="sendLibraryWhatsApp\(\)">.*?</button>)', html, re.S)
    if not m:
        return html, 'no whatsapp button'
    html = html[:m.end()] + '\n            ' + ADD_BTN + html[m.end():]
    if 'bkaddcss' not in html:
        html = html.replace('</head>', BASKET_ADD_CSS + '\n</head>', 1)
    html = html.replace('</body>', BASKET_ADD_JS + '\n</body>', 1)
    return html, 'added'


for path in sorted(glob.glob('*.html')):
    if path == 'basket.html':
        continue
    with open(path, encoding='utf-8') as fh:
        html = fh.read()
    if 'pnav-basket' not in html:
        print('skip (no top bar):', path)
        continue
    orig = html
    html, mode = place_pnav(html, path)
    note = ''
    if path in ('BookStore.html', 'BookClac.html'):
        html, note = add_books_basket(html)
    if html != orig:
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(html)
        print('patched:', path, '| placement:', mode, '| books basket:', note)
    else:
        print('unchanged:', path, '|', mode, note)
