"""The basket badge counts the number of lines, not the number of pieces.

A دستة of 8 pieces and a game must show 2, not 9. The same counting code is
copied into offers.html, basket.html and every product page, so this patch
rewrites it in all of them.

Run from the repository root by .github/workflows/patch-badge.yml.
Safe to re-run: pages already counted by lines are skipped.
"""
import glob

OLD_PAINT = 'var c=get(),n=0,i;for(i=0;i<c.length;i++){n+=c[i].q}'
NEW_PAINT = 'var c=get(),n=c.length'

OLD_COUNT = 'function count(c){var n=0,i;for(i=0;i<c.length;i++){n+=c[i].q}return n}'
NEW_COUNT = 'function count(c){return c.length}'

PAGES = ['offers.html', 'basket.html'] + sorted(glob.glob('p/*.html'))


def main():
    touched = 0
    for page in PAGES:
        try:
            with open(page, encoding='utf-8') as f:
                html = f.read()
        except FileNotFoundError:
            continue
        before = html
        html = html.replace(OLD_PAINT, NEW_PAINT)
        html = html.replace(OLD_COUNT, NEW_COUNT)
        if html != before:
            with open(page, 'w', encoding='utf-8') as f:
                f.write(html)
            touched += 1
    print('pages patched:', touched, 'of', len(PAGES))


if __name__ == '__main__':
    main()
