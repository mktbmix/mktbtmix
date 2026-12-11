"""Combine the two photos of each notebook offer into one card image.

Each notebook offer has two source photos in images/catalog/notebooks/:
one of the cover designs and one of the inside pages. The cards need a
single square image that shows both, so the customer sees the cover and
the paper he is buying.

Run from the repository root:
    python3 tools/compose-notebook-images.py
"""
# rerun marker: 1
import os
from PIL import Image, ImageDraw

SRC = 'images/catalog/notebooks'

# (output name, cover photo, inside-pages photo)
PAIRS = [
    ('nb-1', 'radwan.jpeg', '80_0001.jpg'),
    ('nb-2', 'quds.jpeg', '40_0001.jpg'),
    ('nb-3', 'quds.jpeg', '60_0001.jpg'),
    ('nb-4', 'gharib.jpeg', '28_0001.jpg'),
    ('nb-5', 'elsafa.jpeg', 'lox_0001.jpg'),
]

SIZE = 800          # square canvas
PANEL = SIZE // 2   # each photo gets half of the height
BG = (255, 255, 255)
LINE = (226, 232, 240)


def fit(img, box_w, box_h):
    """Scale the photo down to fit the box, keeping its proportions."""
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

    draw = ImageDraw.Draw(canvas)
    draw.line([(0, PANEL), (SIZE, PANEL)], fill=LINE, width=2)

    canvas.save(out_path, 'WEBP', quality=84, method=6)
    return os.path.getsize(out_path)


def main():
    for name, cover, inside in PAIRS:
        cover_path = os.path.join(SRC, cover)
        inside_path = os.path.join(SRC, inside)
        out_path = os.path.join(SRC, name + '.webp')
        missing = [p for p in (cover_path, inside_path) if not os.path.exists(p)]
        if missing:
            print('missing source, skipped:', name, missing)
            continue
        size = compose(cover_path, inside_path, out_path)
        print('wrote', out_path, size, 'bytes')


if __name__ == '__main__':
    main()
