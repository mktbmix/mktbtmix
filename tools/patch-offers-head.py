"""Top of the offers page: icons only, and a short small line under them.

1. Removes the hidden text labels inside the two top-bar buttons on every page,
   so the buttons can only ever draw the small home and basket icons.
2. On offers.html, shortens the long line under them and shrinks its font.

Run from the repository root by .github/workflows/patch-offers-head.yml.
Safe to re-run: each step checks whether it already ran.
"""
import re

PAGES = [
    'index.html',
    'offers.html',
    'print.html',
    'BookStore.html',
    'BookClac.html',
    'news.html',
    'services.html',
    'reviews.html',
    'basket.html',
]

LINE_OLD = '    🎁 آخر العروض والكتب الجديدة | واسعار الكتب الخارجية بعد الخصم\n'
LINE_NEW = '    🎁 العروض والكتب\n'

HEAD_CSS = (
    '<style id="offheadcss">'
    'header{font-size:19px;padding:14px 66px;line-height:1.5;}'
    '</style>\n'
)

TIP = re.compile(r'<span class="pnav-tip">[^<]*</span>')


def swap(html, old, new, label, sentinel):
    if sentinel in html:
        print('already patched', label)
        return html
    n = html.count(old)
    if n == 1:
        print('patched', label)
        return html.replace(old, new)
    raise SystemExit('cannot patch %s: found %d copies' % (label, n))


def main():
    for page in PAGES:
        try:
            with open(page, encoding='utf-8') as f:
                html = f.read()
        except FileNotFoundError:
            print('missing page, skipped:', page)
            continue
        before = html
        html, removed = TIP.subn('', html)
        if removed:
            print('removed', removed, 'text labels from', page)
        if page == 'offers.html':
            html = swap(html, LINE_OLD, LINE_NEW, 'header line', '🎁 العروض والكتب\n')
            html = swap(html, '</head>', HEAD_CSS + '</head>', 'header css', 'id="offheadcss"')
        if html != before:
            with open(page, 'w', encoding='utf-8') as f:
                f.write(html)


if __name__ == '__main__':
    main()
