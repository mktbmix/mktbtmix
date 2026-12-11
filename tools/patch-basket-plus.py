"""Basket plus buttons and print lines in the basket.

Three things, all additive:

1. print.html: a basket button with a plus sits next to the WhatsApp send
   button. Pressing it puts the current print job into the basket as invoice
   lines: one line per distinct print configuration, each showing its own
   calculation, and the same configuration repeated adds to its own line's
   quantity instead of making a second line.
2. Product pages: the existing basket button (which carries the plus) is placed
   next to the WhatsApp order button instead of under it, in a row that wraps on
   a narrow phone instead of breaking.
3. basket.html: shows each line's own calculation under its name, and keeps the
   total as the sum of the lines.

Run from the repository root by .github/workflows/patch-basket-plus.yml.
Safe to re-run: each part is replaced, not duplicated.
"""
import glob
import re

# ---------------------------------------------------------------- print.html

PRINT_BLOCK = '''<!--basketplus-start-->
<style id="basketplus-css">
.btnrow{display:flex;gap:8px;align-items:stretch;flex-wrap:nowrap;}
.btnrow .btn{flex:1 1 auto;min-width:0;}
.btnplus{
  flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;
  min-width:44px;padding:0 12px;border-radius:12px;border:1.5px solid #16a34a;
  background:#fff7ed;color:#16a34a;font-family:'Cairo',sans-serif;font-weight:700;
  font-size:13px;cursor:pointer;-webkit-tap-highlight-color:transparent;
}
.btnplus:hover{background:#16a34a;color:#fff;}
.btnplus svg{width:19px;height:19px;}
.pb-toast{
  position:fixed;left:50%;transform:translateX(-50%) translateY(-140%);
  bottom:14px;background:#065f46;color:#fff;font-family:'Cairo',sans-serif;
  font-weight:700;font-size:13px;padding:9px 16px;border-radius:10px;z-index:99999;
  transition:transform .25s ease;max-width:92vw;text-align:center;
}
.pb-toast.on{transform:translateX(-50%) translateY(0);}
</style>
<script id="basketplus-js">
(function(){
  var KEY='mktb_cart';
  function get(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
  function put(c){try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}paint()}
  function paint(){
    var c=get(),n=c.length,el=document.querySelector('.pnav-basket .bcount');
    if(el){if(n>0){el.textContent=n;el.style.display='block';}else{el.style.display='none';}}
  }
  function toast(msg){
    var t=document.getElementById('pbToast');
    if(!t){t=document.createElement('div');t.id='pbToast';t.className='pb-toast';document.body.appendChild(t);}
    t.textContent=msg;t.className='pb-toast on';
    setTimeout(function(){t.className='pb-toast';},3200);
  }
  function num(n){var v=Math.round(n*100)/100;return String(v).replace(/\\.00$/,'');}

  /* one line per distinct print configuration; repeats add to the same line */
  function addPrint(){
    var plan=(typeof state!=='undefined'&&state.plan)?state.plan:null;
    if(!plan||!plan.groups||!plan.groups.length){toast('مفيش ملفات جاهزة للطباعة لسه');return;}
    var c=get(),added=0,skipped=0;
    plan.groups.forEach(function(g){
      if(g.error){skipped++;return;}
      var rate=rateOf(g.cfg.sizing,g.cfg.colour,g.cfg.duplex);
      var simplex=isSimplex(g.cfg);
      var units=simplex?(g.sides.length||0):(g.sheets||0);
      if(!(rate>0)||!(units>0)){skipped++;return;}
      var total=rate*units;
      var pages=g.pageCount||units;
      var colour=(g.cfg.colour==='bw')?'أبيض وأسود':'ألوان';
      var sides=(g.cfg.duplex==='simplex')?'وش فقط':'وش وظهر';
      var name='طباعة '+pages+' صفحات '+colour+' '+sides;
      var detail=num(rate)+'ج × '+units+' '+(simplex?'وجه':'ورقة')+' = '+num(total)+' جنيه';
      var key='print|'+g.cfg.sizing+'|'+g.cfg.colour+'|'+g.cfg.duplex+'|'+rate+'|'+units+'|'+total;
      var found=null,i;
      for(i=0;i<c.length;i++){if(c[i].id===key){found=c[i];break;}}
      if(found){found.q+=1;}
      else{c.push({id:key,name:name,detail:detail,price:total,q:1,img:'',kind:'print'});}
      added++;
    });
    if(!added){toast('مفيش حساب طباعة جاهز بعد ما تحدد الصفحات والألوان');return;}
    put(c);
    toast('اتضافت للسلة: '+added+' بند طباعة'+(skipped?' · '+skipped+' ملف مش جاهز':''));
  }

  function mount(){
    var wa=document.getElementById('btnWa');
    if(!wa||document.getElementById('btnAddPrint'))return;
    var row=document.createElement('div');
    row.className='btnrow';
    wa.parentNode.insertBefore(row,wa);
    row.appendChild(wa);
    var b=document.createElement('button');
    b.type='button';b.id='btnAddPrint';b.className='btnplus';
    b.title='أضف الطباعة للسلة';
    b.setAttribute('aria-label','أضف الطباعة للسلة');
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg><span>+</span>';
    b.addEventListener('click',addPrint);
    row.appendChild(b);
    paint();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
</script>
<!--basketplus-end-->
'''

# ------------------------------------------------------- product pages (p/*)

