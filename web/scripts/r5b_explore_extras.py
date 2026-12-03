#!/usr/bin/env python
"""
r5b_explore_extras.py -- R5b: frame LARI follower (A2) dan frame DUDUK istirahat ditempel sebagai baris baru di bawah atlas
eksplorasi final (web/public/assets/characters/final/Cxx_explore.png, sel 32x48, kaki y=46). Baris asli TIDAK diubah.

STATUS: DRAFT / NEEDS_REVIEW. Turunan bilangan bulat piksel dari frame Phase 10 yang sudah ada (bukan redraw, K1 opsi a):
  * lari (C02 Velthia, C03 Torvan): 4 frame/arah dari siklus jalan atlas itu sendiri. Badan atas condong 1 px ke arah lari
    (samping), seluruh badan terangkat 1 px pada frame langkah (fase melayang), lengan/kaki mengikuti frame jalan asli.
    Sebelumnya follower memakai frame jalan yang dipercepat.
  * duduk (C01 Yaric, C02, C03, C07 Zira): menghadap depan. Badan atas turun 9 px; pinggul-ke-kaki (17 baris) dipadatkan jadi
    8 baris dan dilebarkan 2 px kiri-kanan (kaki bersila / gaun terhampar). Dua frame: napas (badan atas turun 1 px).

Idempoten: jumlah baris asli disimpan di JSON (`r5b.base_rows`), skrip memotong ke baris itu dulu sebelum menempel ulang.
JSON mendapat `anims.<arah>.sprint` (C02/C03) dan `r5b.sit` = [indeks frame duduk 0, 1].

Run:  python -I web/scripts/r5b_explore_extras.py
"""
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
FINAL = os.path.join(HERE, '..', 'public', 'assets', 'characters', 'final')
CW, CH = 32, 48
DIRS = ['down', 'left', 'right', 'up']
HIP = 30          # baris pinggul (sabuk) di sel 32x48; kaki di y=46
DROP = 9          # duduk: badan atas turun
RUNNERS = ('C02', 'C03')
SITTERS = ('C01', 'C02', 'C03', 'C07')


def cell(img, idx, cols):
    r, c = divmod(idx, cols)
    return img[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW].copy()


def shift(f, dx=0, dy=0, rows=None):
    """Geser seluruh sel (atau baris rows=(y0,y1)) sejauh dx, dy; piksel tertinggal transparan."""
    out = f.copy()
    y0, y1 = rows if rows else (0, CH)
    band = f[y0:y1].copy()
    out[y0:y1] = 0
    h = y1 - y0
    tgt = np.zeros_like(band)
    xs = slice(max(0, dx), CW + min(0, dx))
    xsrc = slice(max(0, -dx), CW - max(0, dx))
    tgt[:, xs] = band[:, xsrc]
    if dy:
        moved = np.zeros_like(out)
        moved[max(0, y0 + dy):y1 + dy] = tgt[max(0, -(y0 + dy)):h]
        keep = moved[..., 3] > 0
        out[keep] = moved[keep]
        return out
    out[y0:y1] = np.where(tgt[..., 3:4] > 0, tgt, out[y0:y1])
    return out


def run_frames(img, cols, walk, dirn):
    """walk = 4 indeks siklus jalan (stand, langkah A, stand, langkah B)."""
    lean = {'left': -1, 'right': 1}.get(dirn, 0)
    out = []
    for k, idx in enumerate(walk):
        f = cell(img, idx, cols)
        if lean:
            f = shift(f, dx=lean, rows=(0, HIP - 4))
        if k % 2 == 1:                      # fase melayang: seluruh badan naik 1 px
            f = shift(f, dy=-1)
        out.append(f)
    return out


def sit_frame(stand, breath=0):
    out = np.zeros_like(stand)
    upper = stand[:HIP]
    top = DROP + breath
    out[top:top + HIP] = np.where(upper[..., 3:4] > 0, upper, out[top:top + HIP])
    lower = stand[HIP:47]                   # 17 baris pinggul..kaki
    n = 47 - (HIP + DROP)                   # 8 baris
    rows = [lower[round(j * (len(lower) - 1) / (n - 1))] for j in range(n)]
    lap = np.stack(rows, 0)
    ys, xs = np.where(lap[..., 3] > 0)
    if len(xs):
        x0, x1 = xs.min(), xs.max() + 1
        w = x1 - x0
        nw = w + 4
        src_x = [x0 + min(w - 1, int(i * w / nw)) for i in range(nw)]
        wide = lap[:, src_x]
        nx0 = max(0, x0 - 2)
        region = out[HIP + DROP:47, nx0:nx0 + nw]
        wide = wide[:, :region.shape[1]]
        out[HIP + DROP:47, nx0:nx0 + wide.shape[1]] = np.where(wide[..., 3:4] > 0, wide, region)
    return out


def process(cid):
    png = os.path.join(FINAL, f'{cid}_explore.png')
    js = png[:-4] + '.json'
    meta = json.load(open(js, encoding='utf-8'))
    img = np.array(Image.open(png).convert('RGBA'))
    cols = meta.get('cols') or img.shape[1] // CW
    base_rows = meta.get('r5b', {}).get('base_rows') or img.shape[0] // CH
    img = img[:base_rows * CH]
    anims = meta.get('anims', {})
    new_rows = []
    if cid in RUNNERS:
        for d in DIRS:
            walk = anims[d]['walk']['frames']
            walk = (walk * 2)[:4] if len(walk) < 4 else walk[:4]
            row = run_frames(img, cols, walk, d)
            new_rows.append(row)
    stand = cell(img, anims['down']['idle']['frames'][0], cols)
    sits = [sit_frame(stand, 0), sit_frame(stand, 1)]
    if new_rows and cols >= 6:
        new_rows[0] = new_rows[0] + sits     # baris lari 'down': kolom 4-5 = duduk
    else:
        new_rows.append(sits)
    block = np.zeros((CH * len(new_rows), cols * CW, 4), np.uint8)
    for r, row in enumerate(new_rows):
        for c, f in enumerate(row):
            block[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW] = f
    out = np.concatenate([img, block], 0)
    out[out[..., 3] == 0] = 0
    Image.fromarray(out).save(png, optimize=True)
    first = base_rows * cols
    if cid in RUNNERS:
        for i, d in enumerate(DIRS):
            anims[d]['sprint'] = {'frames': [first + i * cols + k for k in range(4)], 'fps': 12}
        sit_idx = [first + 4, first + 5]
    else:
        sit_idx = [first, first + 1]
    meta['anims'] = anims
    meta['atlas_size'] = [out.shape[1], out.shape[0]]
    meta['r5b'] = {'base_rows': base_rows, 'sit': sit_idx, 'run': cid in RUNNERS, 'status': 'NEEDS_REVIEW',
                   'generated_by': 'web/scripts/r5b_explore_extras.py',
                   'note': 'Baris tambahan R5b: lari (condong 1 px + fase melayang) dan duduk (badan turun, kaki dipadatkan). Turunan piksel bulat, bukan redraw.'}
    with open(js, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(meta, fh, indent=2)
        fh.write('\n')
    print(f'{cid}: +{len(new_rows)} baris, duduk {sit_idx}' + (', lari 4x4' if cid in RUNNERS else ''))


if __name__ == '__main__':
    for cid in SITTERS:
        process(cid)
