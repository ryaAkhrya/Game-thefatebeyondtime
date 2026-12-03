#!/usr/bin/env python
"""
build_c02_r5b.py -- R5b (B7 ulang) atlas battle Velthia C02_BATTLE_V3 dengan kepadatan piksel ASLI (1 piksel art = 1 piksel,
sama dengan Yaric C01_ATLAS_PIXEL_PASS_V3_3). Menggantikan C02_BATTLE_V2 (R5a) yang berupa sprite eksplorasi x2 (Scale2x):
blok 2x2 di sebelah Yaric terbaca "blur"/kasar (review GD 3 Des 2026).

STATUS: DRAFT / NEEDS_REVIEW. Bukan gambar seniman, bukan redraw cast (K1 opsi a): turunan piksel dari papan kostum resmi Phase 10.

Sumber: assets/phase10/references/C02_revision_costume.png (papan kostum resmi front/back, dicatat di
docs/production/phase10/IMAGEGEN_REVISION_PROMPTS.md). Hanya panel depan yang dipakai. Tidak ada piksel sumber yang disalin:
  1. figur dipisah dari latar (GrabCut OpenCV, seed tetap + petunjuk kepala/sepatu);
  2. tiap piksel diklasifikasi ke MATERIAL (tinta, plum, emas, krem, kulit, rambut, sepatu) lewat 12 pusat warna tetap + zona;
  3. badan (leher ke bawah) diturunkan ke grid asli per blok (mayoritas material, list emas dipertahankan), lalu diwarnai
     dengan ramp palet tertutup (nada dari kecerahan sumber di dalam material itu sendiri) + outline tinta 1 px;
  4. kepala (rambut ikal pendek, wajah 3/4 menghadap kiri, anting emas) DIGAMBAR TANGAN piksel demi piksel (HEAD di bawah),
     proporsi kepala besar seperti Yaric battle;
  5. pose: lengan depan digambar ulang di grid asli (lengan gaun 3 px + manset emas + tangan), badan digeser bilangan bulat,
     KO = rotasi 90 derajat tepat. Tanpa Scale2x, tanpa blur, alpha keras.
Ukuran sel (116x112), urutan frame, pivot, durasi, dan event sama dengan V1/V2 -> BattleScene tidak berubah.

Run:  python -I web/scripts/battle-art/build_c02_r5b.py
"""
import hashlib
import json
import os

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.normpath(os.path.join(HERE, '..', '..'))
REPO = os.path.normpath(os.path.join(WEB, '..'))
SRC = os.path.join(REPO, 'assets', 'phase10', 'references', 'C02_revision_costume.png')
OUT_PNG = os.path.join(WEB, 'public', 'assets', 'battle', 'C02_BATTLE_V3.png')
OUT_JSON = OUT_PNG[:-4] + '.json'
REVIEW = os.path.join(REPO, 'docs', 'production', 'revision01', 'r5', 'C02_BATTLE_V3_REVIEW.png')
YARIC = os.path.join(WEB, 'public', 'assets', 'battle', 'C01_ATLAS_PIXEL_PASS_V3_3.png')

FW, FH = 116, 112                       # sel atlas (sama dengan V1/V2)
PIVOT = (58, 108)
KEYS = ['idle_a', 'idle_b', 'anticipation', 'cast', 'heal', 'shield', 'summon', 'followthrough', 'recovery',
        'hit_recoil', 'hit_recover', 'death_start', 'defeated', 'attack']
DUR = {'idle_a': 700, 'idle_b': 700, 'anticipation': 300, 'cast': 280, 'heal': 380, 'shield': 360, 'summon': 420,
       'followthrough': 180, 'recovery': 300, 'hit_recoil': 220, 'hit_recover': 180, 'death_start': 300, 'defeated': 700, 'attack': 280}

INK = (30, 16, 23)                      # = warna outline Yaric battle
RAMP = {
    2: [(44, 22, 33), (60, 30, 46), (77, 39, 58), (95, 50, 72), (116, 66, 90)],       # plum (gaun, jubah)
    3: [(116, 76, 42), (160, 110, 58), (196, 146, 82), (222, 184, 124)],               # emas kusam (list, sabuk)
    4: [(166, 140, 120), (206, 184, 156), (234, 220, 196)],                            # krem (panel rok)
    5: [(186, 118, 96), (228, 164, 132), (246, 200, 166)],                             # kulit
    6: [(48, 23, 26), (78, 40, 44), (108, 60, 58), (144, 90, 70)],                     # rambut
    7: [(34, 17, 26), (50, 25, 38), (68, 34, 52)],                                     # sepatu bot
}
PLUM, GOLD, SKIN = RAMP[2], RAMP[3], RAMP[5]

