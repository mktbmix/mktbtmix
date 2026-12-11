"""Section reorder arrows for offers.html, and a badge count fix.

1. Adds a small up/down arrow stack at the right of every section header on
   offers.html. The arrows only appear in admin mode (the مسئول login). Moving
   a section saves the new order to offers-order.txt on GitHub, so the order
   holds for every visitor and on every device.
2. Fixes the leftover badge code on offers.html that still counted pieces
   instead of basket lines (8-piece pack + game must show 2, not 9).

Run from the repository root by .github/workflows/patch-order.yml.
Safe to re-run: the block between the markers is replaced, not duplicated.
"""
import glob

MARK_START = '<!--secorder-start-->'
MARK_END = '<!--secorder-end-->'

OLD_BADGE = ('var c=JSON.parse(localStorage.getItem("mktb_cart")||"[]");'
             'var n=0;for(var i=0;i<c.length;i++)n+=(c[i].q||1);')
NEW_BADGE = 'var c=JSON.parse(localStorage.getItem("mktb_cart")||"[]");var n=c.length;'

BLOCK = MARK_START + r'''
<style id="secorder-css">
.card h2.sec-has-move{position:relative;padding-right:54px;}
.sec-move{position:absolute;top:0;right:0;display:flex;flex-direction:column;gap:5px;}
.sec-move-btn{
  width:32px;height:26px;padding:0;border-radius:9px;
  border:1.5px solid #16a34a;background:#fff7ed;color:#16a34a;
  font-size:12px;line-height:1;font-family:inherit;cursor:pointer;
  display:flex;align-items:center;justify-content:center;
  -webkit-tap-highlight-color:transparent;
}
.sec-move-btn:hover{background:#16a34a;color:#fff;}
.sec-move-btn:disabled{opacity:.35;border-color:#d1d5db;color:#9ca3af;background:#fff;cursor:default;}
</style>
<script id="secorder-js">
(function () {
  var ORDER_FILE = 'offers-order.txt';
  var GH_OWNER = 'mktbmix', GH_REPO = 'mktbtmix', GH_PATH = ORDER_FILE, GH_BRANCH = 'main';
  var saveTimer = null;

  function box() { return document.querySelector('.container'); }
  function sections() {
    var c = box();
    if (!c) return [];
    return Array.prototype.filter.call(c.children, function (el) {
      return el.classList && el.classList.contains('card') && /-section$/.test(el.id || '');
    });
  }
  function orderIds() { return sections().map(function (el) { return el.id; }); }

  function toast(text, cls, ms) {
    var t = document.getElementById('offersToast');
    if (!t) return;
    t.textContent = text;
    t.className = cls + ' on';
    if (ms) setTimeout(function () { t.className = cls; }, ms);
  }

  function applyOrder(list) {
    var all = sections();
    if (!all.length || !list.length) return;
    var byId = {};
    all.forEach(function (el) { byId[el.id] = el; });
    var ordered = [], used = {};
    list.forEach(function (id) {
      if (byId[id] && !used[id]) { ordered.push(byId[id]); used[id] = 1; }
    });
    all.forEach(function (el) { if (!used[el.id]) ordered.push(el); });
    if (ordered.length < 2) return;

    var anchor = document.createElement('span');
    anchor.style.display = 'none';
    all[0].parentNode.insertBefore(anchor, all[0]);
    ordered.forEach(function (el) { anchor.parentNode.insertBefore(el, anchor); });
    anchor.parentNode.removeChild(anchor);

    var nav = box().querySelector('.quicknav');
    if (nav) {
      var links = {};
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        links[(a.getAttribute('href') || '').replace('#', '')] = a;
      });
      var frag = document.createDocumentFragment();
      ordered.forEach(function (el) { if (links[el.id]) frag.appendChild(links[el.id]); });
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        var id = (a.getAttribute('href') || '').replace('#', '');
        if (!ordered.some(function (el) { return el.id === id; })) frag.appendChild(a);
      });
      nav.appendChild(frag);
    }
  }

  function refresh() {
    var all = sections();
    all.forEach(function (el, i) {
      var m = el.querySelector('.sec-move');
      if (!m) return;
      m.children[0].disabled = (i === 0);
      m.children[1].disabled = (i === all.length - 1);
    });
  }

  function move(el, dir) {
    var all = sections(), i = all.indexOf(el);
    if (dir < 0 && i > 0) {
      el.parentNode.insertBefore(el, all[i - 1]);
    } else if (dir > 0 && i < all.length - 1) {
      el.parentNode.insertBefore(all[i + 1], el);
    } else {
      return;
    }
    refresh();
    scheduleSave();
  }

  function build() {
    sections().forEach(function (el) {
      var h = el.querySelector('h2');
      if (!h || h.querySelector('.sec-move')) return;
      h.classList.add('sec-has-move');
      var wrap = document.createElement('span');
      wrap.className = 'sec-move';
      var up = document.createElement('button');
      up.type = 'button';
      up.className = 'sec-move-btn';
      up.innerHTML = '&#9650;';
      up.title = 'طلّع القسم فوق';
      up.setAttribute('aria-label', 'تحريك القسم لأعلى');
      up.addEventListener('click', function () { move(el, -1); });
      var dn = document.createElement('button');
      dn.type = 'button';
      dn.className = 'sec-move-btn';
      dn.innerHTML = '&#9660;';
      dn.title = 'نزّل القسم تحت';
      dn.setAttribute('aria-label', 'تحريك القسم لأسفل');
      dn.addEventListener('click', function () { move(el, 1); });
      wrap.appendChild(up);
      wrap.appendChild(dn);
      h.appendChild(wrap);
    });
    refresh();
  }

  function clear() {
    Array.prototype.forEach.call(document.querySelectorAll('.sec-move'), function (m) {
      m.parentNode.removeChild(m);
    });
    Array.prototype.forEach.call(document.querySelectorAll('h2.sec-has-move'), function (h) {
      h.classList.remove('sec-has-move');
    });
  }

  function b64(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function scheduleSave() {
    toast('جارٍ حفظ الترتيب…', 'saving', 0);
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(push, 700);
  }

  function push() {
    var token = '';
    try { token = localStorage.getItem('offersGhToken') || ''; } catch (e) {}
    if (!token) {
      token = (prompt('الصق مفتاح الحفظ (مرة واحدة بس على الجهاز ده):') || '').trim();
      if (!token) {
        toast('الترتيب متغيّر على الشاشة بس، مش محفوظ', 'warn', 9000);
        return;
      }
      try { localStorage.setItem('offersGhToken', token); } catch (e) {}
    }
    var text = orderIds().join('\n') + '\n';
    var api = 'https://api.github.com/repos/' + GH_OWNER + '/' + GH_REPO + '/contents/' + GH_PATH;
    var headers = {
      'Authorization': 'Bearer ' + token,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
    fetch(api + '?ref=' + GH_BRANCH + '&t=' + Date.now(), { headers: headers })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('auth');
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('read ' + r.status);
        return r.json();
      })
      .then(function (meta) {
        var body = {
          message: 'ترتيب أقسام صفحة العروض من لوحة المسئول',
          content: b64(text),
          branch: GH_BRANCH
        };
        if (meta && meta.sha) body.sha = meta.sha;
        return fetch(api, { method: 'PUT', headers: headers, body: JSON.stringify(body) });
      })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('auth');
        if (!r.ok) return r.text().then(function (x) { throw new Error('write ' + r.status + ' ' + x.slice(0, 120)); });
        toast('الترتيب اتحفظ ✅ — هيفضل زي ما هو على كل الأجهزة', 'ok', 9000);
      })
      .catch(function (err) {
        if (err && err.message === 'auth') {
          try { localStorage.removeItem('offersGhToken'); } catch (e) {}
          toast('مفتاح الحفظ مش مقبول. اتمسح، هيتحط من جديد لما تحفظ.', 'warn', 11000);
        } else {
          toast('حفظ الترتيب فشل: ' + (err && err.message ? err.message : 'مشكلة في الاتصال'), 'warn', 12000);
        }
      });
  }

  function loadOrder() {
    fetch(ORDER_FILE + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.text();
      })
      .then(function (t) {
        var list = t.split(/\r?\n/).map(function (x) { return x.trim(); })
          .filter(function (x) { return x !== ''; });
        applyOrder(list);
        refresh();
      })
      .catch(function () { /* no saved order yet: keep the page's own order */ });
  }

  function watchAdmin() {
    var bar = document.getElementById('offersAdminBar');
    if (!bar) return;
    function sync() {
      if (bar.classList.contains('on')) build(); else clear();
    }
    new MutationObserver(sync).observe(bar, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  loadOrder();
  watchAdmin();
})();
</script>
''' + MARK_END


def patch_order(path='offers.html'):
    with open(path, encoding='utf-8') as f:
        html = f.read()
    if MARK_START in html and MARK_END in html:
        head, rest = html.split(MARK_START, 1)
        _, tail = rest.split(MARK_END, 1)
        html = head + BLOCK + tail
    else:
        html = html.replace('</body>', BLOCK + '\n</body>', 1)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    print('offers.html: section order block in place')


def patch_badge():
    touched = 0
    for page in ['offers.html', 'basket.html'] + sorted(glob.glob('p/*.html')):
        try:
            with open(page, encoding='utf-8') as f:
                html = f.read()
        except FileNotFoundError:
            continue
        if OLD_BADGE in html:
            with open(page, 'w', encoding='utf-8') as f:
                f.write(html.replace(OLD_BADGE, NEW_BADGE))
            touched += 1
    print('badge fixed on', touched, 'page(s)')


def main():
    patch_badge()
    patch_order()


if __name__ == '__main__':
    main()
