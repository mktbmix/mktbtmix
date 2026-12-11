"""Make the back control behave like the browser's back button.

The back link on the product pages and on offers.html used to jump to a fixed
page. Now it returns to the page the visitor came from, keeping that page's
scroll position, and only falls back to the fixed link when the page was opened
directly and there is nothing to go back to.

Run from the repository root by .github/workflows/patch-back.yml.
Safe to re-run: pages that already carry the script are skipped.
"""
import glob

SCRIPT = """<script id="backjs">
(function(){
  function fallback(a){var h=a.getAttribute('href');if(h){location.href=h;}}
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a.back'):null;
    if(!a)return;
    if(a.target&&a.target!=='_self')return;
    if(!(window.history.length>1&&document.referrer))return;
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


def main():
    touched = 0
    for page in PAGES:
        try:
            with open(page, encoding='utf-8') as f:
                html = f.read()
        except FileNotFoundError:
            continue
        if 'id="backjs"' in html:
            continue
        if '</body>' not in html:
            print('no body close, skipped:', page)
            continue
        html = html.replace('</body>', SCRIPT + '</body>', 1)
        with open(page, 'w', encoding='utf-8') as f:
            f.write(html)
        touched += 1
    print('pages patched:', touched, 'of', len(PAGES))


if __name__ == '__main__':
    main()
