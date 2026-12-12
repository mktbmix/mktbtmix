#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Remove the trial-version notice from every page.

Undoes tools/patch-trial-notice.py: drops the notice div and both of the style
blocks it added, including the absolute positioning and the body padding-top
that kept the floating icons clear of it, so nothing is left where it sat.

Run from the repository root by .github/workflows/remove-trial-notice.yml.
Safe to re-run: pages without the notice are left alone.
"""
import glob
import re

DIV = re.compile(r'<div id="trialbar"[^>]*>.*?</div>\s*', re.S)
CSS = re.compile(r'<style id="trialbar-css">.*?</style>\s*', re.S)
FIX = re.compile(r'<style id="trialbar-flexfix">.*?</style>\s*', re.S)
LEFTOVER = re.compile(r'\n?body\{padding-top:34px;\}', re.S)

PAGES = sorted(glob.glob('*.html')) + sorted(glob.glob('p/*.html'))


def clean(page):
    with open(page, encoding='utf-8') as f:
        html = f.read()
    before = html
    html = DIV.sub('', html)
    html = CSS.sub('', html)
    html = FIX.sub('', html)
    if 'trialbar' not in html:
        html = LEFTOVER.sub('', html)
    if html != before:
        with open(page, 'w', encoding='utf-8') as f:
            f.write(html)
        return True
    return False


def main():
    touched = 0
    left = []
    for page in PAGES:
        if clean(page):
            touched += 1
        with open(page, encoding='utf-8') as f:
            if 'trialbar' in f.read():
                left.append(page)
    print('removed from %d page(s)' % touched)
    if left:
        print('still mentions trialbar: ' + ', '.join(left))


if __name__ == '__main__':
    main()

# runs from .github/workflows/strip-branch.yml, which publishes branch cf-nostrip
