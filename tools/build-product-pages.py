#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني صفحة مستقلة لكل صنف من أصناف اكسسوارات بناتي.

البيانات في tools/accessories-products.json (الرقم، الاسم، الوصف، السعر).
الصور في images/catalog/accessories/<id>.webp والصفحات بتتكتب في p/<id>.html.

    python3 tools/build-product-pages.py

تشغيله تاني بيحدّث كل الصفحات من البيانات، فلو اتغيّر سعر أو اسم صنف
كل الصفحات بتتحدّث مع بعض.
"""
import html
import json
import os
import urllib.parse

BASE = 'https://mktbmix.github.io/mktbtmix'
WA = '201093393975'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'p')
DATA = os.path.join(ROOT, 'tools', 'accessories-products.json')

PAGE = '''<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title} — {price} جنيه | مكتب مكس</title>
<meta name="description" content="{meta_desc}">
<link rel="canonical" href="{page_url}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="مكتب مكس MKTB-mix">
<meta property="og:title" content="{title} — {price} جنيه">
<meta property="og:description" content="{meta_desc}">
<meta property="og:image" content="{img_url}">
<meta property="og:url" content="{page_url}">
<meta name="twitter:card" content="summary_large_image">
<link href="../fonts/cairo.css" rel="stylesheet">
<style>
*{{margin:0;padding:0;box-sizing:border-box;font-family:'Cairo',sans-serif;}}
body{{background:#dde3eb;min-height:100vh;}}
header{{background:#16a34a;color:#fff;padding:22px 18px;text-align:center;box-shadow:0 3px 10px rgba(0,0,0,.2);}}
header a{{color:#fff;text-decoration:none;font-size:26px;font-weight:700;}}
.container{{width:95%;max-width:900px;margin:auto;padding:22px 0 40px;}}
.crumbs{{font-size:14px;color:#3f5b48;margin-bottom:14px;line-height:1.9;}}
.crumbs a{{color:#166534;text-decoration:none;font-weight:700;}}
.crumbs a:hover{{text-decoration:underline;}}
.product{{background:#fff;border-radius:18px;padding:22px;box-shadow:0 10px 25px rgba(0,0,0,.12);display:grid;grid-template-columns:minmax(240px,340px) 1fr;gap:26px;align-items:start;}}
.photo{{position:relative;background:#f7fbf8;border:1px solid #d7ecdd;border-radius:14px;padding:12px;}}
.photo img{{display:block;margin:0 auto;width:auto;max-width:100%;max-height:420px;border-radius:10px;background:#fff;}}
.pid{{position:absolute;top:18px;inset-inline-start:18px;background:#eef2f7;color:#475569;font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;}}
h1{{color:#14532d;font-size:26px;line-height:1.6;margin-bottom:6px;}}
.price{{color:#dc2626;font-size:30px;font-weight:700;margin:10px 0 4px;}}
.price small{{font-size:15px;color:#64748b;font-weight:700;}}
.desc{{font-size:16px;line-height:1.9;color:#3f5b48;margin:12px 0 18px;}}
.order{{display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:13px 34px;border-radius:10px;font-weight:700;font-size:18px;box-shadow:0 6px 16px rgba(22,163,74,.28);}}
.order:hover{{background:#15803d;}}
.back{{display:inline-block;margin-top:16px;color:#166534;font-weight:700;font-size:15px;text-decoration:none;border-bottom:2px solid #b7e0c3;}}
.back:hover{{border-color:#16a34a;}}
.note{{margin-top:18px;font-size:14px;color:#64748b;line-height:1.8;}}
footer{{text-align:center;color:#3f5b48;font-size:14px;padding:10px 15px 35px;line-height:2;}}
footer a{{color:#166534;font-weight:700;text-decoration:none;}}
@media (max-width:700px){{
.product{{grid-template-columns:1fr;gap:18px;padding:16px;}}
h1{{font-size:22px;}}
.price{{font-size:26px;}}
.order{{display:block;text-align:center;padding:14px 20px;}}
.photo img{{max-height:320px;}}
}}
</style>
<script type="application/ld+json">
{jsonld}
</script>
</head>
<body>
<header><a href="../index.html">مكتب مكس MKTB-mix</a></header>
<div class="container">
  <nav class="crumbs"><a href="../index.html">الرئيسية</a> › <a href="../offers.html#accessories-section">العروض</a> › <a href="../offers.html#accessories-section">اكسسوارات بناتي</a></nav>
  <article class="product">
    <div class="photo">
      <span class="pid">{pid}</span>
      <img src="../images/catalog/accessories/{pid}.webp" alt="{title}" width="400" height="400" decoding="async">
    </div>
    <div class="info">
      <h1>{title}</h1>
      <div class="price">{price} جنيه <small>· السعر بالجنيه المصري</small></div>
      <p class="desc">{desc}</p>
      <a class="order" href="{wa_url}" target="_blank" rel="noopener">اطلب على واتساب</a>
      <br>
      <a class="back" href="../offers.html#accessories-section">رجوع لكل الاكسسوارات</a>
      <p class="note">صنف رقم {pid} من كتالوج اكسسوارات بناتي في مكتب مكس. الطلب بيتم على واتساب مباشرة.</p>
    </div>
  </article>
</div>
<footer>
  <a href="../index.html">الرئيسية</a> · <a href="../offers.html">كل العروض</a> · <a href="../offers.html#accessories-section">اكسسوارات بناتي</a><br>
  مكتب مكس MKTB-mix
</footer>
</body>
</html>
'''


def build(products):
    os.makedirs(OUT, exist_ok=True)
    for p in products:
        pid = p['id']
        title = p['title'].strip()
        price = p['price'].strip()
        page_url = '%s/p/%s.html' % (BASE, pid)
        img_url = '%s/images/catalog/accessories/%s.webp' % (BASE, pid)
        meta_desc = '%s بسعر %s جنيه من مكتب مكس. اطلبه على واتساب مباشرة.' % (title, price)
        wa_text = 'عايز أطلب: %s\nالسعر: %s جنيه\n%s' % (title, price, page_url)
        wa_url = 'https://wa.me/%s?text=%s' % (WA, urllib.parse.quote(wa_text, safe=''))
        jsonld = json.dumps({
            "@context": "https://schema.org",
            "@type": "Product",
            "name": title,
            "image": [img_url],
            "description": meta_desc,
            "sku": pid,
            "brand": {"@type": "Brand", "name": "مكتب مكس MKTB-mix"},
            "offers": {
                "@type": "Offer",
                "url": page_url,
                "priceCurrency": "EGP",
                "price": '%.2f' % float(price),
                "availability": "https://schema.org/InStock",
                "itemCondition": "https://schema.org/NewCondition",
                "seller": {"@type": "Organization", "name": "مكتب مكس MKTB-mix"},
            },
        }, ensure_ascii=False, indent=2)
        page = PAGE.format(
            title=html.escape(title),
            meta_desc=html.escape(meta_desc),
            page_url=page_url,
            img_url=img_url,
            price=price,
            pid=pid,
            desc=html.escape(p['description'].strip()),
            wa_url=html.escape(wa_url, quote=True),
            jsonld=jsonld,
        )
        with open(os.path.join(OUT, '%s.html' % pid), 'w', encoding='utf-8') as f:
            f.write(page)


def main():
    with open(DATA, encoding='utf-8') as f:
        products = json.load(f)
    build(products)
    print('Wrote %d pages to p/' % len(products))


if __name__ == '__main__':
    main()
