"""Lembar gabungan screenshot QA untuk review Game Director.

Pemakaian (dari root repo):
  python web/tests/e2e/make-review-sheet.py .dev-cache/test-artifacts/r2b-gate2 _REVIEW_SHEET_gate2.png "R2b Gate 2 (Poin 3-6)" name1 name2 ...
Tiap `name` dicari sebagai `<name>_1920.png` dan `<name>_1366.png`; keduanya ditaruh berdampingan dengan label.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

THUMB_W, THUMB_H = 640, 360
PAD, LABEL_H, HEAD_H = 16, 30, 56
BG, FG, DIM = (18, 13, 25), (232, 226, 210), (150, 140, 160)


def font(size: int) -> ImageFont.ImageFont:
    for name in ("segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def main() -> int:
    folder, out_name, title, *names = sys.argv[1:]
    root = Path(folder)
    cells = []
    for n in names:
        for w in (1920, 1366):
            p = root / f"{n}_{w}.png"
            cells.append((f"{n} · {w}", p if p.exists() else None))
    cols = 4
    rows = (len(cells) + cols - 1) // cols
    sheet = Image.new("RGB", (PAD + cols * (THUMB_W + PAD), HEAD_H + rows * (LABEL_H + THUMB_H + PAD) + PAD), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 14), title, fill=FG, font=font(26))
    f = font(17)
    for i, (label, path) in enumerate(cells):
        x = PAD + (i % cols) * (THUMB_W + PAD)
        y = HEAD_H + (i // cols) * (LABEL_H + THUMB_H + PAD)
        d.text((x, y + 5), label, fill=FG if path else DIM, font=f)
        if path:
            im = Image.open(path).convert("RGB")
            im.thumbnail((THUMB_W, THUMB_H), Image.LANCZOS)
            sheet.paste(im, (x, y + LABEL_H))
        else:
            d.rectangle((x, y + LABEL_H, x + THUMB_W, y + LABEL_H + THUMB_H), outline=DIM)
            d.text((x + 12, y + LABEL_H + 12), "(tidak ada)", fill=DIM, font=f)
    out = root / out_name
    sheet.save(out)
    missing = [l for l, p in cells if not p]
    print(f"saved {out} ({len(cells) - len(missing)}/{len(cells)} gambar)")
    return 1 if missing else 0


if __name__ == "__main__":
    raise SystemExit(main())
