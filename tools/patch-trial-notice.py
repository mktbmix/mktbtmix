"""Put the trial-version notice at the top of every page.

The wording is Hamdi's own, in the site's green and cream. The notice sits in
the normal flow at the top of the page, so it never covers content and never
touches the floating top icons (those live in the green header below it). On a
phone it drops to a smaller size so it wraps to two lines instead of four.

A few pages (index, print, reviews, services) centre their content with a flex
body on a dark background. There the notice would become a flex item and push
the centred card off to one side, so on those pages only it is taken out of the
flex flow and pinned to the top of the page, with matching space left above the
content.

Run from the repository root by .github/workflows/patch-trial-notice.yml.
Safe to re-run: an existing notice is replaced with the current one.
"""
import glob
import re

MARKER = 'id="trialbar"'

TEXT = ('نسخة مقترح لإدارة أي مكتبة داخل مصر وقريبًا خارجها، '
        'تسهّل إجراءات التواصل مع العملاء وترفع وتيرة العمل بنسبة أخطاء 0%')

SNIPPET = '''<div id="trialbar" role="note">''' + TEXT + '''</div>
<style id="trialbar-css">
#trialbar{
  background:#fff7ed;color:#16a34a;border-bottom:1.5px solid #16a34a;
  font-family:'Cairo',sans-serif;font-weight:700;line-height:1.4;
  text-align:center;font-size:12.5px;padding:5px 20px;margin:0;
  position:relative;z-index:1;
}
@media(max-width:520px){
  #trialbar{font-size:9.5px;line-height:1.35;padding:3px 8px;}
}
</style>
'''

# للصفحات اللي جسمها flex بتوسّط المحتوى: الشريط يخرج من التوسيط ويلزق فوق.
FLEX_FIX = '''<style id="trialbar-flexfix">
#trialbar{
  position:absolute;top:0;left:0;right:0;width:auto;box-sizing:border-box;
}
body{padding-top:34px;}
</style>
'''

EXISTING = re.compile(
    r'<div id="trialbar".*?</style>\s*(?:<style id="trialbar-flexfix">.*?</style>\s*)?',
    re.S)
FLEX_BODY = re.compile(r'body\s*\{[^}]*display\s*:\s*flex', re.S)

PAGES = sorted(glob.glob('*.html')) + sorted(glob.glob('p/*.html'))


def patch(page):
    with open(page, encoding='utf-8') as f:
        html = f.read()

    html = EXISTING.sub('', html, count=1)

    block = SNIPPET + (FLEX_FIX if FLEX_BODY.search(html) else '')

    lower = html.lower()
    i = lower.find('<body')
    if i < 0:
        return False
    j = html.find('>', i)
    if j < 0:
        return False
    html = html[:j + 1] + '\n' + block + html[j + 1:]

    with open(page, 'w', encoding='utf-8') as f:
        f.write(html)
    return True


def main():
    touched = 0
    for page in PAGES:
        if patch(page):
            touched += 1
    print('pages with the trial notice:', touched, 'of', len(PAGES))


if __name__ == '__main__':
    main()
