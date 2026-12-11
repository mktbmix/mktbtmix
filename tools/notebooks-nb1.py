"""كراسات ديزني الكبيرة لوكس — the first notebook offer in the new format.

Three jobs, each safe to re-run:
  1. write images/catalog/notebooks/nb-1-inside.jpg from tools/nb-1-inside.b64
  2. combine the cover grid and that inside page into images/catalog/notebooks/nb-1.webp
  3. put the قطاعي / جملة choice box on the card in offers.html and teach the
     basket script to use the chosen option

Run from the repository root by .github/workflows/notebooks-nb1.yml.
"""
import base64
import os

from PIL import Image, ImageDraw

SRC = 'images/catalog/notebooks'
B64 = 'tools/nb-1-inside.b64'
INSIDE = os.path.join(SRC, 'nb-1-inside.jpg')
COVER = os.path.join(SRC, 'radwan.jpeg')
OUT = os.path.join(SRC, 'nb-1.webp')
PAGE = 'offers.html'

SIZE = 800          # square canvas
PANEL = SIZE // 2   # cover grid on top, inside page underneath
BG = (255, 255, 255)
LINE = (226, 232, 240)


def decode_source():
    """Write the inside-page photo once; the b64 file is only the carrier."""
    if os.path.exists(INSIDE):
        return
    with open(B64, 'rb') as f:
        data = base64.b64decode(f.read())
    with open(INSIDE, 'wb') as f:
        f.write(data)
    print('wrote', INSIDE, len(data), 'bytes')


def fit(img, box_w, box_h):
    scale = min(box_w / img.width, box_h / img.height)
    w = max(1, int(img.width * scale))
    h = max(1, int(img.height * scale))
    return img.resize((w, h), Image.LANCZOS)


def compose():
    cover = fit(Image.open(COVER).convert('RGB'), SIZE, PANEL)
    inside = fit(Image.open(INSIDE).convert('RGB'), SIZE, PANEL)
    canvas = Image.new('RGB', (SIZE, SIZE), BG)
    canvas.paste(cover, ((SIZE - cover.width) // 2, (PANEL - cover.height) // 2))
    canvas.paste(inside, ((SIZE - inside.width) // 2, PANEL + (PANEL - inside.height) // 2))
    ImageDraw.Draw(canvas).line([(0, PANEL), (SIZE, PANEL)], fill=LINE, width=2)
    canvas.save(OUT, 'WEBP', quality=84, method=6)
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')


PRICE_OLD = (
    '          <div class="acc-price">15 جنيه</div>\n'
    '          <div class="nb-note">80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">جملة 13.5 جنيه · دستة 8 قطع 80 جنيه</div>\n'
)

PRICE_NEW = (
    '          <select class="nb-select" aria-label="اختار قطاعي ولا جملة" onchange="nbPick(this)">\n'
    '            <option value="single" data-price="15" data-qty="1" data-label="قطاعي" data-show="15">قطاعي — القطعة 15 جنيه</option>\n'
    '            <option value="dozen" data-price="10" data-qty="8" data-label="دستة 8 قطع" data-show="80">جملة — دستة 8 قطع بـ 80 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb1price">15 جنيه</div>\n'
    '          <div class="nb-note">80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
)

PICK_OLD = (
    "function nbPick(sel){\n"
    "  var card=sel.closest('.nb-card');\n"
    "  var o=sel.options[sel.selectedIndex];\n"
    "  var pr=card.querySelector('.acc-price');\n"
    "  if(pr)pr.textContent=o.getAttribute('data-price')+' جنيه';\n"
    "}"
)

PICK_NEW = (
    "function nbPick(sel){\n"
    "  var card=sel.closest('.nb-card');\n"
    "  var o=sel.options[sel.selectedIndex];\n"
    "  var pr=card.querySelector('.acc-price');\n"
    "  var v=o.getAttribute('data-show')||o.getAttribute('data-price');\n"
    "  if(pr)pr.textContent=v+' جنيه';\n"
    "}"
)

BRANCH_OLD = (
    "        var sel=card.querySelector('.nb-select');\n"
    "        if(sel&&sel.options.length){var o=sel.options[sel.selectedIndex];\n"
    "          cur.id=it.id+'-'+o.value;\n"
    "          cur.price=parseInt(o.getAttribute('data-price'),10)||it.price;\n"
    "          cur.name=it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+o.value+' ورقة';}"
)

BRANCH_NEW = (
    "        var sel=card.querySelector('.nb-select');\n"
    "        if(sel&&sel.options.length){var o=sel.options[sel.selectedIndex],lbl=o.getAttribute('data-label');\n"
    "          cur.id=it.id+'-'+o.value;\n"
    "          cur.price=parseInt(o.getAttribute('data-price'),10)||it.price;\n"
    "          cur.q=parseInt(o.getAttribute('data-qty'),10)||1;\n"
    "          cur.name=(lbl?it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+lbl:it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+o.value+' ورقة');}"
)

NOTES_OLD = (
    '          <div class="nb-note">80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">متوفر: مسطر / إنجليزي</div>\n'
)

NOTES_NEW = (
    '          <div class="nb-note">كراسة ديزني · 80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">حصريًا لأول مرة · 80 ورقة هنبيعها بسعر 60 ورقة</div>\n'
    '          <div class="nb-note nb-note2">جملة 13.5 جنيه للقطعة · دستة 8 قطع بـ 80 جنيه</div>\n'
    '          <div class="nb-note nb-note2">متوفر: مسطر / إنجليزي</div>\n'
)

ADD_OLD = "    if(f){f.q+=1}else{c.push(it)}"
ADD_NEW = "    if(f){f.q+=(it.q||1)}else{c.push(it)}"


def swap(html, old, new, label, sentinel):
    n = html.count(old)
    if n == 1:
        print('patched', label)
        return html.replace(old, new)
    if n == 0 and sentinel in html:
        print('already patched', label)
        return html
    raise SystemExit('cannot patch %s: found %d copies' % (label, n))


def patch_page():
    with open(PAGE, encoding='utf-8') as f:
        html = f.read()
    before = html
    html = swap(html, PRICE_OLD, PRICE_NEW, 'choice box', 'aria-label="اختار قطاعي ولا جملة"')
    html = swap(html, PICK_OLD, PICK_NEW, 'nbPick price', "var v=o.getAttribute('data-show')")
    html = swap(html, BRANCH_OLD, BRANCH_NEW, 'basket line', "cur.q=parseInt(o.getAttribute('data-qty')")
    html = swap(html, ADD_OLD, ADD_NEW, 'basket quantity', 'f.q+=(it.q||1)')
    html = swap(html, NOTES_OLD, NOTES_NEW, 'description notes', 'كراسة ديزني · 80 ورقة')
    if html != before:
        with open(PAGE, 'w', encoding='utf-8') as f:
            f.write(html)


def main():
    decode_source()
    compose()
    patch_page()


if __name__ == '__main__':
    main()
