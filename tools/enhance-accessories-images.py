#!/usr/bin/env python3
"""Prepare the girls' accessories product photos for the catalog.

Style: the product on a plain white square, same as the games images.

    python3 tools/enhance-accessories-images.py SRC_DIR OUT_DIR

Every photo is put on a 900px white square, then written as an optimised WebP.
The treatment is a flat-field correction: a smooth estimate of the photo's own
backdrop is divided out, which turns the grey backdrop and its shadows white
while keeping the item's colours, prints and metal finish. Small dark specks
that are not part of the item are dropped. Nothing is recoloured or retouched.

Single tunable knob: STRENGTH (0 = the original photo, 1 = the current
treatment). The brightness, contrast, colour and sharpening amounts are scaled
by it.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

STRENGTH = 1.0

SQUARE = 900        # side of the white canvas, in pixels
PAD = 44            # breathing room around the item, in pixels
WHITE_POINT = 236   # anything this bright or brighter becomes pure white
GAMMA = 0.96
SPECK_FRACTION = 0.04  # blobs smaller than this share of the item are dropped

# Full-strength amounts; each is multiplied by STRENGTH.
BRIGHTNESS = 0.04
CONTRAST = 0.10
COLOR = 0.08
SHARPEN_PERCENT = 55
SHARPEN_RADIUS = 1.1

WEBP_QUALITY = 82
WEBP_METHOD = 6


def backdrop(im):
    """Smooth estimate of the photo's own backdrop brightness, per channel."""
    small = im.resize((max(8, im.width // 8), max(8, im.height // 8)), Image.BILINEAR)
    small = small.filter(ImageFilter.MaxFilter(9))
    bg = small.resize(im.size, Image.BICUBIC)
    return bg.filter(ImageFilter.GaussianBlur(9))


def flatten(im):
    a = np.asarray(im, dtype=np.float32)
    b = np.asarray(backdrop(im), dtype=np.float32)
    chans = []
    for c in range(3):
        bg = np.maximum(b[:, :, c], 1.0)
        chans.append(np.clip(a[:, :, c] / bg * 255.0, 0, 255))
    out = np.stack(chans, axis=2)
    out = np.clip(out / float(WHITE_POINT) * 255.0, 0, 255)
    out = np.clip(255.0 * (out / 255.0) ** GAMMA, 0, 255)
    return Image.fromarray(out.astype(np.uint8), "RGB")


def drop_specks(im, min_frac=SPECK_FRACTION):
    """White out small dark blobs that are not part of the item."""
    g = np.asarray(im.convert("L"), dtype=np.uint8)
    mask = g < 238
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    comps = []
    for y0 in range(h):
        row = mask[y0]
        for x0 in range(w):
            if row[x0] and not seen[y0, x0]:
                stack = [(y0, x0)]
                seen[y0, x0] = True
                pix = []
                while stack:
                    y, x = stack.pop()
                    pix.append((y, x))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True
                            stack.append((ny, nx))
                comps.append(pix)
    if not comps:
        return im
    biggest = max(len(c) for c in comps)
    a = np.asarray(im, dtype=np.uint8).copy()
    for c in comps:
        if len(c) < biggest * min_frac:
            for y, x in c:
                a[y, x] = 255
    return Image.fromarray(a, "RGB")


def crop_and_square(im):
    g = np.asarray(im.convert("L"), dtype=np.uint8)
    ys, xs = np.where(g < 244)
    if len(xs):
        im = im.crop((max(0, xs.min() - 4), max(0, ys.min() - 4),
                      min(im.width, xs.max() + 5), min(im.height, ys.max() + 5)))
    side = max(im.width, im.height) + PAD * 2
    canvas = Image.new("RGB", (side, side), (255, 255, 255))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    return canvas.resize((SQUARE, SQUARE), Image.LANCZOS)


def enhance(im, strength=STRENGTH):
    im = im.convert("RGB")
    if strength <= 0:
        return crop_and_square(im)
    im = drop_specks(flatten(im))
    im = crop_and_square(im)
    im = ImageEnhance.Brightness(im).enhance(1 + BRIGHTNESS * strength)
    im = ImageEnhance.Contrast(im).enhance(1 + CONTRAST * strength)
    im = ImageEnhance.Color(im).enhance(1 + COLOR * strength)
    im = im.filter(ImageFilter.UnsharpMask(
        radius=SHARPEN_RADIUS,
        percent=int(SHARPEN_PERCENT * strength),
        threshold=3,
    ))
    return im


def main(src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    names = sorted(n for n in os.listdir(src_dir)
                   if os.path.splitext(n)[1].lower() in (".jpg", ".jpeg", ".png", ".webp"))
    if not names:
        raise SystemExit("no source photos in " + src_dir)
    for name in names:
        pid = os.path.splitext(name)[0]
        src = Image.open(os.path.join(src_dir, name))
        out = enhance(src)
        out.save(os.path.join(out_dir, pid + ".webp"),
                 "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        print(pid, src.size, "->", out.size)
    print("wrote", len(names), "images to", out_dir)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: enhance-accessories-images.py SRC_DIR OUT_DIR")
    main(sys.argv[1], sys.argv[2])
