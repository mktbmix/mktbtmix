"""Make the back control behave like the browser's back button.

The back link on the product pages and on offers.html used to jump to a fixed
page. Now, when the visitor arrived from another page of the site, it returns to
that page (keeping its scroll position). Opened any other way, or arrived from
somewhere else, it lands on the fixed link the page already had.

Run from the repository root by .github/workflows/patch-back.yml.
Safe to re-run: an older copy of the script is replaced.
"""
import glob
import re

SCRIPT = """<script id="backjs">
(function(){
  function fallback(a){var h=a.getAttribute('href');if(h){location.href=h;}}
  function fromSite(){
    var r=document.referrer;if(!r)return false;
    try{return new URL(r).origin===location.origin;}catch(e){return false;}
  }
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a.back'):null;
    if(!a)return;
    if(a.target&&a.target!=='_self')return;
    if(!(window.history.length>1&&fromSite()))return;
    e.preventDefault();
    var left=false;
    var t=setTimeout(function(){if(!left)fallback(a);},450);
    window.addEventListener('pagehide',function(){left=true;clearTimeout(t);},{once:true});
    history.back();
  },true);
})();
</script>
"""

PAGES = ['offers.html'] + sorted(glob.glob('p/*.html'))

EXISTING = re.compile(r'<script id="backjs">.*?</script>\n?', re.S)


def main():
    touched = 0
    for page in PAGES:
        try:
            with open(page, encoding='utf-8') as f:
                html = f.read()
        except FileNotFoundError:
            continue
        before = html
        html = EXISTING.sub('', html)
        if '</body>' not in html:
            print('no body close, skipped:', page)
            continue
        html = html.replace('</body>', SCRIPT + '</body>', 1)
        if html != before:
            with open(page, 'w', encoding='utf-8') as f:
                f.write(html)
            touched += 1
    print('pages patched:', touched, 'of', len(PAGES))


if __name__ == '__main__':
    main()
