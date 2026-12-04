#!/usr/bin/env python
"""
build_r5c_enemies.py -- R5c (K5) atlas battle musuh baru + varian elit. STATUS: DRAFT / NEEDS_REVIEW.

1) M07 Bandit Golok, M08 Bandit Pisau, M09 Kepala Bandit, M10 Kumbang Lumut, M11 Rubah Bayang:
   sumber = sprite idle final 96x96 di web/scripts/battle-art/bandit_r5c/src/<ID>_idle.png (+ sprite text .txt), digambar
   dengan skill pixel-art (jalur Construct) lalu langkah painterly. Pose battle diturunkan dari idle dengan transformasi
   bilangan bulat (napas = badan atas turun 1 px, ancang-ancang = condong ke belakang, serang = menerjang maju, kena = mundur,
   tumbang = lutut menekuk lalu rebah/terbalik). Tidak ada resampling. Menghadap KANAN (sisi musuh).
   Output: public/assets/battle/<ID>_BATTLE_R5C.{png,json} (BattleAtlas penuh; cast/guard/special = alias pose).
2) Elit M01E Hollowling Senja, M02E Briaroot Duri, M03E Wisplet Pucat: recolor atlas battle dasar (tata letak & meta sama).
   Output: public/assets/battle/<ID>_BATTLE_R5C.png (meta memakai atlas dasar).

Run:  python -I web/scripts/battle-art/build_r5c_enemies.py
"""
import colorsys
import hashlib
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.normpath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(HERE, 'bandit_r5c', 'src')
OUT = os.path.join(WEB, 'public', 'assets', 'battle')
FW = FH = 96
PIVOT = [48, 94]
KEYS = ['idle_a', 'idle_b', 'anticipation', 'attack', 'followthrough', 'recovery', 'hit_recoil', 'hit_recover', 'death_start', 'defeated']
DUR = {'idle_a': 650, 'idle_b': 650, 'anticipation': 260, 'attack': 220, 'followthrough': 160, 'recovery': 260,
       'hit_recoil': 200, 'hit_recover': 160, 'death_start': 260, 'defeated': 650}
ALIAS = {'cast': 'anticipation', 'guard': 'hit_recover', 'special': 'attack'}
# garis pinggang per musuh (baris badan atas yang condong); fall = cara tumbang
ENEMIES = {
    'M07': {'name': 'Bandit Golok', 'waist': 58, 'fall': 'back'},
    'M08': {'name': 'Bandit Pisau', 'waist': 58, 'fall': 'back'},
    'M09': {'name': 'Kepala Bandit', 'waist': 56, 'fall': 'back'},
    'M10': {'name': 'Kumbang Lumut', 'waist': 74, 'fall': 'flip'},
    'M11': {'name': 'Rubah Bayang', 'waist': 66, 'fall': 'side'},
}


def bbox(a):
    ys, xs = np.where(a[..., 3] > 0)
    return xs.min(), ys.min(), xs.max(), ys.max()


def shift(a, dx=0, dy=0, rows=None):
    """Geser seluruh gambar (atau baris rows=(y0, y1)) dx, dy piksel; piksel di luar kanvas dibuang."""
    out = np.zeros_like(a) if rows is None else a.copy()
    y0, y1 = rows if rows else (0, a.shape[0])
    band = a[y0:y1].copy()
    if rows is not None:
        out[y0:y1] = 0
    h, w = a.shape[:2]
    for y in range(y0, y1):
        ny = y + dy
        if not 0 <= ny < h:
            continue
        src = band[y - y0]
        if dx >= 0:
            seg = src[:w - dx]
            dst = out[ny, dx:]
        else:
            seg = src[-dx:]
            dst = out[ny, :w + dx]
        m = seg[..., 3] > 0
        dst[m] = seg[m]
    return out


def ground(a):
    """Turunkan gambar sampai baris terbawah di y=94."""
    _, _, _, y1 = bbox(a)
    return shift(a, 0, 94 - y1)


