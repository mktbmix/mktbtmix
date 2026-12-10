#!/usr/bin/env python3
"""Enhance the girls' accessories product photos for the catalog.

Single tunable knob: STRENGTH (0 = the original photo, 1 = the current
treatment). Every adjustment below is scaled by it, so raising or lowering
STRENGTH dials the whole treatment up or down in one edit.

    python3 tools/enhance-accessories-images.py SRC_DIR OUT_DIR

Photos are never cropped and never resized up: the original aspect ratio and
pixel size are kept, and each is written as an optimised WebP.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

STRENGTH = 1.45

# Full-strength amounts; each is multiplied by STRENGTH.
WHITE_BALANCE = 0.65   # how far to neutralise the grey/green cast of the bags
BRIGHTNESS = 0.10      # +10% exposure at full strength
CONTRAST = 0.12
COLOR = 0.08
SHARPEN_PERCENT = 55   # unsharp-mask amount
SHARPEN_RADIUS = 1.1

WEBP_QUALITY = 82
WEBP_METHOD = 6


def neutralise_cast(im, amount):
    """Gray-world white balance: pull the channel means together."""
    if amount <= 0:
        return im
    a = np.asarray(im, dtype=np.float32)
    means = a.reshape(-1, 3).mean(axis=0)
    target = means.mean()
    gains = (target / np.maximum(means, 1.0)) ** amount
    a = np.clip(a * gains, 0, 255)
    return Image.fromarray(a.astype(np.uint8), "RGB")


def enhance(im, strength=STRENGTH):
    if strength <= 0:
        return im
    im = neutralise_cast(im, WHITE_BALANCE * strength)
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
    names = sorted(n for n in os.listdir(src_dir) if n.lower().endswith((".jpg", ".jpeg", ".png")))
    for name in names:
        stem = os.path.splitext(name)[0]
        with Image.open(os.path.join(src_dir, name)) as raw:
            im = raw.convert("RGB")
            out = enhance(im)
            path = os.path.join(out_dir, stem + ".webp")
            out.save(path, "WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
        print(f"{stem}: {im.size[0]}x{im.size[1]} -> {os.path.getsize(path)//1024} KB")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
