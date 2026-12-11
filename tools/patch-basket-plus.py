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

  /* سطر الطباعة بالصيغة المطلوبة:
     طباعة مستند — 9 صفحات — وش وظهر — أبيض وأسود — السعر 1.5 — العدد 5 ورقات — الإجمالي 7.5ج
     الأرقام بتتقرأ من حساب الطباعة الظاهر على الشاشة عن طريق الجسر اللي جوه الصفحة */
  function pname(ln,qty){
    return 'طباعة مستند — '+(ln.pages*qty)+' صفحات — '+ln.sides+' — '+ln.colour
      +' — السعر '+num(ln.rate)+' — العدد '+(ln.units*qty)+' ورقات — الإجمالي '+num(ln.total*qty)+'ج';
  }
  function pcalc(ln,qty){
    return num(ln.rate)+'ج × '+(ln.units*qty)+' ورقات = '+num(ln.total*qty)+'ج';
  }
  function addPrint(){
    var lines=[];
    if(typeof window.__mktbPrintLines==='function'){
      try{ lines=window.__mktbPrintLines()||[]; }catch(e){ lines=[]; }
    }
    if(!lines.length){
      var hasFiles=false;
      try{ var fl=document.getElementById('fileList'); hasFiles=!!(fl&&fl.children&&fl.children.length); }catch(e){}
      toast(hasFiles?'حدد الصفحات والألوان والطباعة عشان يتحسب السعر':'ارفع ملف PDF الأول — السعر بيتحسب من عدد الصفحات');
      return;
    }
    var c=get(),added=0,sum=0;
    lines.forEach(function(ln){
      var found=null,i;
      for(i=0;i<c.length;i++){if(c[i].id===ln.key){found=c[i];break;}}
      if(found){
        found.qty=(found.qty||1)+1;
        found.q=1;
        found.name=pname(ln,found.qty);
        found.detail=pcalc(ln,found.qty);
        found.price=ln.total*found.qty;
      }else{
        c.push({id:ln.key,name:pname(ln,1),detail:pcalc(ln,1),price:ln.total,q:1,qty:1,img:'',kind:'print'});
      }
      added++;sum+=ln.total;
    });
    put(c);
    toast('اتضافت للسلة: '+added+' بند طباعة · '+num(sum)+' جنيه');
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
.orderrow{display:flex;gap:8px;align-items:stretch;flex-wrap:nowrap;margin:0 0 8px;}
.orderrow .order{flex:1 1 auto;margin:0;min-width:0;}
.orderrow .addbasket{flex:0 0 auto;width:56px;min-width:56px;padding:0;margin:0;display:inline-flex;align-items:center;justify-content:center;font-size:0;}
.orderrow .addbasket svg{width:21px;height:21px;}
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
.inv-row b{white-space:nowrap;}
.inv-row>span:first-child{flex:1 1 auto;min-width:0;}
.itm .det{font-size:10.5px;font-weight:600;color:#64748b;margin-top:2px;line-height:1.5;}
</style>
<!--basketplus-end-->'''

OLD_ROW = """    rows+='<div class="inv-row"><span>'+esc(it.name)+(it.q>1?' × '+it.q:'')+'</span><span class="dots"></span><b>'+line+' ج</b></div>'+"""
NEW_ROW = """    rows+='<div class="inv-row"><span>'+esc(it.name)+(it.detail?'<span class="inv-det">'+esc(it.detail)+'</span>':'')+(it.q>1?' × '+it.q:'')+'</span><span class="dots"></span><b>'+line+' ج</b></div>'+"""

OLD_CARD = """      '<div class="nm">'+esc(it.name)+'</div><div class="pr">'+line+' ج</div>'+"""
NEW_CARD = """      '<div class="nm">'+esc(it.name)+'</div>'+(it.detail?'<div class="det">'+esc(it.detail)+'</div>':'')+'<div class="pr">'+line+' ج</div>'+"""


ROW_Q1 = """    rows+='<div class="inv-row"><span>'+esc(it.name)+(it.detail?'<span class="inv-det">'+esc(it.detail)+'</span>':'')+' × '+it.q+'</span><span class="dots"></span><b>'+line+' ج</b></div>'+"""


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
    elif ROW_Q1 in html:
        html = html.replace(ROW_Q1, NEW_ROW, 1)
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



# ------------------------------------------------------------ offers.html

OFFERS_BLOCK = """<!--basketplus-start-->
<style id="basketplus-css">
.game-row{display:flex;gap:8px;align-items:stretch;}
.game-row .game-btn{flex:1 1 auto;min-width:0;}
.card-plus{
  flex:0 0 auto;width:42px;min-width:42px;display:inline-flex;align-items:center;justify-content:center;
  border-radius:10px;border:1.5px solid #16a34a;background:#fff7ed;color:#16a34a;cursor:pointer;
  padding:0;-webkit-tap-highlight-color:transparent;
}
.card-plus:hover{background:#16a34a;color:#fff;}
.card-plus svg{width:18px;height:18px;}
.card-plus.done{background:#16a34a;color:#fff;}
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
  function num(v){var n=Math.round(v*100)/100;return String(n).replace(/\.00$/,'');}
  function lineFor(card){
    var name=(card.getAttribute('data-line')||'').trim()||((card.querySelector('h3')||{}).textContent||'صنف').trim();
    var sel=card.querySelector('select.nb-select');
    var mode='',price=0,detail='';
    if(sel&&sel.options&&sel.options.length){
      var o=sel.options[sel.selectedIndex];
      var unit=parseFloat(o.getAttribute('data-price')||0);
      var q=parseFloat(o.getAttribute('data-qty')||1);
      var show=parseFloat(o.getAttribute('data-show')||0)||unit*q;
      price=show;
      mode=(o.getAttribute('data-label')||'').trim();
      detail=(q>1)?(num(unit)+'ج × '+q+' قطع = '+num(show)+' جنيه'):(num(show)+'ج للقطعة');
    } else {
      var pe=card.querySelector('.game-price, .acc-price, .price, .pr');
      price=parseFloat(String(pe?pe.textContent:'').replace(/[^\d.]/g,''))||0;
      detail=num(price)+'ج للقطعة';
    }
    var t=card.querySelector('select.nb-type');
    if(t&&t.value){mode=mode?mode+' — '+t.value:t.value;}
    var img=card.querySelector('img');
    return {name:name,mode:mode,price:price,detail:detail,img:img?img.getAttribute('src'):''};
  }
  function add(btn){
    var card=btn.closest('.game-card')||btn.closest('.card2')||btn.closest('.card');
    if(!card)return;
    var L=lineFor(card);
    if(!(L.price>0))return;
    var id='card|'+(card.getAttribute('data-offer-id')||L.name)+'|'+L.mode;
    var c=get(),found=null,i;
    for(i=0;i<c.length;i++){if(c[i].id===id){found=c[i];break;}}
    if(found){found.q+=1;found.detail=L.detail;}
    else{c.push({id:id,name:L.name+(L.mode?' — '+L.mode:''),detail:L.detail,price:L.price,q:1,img:L.img,note:''});}
    put(c);
    btn.classList.add('done');
    setTimeout(function(){btn.classList.remove('done');},900);
  }
  function mount(){
    var links=document.querySelectorAll('a.game-btn[href*="wa.me"]');
    Array.prototype.forEach.call(links,function(a){
      if(a.parentNode&&a.parentNode.classList.contains('game-row'))return;
      var row=document.createElement('div');
      row.className='game-row';
      a.parentNode.insertBefore(row,a);
      row.appendChild(a);
      var b=document.createElement('button');
      b.type='button';b.className='card-plus';
      b.title='أضف للسلة';b.setAttribute('aria-label','أضف للسلة');
      b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>';
      b.addEventListener('click',function(){add(b);});
      row.appendChild(b);
    });
    paint();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);
  else mount();
})();
</script>
<!--basketplus-end-->
"""


def patch_offers():
    page = 'offers.html'
    with open(page, encoding='utf-8') as f:
        html = f.read()
    html = put_block(html, OFFERS_BLOCK)
    with open(page, 'w', encoding='utf-8') as f:
        f.write(html)
    print('offers.html: basket plus on the cards')


def main():
    patch_offers()
    patch_books()
    patch_basket()
    patch_products()
    patch_print()


if __name__ == '__main__':
    main()