# 12 pusat warna tetap (RGB) dari papan kostum, diberi material: 1 tinta, 2 plum, 3 emas/rambut, 4 terang (kulit/krem)
CENTERS = [((71, 46, 57), 2), ((197, 155, 128), 4), ((160, 109, 80), 3), ((234, 203, 177), 4), ((106, 71, 61), 3),
           ((89, 57, 63), 2), ((133, 89, 70), 3), ((43, 28, 35), 1), ((182, 130, 97), 3), ((226, 179, 151), 5),
           ((79, 51, 64), 2), ((59, 39, 48), 2)]

# Kepala digambar tangan (menghadap kiri). o tinta, d/h/H/l rambut, s/S/w kulit, b alis, e mata, r bibir, g/G anting emas.
HEAD = """
........oo..oo.......
......ooHlooHHo.o....
.....oHlHHHhHlhoHo...
....oHlHHhHHhhHhhdo..
...ohHHhhHHhhhhHhhdo.
..oHHhhHhhhdhhhhdhhdo
.ohHhhHhhhdhhhhhhdhdo
.oHhhHhhhdhhhHhhhhdho
ohhHhhddhhhHhhdhhhdho
ohHhdddhhhHhhdhhhhdhdo
odhdSSdddhhhhdhhHhhhdo
odSwwwSSdhhhdhhHhhhdho
.oSbbwwSsdhhdhhhhhhdhdo
.oSewwSSsdhdhhHhhhhhddo
.owwwwSSsdhshhhhhdhhdo.
.oSwwSSssdhsghhhdhhdho.
..orSSssodhdghhdhdhhdo.
..oSSssod.ohGohhdohddo.
...osso...oo.odho.odo..
...osso.......oo...o...
"""
HEAD_PAL = {'o': INK, 'd': RAMP[6][0], 'h': RAMP[6][1], 'H': RAMP[6][2], 'l': RAMP[6][3],
            's': SKIN[0], 'S': SKIN[1], 'w': SKIN[2], 'e': (36, 18, 24), 'b': (66, 30, 32), 'r': (176, 86, 84),
            'g': GOLD[2], 'G': GOLD[0]}


# ------------------------------------------------------------------ sumber -> material

def load_panel():
    im = np.array(Image.open(SRC).convert('RGB'))
    return im[:, 32:318].copy()           # panel depan papan kostum


