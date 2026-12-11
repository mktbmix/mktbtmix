"""Notebook offers: one merged card photo per product, his text, choice boxes.

For each product in PRODUCTS this script
  1. writes the two source photos from their .b64 carriers, if missing,
  2. combines the cover photo (top) and the inside page (bottom) into one
     square image used by the card,
  3. replaces the card's price line with the buying-mode box (قطاعي / دستة)
     and puts the paper-type box under it.

The basket script on offers.html is patched once, for all products: it reads
data-price / data-qty / data-label / data-show from the chosen option, and adds
the chosen paper type to the item name and to the line id.

Run from the repository root by .github/workflows/notebooks-build.yml.
Safe to re-run: every step checks whether it already ran.
"""
import base64
import os

from PIL import Image, ImageDraw

SRC = 'images/catalog/notebooks'
PAGE = 'offers.html'

SIZE = 800          # square canvas
PANEL = SIZE // 2   # cover on top, inside page underneath
BG = (255, 255, 255)
LINE = (226, 232, 240)


# ---------------------------------------------------------------- products --

NB1_OLD = (
    '          <div class="acc-price">15 جنيه</div>\n'
    '          <div class="nb-note">80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">جملة 13.5 جنيه · دستة 8 قطع 80 جنيه</div>\n'
)

NB1_NEW = (
    '          <select class="nb-select" aria-label="اختار قطاعي ولا جملة" onchange="nbPick(this)">\n'
    '            <option value="single" data-price="15" data-qty="1" data-label="قطاعي" data-show="15">قطاعي — القطعة 15 جنيه</option>\n'
    '            <option value="dozen" data-price="10" data-qty="8" data-label="دستة 8 قطع" data-show="80">جملة — دستة 8 قطع بـ 80 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb1price">15 جنيه</div>\n'
    '          <div class="nb-note">كراسة ديزني · 80 ورقة · 22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">حصريًا لأول مرة · 80 ورقة هنبيعها بسعر 60 ورقة</div>\n'
    '          <div class="nb-note nb-note2">جملة 13.5 جنيه للقطعة · دستة 8 قطع بـ 80 جنيه</div>\n'
)

NB2_OLD = (
    '          <div class="acc-price">80 جنيه · دستة 10 قطع</div>\n'
    '          <div class="nb-note">22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">يعني القطعة 8 جنيه في الدستة</div>\n'
    '          <div class="nb-note nb-note2">متوفر: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB2_NEW = (
    '          <select class="nb-select" aria-label="اختار قطاعي ولا دستة" onchange="nbPick(this)">\n'
    '            <option value="single" data-price="10" data-qty="1" data-label="قطاعي" data-show="10">قطاعي — الكراسة 10 جنيه</option>\n'
    '            <option value="dozen" data-price="8" data-qty="10" data-label="دستة 10 قطع" data-show="80">دستة 10 قطع — 80 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb2price">10 جنيه</div>\n'
    '          <div class="nb-note">ورق فاخر · المقاس 22.5 × 16 سم</div>\n'
    '          <div class="nb-note nb-note2">متوفر منه: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB3_OLD = (
    '          <div class="acc-price">80 جنيه · دستة 8 قطع</div>\n'
    '          <div class="nb-note">22.5×16 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">يعني القطعة 10 جنيه في الدستة</div>\n'
    '          <div class="nb-note nb-note2">متوفر: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB3_NEW = (
    '          <select class="nb-select" aria-label="اختار قطاعي ولا جملة" onchange="nbPick(this)">\n'
    '            <option value="single" data-price="15" data-qty="1" data-label="قطاعي" data-show="15">قطاعي — الكراسة 15 جنيه</option>\n'
    '            <option value="dozen" data-price="10" data-qty="8" data-label="دستة 8 قطع" data-show="80">جملة — دستة 8 قطع بـ 80 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb3price">15 جنيه</div>\n'
    '          <div class="nb-note">ورق فاخر · المقاس 22.5 × 16 سم</div>\n'
    '          <div class="nb-note nb-note2">متوفر منه: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB4_OLD = (
    '          <div class="acc-price">55 جنيه · دستة 20 قطعة</div>\n'
    '          <div class="nb-note">20×15 سم · ورق فاخر</div>\n'
    '          <div class="nb-note nb-note2">بدلًا من 60 جنيه</div>\n'
    '          <div class="nb-note nb-note2">متوفر: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB4_NEW = (
    '          <select class="nb-select" aria-label="اختار قطاعي ولا دستة" onchange="nbPick(this)">\n'
    '            <option value="single" data-price="5" data-qty="1" data-label="قطاعي" data-show="5">قطاعي — الكراسة 5 جنيه</option>\n'
    '            <option value="dozen" data-price="2.75" data-qty="20" data-label="دستة 20 قطعة" data-show="55">دستة 20 قطعة — 55 جنيه بدلا من 60</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb4price">5 جنيه</div>\n'
    '          <div class="nb-note">ورق فاخر · المقاس 20 × 15 سم</div>\n'
    '          <div class="nb-note nb-note2">دستة 20 قطعة : 55 جنيه فقط بدلا من 60 جنيه</div>\n'
    '          <div class="nb-note nb-note2">متوفر منه: مسطر / إنجليزي / مربعات / 9 سطور</div>\n'
)

