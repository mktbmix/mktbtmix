#!/usr/bin/env python3
"""بيستخرج أصناف BookClac.xlsx لملف JSON عشان اختبار BookMatch يشتغل عليه.
الاستخدام: python3 tools/bookmatch-fixture.py [BookClac.xlsx] [out.json]
"""
import json
import sys

import openpyxl

SRC = sys.argv[1] if len(sys.argv) > 1 else 'BookClac.xlsx'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'tools/bookmatch-fixture.json'


def s(v):
    return '' if v is None else str(v).strip()


def main():
    wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)
    ws = wb[wb.sheetnames[0]]
    rows = list(ws.iter_rows(values_only=True))
    hdr = [s(h) for h in rows[0]]
    idx = {h: i for i, h in enumerate(hdr)}

    def cell(r, name):
        i = idx.get(name)
        return r[i] if i is not None and i < len(r) else None

    items = []
    for n, r in enumerate(rows[1:], start=2):
        raw = s(cell(r, 'بيان الأصناف'))
        if not raw:
            continue
        items.append({
            'row': n,
            'itemCode': s(cell(r, 'كود الصنف')),
            'rawName': raw,
            'publisher': s(cell(r, 'دار نشر')),
            'subject': s(cell(r, 'مادة')),
            'grade': s(cell(r, 'الصف الدراسي')),
            'label': s(cell(r, 'لقب العمود')),
            'priceAfter': cell(r, 'بعد الخصم'),
            'cover': cell(r, 'سعر الغلاف'),
        })
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(items, f, ensure_ascii=False, indent=1)
    print('كتبت %d صنف في %s' % (len(items), OUT))


if __name__ == '__main__':
    main()