def figure_mask(panel):
    cv2.setRNGSeed(7)
    bgr = cv2.cvtColor(panel, cv2.COLOR_RGB2BGR)
    h, w = panel.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(bgr, mask, (4, 4, w - 8, h - 8), bgd, fgd, 8, cv2.GC_INIT_WITH_RECT)
    prev = (mask == 1) | (mask == 3)
    mask = np.where(prev, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    mask[:, :3] = 0; mask[:, -3:] = 0; mask[:3] = 0; mask[-3:] = 0
    cv2.ellipse(mask, (178, 30), (48, 30), 0, 0, 360, 3, -1)      # rambut (mungkin)
    cv2.ellipse(mask, (178, 58), (24, 32), 0, 0, 360, 1, -1)      # wajah (pasti)
    cv2.ellipse(mask, (132, 645), (14, 30), 0, 0, 360, 1, -1)     # sepatu kiri
    cv2.ellipse(mask, (238, 650), (14, 28), 0, 0, 360, 1, -1)     # sepatu kanan
    cv2.setRNGSeed(7)
    cv2.grabCut(bgr, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    fg = (mask == 1) | (mask == 3)
    lab, n = ndimage.label(fg)
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    return ndimage.binary_fill_holes(lab == (int(np.argmax(sizes)) + 1))


def materials(panel, fg):
    h, w = fg.shape
    lab = cv2.cvtColor(panel, cv2.COLOR_RGB2LAB).astype(float)
    cl = cv2.cvtColor(np.array([[c for c, _ in CENTERS]], np.uint8), cv2.COLOR_RGB2LAB).astype(float)[0]
    k = ((lab[:, :, None, :] - cl[None, None]) ** 2).sum(3).argmin(2)
    kind = np.array([m for _, m in CENTERS])[k]
    yy, xx = np.mgrid[0:h, 0:w]
    M = np.zeros((h, w), int)
    M[kind == 2] = 2; M[kind == 3] = 3; M[kind == 1] = 1
    lite = (kind == 4) | (kind == 5)
    skinzone = (yy < 235) | ((yy < 310) & (xx < 185) & (xx > 125)) | ((xx > 245) & (yy < 380))
    M[lite & skinzone] = 5
    M[lite & ~skinzone] = 4
    M[(yy > 612) & fg & (M != 0) & ~lite] = 7
    M[~fg] = 0
    return M, lab[..., 0]


def downsample(M, L, box, fx, fy):
    y0, y1, x0, x1 = box
    sub, lsub = M[y0:y1, x0:x1], L[y0:y1, x0:x1]
    wo, ho = round((x1 - x0) * fx), round((y1 - y0) * fy)
    ex = np.linspace(0, x1 - x0, wo + 1).astype(int)
    ey = np.linspace(0, y1 - y0, ho + 1).astype(int)
    th = {m: np.quantile(L[M == m], np.linspace(0, 1, len(r) + 1)[1:-1]) for m, r in RAMP.items() if (M == m).any()}
    mat = np.zeros((ho, wo), int)
    tone = np.zeros((ho, wo), int)
    for j in range(ho):
        for i in range(wo):
            b = sub[ey[j]:ey[j + 1], ex[i]:ex[i + 1]]
            lb = lsub[ey[j]:ey[j + 1], ex[i]:ex[i + 1]]
            n = b.size
            cnt = np.bincount(b.ravel(), minlength=8).astype(float)
            if cnt[0] > n * 0.5:
                continue
            c2 = cnt.copy(); c2[0] = 0; c2[1] *= 0.5
            m = int(c2.argmax())
            if cnt[3] > n * 0.33 and m != 5:       # list emas tipis tetap terbaca
                m = 3
            if m == 1:                              # garis tinta di dalam badan -> plum tergelap
                m = 2
            mat[j, i] = m
            sel = lb[b == m] if (b == m).any() else lb[b != 0]
            tone[j, i] = int(np.searchsorted(th[m], sel.mean()))
    return mat, tone


def base_sprite():
    panel = load_panel()
    fg = figure_mask(panel)
    M, L = materials(panel, fg)
    mat, tone = downsample(M, L, (104, 692, 0, 286), 0.150, 0.126)
    CW, CH = 64, 100
    img = np.zeros((CH, CW, 4), np.uint8)
    bh, bw = mat.shape
    by, bx = CH - 3 - bh, (CW - bw) // 2
    for m, r in RAMP.items():
        for t, c in enumerate(r):
            sel = (mat == m) & (np.minimum(tone, len(r) - 1) == t)
            sub = img[by:by + bh, bx:bx + bw]
            sub[sel, :3] = c
            sub[sel, 3] = 255
    a = img[..., 3] > 0
    img[a & ~ndimage.binary_erosion(a), :3] = INK
    img = img[:, ::-1].copy()                       # papan menghadap kanan -> battle menghadap kiri
    rows = HEAD.strip('\n').split('\n')
    neck_x = CW - 1 - (bx + round(176 * 0.150))
    hx, hy = neck_x - 4, by - len(rows) + 4
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.':
                img[hy + y, hx + x, :3] = HEAD_PAL[ch]
                img[hy + y, hx + x, 3] = 255
    return img


# ------------------------------------------------------------------ alat pose (grid asli)

def is_skin(p):
    return p[3] > 0 and tuple(int(v) for v in p[:3]) in {SKIN[0], SKIN[1], SKIN[2]}


def bbox(img):
    ys, xs = np.where(img[..., 3] > 0)
    return xs.min(), ys.min(), xs.max(), ys.max()


def remove_front_hand(img, box):
    """Tangan depan yang menggantung (kulit di kotak box) diganti kain plum gelap; outline tetap."""
    out = img.copy()
    x0, y0, x1, y1 = box
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if is_skin(out[y, x]):
                out[y, x, :3] = PLUM[1]
    return out


def shift_band(img, y0, y1, dx):
    """Geser baris y0..y1 sejauh dx piksel (condong); piksel yang tertinggal transparan."""
    out = img.copy()
    band = img[y0:y1 + 1].copy()
    out[y0:y1 + 1] = 0
    w = img.shape[1]
    if dx >= 0:
        out[y0:y1 + 1, dx:] = band[:, :w - dx]
    else:
        out[y0:y1 + 1, :w + dx] = band[:, -dx:]
    return out


def breathe(img, waist):
    """Napas: bagian di atas pinggang turun 1 px (baris pinggang diduplikasi)."""
    out = img.copy()
    out[1:waist + 1] = img[0:waist]
    out[0] = 0
    return out


def line(x0, y0, x1, y1):
    n = max(abs(x1 - x0), abs(y1 - y0), 1)
    return [(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)) for i in range(n + 1)]


def arm(img, shoulder, hand, palm_up=False):
    """Lengan gaun 3 px (atas terang, bawah gelap) + manset emas 2 px + tangan 3x3; outline tinta ke latar,
    garis pemisah plum tergelap bila menumpang di atas badan."""
    out = img.copy()
    sx, sy = shoulder
    hx, hy = hand
    pts = line(sx, sy, hx, hy)
    paint = {}
    for i, (x, y) in enumerate(pts):
        paint[(x, y - 1)] = PLUM[3]
        paint[(x, y)] = PLUM[2]
        paint[(x, y + 1)] = PLUM[1]
    for (x, y) in pts[-4:-2]:
        for d in (-1, 0, 1):
            paint[(x, y + d)] = GOLD[2] if d < 1 else GOLD[1]
    # tangan 3x3 di ujung (sedikit di luar manset)
    ux = -1 if hx < sx else 1
    cx = hx + ux
    hand_px = [(cx + dx, hy + dy) for dy in (-1, 0, 1) for dx in (-1, 0, 1)]
    for (x, y) in hand_px:
        paint[(x, y)] = SKIN[1]
    paint[(cx, hy - 1)] = SKIN[2]
    paint[(cx - ux, hy - 1)] = SKIN[2]
    paint[(cx + ux, hy + 1)] = SKIN[0]
    if palm_up:                                     # jempol/ujung jari ke atas
        paint[(cx + ux, hy - 2)] = SKIN[1]
        paint[(cx, hy - 2)] = SKIN[2]
    h, w = out.shape[:2]
    for (x, y), col in paint.items():
        if 0 <= x < w and 0 <= y < h:
            out[y, x, :3] = col
            out[y, x, 3] = 255
    for (x, y) in list(paint):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if (nx, ny) in paint or not (0 <= nx < w and 0 <= ny < h):
                continue
            if img[ny, nx, 3] == 0:
                out[ny, nx, :3] = INK
                out[ny, nx, 3] = 255
            elif dy == 1 or dx == -ux:
                out[ny, nx, :3] = PLUM[0]
    return out


def kneel(img, cut0, cut1):
    """Awal tumbang: baris cut0..cut1 (paha/rok tengah) dibuang -> badan turun; kepala menunduk 1 px ke depan."""
    g = np.concatenate([img[:cut0], img[cut1:]], 0)
    pad = np.zeros((cut1 - cut0, img.shape[1], 4), np.uint8)
    g = np.concatenate([pad, g], 0)
    return shift_band(g, 0, cut1 - cut0 + 24, -1)


def rot_ko(img):
    """KO: berbaring ke belakang (kepala ke kanan, menjauhi musuh), rotasi 90 derajat tepat."""
    x0, y0, x1, y1 = bbox(img)
    r = np.rot90(img[y0:y1 + 1, x0:x1 + 1], k=-1)
    return r


# ------------------------------------------------------------------ pose

def poses(base):
    x0, y0, x1, y1 = bbox(base)
    top = y0
    sh = (x0 + 13, top + 21)                        # bahu depan (kulit bahu terbuka di kiri leher)
    nohand = remove_front_hand(base, (x0, top + 34, x0 + 7, top + 46))
    waist = top + 34
    P = {}
    P['idle_a'] = base
    P['idle_b'] = breathe(base, waist)
    lean_b = shift_band(nohand, 0, waist, 1)
    P['anticipation'] = arm(lean_b, (sh[0] + 1, sh[1]), (sh[0] - 2, sh[1] + 6))
    P['cast'] = arm(nohand, sh, (sh[0] - 15, sh[1] + 1))
    lean_f = shift_band(nohand, 0, waist, -1)
    P['followthrough'] = arm(lean_f, (sh[0] - 1, sh[1]), (sh[0] - 18, sh[1] + 2))
    P['heal'] = arm(nohand, sh, (sh[0] - 6, sh[1] - 5), palm_up=True)
    P['shield'] = arm(nohand, sh, (sh[0] - 16, sh[1] - 3), palm_up=True)
    P['summon'] = arm(lean_b, (sh[0] + 1, sh[1]), (sh[0] - 6, sh[1] - 13), palm_up=True)
    P['recovery'] = arm(nohand, sh, (sh[0] - 6, sh[1] + 7))
    rec = shift_band(base, 0, top + 14, 2)
    P['hit_recoil'] = shift_band(rec, top + 15, waist, 1)
    P['hit_recover'] = shift_band(base, 0, waist, 1)
    P['death_start'] = kneel(base, waist + 6, waist + 14)
    P['defeated'] = rot_ko(base)
    return P


def place(f, ko=False):
    """Kaki (baris terbawah) di PIVOT y, pusat badan di PIVOT x."""
    cell = np.zeros((FH, FW, 4), np.uint8)
    x0, y0, x1, y1 = bbox(f)
    crop = f[y0:y1 + 1, x0:x1 + 1]
    h, w = crop.shape[:2]
    cx = PIVOT[0] - w // 2 if ko else PIVOT[0] - (BODY_CX - x0)
    cy = PIVOT[1] - h + 1
    cell[cy:cy + h, cx:cx + w] = crop
    return cell


def block_uniformity(atlas):
    """Pangsa blok 2x2 sejajar (semua opak) yang seragam warnanya: Scale2x/x2 ~ tinggi, piksel asli ~ rendah."""
    a = atlas
    h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    q = a[:h, :w].reshape(h // 2, 2, w // 2, 2, 4).transpose(0, 2, 1, 3, 4).reshape(h // 2, w // 2, 4, 4)
    opaque = (q[..., 3] > 0).all(2)
    same = (q == q[:, :, :1]).all(3).all(2)
    return float(same[opaque].mean())


BODY_CX = 0


def main():
    global BODY_CX
    base = base_sprite()
    x0, y0, x1, y1 = bbox(base)
    # pusat badan = pusat kaki/rok di 6 baris terbawah
    ys, xs = np.where(base[y1 - 5:y1 + 1, :, 3] > 0)
    BODY_CX = int(round((xs.min() + xs.max()) / 2))
    P = poses(base)
    CELLS = KEYS[:-1]                               # 13 sel; attack = alias cast
    atlas = np.zeros((FH, FW * len(CELLS), 4), np.uint8)
    for i, k in enumerate(CELLS):
        atlas[:, i * FW:(i + 1) * FW] = place(P[k], ko=(k == 'defeated'))
    atlas[atlas[..., 3] == 0] = 0
    Image.fromarray(atlas).save(OUT_PNG, optimize=True)
    colors = {tuple(p) for p in atlas.reshape(-1, 4) if p[3]}
    uni = block_uniformity(atlas)
    meta = {
        'entity_id': 'C02', 'status': 'NEEDS_REVIEW', 'review': 'HUMAN_REVIEW_PENDING', 'phase': 'R5b', 'facing': 'left',
        'source': 'assets/phase10/references/C02_revision_costume.png (panel depan papan kostum resmi Phase 10)',
        'source_sha256': hashlib.sha256(open(SRC, 'rb').read()).hexdigest(),
        'generated_by': 'web/scripts/battle-art/build_c02_r5b.py',
        'notes': 'DRAFT / NEEDS_REVIEW. Kepadatan piksel asli (1:1 seperti Yaric battle), tanpa Scale2x. Badan: figur papan kostum '
                 'diklasifikasi ke material lalu diturunkan per blok ke grid asli dan diwarnai ulang dengan ramp palet tertutup + '
                 'outline tinta 1 px. Kepala digambar tangan piksel demi piksel (proporsi kepala besar). Lengan pose digambar di grid '
                 'asli; KO = rotasi 90 derajat tepat. attack = alias cast. Menggantikan C02_BATTLE_V2 (x2, terbaca blur). '
                 'Bukan gambar seniman.',
        'frame_size': [FW, FH], 'atlas_size': [FW * len(CELLS), FH], 'foot_pivot': list(PIVOT),
        'event': {'frame_key': 'cast', 'index_0_based': 3}, 'palette_size': len(colors),
        'block2x2_uniform_share': round(uni, 3),
        'frames': {k: {'index_0_based': (3 if k == 'attack' else i), 'rect': [(3 if k == 'attack' else i) * FW, 0, FW, FH],
                       'pivot': list(PIVOT), 'duration_ms': DUR[k]} for i, k in enumerate(KEYS)},
    }
    with open(OUT_JSON, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(meta, fh, indent=1)
        fh.write('\n')
    # lembar review: Yaric idle | V3 13 pose, di atas latar hutan gelap, x3
    os.makedirs(os.path.dirname(REVIEW), exist_ok=True)
    y = Image.open(YARIC).convert('RGBA').crop((0, 0, 96, 96))
    v3 = Image.fromarray(atlas)
    sheet = Image.new('RGBA', (96 + 8 + v3.width, FH + 4), (38, 52, 44, 255))
    sheet.alpha_composite(y, (0, FH + 4 - 96 - 4 + 1))
    sheet.alpha_composite(v3, (104, 0))
    sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(REVIEW)
    print(f'C02_BATTLE_V3: {len(CELLS)} sel {FW}x{FH}, {len(colors)} warna, blok 2x2 seragam {uni:.3f} -> {OUT_PNG}')


if __name__ == '__main__':
    main()
