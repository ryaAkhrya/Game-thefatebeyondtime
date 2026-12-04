#!/usr/bin/env python
"""
r5c_outfits.py -- R5c (H2) varian pakaian Yaric lewat palette swap MANTEL saja (bukan redraw, K1).
STATUS: DRAFT / NEEDS_REVIEW. Disetujui arah warnanya oleh GD (4 Des 2026): merah bawaan / Jaket Pasar biru tua / Rompi
Penjaga zaitun.

Mask mantel = piksel merah (hue < 0.032 atau > 0.951, saturasi > 0.28, 0.12 < L < 0.62; tinta gelap tidak pernah tersentuh) yang termasuk komponen terhubung
besar DI DALAM SATU SEL (32x48 eksplorasi, 96x96 battle, potret utuh). Wajib per sel: bila dihitung pada seluruh atlas,
ambang komponen membuang semua piksel (temuan cek ulang R5c). Kulit, rambut, sabuk, sepatu dan tali pedang tidak ikut.
Recolor = hue/saturasi target, kecerahan asli dipertahankan.

Output (kunci runtime `<dasar>__<pakaian>`, lihat src/game/rpg/outfits.ts):
  public/assets/characters/final/C01_explore__{market,warden}.png  (+ .json salinan meta atlas dasar, termasuk baris R5b)
  public/assets/battle/C01_ATLAS_PIXEL_PASS_V3_3__{market,warden}.png
  public/assets/portraits_hd/C01_<EKSPRESI>__{market,warden}.png
Atlas Ground Slam tidak diubah (hanya bongkahan batu, tanpa badan Yaric).

Run:  python -I web/scripts/r5c_outfits.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
PUB = os.path.normpath(os.path.join(HERE, '..', 'public', 'assets'))
OUTFITS = {'market': (0.615, 0.36, 0.80), 'warden': (0.17, 0.26, 0.92)}   # (hue, saturasi, faktor kecerahan)
EXPR = ['ANGRY', 'CONFUSED', 'DETERMINED', 'EMBARRASSED', 'HAPPY', 'NEUTRAL', 'SAD', 'SURPRISED']


def hls(a):
    rgb = a[..., :3] / 255.0
    mx, mn = rgb.max(-1), rgb.min(-1)
    l = (mx + mn) / 2
    d = mx - mn
    with np.errstate(invalid='ignore', divide='ignore'):
        s = np.where(d == 0, 0, d / np.where(l > 0.5, 2 - mx - mn, mx + mn + 1e-9))
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        rc, gc, bc = [(mx - c) / (d + 1e-9) for c in (r, g, b)]
        h = np.where(r == mx, bc - gc, np.where(g == mx, 2 + rc - bc, 4 + gc - rc))
    h = np.where(d == 0, 0, (h / 6) % 1)
    return h, l, s


def hls_to_rgb(h, l, s):
    def f(p, q, t):
        t = t % 1
        return np.where(t < 1 / 6, p + (q - p) * 6 * t, np.where(t < 1 / 2, q, np.where(t < 2 / 3, p + (q - p) * (2 / 3 - t) * 6, p)))
    q = np.where(l < 0.5, l * (1 + s), l + s - l * s)
    p = 2 * l - q
    return np.stack([f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)], -1)


def cape_mask(a, minfrac=0.04):
    h, l, s = hls(a.astype(float))
    m = (a[..., 3] > 0) & ((h < 0.032) | (h > 0.951)) & (s > 0.28) & (l > 0.12) & (l < 0.62)
    if not m.any():
        return m
    lab, n = ndimage.label(ndimage.binary_closing(m, iterations=1) & (a[..., 3] > 0) | m, structure=np.ones((3, 3)))
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    keep = [i + 1 for i, v in enumerate(sizes) if v >= max(6, minfrac * m.sum())]
    return m & np.isin(lab, keep)


def recolor_cell(a, th, ts, kl):
    out = a.copy()
    m = cape_mask(a)
    if not m.any():
        return out
    _, l, s = hls(a.astype(float))
    L = np.clip(l[m] * kl, 0, 1)
    S = np.clip(ts * s[m] / 0.4, 0, 1)
    out[m, :3] = np.round(hls_to_rgb(np.full_like(L, th), L, S) * 255).astype(np.uint8)
    return out


def per_cell(a, cw, ch, t):
    out = a.copy()
    for r in range(a.shape[0] // ch):
        for c in range(a.shape[1] // cw):
            sl = (slice(r * ch, (r + 1) * ch), slice(c * cw, (c + 1) * cw))
            out[sl] = recolor_cell(a[sl], *t)
    return out


def main():
    ex_png = os.path.join(PUB, 'characters', 'final', 'C01_explore.png')
    bt_png = os.path.join(PUB, 'battle', 'C01_ATLAS_PIXEL_PASS_V3_3.png')
    ex = np.array(Image.open(ex_png).convert('RGBA'))
    bt = np.array(Image.open(bt_png).convert('RGBA'))
    meta = json.load(open(ex_png[:-4] + '.json', encoding='utf-8'))
    for o, t in OUTFITS.items():
        e = per_cell(ex, 32, 48, t)
        Image.fromarray(e).save(ex_png[:-4] + f'__{o}.png', optimize=True)
        m = dict(meta, r5c_outfit=o, r5c_note='R5c H2: palette swap mantel dari C01_explore.png (scripts/r5c_outfits.py). DRAFT / NEEDS_REVIEW.')
        with open(ex_png[:-4] + f'__{o}.json', 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(m, fh, indent=2)
            fh.write('\n')
        b = per_cell(bt, 96, 96, t)
        Image.fromarray(b).save(bt_png[:-4] + f'__{o}.png', optimize=True)
        for ex_name in EXPR:
            p = os.path.join(PUB, 'portraits_hd', f'C01_{ex_name}.png')
            a = np.array(Image.open(p).convert('RGBA'))
            Image.fromarray(recolor_cell(a, *t)).save(p[:-4] + f'__{o}.png', optimize=True)
        changed = int((e != ex).any(-1).sum())
        print(f'{o}: eksplorasi {changed} px berubah, battle {int((b != bt).any(-1).sum())} px, 8 potret')


if __name__ == '__main__':
    main()
