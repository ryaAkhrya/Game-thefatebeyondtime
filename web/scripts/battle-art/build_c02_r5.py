#!/usr/bin/env python
"""
build_c02_r5.py -- R5a (B7) atlas battle Velthia C02_BATTLE_V2, pengganti C02_BATTLE_V1 (Phase 7) yang blur.

STATUS: DRAFT / NEEDS_REVIEW. Sumber: frame samping-kiri atlas eksplorasi Phase 10 (web/public/assets/characters/final/C02_explore.png,
left_0 dan left_4), yaitu turnaround Phase 10 di resolusi aslinya (+-46 px). Tidak ada redraw cast (keputusan K1 opsi a).
Langkah: (1) 14 pose disusun di grid ASLI 58x56 (lengan maju/naik digambar ulang dengan palet frame itu sendiri, badan digeser
bilangan bulat piksel, KO = rotasi 90 derajat tepat); (2) Scale2x (EPX) -> 116x112, tangga diagonal dihaluskan tanpa warna baru dan
tanpa blur; (3) lapisan luar outline 2 px ditipiskan jadi 1 px supaya kepadatan garis setara sprite battle Yaric.
Ukuran frame, urutan frame, pivot, durasi, dan event sama dengan V1, jadi BattleScene tidak berubah.

Run:  python -I web/scripts/battle-art/build_c02_r5.py
"""
import hashlib
import json
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.normpath(os.path.join(HERE, '..', '..'))
REPO = os.path.normpath(os.path.join(WEB, '..'))
SRC = os.path.join(WEB, 'public', 'assets', 'characters', 'final', 'C02_explore.png')
OUT_PNG = os.path.join(WEB, 'public', 'assets', 'battle', 'C02_BATTLE_V2.png')
OUT_JSON = OUT_PNG[:-4] + '.json'
REVIEW = os.path.join(REPO, 'docs', 'production', 'revision01', 'r5', 'C02_BATTLE_V2_REVIEW.png')

NW, NH = 58, 56            # kanvas asli; x2 = 116x112 (sama dengan V1)
OX, OY = 13, 8             # frame 32x48 diletakkan: pusat kaki x16 -> 29, baris kaki 46 -> 54
KEYS = ['idle_a', 'idle_b', 'anticipation', 'cast', 'heal', 'shield', 'summon', 'followthrough', 'recovery',
        'hit_recoil', 'hit_recover', 'death_start', 'defeated', 'attack']
DUR = {'idle_a': 700, 'idle_b': 700, 'anticipation': 300, 'cast': 280, 'heal': 380, 'shield': 360, 'summon': 420,
       'followthrough': 180, 'recovery': 300, 'hit_recoil': 220, 'hit_recover': 180, 'death_start': 300, 'defeated': 700, 'attack': 280}

T = (0, 0, 0, 0)
src = np.array(Image.open(SRC).convert('RGBA'))


def cell(col, row):
    return src[row * 48:(row + 1) * 48, col * 32:(col + 1) * 32].copy()


LEFT0 = cell(0, 1)       # left_0 (berdiri)
LEFT4 = cell(4, 1)       # left_4 (idle, napas)


def c(rgb):
    return np.array([*rgb, 255], np.uint8)


# palet diambil dari frame itu sendiri (lihat dump di PROGRESS R5a)
SKIN, SKIN_HI = c((247, 188, 150)), c((244, 207, 177))
INK, INK2 = c((41, 21, 22)), c((37, 16, 20))
PLUM, PLUM_HI, PLUM_DK = c((89, 44, 65)), c((91, 45, 67)), c((59, 29, 43))
PLUM_LT = c((86, 43, 62))
GOLD = c((218, 158, 86))


def place(f, dx=0, dy=0):
    out = np.zeros((NH, NW, 4), np.uint8)
    out[OY + dy:OY + dy + 48, OX + dx:OX + dx + 32] = f
    return out


def is_skin(p):
    return p[3] > 0 and p[0] > 200 and p[1] > 150 and p[2] > 120


def remove_hip_hand(f):
    """Tangan yang menggantung di pinggul (frame 32x48, x13-16 y26-30) diganti kain gaun di sekitarnya."""
    f = f.copy()
    for y in range(26, 31):
        for x in range(12, 17):
            if is_skin(f[y, x]):
                f[y, x] = PLUM if x > 13 else PLUM_DK
    return f


def shift_rows(img, y0, y1, dx):
    """Geser baris y0..y1 (kanvas asli) sejauh dx piksel (lean)."""
    out = img.copy()
    band = img[y0:y1 + 1].copy()
    out[y0:y1 + 1] = 0
    if dx >= 0:
        out[y0:y1 + 1, dx:] = band[:, :NW - dx]
    else:
        out[y0:y1 + 1, :NW + dx] = band[:, -dx:]
    # isi ulang piksel yang ditimpa transparan oleh band dari bawahnya
    for y in range(y0, y1 + 1):
        for x in range(NW):
            if out[y, x, 3] == 0 and img[y, x, 3] and band[y - y0, x, 3] == 0:
                pass
    return out


