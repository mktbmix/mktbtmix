#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Applies tools/sheet-sync.json to the site files.

The JSON is written by the product-sheet sync (Google Sheet «منتجات مكتب مكس»).
Every change names a product code that already exists in offers.html and the
fields to set. Only the named fields are touched; nothing else in the page,
its CSS or its scripts is modified.
"""
import json, os, re, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OFFERS = os.path.join(ROOT, 'offers.html')
VISIBLE = os.path.join(ROOT, 'offers-visible.txt')
ACC_JSON = os.path.join(ROOT, 'tools', 'accessories-products.json')
SECTIONS = {'notebooks': 'notebooks-section', 'books': 'books-section', 'pens': 'pens-section',
            'games': 'games-section', 'accessories': 'accessories-section'}
WA = 'https://wa.me/201093393975?text='
DIV_RE = re.compile(r'<div\b|</div>')


def esc(s):
    return html.escape(s, quote=False)


def strip_tags(s):
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', ' ', s)
    return re.sub(r'\s+', ' ', html.unescape(s)).strip()


def fmt(v):
    if v is None:
        return ''
    f = float(v)
    return str(int(f)) if f == int(f) else ('%g' % f)


def element_end(text, start):
    depth = 0
    for m in DIV_RE.finditer(text, start):
        if m.group(0) == '</div>':
            depth -= 1
            if depth == 0:
                return m.end()
        else:
            depth += 1
    return len(text)


def find_cards(text):
    """(code, section, start, end, kind) for every item on the offers page."""
    bounds = [(m.group(1), m.start()) for m in
              re.finditer(r'<div class="card" id="([a-z]+)-section"', text)]
    bounds.append(('END', len(text)))
    out = []
    for i in range(len(bounds) - 1):
        sec, s = bounds[i]
        e = bounds[i + 1][1]
        body = text[s:e]
        ms = list(re.finditer(r'<div class="game-card[^"]*" data-offer-id="([^"]+)"', body))
        for m in ms:
            start = s + m.start()
            out.append((m.group(1), sec, start, element_end(text, start), 'card'))
        if not ms:
            opener = re.search(r'data-offer-id="([^"]+)"', text[s:text.find('>', s) + 1])
            if opener:
                out.append((opener.group(1), sec, s, element_end(text, s), 'section'))
    return out


def wa_encode(s):
    out = []
    for ch in s:
        if ch.isalnum() and ord(ch) < 128 or ch in '-_.~':
            out.append(ch)
        else:
            out.extend('%%%02X' % b for b in ch.encode('utf-8'))
    return ''.join(out)


def set_wa(card, name, price, img):
    m = re.search(r'href="https://wa\.me/[^"]+"', card)
    if not m:
        return card
    lines = ['عايز أطلب: ' + name]
    if price is not None:
        lines.append('السعر: %s جنيه' % fmt(price))
    if img:
        lines.append(img)
    return card[:m.start()] + 'href="' + WA + wa_encode('\n'.join(lines)) + '"' + card[m.end():]


def apply_card(card, code, fields, kind, log):
    touched = False
    kw = fields.get('keywords')
    if kw is not None:
        attr = ' data-keywords="%s"' % html.escape(str(kw), quote=True)
        m = re.search(r'\sdata-keywords="[^"]*"', card)
        if m:
            if html.unescape(m.group(0).split('"')[1]) != str(kw):
                card = card[:m.start()] + attr + card[m.end():]
                log.append('%s: keywords updated' % code)
                touched = True
        else:
            dl = re.search(r'data-line="[^"]*"', card)
            if dl:
                card = card[:dl.end()] + attr + card[dl.end():]
            else:
                op = re.search(r'<div class="[^"]*"[^>]*>', card)
                if op:
                    card = card[:op.end() - 1] + attr + '>' + card[op.end():]
            log.append('%s: keywords added' % code)
            touched = True
    name, price, img, desc = fields.get('name'), fields.get('price'), fields.get('img'), fields.get('desc')
    if fields.get('price_text') is not None and price is None:
        price = None
    h3 = re.search(r'(<h3[^>]*>)(.*?)(</h3>)', card, re.S)
    current_name = re.sub(r'\s+', ' ', html.unescape(h3.group(2))).strip() if h3 else None

    if kind == 'section':
        # offer cards (الكتب / الأقلام): only the price is machine-editable
        if price is not None:
            b = re.search(r'<b>\s*[\d.]+\s*جنيه\s*</b>', card)
            if b:
                card = card[:b.start()] + '<b>%s جنيه</b>' % fmt(price) + card[b.end():]
                log.append('%s: price -> %s جنيه' % (code, fmt(price)))
                touched = True
            else:
                log.append('%s: SKIPPED price (no price element in this card)' % code)
        return card, touched

    if name is not None and h3 and name != current_name:
        card = card[:h3.start(2)] + esc(name) + card[h3.end(2):]
        log.append('%s: name %r -> %r' % (code, current_name, name))
        touched = True
        card = re.sub(r'(<img[^>]*\balt=")[^"]*(")', lambda m: m.group(1) + esc(name) + m.group(2), card, count=1)
        dl = re.search(r'data-line="([^"]*)"', card)
        if dl:
            old = html.unescape(dl.group(1))
            new = (old.split('—', 1)[0] + '— ' + name) if '—' in old else name
            if new != old:
                card = card[:dl.start(1)] + html.escape(new, quote=True) + card[dl.end(1):]
                log.append('%s: data-line updated' % code)

    if img is not None:
        im = re.search(r'(<img[^>]*\bsrc=")([^"]*)(")', card)
        if im and im.group(2) != img:
            card = card[:im.start(2)] + img + card[im.end(2):]
            log.append('%s: image -> %s' % (code, img))
            touched = True
            # keep the responsive srcset on the same image (…-200.webp 200w, … 400w)
            if img.endswith('.webp'):
                tag = re.search(r'<img[^>]*>', card)
                if tag and 'srcset=' in tag.group(0):
                    ss = '%s-200.webp 200w, %s 400w' % (img[:-5], img)
                    fixed = re.sub(r'(\bsrcset=")[^"]*(")', lambda m: m.group(1) + ss + m.group(2), tag.group(0), count=1)
                    card = card.replace(tag.group(0), fixed, 1)

    if desc is not None:
        d = re.search(r'(<p class="game-desc">)(.*?)(</p>)', card, re.S)
        if d:
            cur = re.sub(r'\s+', ' ', html.unescape(d.group(2))).strip()
            if cur != desc:
                card = card[:d.start(2)] + esc(desc) + card[d.end(2):]
                log.append('%s: description updated' % code)
                touched = True
        else:
            ms = list(re.finditer(r'(<div class="nb-note[^"]*">)(.*?)(</div>)', card, re.S))
            notes = [strip_tags(m.group(2)) for m in ms]
            if notes:
                old = ' · '.join(notes)
                if old != desc:
                    p = 0
                    while p < min(len(old), len(desc)) and old[p] == desc[p]:
                        p += 1
                    s = 0
                    while s < min(len(old), len(desc)) - p and old[-1 - s] == desc[-1 - s]:
                        s += 1
                    new_mid = desc[p:len(desc) - s]
                    start = 0
                    spans = []
                    for nt in notes:
                        spans.append((start, start + len(nt)))
                        start += len(nt) + 3
                    idx = None
                    for i, (a0, a1) in enumerate(spans):
                        if a0 <= p <= a1:
                            idx = i
                            break
                    if idx is not None and new_mid and (len(old) - s) <= spans[idx][1]:
                        off = p - spans[idx][0]
                        tail = (len(old) - s) - spans[idx][0]
                        m = ms[idx]
                        inner = html.unescape(m.group(2))
                        inner = inner[:off] + new_mid + inner[tail:]
                        card = card[:m.start(2)] + esc(inner) + card[m.end(2):]
                        log.append('%s: description text updated in the notes' % code)
                        touched = True
                    else:
                        log.append('%s: SKIPPED description (the change spans more than one note line)' % code)
            elif desc:
                log.append('%s: SKIPPED description (this card has no description block)' % code)

    ptext = fields.get('price_text')
    if ptext is not None:
        p = re.search(r'(<div class="(?:game-price|acc-price)"[^>]*>)(.*?)(</div>)', card, re.S)
        if p:
            cur = re.sub(r'\s+', ' ', html.unescape(p.group(2))).strip()
            if cur != ptext:
                card = card[:p.start(2)] + esc(ptext) + card[p.end(2):]
                log.append('%s: price line %r -> %r' % (code, cur, ptext))
                touched = True
        else:
            log.append('%s: SKIPPED price line (no price element)' % code)

    if price is not None:
        p = re.search(r'(<div class="(?:game-price|acc-price)"[^>]*>)(.*?)(</div>)', card, re.S)
        if p:
            cur = re.sub(r'\s+', ' ', html.unescape(p.group(2))).strip()
            want = fmt(price) + ' جنيه'
            if cur != want:
                card = card[:p.start(2)] + want + card[p.end(2):]
                log.append('%s: price %r -> %r' % (code, cur, want))
                touched = True
        opt = re.search(r'<option value="single"([^>]*)>(.*?)</option>', card, re.S)
        if opt:
            attrs = re.sub(r'data-price="[^"]*"', 'data-price="%s"' % fmt(price), opt.group(1))
            attrs = re.sub(r'data-show="[^"]*"', 'data-show="%s"' % fmt(price), attrs)
            txt = re.sub(r'[\d.]+\s*جنيه', '%s جنيه' % fmt(price), opt.group(2))
            if fmt(price) not in txt:
                txt = '%s — %s جنيه' % ((re.search(r'data-label="([^"]*)"', attrs) or [None, 'قطاعي'])[1], fmt(price))
            card = card[:opt.start()] + '<option value="single"' + attrs + '>' + txt + '</option>' + card[opt.end():]
            log.append('%s: retail option updated' % code)
            touched = True

    dozen, qty, wholesale = fields.get('dozen'), fields.get('qty'), fields.get('wholesale')
    if dozen is not None or qty is not None or wholesale is not None:
        opt = re.search(r'<option value="dozen"([^>]*)>(.*?)</option>', card, re.S)
        if not opt:
            log.append('%s: SKIPPED dozen values (this card has no wholesale/dozen option)' % code)
        else:
            attrs = opt.group(1)
            if dozen is not None:
                attrs = re.sub(r'data-show="[^"]*"', 'data-show="%s"' % fmt(dozen), attrs)
            if qty is not None:
                attrs = re.sub(r'data-qty="[^"]*"', 'data-qty="%s"' % fmt(qty), attrs)
                attrs = re.sub(r'data-label="[^"]*"', 'data-label="دستة %s قطع"' % fmt(qty), attrs)
            if wholesale is not None:
                attrs = re.sub(r'data-price="[^"]*"', 'data-price="%s"' % fmt(wholesale), attrs)
            txt = opt.group(2)
            if qty is not None:
                txt = re.sub(r'دستة\s*[\d.]+\s*قطع', 'دستة %s قطع' % fmt(qty), txt)
            if dozen is not None:
                txt = re.sub(r'[\d.]+\s*جنيه', '%s جنيه' % fmt(dozen), txt)
            if dozen is not None and fmt(dozen) not in txt:
                lab = re.search(r'data-label="([^"]*)"', attrs)
                show = re.search(r'data-show="([^"]*)"', attrs)
                txt = '%s — %s جنيه' % (lab.group(1) if lab else 'دستة', fmt(show.group(1)) if show else '')
            card = card[:opt.start()] + '<option value="dozen"' + attrs + '>' + txt + '</option>' + card[opt.end():]
            log.append('%s: dozen option updated' % code)
            touched = True
            note = re.search(r'(<div class="nb-note[^"]*">)([^<]*دستة[^<]*)(</div>)', card)
            if note and dozen is not None and qty is not None and wholesale is not None:
                if re.search(r'جملة\s*[\d.]+\s*جنيه\s*للقطعة', html.unescape(note.group(2))):
                    new_txt = 'جملة %s جنيه للقطعة · دستة %s قطع بـ %s جنيه' % (
                        fmt(wholesale), fmt(qty), fmt(dozen))
                    card = card[:note.start(2)] + new_txt + card[note.end(2):]
                    log.append('%s: dozen note updated' % code)

    if name is not None or price is not None or img is not None:
        card = set_wa(card, name if name is not None else current_name, price, img)
    return card, touched


def main():
    spec_path = os.path.join(ROOT, 'tools', 'sheet-sync.json')
    if not os.path.exists(spec_path):
        print('no sheet-sync.json yet')
        spec = {'changes': []}
    else:
        spec = json.load(open(spec_path, encoding='utf-8'))
    with open(OFFERS, encoding='utf-8', newline='') as f:
        text = f.read()
    log, skipped = [], []
    lines = [l for l in open(VISIBLE, encoding='utf-8').read().split('\n') if l.strip()]

    for ch in spec.get('changes', []):
        code, f = ch['code'], dict(ch.get('set', {}))
        cards = [c for c in find_cards(text) if c[0] == code]
        if not cards:
            skipped.append('%s: not found in offers.html' % code)
            continue
        c, sec, s, e, kind = cards[0]
        want_sec = f.pop('section', None)
        if want_sec and want_sec != sec and kind == 'card':
            block = text[s:e]
            text = text[:s] + text[e:]
            after = [x for x in find_cards(text) if x[1] == want_sec and x[4] == 'card']
            if not after:
                skipped.append('%s: no grid in section %s, card removed!' % (code, want_sec))
            else:
                at = after[-1][3]
                text = text[:at] + '\n        ' + block + '\n        ' + text[at:]
                log.append('%s: moved %s -> %s' % (code, sec, want_sec))
            cards = [c for c in find_cards(text) if c[0] == code]
            if not cards:
                skipped.append('%s: lost while moving' % code)
                continue
            c, sec, s, e, kind = cards[0]

        n = lambda x: re.sub(r'\s+', ' ', x or '').strip().lower()
        old_line = None
        dl0 = re.search(r'data-line="([^"]*)"', text[s:e])
        if dl0:
            old_line = html.unescape(dl0.group(1))

        block, _ = apply_card(text[s:e], code, f, kind, log)
        text = text[:s] + block + text[e:]

        if old_line:
            dl1 = re.search(r'data-line="([^"]*)"', block)
            new_line = html.unescape(dl1.group(1)) if dl1 else old_line
            if new_line != old_line and any(n(l) == n(old_line) for l in lines):
                lines = [new_line if n(l) == n(old_line) else l for l in lines]
                log.append('%s: visible-list line updated to the new name' % code)

        if 'visible' in f:
            cards = [c for c in find_cards(text) if c[0] == code]
            if cards:
                b = text[cards[0][2]:cards[0][3]]
                dl = re.search(r'data-line="([^"]*)"', b)
                line = html.unescape(dl.group(1)) if dl else code
                n = lambda x: re.sub(r'\s+', ' ', x or '').strip().lower()
                present = any(n(l) in (n(line), n(code)) for l in lines)
                if f['visible'] and not present:
                    lines.append(line)
                    log.append('%s: shown on the page' % code)
                elif not f['visible'] and present:
                    lines = [l for l in lines if n(l) not in (n(line), n(code))]
                    log.append('%s: hidden from the page' % code)

    known = set()
    for c in find_cards(text):
        blk = text[c[2]:c[3]]
        dl = re.search(r'data-line="([^"]*)"', blk)
        if dl:
            known.add(n(html.unescape(dl.group(1))))
        known.add(n(c[0]))
    keep = [l for l in lines if n(l) in known]
    for l in lines:
        if n(l) not in known:
            log.append('visible list: dropped a line that matches no item (%s)' % l[:40])
    lines = keep

    with open(OFFERS, 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    with open(VISIBLE, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')

    acc_changes = [ch for ch in spec.get('changes', []) if str(ch['code']).startswith('acc-')]
    if acc_changes and os.path.exists(ACC_JSON):
        data = json.load(open(ACC_JSON, encoding='utf-8'))
        items = data if isinstance(data, list) else data.get('items', [])
        by_id = {str(it.get('id') or ''): it for it in items}
        for ch in acc_changes:
            it = by_id.get(ch['code'].split('-')[-1]) or by_id.get(ch['code'])
            if not it:
                skipped.append('%s: no entry in accessories-products.json' % ch['code'])
                continue
            f = ch.get('set', {})
            old_title, old_price = it.get('title', ''), str(it.get('price', '')).strip()
            if f.get('name') is not None:
                it['title'] = f['name']
            if f.get('desc') is not None:
                it['description'] = f['desc']
            if f.get('price') is not None:
                it['price'] = fmt(f['price'])
            d = str(it.get('description', '')).strip()
            if d == '%s بسعر %s جنيه' % (old_title, old_price):
                it['description'] = '%s بسعر %s جنيه' % (it.get('title', old_title), it.get('price', old_price))
            log.append('%s: accessories-products.json updated' % ch['code'])
        json.dump(data, open(ACC_JSON, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    with open(os.path.join(ROOT, 'tools', 'sheet-sync-last.json'), 'w', encoding='utf-8') as f:
        json.dump({'generated_at': spec.get('generated_at'), 'applied': log, 'skipped': skipped},
                  f, ensure_ascii=False, indent=1)
    print('applied %d change(s)' % len(spec.get('changes', [])))
    for l in log:
        print('  ' + l)
    for l in skipped:
        print('  ! ' + l)
    return 0


if __name__ == '__main__':
    sys.exit(main())