def poses(idle, waist, fall):
    P = {'idle_a': idle}
    P['idle_b'] = shift(idle, 0, 1, rows=(0, waist))                                  # napas
    lean_back = shift(idle, -2, 0, rows=(0, waist))
    P['anticipation'] = shift(lean_back, -1, 0)                                       # ancang-ancang
    lunge = shift(idle, 2, 0, rows=(0, waist))
    P['attack'] = shift(lunge, 6, 0)                                                  # menerjang
    P['followthrough'] = shift(shift(idle, 3, 0, rows=(0, waist)), 8, 0)
    P['recovery'] = shift(idle, 2, 0)
    recoil = shift(idle, -2, 0, rows=(0, waist))
    P['hit_recoil'] = shift(recoil, -4, 0)                                            # terdorong mundur
    P['hit_recover'] = shift(idle, -2, 0)
    # awal tumbang: baris di bawah pinggang dipadatkan (lutut menekuk), badan turun
    x0, y0, x1, y1 = bbox(idle)
    cut = max(1, (y1 - waist) // 3)
    keep = np.concatenate([idle[:waist + cut], idle[waist + 2 * cut:]], 0)
    pad = np.zeros((idle.shape[0] - keep.shape[0], idle.shape[1], 4), np.uint8)
    P['death_start'] = ground(shift(np.concatenate([pad, keep], 0), -1, 0, rows=(0, waist)))
    crop = idle[y0:y1 + 1, x0:x1 + 1]
    if fall == 'flip':
        lay = crop[::-1]                                                              # terbalik, kaki ke atas
    elif fall == 'side':
        lay = crop[:max(4, waist - y0 + 3)]                                           # hewan: rebah, kaki terlipat di bawah badan
    else:
        lay = np.rot90(crop, k=1)                                                     # rebah ke belakang (kepala ke kiri)
    d = np.zeros_like(idle)
    h, w = lay.shape[:2]
    w = min(w, FW)
    lx = max(0, 48 - w // 2)
    d[94 - h + 1:95, lx:lx + w] = lay[:, :w]
    P['defeated'] = d
    return P


def build_new(eid, spec):
    idle = np.array(Image.open(os.path.join(SRC, f'{eid}_idle.png')).convert('RGBA'))
    idle = ground(idle)
    P = poses(idle, spec['waist'], spec['fall'])
    atlas = np.zeros((FH, FW * len(KEYS), 4), np.uint8)
    for i, k in enumerate(KEYS):
        atlas[:, i * FW:(i + 1) * FW] = P[k]
    atlas[atlas[..., 3] == 0] = 0
    png = os.path.join(OUT, f'{eid}_BATTLE_R5C.png')
    Image.fromarray(atlas).save(png, optimize=True)
    frames = {k: {'index_0_based': i, 'rect': [i * FW, 0, FW, FH], 'pivot': PIVOT, 'duration_ms': DUR[k]} for i, k in enumerate(KEYS)}
    for a, b in ALIAS.items():
        frames[a] = dict(frames[b])
    meta = {
        'entity_id': eid, 'name': spec['name'], 'status': 'NEEDS_REVIEW', 'review': 'HUMAN_REVIEW_PENDING', 'phase': 'R5c', 'facing': 'right',
        'source': f'web/scripts/battle-art/bandit_r5c/src/{eid}_idle.png',
        'source_sha256': hashlib.sha256(open(os.path.join(SRC, f'{eid}_idle.png'), 'rb').read()).hexdigest(),
        'generated_by': 'web/scripts/battle-art/build_r5c_enemies.py',
        'notes': 'DRAFT / NEEDS_REVIEW. Idle digambar dengan skill pixel-art (Construct) + langkah painterly; pose lain = turunan bilangan bulat dari idle (bukan pose yang digambar terpisah). cast/guard/special = alias.',
        'frame_size': [FW, FH], 'atlas_size': [FW * len(KEYS), FH], 'foot_pivot': PIVOT,
        'event': {'frame_key': 'attack', 'index_0_based': KEYS.index('attack')}, 'frames': frames,
    }
    with open(png[:-4] + '.json', 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(meta, fh, indent=1)
        fh.write('\n')
    print(f'{eid}: {len(KEYS)} pose -> {png}')


# ------------------------------------------------------------------ elit (recolor)

def recolor(src_png, dst_png, fn):
    a = np.array(Image.open(src_png).convert('RGBA'))
    out = a.copy()
    op = a[..., 3] > 0
    cache = {}
    for y, x in zip(*np.where(op)):
        key = tuple(int(v) for v in a[y, x, :3])
        if key not in cache:
            r, g, b = [v / 255 for v in key]
            h, l, s = colorsys.rgb_to_hls(r, g, b)
            nh, nl, ns = fn(h, l, s)
            cache[key] = [round(v * 255) for v in colorsys.hls_to_rgb(nh % 1, min(1, max(0, nl)), min(1, max(0, ns)))]
        out[y, x, :3] = cache[key]
    Image.fromarray(out).save(dst_png, optimize=True)


def senja(h, l, s):
    """Hollowling Senja: tubuh plum -> karat bara; mata/gigi terang tetap."""
    if s < 0.12 or l > 0.62:
        return h, l, s
    if h > 0.75 or h < 0.06:
        return 0.035 + (l - 0.2) * 0.05, l * 0.95, s * 1.25
    return h, l, s


def duri(h, l, s):
    """Briaroot Duri: batang kayu -> hijau kehitaman, ujung duri terang -> merah, bunga -> merah tua, daun -> hijau pekat."""
    if s < 0.08:
        return h, l, s
    if (h > 0.95 or h < 0.035) and s > 0.35:                 # kelopak bunga merah
        return 0.985, l * 0.8, s * 1.1
    if 0.035 <= h < 0.13:                                    # kayu cokelat
        if l > 0.58:
            return 0.0, l * 0.85, min(1, s * 1.6)             # ujung duri tersorot -> merah
        return 0.30, l * 0.72, s * 0.55
    if 0.13 <= h < 0.25:                                     # daun zaitun & benang sari
        return 0.33, l * 0.85, s * 1.1
    return h, l, s


def pucat(h, l, s):
    """Wisplet Pucat: cahaya ungu/biru -> putih kebiruan pucat."""
    return 0.58, min(0.92, 0.25 + l * 0.85), s * 0.35


ELITES = {'M01E': ('M01_ATLAS_PIXEL_PASS_V3_3.png', senja), 'M02E': ('M02_BATTLE_V2.png', duri), 'M03E': ('M03_BATTLE_V2.png', pucat)}


def main():
    for eid, spec in ENEMIES.items():
        build_new(eid, spec)
    for eid, (base, fn) in ELITES.items():
        recolor(os.path.join(OUT, base), os.path.join(OUT, f'{eid}_BATTLE_R5C.png'), fn)
        print(f'{eid}: recolor {base}')


if __name__ == '__main__':
    main()