NB5_OLD = (
    '<div class="game-card nb-card" data-offer-id="notebooks-5" data-line="كشكول جلد بارز">\n'
    '          <h3>كشكول جلد بارز 40 / 60 / 80</h3>\n'
    '          <img src="images/catalog/notebooks/nb-5.webp" alt="كشكول جلد بارز" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="40" data-price="20">40 ورقة — 20 جنيه</option>\n'
    '            <option value="60" data-price="25">60 ورقة — 25 جنيه</option>\n'
    '            <option value="80" data-price="30">80 ورقة — 30 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb5price">20 جنيه</div>\n'
    '          <div class="nb-note">22.5×16 سم · جلدته رسومات كارتون بارزة</div>\n'
    '          <div class="nb-note nb-note2">ورق فاخر · مسطر / إنجليزي</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%AC%D9%84%D8%AF%20%D8%A8%D8%A7%D8%B1%D8%B2" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB5_NEW = (
    '<div class="game-card nb-card" data-offer-id="notebooks-5" data-line="كشكول جلد بارز ديزني">\n'
    '          <h3>كشكول جلد بارز ديزني</h3>\n'
    '          <img src="images/catalog/notebooks/nb-5.webp" alt="كشكول جلد بارز ديزني" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="40" data-price="10" data-qty="1" data-label="40 ورقة" data-show="10">40 ورقة — 10 جنيه</option>\n'
    '            <option value="60" data-price="17" data-qty="1" data-label="60 ورقة" data-show="17">60 ورقة — 17 جنيه</option>\n'
    '            <option value="80" data-price="20" data-qty="1" data-label="80 ورقة" data-show="20" data-noeng="1">80 ورقة — 20 جنيه</option>\n'
    '          </select>\n'
    '          <select class="nb-select nb-type" id="nb5type" aria-label="اختار النوع">\n'
    '            <option value="مسطر">مسطر</option>\n'
    '            <option value="إنجليزي">إنجليزي</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb5price">10 جنيه</div>\n'
    '          <div class="nb-note">صنف خاص لعشاق التميز ...</div>\n'
    '          <div class="nb-note nb-note2">ديزني الكبير · جلدته رسومات كارتون بارزة</div>\n'
    '          <div class="nb-note nb-note2">ورق فاخر · المقاس 22.5 × 16 سم</div>\n'
    '          <div class="nb-note nb-note2">متوفر منه: مسطر / إنجليزي</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%AC%D9%84%D8%AF%20%D8%A8%D8%A7%D8%B1%D8%B2" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB6_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-6" data-line="كشكول دبوس طويل A4">\n'
    '          <h3>كشكول دبوس طويل A4</h3>\n'
    '          <img src="images/catalog/notebooks/nb-6.svg" alt="كشكول دبوس طويل A4" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <div class="acc-price" id="nb6price">20 جنيه</div>\n'
    '          <div class="nb-note">انجليزي 80 ورقة · سعر مفاجأة 20 جنيه فقط</div>\n'
    '          <div class="nb-note nb-note2">حصريًا حرق أسعار</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%AF%D8%A8%D9%88%D8%B3%20%D8%B7%D9%88%D9%8A%D9%84%20A4" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB7_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-7" data-line="كشكول دبوس طويل A4 مسطر">\n'
    '          <h3>كشكول دبوس طويل A4 مسطر</h3>\n'
    '          <img src="images/catalog/notebooks/nb-7.svg" alt="كشكول دبوس طويل A4 مسطر" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="40" data-price="20" data-qty="1" data-label="40 ورقة" data-show="20">40 ورقة — 20 جنيه</option>\n'
    '            <option value="60" data-price="25" data-qty="1" data-label="60 ورقة" data-show="25">60 ورقة — 25 جنيه</option>\n'
    '            <option value="80" data-price="30" data-qty="1" data-label="80 ورقة" data-show="30">80 ورقة — 30 جنيه</option>\n'
    '            <option value="100" data-price="35" data-qty="1" data-label="100 ورقة" data-show="35">100 ورقة — 35 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb7price">20 جنيه</div>\n'
    '          <div class="nb-note">كشكول دبوس طويل مقاس A4 · مسطر</div>\n'
    '          <div class="nb-note nb-note2">40 / 60 / 80 / 100 ورقة — 20 / 25 / 30 / 35 جنيه</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%AF%D8%A8%D9%88%D8%B3%20%D8%B7%D9%88%D9%8A%D9%84%20A4%20%D9%85%D8%B3%D8%B7%D8%B1" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB8_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-8" data-line="كشكول سلك طويل A4 مسطر">\n'
    '          <h3>كشكول سلك طويل A4 مسطر</h3>\n'
    '          <img src="images/catalog/notebooks/nb-8.svg" alt="كشكول سلك طويل A4 مسطر" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="60" data-price="25" data-qty="1" data-label="60 ورقة" data-show="25">60 ورقة — 25 جنيه</option>\n'
    '            <option value="80" data-price="30" data-qty="1" data-label="80 ورقة" data-show="30">80 ورقة — 30 جنيه</option>\n'
    '            <option value="100" data-price="40" data-qty="1" data-label="100 ورقة" data-show="40">100 ورقة — 40 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb8price">25 جنيه</div>\n'
    '          <div class="nb-note">كشكول سلك طويل مقاس A4 · مسطر</div>\n'
    '          <div class="nb-note nb-note2">60 / 80 / 100 ورقة — 25 / 30 / 40 جنيه</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%B3%D9%84%D9%83%20%D8%B7%D9%88%D9%8A%D9%84%20A4" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB9_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-9" data-line="كشكول سلك قصير A5 مسطر">\n'
    '          <h3>كشكول سلك قصير A5 مسطر</h3>\n'
    '          <img src="images/catalog/notebooks/nb-9.svg" alt="كشكول سلك قصير A5 مسطر" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="40" data-price="15" data-qty="1" data-label="40 ورقة" data-show="15">40 ورقة — 15 جنيه</option>\n'
    '            <option value="60" data-price="20" data-qty="1" data-label="60 ورقة" data-show="20">60 ورقة — 20 جنيه</option>\n'
    '            <option value="80" data-price="25" data-qty="1" data-label="80 ورقة" data-show="25">80 ورقة — 25 جنيه</option>\n'
    '            <option value="100" data-price="30" data-qty="1" data-label="100 ورقة" data-show="30">100 ورقة — 30 جنيه</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb9price">15 جنيه</div>\n'
    '          <div class="nb-note">كشكول سلك قصير مقاس A5 · مسطر</div>\n'
    '          <div class="nb-note nb-note2">40 / 60 / 80 / 100 ورقة — 15 / 20 / 25 / 30 جنيه</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%B3%D9%84%D9%83%20%D9%82%D8%B5%D9%8A%D8%B1%20A5" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB10_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-10" data-line="كراسة سلك طويلة 80 ورقة إنجليزي">\n'
    '          <h3>كراسة سلك طويلة 80 ورقة إنجليزي</h3>\n'
    '          <img src="images/catalog/notebooks/nb-10.svg" alt="كراسة سلك طويلة 80 ورقة إنجليزي" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <div class="acc-price" id="nb10price">35 جنيه</div>\n'
    '          <div class="nb-note">80 ورقة · إنجليزي</div>\n'
    '          <div class="nb-note nb-note2">كراسة سلك طويلة</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B1%D8%A7%D8%B3%D8%A9%20%D8%B3%D9%84%D9%83%20%D8%B7%D9%88%D9%8A%D9%84%D8%A9%2080%20%D9%88%D8%B1%D9%82%D8%A9" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

NB11_NEW = (
    '        <div class="game-card nb-card" data-offer-id="notebooks-11" data-line="كراسة دبوس طويلة">\n'
    '          <h3>كراسة دبوس طويلة</h3>\n'
    '          <img src="images/catalog/notebooks/nb-11.svg" alt="كراسة دبوس طويلة" loading="lazy" decoding="async" width="400" height="400">\n'
    '          <select class="nb-select" aria-label="اختار عدد الورق" onchange="nbPick(this)">\n'
    '            <option value="40" data-price="20" data-qty="1" data-label="40 ورقة" data-show="20">40 ورقة — 20 جنيه</option>\n'
    '            <option value="80" data-price="35" data-qty="1" data-label="80 ورقة" data-show="35">80 ورقة — 35 جنيه</option>\n'
    '          </select>\n'
    '          <select class="nb-select nb-type" id="nb11type" aria-label="اختار النوع">\n'
    '            <option value="9 سطور">9 سطور</option>\n'
    '            <option value="مربعات">مربعات</option>\n'
    '          </select>\n'
    '          <div class="acc-price" id="nb11price">20 جنيه</div>\n'
    '          <div class="nb-note">كراسة دبوس طويلة</div>\n'
    '          <div class="nb-note nb-note2">40 ورقة — 20 جنيه · 80 ورقة — 35 جنيه</div>\n'
    '          <a class="game-btn" href="https://wa.me/201093393975?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B1%D8%A7%D8%B3%D8%A9%20%D8%AF%D8%A8%D9%88%D8%B3%20%D8%B7%D9%88%D9%8A%D9%84%D8%A9" target="_blank" rel="noopener">اطلب</a>\n'
    '        </div>\n'
    '        '
)

PRODUCTS = [
    {
        'key': 'nb-1',
        'cover': 'radwan.jpeg',
        'inside': 'nb-1-inside.jpg',
        'inside_b64': 'tools/nb-1-inside.b64',
        'block_old': NB1_OLD,
        'block_new': NB1_NEW,
        'sentinel': 'aria-label="اختار قطاعي ولا جملة"',
        'price_line': '          <div class="acc-price" id="nb1price">15 جنيه</div>\n',
        'type_id': 'nb1type',
        'type_options': ['مسطر', 'إنجليزي'],
    },
    {
        'key': 'nb-2',
        'cover': 'nb-2-cover.jpg',
        'cover_b64': 'tools/nb-2-cover.b64',
        'inside': 'nb-2-inside.jpg',
        'inside_b64': 'tools/nb-2-inside.b64',
        'block_old': NB2_OLD,
        'block_new': NB2_NEW,
        'sentinel': 'aria-label="اختار قطاعي ولا دستة"',
        'price_line': '          <div class="acc-price" id="nb2price">10 جنيه</div>\n',
        'type_id': 'nb2type',
        'type_options': ['مسطر', 'إنجليزي', 'مربعات', '9 سطور'],
    },
    {
        'key': 'nb-3',
        'cover': 'nb-2-cover.jpg',
        'inside': 'nb-2-inside.jpg',
        'block_old': NB3_OLD,
        'block_new': NB3_NEW,
        'sentinel': 'id="nb3price"',
        'price_line': '          <div class="acc-price" id="nb3price">15 جنيه</div>\n',
        'type_id': 'nb3type',
        'type_options': ['مسطر', 'إنجليزي', 'مربعات', '9 سطور'],
    },
    {
        'key': 'nb-4',
        'cover': 'nb-4-cover.jpg',
        'cover_b64': 'tools/nb-4-cover.b64',
        'inside': 'nb-4-inside.jpg',
        'inside_b64': 'tools/nb-4-inside.b64',
        'block_old': NB4_OLD,
        'block_new': NB4_NEW,
        'sentinel': 'id="nb4price"',
        'price_line': '          <div class="acc-price" id="nb4price">5 جنيه</div>\n',
        'type_id': 'nb4type',
        'type_options': ['مسطر', 'إنجليزي', 'مربعات', '9 سطور'],
    },
    {
        'key': 'nb-5',
        'cover': 'nb-5-cover.jpg',
        'cover_b64': 'tools/nb-5-cover.b64',
        'inside': 'nb-5-inside.jpg',
        'inside_b64': 'tools/nb-5-inside.b64',
        'block_old': NB5_OLD,
        'block_new': NB5_NEW,
        'sentinel': 'صنف خاص لعشاق التميز',
    },
]


# ------------------------------------------------------------------ images --

def write_source(path, b64_path):
    """Write a source photo from its .b64 carrier, once."""
    if os.path.exists(path):
        return
    with open(b64_path, 'rb') as f:
        data = base64.b64decode(f.read())
    with open(path, 'wb') as f:
        f.write(data)
    print('wrote', path, len(data), 'bytes')


def fit(img, box_w, box_h):
    scale = min(box_w / img.width, box_h / img.height)
    w = max(1, int(img.width * scale))
    h = max(1, int(img.height * scale))
    return img.resize((w, h), Image.LANCZOS)


def compose(cover_path, inside_path, out_path):
    cover = fit(Image.open(cover_path).convert('RGB'), SIZE, PANEL)
    inside = fit(Image.open(inside_path).convert('RGB'), SIZE, PANEL)
    canvas = Image.new('RGB', (SIZE, SIZE), BG)
    canvas.paste(cover, ((SIZE - cover.width) // 2, (PANEL - cover.height) // 2))
    canvas.paste(inside, ((SIZE - inside.width) // 2, PANEL + (PANEL - inside.height) // 2))
    ImageDraw.Draw(canvas).line([(0, PANEL), (SIZE, PANEL)], fill=LINE, width=2)
    canvas.save(out_path, 'WEBP', quality=84, method=6)
    print('wrote', out_path, os.path.getsize(out_path), 'bytes')


# ---------------------------------------------------------------- the page --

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
    "  var ty=card.querySelector('.nb-type');\n"
    "  if(ty){var eng=null,i;\n"
    "    for(i=0;i<ty.options.length;i++){if(ty.options[i].value==='إنجليزي')eng=ty.options[i];}\n"
    "    if(o.getAttribute('data-noeng')){if(eng)eng.disabled=true;ty.value='مسطر';ty.disabled=true;}\n"
    "    else{if(eng)eng.disabled=false;ty.disabled=false;}}\n"
    "}"
)

PRICE_OLD_JS = "          cur.price=parseInt(o.getAttribute('data-price'),10)||it.price;"
PRICE_NEW_JS = "          cur.price=parseFloat(o.getAttribute('data-price'))||it.price;"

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
    "          cur.price=parseFloat(o.getAttribute('data-price'))||it.price;\n"
    "          cur.q=parseInt(o.getAttribute('data-qty'),10)||1;\n"
    "          cur.name=(lbl?it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+lbl:it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+o.value+' ورقة');}\n"
    "        var ty=card.querySelector('.nb-type');\n"
    "        if(ty&&ty.options.length){var tv=ty.options[ty.selectedIndex].value;\n"
    "          cur.id=cur.id+'-'+tv;\n"
    "          cur.name=cur.name+' — '+tv;}"
)

TYPE_APPEND_OLD = (
    "          cur.name=(lbl?it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+lbl:it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+o.value+' ورقة');}"
)

TYPE_APPEND_NEW = (
    "          cur.name=(lbl?it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+lbl:it.name.replace(/ 40 \\/ 60 \\/ 80$/,'')+' — '+o.value+' ورقة');}\n"
    "        var ty=card.querySelector('.nb-type');\n"
    "        if(ty&&ty.options.length){var tv=ty.options[ty.selectedIndex].value;\n"
    "          cur.id=cur.id+'-'+tv;\n"
    "          cur.name=cur.name+' — '+tv;}"
)

ADD_OLD = "    if(f){f.q+=1}else{c.push(it)}"
ADD_NEW = "    if(f){f.q+=(it.q||1)}else{c.push(it)}"

LOCK_OLD = (
    "function nbPick(sel){\n"
    "  var card=sel.closest('.nb-card');\n"
    "  var o=sel.options[sel.selectedIndex];\n"
    "  var pr=card.querySelector('.acc-price');\n"
    "  var v=o.getAttribute('data-show')||o.getAttribute('data-price');\n"
    "  if(pr)pr.textContent=v+' جنيه';\n"
    "}"
)

LOCK_NEW = (
    "function nbPick(sel){\n"
    "  var card=sel.closest('.nb-card');\n"
    "  var o=sel.options[sel.selectedIndex];\n"
    "  var pr=card.querySelector('.acc-price');\n"
    "  var v=o.getAttribute('data-show')||o.getAttribute('data-price');\n"
    "  if(pr)pr.textContent=v+' جنيه';\n"
    "  var ty=card.querySelector('.nb-type');\n"
    "  if(ty){var eng=null,i;\n"
    "    for(i=0;i<ty.options.length;i++){if(ty.options[i].value==='إنجليزي')eng=ty.options[i];}\n"
    "    if(o.getAttribute('data-noeng')){if(eng)eng.disabled=true;ty.value='مسطر';ty.disabled=true;}\n"
    "    else{if(eng)eng.disabled=false;ty.disabled=false;}}\n"
    "}"
)

JS_STEPS = [
    (PICK_OLD, PICK_NEW, 'nbPick price', "var v=o.getAttribute('data-show')"),
    (PRICE_OLD_JS, PRICE_NEW_JS, 'option price', "cur.price=parseFloat(o.getAttribute('data-price'))"),
    (BRANCH_OLD, BRANCH_NEW, 'basket line', "cur.q=parseInt(o.getAttribute('data-qty')"),
    (TYPE_APPEND_OLD, TYPE_APPEND_NEW, 'paper type on the line', "var ty=card.querySelector('.nb-type')"),
    (LOCK_OLD, LOCK_NEW, 'type lock for the 80 option', 'ty.disabled=true'),
    (ADD_OLD, ADD_NEW, 'basket quantity', 'f.q+=(it.q||1)'),
]


RENAME_OLD = (
    '<div class="game-card nb-card" data-offer-id="notebooks-4" data-line="كراسة 28 لوكس">\n'
    '          <h3>كراسة 28 لوكس</h3>\n'
    '          <img src="images/catalog/notebooks/nb-4.webp" alt="كراسة 28 لوكس"'
)

RENAME_NEW = (
    '<div class="game-card nb-card" data-offer-id="notebooks-4" data-line="كراسة 28 شعبية">\n'
    '          <h3>كراسة 28 شعبية</h3>\n'
    '          <img src="images/catalog/notebooks/nb-4.webp" alt="كراسة 28 شعبية"'
)

HREF_OLD = '?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B1%D8%A7%D8%B3%D8%A9%2028%20%D9%84%D9%88%D9%83%D8%B3"'
HREF_NEW = '?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B1%D8%A7%D8%B3%D8%A9%2028%20%D8%B4%D8%B9%D8%A8%D9%8A%D8%A9"'

REN5_OLD = (
    '<div class="game-card nb-card" data-offer-id="notebooks-5" data-line="كشكول جلد بارز ديزني">\n'
    '          <h3>كشكول جلد بارز ديزني</h3>\n'
    '          <img src="images/catalog/notebooks/nb-5.webp" alt="كشكول جلد بارز ديزني"'
)

REN5_NEW = (
    '<div class="game-card nb-card" data-offer-id="notebooks-5" data-line="كشكول غلاف كرتون تقيل بارز ديزني">\n'
    '          <h3>كشكول غلاف كرتون تقيل بارز ديزني</h3>\n'
    '          <img src="images/catalog/notebooks/nb-5.webp" alt="كشكول غلاف كرتون تقيل بارز ديزني"'
)

HREF5_OLD = '?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%AC%D9%84%D8%AF%20%D8%A8%D8%A7%D8%B1%D8%B2"'
HREF5_NEW = '?text=%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B7%D9%84%D8%A8%3A%20%D9%83%D8%B4%D9%83%D9%88%D9%84%20%D8%BA%D9%84%D8%A7%D9%81%20%D9%83%D8%B1%D8%AA%D9%88%D9%86%20%D8%AA%D9%82%D9%8A%D9%84%20%D8%A8%D8%A7%D8%B1%D8%B2%20%D8%AF%D9%8A%D8%B2%D9%86%D9%8A"'

def swap(html, old, new, label, sentinel):
    if sentinel in html:
        print('already patched', label)
        return html
    n = html.count(old)
    if n == 1:
        print('patched', label)
        return html.replace(old, new)
    raise SystemExit('cannot patch %s: found %d copies' % (label, n))


def type_select(p):
    opts = ''.join('            <option value="%s">%s</option>\n' % (o, o) for o in p['type_options'])
    return (
        '          <select class="nb-select nb-type" id="%s" aria-label="اختار النوع">\n' % p['type_id']
        + opts
        + '          </select>\n'
    )


def patch_page():
    with open(PAGE, encoding='utf-8') as f:
        html = f.read()
    before = html
    for old, new, label, sentinel in JS_STEPS:
        html = swap(html, old, new, label, sentinel)
    html = swap(html, NB5_NEW, NB5_NEW + '\n' + NB6_NEW, 'nb-6 card', 'id="nb6price"')
    html = swap(html, NB6_NEW, NB6_NEW + '\n' + NB7_NEW, 'nb-7 card', 'id="nb7price"')
    html = swap(html, NB7_NEW, NB7_NEW + '\n' + NB8_NEW, 'nb-8 card', 'id="nb8price"')
    html = swap(html, NB8_NEW, NB8_NEW + '\n' + NB9_NEW, 'nb-9 card', 'id="nb9price"')
    html = swap(html, NB9_NEW, NB9_NEW + '\n' + NB10_NEW, 'nb-10 card', 'id="nb10price"')
    html = swap(html, NB10_NEW, NB10_NEW + '\n' + NB11_NEW, 'nb-11 card', 'id="nb11price"')
    for p in PRODUCTS:
        html = swap(html, p['block_old'], p['block_new'], p['key'] + ' card', p['sentinel'])
        if p.get('price_line'):
            html = swap(html, p['price_line'], type_select(p) + p['price_line'],
                        p['key'] + ' type box', 'id="%s"' % p['type_id'])
    html = swap(html, RENAME_OLD, RENAME_NEW, 'nb-4 name', 'data-line="كراسة 28 شعبية"')
    html = swap(html, REN5_OLD, REN5_NEW, 'nb-5 name', 'data-line="كشكول غلاف كرتون تقيل بارز ديزني"')
    html = swap(html, HREF5_OLD, HREF5_NEW, 'nb-5 whatsapp text', '%%D8%%BA%%D9%%84%%D8%%A7%%D9%%81')
    html = swap(html, HREF_OLD, HREF_NEW, 'nb-4 whatsapp text', '%D9%83%D8%B1%D8%A7%D8%B3%D8%A9%2028%20%D8%B4%D8%B9%D8%A8%D9%8A%D8%A9"')
    if html != before:
        with open(PAGE, 'w', encoding='utf-8') as f:
            f.write(html)


def main():
    for p in PRODUCTS:
        if not p.get('cover'):
            continue
        if p.get('cover_b64'):
            write_source(os.path.join(SRC, p['cover']), p['cover_b64'])
        if p.get('inside_b64'):
            write_source(os.path.join(SRC, p['inside']), p['inside_b64'])
        compose(os.path.join(SRC, p['cover']), os.path.join(SRC, p['inside']),
                os.path.join(SRC, p['key'] + '.webp'))
    patch_page()


if __name__ == '__main__':
    main()
# rerun marker: nb5-rename