def line(x0, y0, x1, y1):
    pts, n = [], max(abs(x1 - x0), abs(y1 - y0), 1)
    for i in range(n + 1):
        pts.append((round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)))
    return pts


def arm(img, shoulder, hand):
    """Lengan bergaun (2 px) + manset emas + tangan 2x2 dengan sorot; outline tinta di sisi yang menghadap latar,
    garis pemisah gelap di sisi bawah bila lengan menumpang di atas badan."""
    out = img.copy()
    sx, sy = shoulder
    hx, hy = hand
    pts = line(sx, sy, hx + 1, hy)
    mask = {}
    for i, (x, y) in enumerate(pts[:-1]):
        mask[(x, y)] = PLUM_HI if i % 3 else PLUM_LT
        mask[(x, y + 1)] = PLUM
    wx, wy = pts[-2]
    mask[(wx, wy)] = GOLD
    mask[(wx, wy + 1)] = GOLD
    for (x, y), col in ((hx, hy), SKIN_HI), ((hx + 1, hy), SKIN), ((hx, hy + 1), SKIN), ((hx + 1, hy + 1), SKIN):
        mask[(x, y)] = col
    for (x, y), col in mask.items():
        out[y, x] = col
    for (x, y) in list(mask):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if (nx, ny) in mask or not (0 <= nx < NW and 0 <= ny < NH):
                continue
            if img[ny, nx, 3] == 0:
                out[ny, nx] = INK
            elif dy == 1:
                out[ny, nx] = PLUM_DK
    return out