PRODUCT_BLOCK = '''<!--basketplus-start-->
<style id="basketplus-css">
.orderrow{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap;margin:0 0 8px;}
.orderrow .order{flex:1 1 auto;margin:0;}
.orderrow .addbasket{flex:0 0 auto;}
@media(max-width:380px){.orderrow .order{flex:1 1 100%;}.orderrow .addbasket{flex:1 1 100%;}}
</style>
<script id="basketplus-js">
(function(){
  function mount(){
    var a=document.querySelector('a.order'), b=document.getElementById('addBtn');
    if(!a||!b||a.parentNode!==b.parentNode)return;
    if(a.parentNode.classList.contains('orderrow'))return;
    var row=document.createElement('div');
    row.className='orderrow';
    a.parentNode.insertBefore(row,a);
    row.appendChild(a); row.appendChild(b);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
</script>
<!--basketplus-end-->
'''

# ------------------------------------------------------------- basket.html

BASKET_CSS = '''<!--basketplus-start-->
<style id="basketplus-css">
.inv-det{display:block;font-size:11px;font-weight:600;color:#64748b;margin-top:2px;}
.itm .det{font-size:10.5px;font-weight:600;color:#64748b;margin-top:2px;line-height:1.5;}
</style>
<!--basketplus-end-->'''

OLD_ROW = """    rows+='<div class="inv-row"><span>'+esc(it.name)+' × '+it.q+'</span><span class="dots"></span><b>'+line+' ج</b></div>'+"""
NEW_ROW = """    rows+='<div class="inv-row"><span>'+esc(it.name)+(it.detail?'<span class="inv-det">'+esc(it.detail)+'</span>':'')+' × '+it.q+'</span><span class="dots"></span><b>'+line+' ج</b></div>'+"""

OLD_CARD = """      '<div class="nm">'+esc(it.name)+'</div><div class="pr">'+line+' ج</div>'+"""
NEW_CARD = """      '<div class="nm">'+esc(it.name)+'</div>'+(it.detail?'<div class="det">'+esc(it.detail)+'</div>':'')+'<div class="pr">'+line+' ج</div>'+"""


def put_block(html, block):
    html = re.sub(r'<!--basketplus-start-->.*?<!--basketplus-end-->\s*', '', html, flags=re.S)
    return html.replace('</body>', block + '</body>', 1)


def patch_print():
    page = 'print.html'
    with open(page, encoding='utf-8') as f:
        html = f.read()
    html = put_block(html, PRINT_BLOCK)
    with open(page, 'w', encoding='utf-8') as f:
        f.write(html)
    print('print.html: basket plus in place')


def patch_products():
    n = 0
    for page in sorted(glob.glob('p/*.html')):
        with open(page, encoding='utf-8') as f:
            html = f.read()
        if 'id="addBtn"' not in html:
            continue
        html = put_block(html, PRODUCT_BLOCK)
        with open(page, 'w', encoding='utf-8') as f:
            f.write(html)
        n += 1
    print('product pages patched:', n)


def patch_basket():
    page = 'basket.html'
    with open(page, encoding='utf-8') as f:
        html = f.read()
    html = re.sub(r'<!--basketplus-start-->.*?<!--basketplus-end-->\s*', '', html, flags=re.S)
    changed = 0
    if OLD_ROW in html:
        html = html.replace(OLD_ROW, NEW_ROW, 1)
        changed += 1
    if OLD_CARD in html:
        html = html.replace(OLD_CARD, NEW_CARD, 1)
        changed += 1
    html = html.replace('</body>', BASKET_CSS + '\n</body>', 1)
    with open(page, 'w', encoding='utf-8') as f:
        f.write(html)
    print('basket.html: lines with a calculation shown:', changed, 'of 2')


# ------------------------------------------------------------ BookClac.html

BOOK_BADGE_OLD = 'var n=0;for(var i=0;i<c.length;i++)n+=(c[i].q||1);'
BOOK_BADGE_NEW = 'var n=c.length;'

BOOK_ADD_OLD = """    if(found){found.q=item.qty;found.price=price;found.name=item.title;}
    else cart.push({id:id,name:item.title,price:price,img:'',q:item.qty,note:''});"""

BOOK_ADD_NEW = """    var det=price+'ج × '+item.qty+' = '+(Math.round(price*item.qty*100)/100)+' جنيه (بعد خصم 15%)';
    if(found){found.q=item.qty;found.price=price;found.name=item.title;found.detail=det;}
    else cart.push({id:id,name:item.title,price:price,img:'',q:item.qty,note:'',detail:det});"""


def patch_books():
    page = 'BookClac.html'
    with open(page, encoding='utf-8') as f:
        html = f.read()
    before = html
    html = html.replace(BOOK_BADGE_OLD, BOOK_BADGE_NEW)
    html = html.replace('for(i=0;i<c.length;i++)n+=(c[i].q||1);', 'n=c.length;')
    if BOOK_ADD_OLD in html:
        html = html.replace(BOOK_ADD_OLD, BOOK_ADD_NEW, 1)
    if html != before:
        with open(page, 'w', encoding='utf-8') as f:
            f.write(html)
        print('BookClac.html: book lines carry their own calculation')
    else:
        print('BookClac.html: already patched')


def main():
    patch_books()
    patch_basket()
    patch_products()
    patch_print()


if __name__ == '__main__':
    main()