def rot_ko(f):
    """KO: berbaring ke belakang (kepala ke kanan, menjauhi musuh), rotasi 90 derajat tepat lalu di tanah."""
    body = remove_hip_hand(f)
    r = np.rot90(body, k=-1)            # 48 lebar x 32 tinggi
    ys, xs = np.where(r[..., 3] > 0)
    r = r[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    out = np.zeros((NH, NW, 4), np.uint8)
    h, w = r.shape[:2]
    x0 = max(0, 29 - w // 2)
    out[54 - h + 1:55, x0:x0 + w] = r
    return out


def kneel(f):
    """Awal tumbang: rok dipendekkan 5 baris (lutut menekuk), badan turun, kepala menunduk 1 px ke depan."""
    g = np.concatenate([f[:31], f[36:]], 0)                 # 43 baris
    g = np.concatenate([np.zeros((5, 32, 4), np.uint8), g], 0)
    out = place(g)
    out = shift_rows(out, 0, OY + 17, -1)
    return out


def hang(img, dx=0, dy=0):
    """Lengan menggantung rapi di sisi badan (tangan di pinggul), menggantikan tangan asli yang di x2 terbaca seperti lubang."""
    return arm(img, (OX + 13 + dx, OY + 18 + dy), (OX + 12 + dx, OY + 27 + dy))


def pose(key):
    sh = (OX + 13, OY + 18)             # bahu depan di kanvas asli
    nohand = place(remove_hip_hand(LEFT0))
    base = hang(nohand)
    if key in ('idle_a',):
        return base
    if key == 'idle_b':
        return hang(place(remove_hip_hand(LEFT4)))
    if key == 'anticipation':           # menarik napas, condong ke belakang, tangan ditarik ke dada
        p = shift_rows(nohand, 0, OY + 28, 1)
        return arm(p, (sh[0] + 1, sh[1]), (OX + 12, OY + 21))
    if key in ('cast', 'attack'):
        return arm(nohand, sh, (OX + 5, OY + 19))
    if key == 'followthrough':          # condong ke depan, tangan paling jauh
        p = shift_rows(nohand, 0, OY + 28, -1)
        return arm(p, (sh[0] - 1, sh[1]), (OX + 3, OY + 20))
    if key == 'heal':                   # telapak terangkat di depan dada/dagu
        return arm(nohand, sh, (OX + 7, OY + 13))
    if key == 'shield':                 # telapak tegak di depan, setinggi bahu
        return arm(nohand, sh, (OX + 5, OY + 15))
    if key == 'summon':                 # tangan diangkat tinggi di depan wajah
        p = shift_rows(nohand, 0, OY + 28, 1)
        return arm(p, (sh[0] + 1, sh[1] - 1), (OX + 7, OY + 6))
    if key == 'recovery':
        return arm(nohand, sh, (OX + 9, OY + 24))
    if key == 'hit_recoil':
        p = shift_rows(base, 0, OY + 12, 2)
        return shift_rows(p, OY + 13, OY + 30, 1)
    if key == 'hit_recover':
        return shift_rows(base, 0, OY + 30, 1)
    if key == 'death_start':
        return kneel(LEFT0)
    if key == 'defeated':
        return rot_ko(LEFT0)
    raise KeyError(key)


# ------------------------------------------------------------------ Scale2x + penipisan outline

def scale2x(img):
    h, w = img.shape[:2]
    pad = np.zeros((h + 2, w + 2, 4), np.uint8)
    pad[1:-1, 1:-1] = img
    out = np.zeros((h * 2, w * 2, 4), np.uint8)
    eq = lambda a, b: bool(np.array_equal(a, b))
    for y in range(h):
        for x in range(w):
            P = pad[y + 1, x + 1]
            A, B, C, D = pad[y, x + 1], pad[y + 1, x + 2], pad[y + 1, x], pad[y + 2, x + 1]
            e0 = A if eq(C, A) and not eq(C, D) and not eq(A, B) else P
            e1 = B if eq(A, B) and not eq(A, C) and not eq(B, D) else P
            e2 = C if eq(D, C) and not eq(D, B) and not eq(C, A) else P
            e3 = D if eq(B, D) and not eq(B, A) and not eq(D, C) else P
            out[y * 2, x * 2], out[y * 2, x * 2 + 1], out[y * 2 + 1, x * 2], out[y * 2 + 1, x * 2 + 1] = e0, e1, e2, e3
    return out


def lum(p):
    return 0.299 * int(p[0]) + 0.587 * int(p[1]) + 0.114 * int(p[2])


def thin_outline(img):
    """Piksel tinta paling luar dibuang bila piksel di sisi dalamnya juga tinta (garis 2 px -> 1 px)."""
    h, w = img.shape[:2]
    out = img.copy()
    ink = lambda p: p[3] > 0 and lum(p) < 34
    for y in range(h):
        for x in range(w):
            p = img[y, x]
            if not ink(p):
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ox, oy, ix, iy = x + dx, y + dy, x - dx, y - dy
                outside = not (0 <= ox < w and 0 <= oy < h) or img[oy, ox, 3] == 0
                inside = 0 <= ix < w and 0 <= iy < h and ink(img[iy, ix])
                if outside and inside and dy != -1:     # baris kaki (tepi bawah) dipertahankan agar tetap menapak
                    out[y, x] = T
                    break
    return out


def main():
    frames = []
    CELLS = KEYS[:-1]                   # 13 sel; attack = alias sel cast (sama dengan V1)
    for k in CELLS:
        n = pose(k)
        big = thin_outline(scale2x(n))
        frames.append(big)
    W, H = NW * 2, NH * 2
    atlas = np.zeros((H, W * len(CELLS), 4), np.uint8)
    for i, f in enumerate(frames):
        atlas[:, i * W:(i + 1) * W] = f
    atlas[atlas[..., 3] == 0] = 0
    Image.fromarray(atlas).save(OUT_PNG, optimize=True)
    colors = {tuple(p) for p in atlas.reshape(-1, 4) if p[3]}
    meta = {
        'entity_id': 'C02', 'status': 'NEEDS_REVIEW', 'review': 'HUMAN_REVIEW_PENDING', 'phase': 'R5a', 'facing': 'left',
        'source': 'web/public/assets/characters/final/C02_explore.png (left_0, left_4; turnaround Phase 10 di resolusi asli)',
        'source_sha256': hashlib.sha256(open(SRC, 'rb').read()).hexdigest(),
        'generated_by': 'web/scripts/battle-art/build_c02_r5.py',
        'notes': 'DRAFT / NEEDS_REVIEW. Pose disusun di grid asli 58x56 dari frame samping Phase 10 (lengan maju/naik digambar ulang '
                 'dengan palet frame itu sendiri, KO = rotasi 90 derajat tepat), lalu Scale2x (EPX) tanpa warna baru dan outline luar '
                 'ditipiskan 1 px. Menggantikan C02_BATTLE_V1 (Phase 7, lukisan yang di-area-average = blur). attack = alias cast. '
                 'Bukan gambar seniman; detail setara sprite eksplorasi x2.',
        'frame_size': [W, H], 'atlas_size': [W * len(CELLS), H], 'foot_pivot': [58, 108],
        'event': {'frame_key': 'cast', 'index_0_based': 3}, 'palette_size': len(colors),
        'frames': {k: {'index_0_based': (3 if k == 'attack' else i), 'rect': [(3 if k == 'attack' else i) * W, 0, W, H], 'pivot': [58, 108], 'duration_ms': DUR[k]} for i, k in enumerate(KEYS)},
    }
    with open(OUT_JSON, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(meta, fh, indent=1)
        fh.write('\n')
    # lembar review: V1 (atas) vs V2 (bawah), skala 2x, latar hutan gelap
    os.makedirs(os.path.dirname(REVIEW), exist_ok=True)
    v1 = Image.open(os.path.join(WEB, 'public', 'assets', 'battle', 'C02_BATTLE_V1.png')).convert('RGBA')
    v2 = Image.fromarray(atlas)
    sheet = Image.new('RGBA', (v2.width, v1.height + v2.height + 8), (38, 52, 44, 255))
    sheet.alpha_composite(v1, (0, 0))
    sheet.alpha_composite(v2, (0, v1.height + 8))
    sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(REVIEW)
    print(f'C02_BATTLE_V2: {len(CELLS)} sel {W}x{H}, {len(colors)} warna -> {OUT_PNG}')


if __name__ == '__main__':
    main()
