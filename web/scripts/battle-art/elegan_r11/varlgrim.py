"""R11 — Varlgrim (C04/B04) battle idle, 3/4 menghadap KANAN, sel 208x176, kaki y=171 (pivot 88,171). Skill pixel-art, Construct.
Brief (turnaround C04): pria tua berwibawa, bahu lebar & tegak. Rambut panjang bergelombang cokelat tua beruban, janggut penuh,
alis tebal, mata cekung. Capelet berat cokelat hangat bertepi perunggu + gesper dada; mantel panjang arang berkancing perunggu,
sabuk besar; sepatu bot. Tongkat kayu berkait spiral + pita merah, ditancapkan di depan. Nilai terang dipisah per material
(rambut abu-cokelat, capelet hangat sedang, mantel arang gelap, perunggu terang) supaya tidak lumpur. Tinggi ±126 px.
Cahaya kiri-atas. DRAFT / NEEDS_REVIEW.
"""
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curves import smooth  # noqa: E402
from kit.construct import Figure, Light, Region, band, limb  # noqa: E402

PALETTE = {
    "o": "#130a10", "q": "#1e1418",
    "K": "#e0b393", "k": "#c08b6e", "j": "#93624f", "J": "#62403a",          # kulit
    "S": "#958780", "H": "#735648", "h": "#523c32", "g": "#382920", "G": "#22181a",  # rambut/janggut beruban
    "N": "#8a634b", "n": "#6a4a3a", "b": "#4d352c", "B": "#33231f",          # capelet hangat
    "R": "#544641", "r": "#3d3330", "c": "#2b2323", "C": "#1c1718",          # mantel arang
    "Y": "#eab973", "y": "#bb8648", "z": "#835c33", "Z": "#523a22",          # perunggu
    "L": "#7e5438", "l": "#5a3a28",                                          # kulit sabuk/tali
    "W": "#b58a58", "w": "#8d653d", "v": "#66472a", "V": "#43301f",          # kayu
    "E": "#c04a3c", "e": "#8a312a", "d": "#581f1d",                          # pita merah
    "U": "#77594b", "T": "#56413a", "t": "#382a25",                                          # sepatu bot
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "hair": ("H", "h", "g", "G"), "cape": ("N", "n", "b", "B"), "cape_far": ("n", "b", "B", "B"),
    "coat": ("R", "r", "c", "C"), "coat_far": ("r", "c", "C", "C"), "bronze": ("Y", "y", "z", "Z"), "strap": ("L", "L", "l", "l"),
    "wood": ("W", "w", "v", "V"), "ribbon": ("E", "E", "e", "d"), "boot": ("T", "T", "t", "t"), "boot_far": ("t", "t", "t", "C"),
}
LIGHT = Light(direction=(-0.6, -0.7, 0.8), global_weight=0.35, local_weight=0.5, bevel=2.5, hi=0.84, shade=0.5)
STAFF_LEN = 124


def staff_regions(grip, ang, frac, tag="staff", mat="wood", curl=1):
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)
    top = (grip[0] + ux * STAFF_LEN * frac, grip[1] + uy * STAFF_LEN * frac)
    bot = (grip[0] - ux * STAFF_LEN * (1 - frac), grip[1] - uy * STAFF_LEN * (1 - frac))
    R = [Region(f"{tag}_shaft", mat, limb(bot, top, 5.0, 6.6), line="ink", groups=(tag,), tilt=(-0.2, 0))]
    px, py = uy * curl, -ux * curl
    c = (top[0] + px * 9 - ux * 1, top[1] + py * 9 - uy * 1)
    pts = []
    base = math.atan2(top[1] - c[1], top[0] - c[0])
    for i in range(22):
        th = base - curl * i * math.radians(22)
        r = 10 - i * 0.33
        pts.append((c[0] + math.cos(th) * r, c[1] + math.sin(th) * r))
    for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
        w = 6.2 - i * 0.18
        R.append(Region(f"{tag}_hook{i}", mat, limb(p0, p1, w, w - 0.18), line="ink", groups=(tag,), tilt=(0, -0.3)))
    return R, top, bot, c


def ribbon_regions(anchor, sway=0):
    ax, ay = anchor
    s = sway
    strip1 = ((ax - 1, ay), (ax + 3, ay), (ax + 4 + s, ay + 10), (ax + 3 + s * 2, ay + 23), (ax + 1 + s * 2, ay + 26), (ax + s, ay + 12))
    strip2 = ((ax + 2, ay + 1), (ax + 5, ay + 2), (ax + 8 + s, ay + 12), (ax + 9 + s * 2, ay + 20), (ax + 6 + s * 2, ay + 19), (ax + 4 + s, ay + 10))
    return [Region("rib1", "ribbon", strip1, line="ink", tilt=(-0.2, 0)), Region("rib2", "ribbon", strip2, line="ink", tilt=(0.3, 0))]


# ---- bentuk (idle)
HAIR_BACK = smooth(((84, 50), (89, 46), (96, 45), (102, 47.5), (105, 52), (104, 56), (99, 53.5), (93, 54), (90, 58), (89, 66),
                    (90, 76), (88, 86), (84, 92), (79, 93), (75, 89), (74, 80), (75, 70), (77, 60), (80, 54)), n=5)
FACE = smooth(((90, 54), (96, 52.5), (101, 53.5), (104, 57), (105.5, 61), (104.5, 64), (102, 66), (96, 67), (91, 65), (89.5, 60)), n=4)
BEARD = smooth(((90, 62), (95, 64.5), (100, 64), (104, 64.5), (104, 69), (101, 75), (97, 79.5), (92, 78), (88.5, 72), (88.5, 66)), n=4)
BOOT_B = smooth(((77, 154), (87, 154), (87.5, 165), (89.5, 168.5), (89, 170.6), (74, 170.6), (74, 167), (76.5, 163)), n=3)
BOOT_F = smooth(((93, 154), (102, 154), (102.5, 162), (107.5, 166), (109.5, 168.8), (109, 170.6), (92, 170.6), (92, 162)), n=3)
LEGS = ((78, 140), (101, 140), (102, 156), (77, 156))
COAT = smooth(((75, 82), (103, 82), (105.5, 92), (104.5, 104), (106, 118), (108.5, 134), (110.5, 148), (108, 154), (100, 152.5),
               (96, 146), (92, 153), (82, 155.5), (70, 153), (67.5, 146), (70.5, 128), (73, 112), (73.5, 98), (73, 88)), n=5)
COAT_IN = smooth(((94.5, 110), (98.5, 110), (103, 150), (100, 152.5), (96, 146), (92.5, 152), (91, 150)), n=3)
BELT = band(72.5, 105, 104, 4.2, 1.5)
BUCKLE = ((89.5, 102), (96.5, 109.5))
ARM_FAR_UP = limb((73, 92), (70.5, 110), 8.5, 7.5)
ARM_FAR_LO = limb((70.5, 110), (71, 121), 7.5, 6.5)
HAND_FAR = smooth(((67.5, 120), (74.5, 120), (75.5, 125), (73, 129), (68.5, 128.5), (67, 124)), n=3)
CAPE = smooth(((68, 84), (70.5, 79), (77, 76), (86, 74.5), (98, 74.5), (106, 76.5), (111, 80), (113, 86), (112.5, 94), (109.5, 98.5),
               (102, 100), (94, 99), (86, 100.5), (78, 99.5), (70, 98.5), (66.5, 92), (66.5, 87)), n=5)
COLLAR = smooth(((83, 71.5), (101, 71.5), (103.5, 76.5), (92, 79), (81, 77)), n=3)
CLASP = ((90.5, 79), (97, 85))
ARM_N_UP = limb((105, 94), (110.5, 105), 8.5, 7.5)
ARM_N_LO = limb((110.5, 105), (114, 110), 7.5, 6.5)
HAND_N = smooth(((110, 106), (118.5, 106), (120, 110.5), (118, 115.5), (111, 115), (109, 111)), n=3)
CUFF_N = band(107, 115, 103, 3, 0.5)

GRIP = (115, 110)


def regions():
    staff, top, bot, hook_c = staff_regions(GRIP, 2, 0.53, curl=-1)
    anchor = (round(hook_c[0] + 7), round(hook_c[1] + 4))
    rib = ribbon_regions(anchor, 0)
    R = [
        Region("hair_back", "hair", HAIR_BACK, line="ink", tilt=(-0.2, -0.2)),
        Region("boot_b", "boot_far", BOOT_B, line="ink"),
        Region("legs", "coat_far", LEGS, line="ink"),
        Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0, -0.3)),
        Region("arm_far_up", "coat_far", ARM_FAR_UP, line="ink", groups=("armfar",), tilt=(-0.3, 0)),
        Region("arm_far_lo", "coat_far", ARM_FAR_LO, line="ink", groups=("armfar",), tilt=(-0.3, 0)),
        Region("hand_far", "skin", HAND_FAR, line="ink", tilt=(-0.2, 0)),
        Region("coat", "coat", COAT, line="ink", cast=(0, 1), tilt=(0.05, 0)),
        Region("coat_in", "coat_far", COAT_IN, line="ink"),
        Region("belt", "strap", BELT, line="ink"),
        Region("buckle", "bronze", BUCKLE, line="ink"),
        Region("cape", "cape", CAPE, line="ink", cast=(0, 1), tilt=(0.0, -0.3)),
        Region("collar", "cape", COLLAR, line="ink", tilt=(0, -0.2)),
        Region("clasp", "bronze", CLASP, ellipse=True, line="ink"),
        Region("face", "skin", FACE, line="ink", tilt=(0.1, 0), cast=(0, 1)),
        Region("beard", "hair", BEARD, line="ink", tilt=(0.1, 0.1)),
    ] + staff + rib + [
        Region("arm_n_up", "coat", ARM_N_UP, line="ink", groups=("armn",), tilt=(0.2, 0)),
        Region("arm_n_lo", "coat", ARM_N_LO, line="ink", groups=("armn",), tilt=(0.2, 0)),
        Region("cuff_n", "bronze", CUFF_N, line="shade"),
        Region("hand_n", "skin", HAND_N, line="ink", tilt=(0.1, -0.2), cast=(0, 1)),
    ]
    return R


HEAD = """
______________________________
__________ooooooooo___________
_______ooHHHSHHHhhhooo________
_____ooHHHHHhHSHhhhghhoo______
____oHHHHhHHSHhgHHhhghggo_____
___oHHHhHHSHhgHHHhghHhgggo____
__oHHhHHhHHhgHHhgGghHhggGo____
__oHhHHhHhgHhgGgGgghhgggGGo___
____________GhgGKKkGghggGgo___
____________jKKKKKKKkkkjo_____
____________jKKKKKKKKkkkjo____
____________jKKKKKKKKKkkkjo___
____________jKKKKkkkKKkkkjo___
____________jKJGGJKJGGGJkjo___
____________jkjJjjkjJjjkkko___
____________jkjJojkkjJokkko___
____________jKkjjkKKkjjkkkko__
____________jKKkkKKKKkkkkkko__
____________hjKKKKKkkkjkkkkko_
____________hhjKKKKkkjjkkkkko_
____________hHhjKKkkjjkkkkkko_
____________hHhhjKkkjjkJJJjo__
____________hHShhjkjhHHhhgo___
____________gHSHhhjhHSHhhhgo__
____________ghHSHhhghJJJhggo__
____________ghHHSHhhghHhhgo___
____________ghHSHHhhgHShhgo___
____________ghhHSHhghHhhgo____
____________gghHHShghHhggo____
____________ghHSHhghHhggo_____
____________ghHSHhghHggo______
____________ogHSHhgHhgo_______
_____________ogHSHhgho________
______________ogHShgo_________
_______________ohHgo__________
________________oo____________
"""
NEAR_FIST = """
___okKKKkovwo...
__oKKKKKKkkoo...
_oKKKKjKKKkko...
_okKKKKjKKKkjo..
_ojkKKKKjjjjJo..
__ojkKKKKkKkjo..
__ojjkkJkKkJjo..
___ojjkkjkkjJo..
____oJjjJjjJo...
_____oowWWwvo...
______owWWwvo...
______owWWwvo...
"""
FAR_HAND = """
___okKKo__
__oKKKKko_
__oKKKkko_
__okKKkjko
__okKkjkjo
__ojkkjjo_
__ojjJjo__
___oJjJo__
____ooo___
___..o____
____.o____
"""
OPS = [("block", (80, 42), HEAD), ("block", (106, 105), NEAR_FIST), ("block", (64, 119), FAR_HAND),
       # sepatu bot: lipatan, sorot, sol
       ("line", "U", [(95, 157), (95, 166)]), ("line", "U", [(96, 158), (96, 163)]), ("line", "U", [(102, 166), (106, 167)]),
       ("line", "t", [(93, 160), (99, 161)]), ("line", "t", [(94, 164), (100, 165)]), ("line", "t", [(93, 169), (108, 169)]),
       ("line", "T", [(78, 157), (78, 166)]), ("line", "C", [(75, 169), (88, 169)]),
       ("line", "U", [(93, 155), (101, 155)]), ("line", "T", [(78, 155), (86, 155)])]


def figure() -> Figure:
    return Figure((208, 176), PALETTE, RAMPS, regions(), LIGHT, OPS)


TEX = True


def drawn_mask(shape):
    m = np.zeros(shape, bool)
    for op in OPS:
        if op[0] != "block":
            continue
        (x0, y0), rows = op[1], [r.strip() for r in op[2].strip().splitlines() if r.strip()]
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != "_" and 0 <= y0 + j < shape[0] and 0 <= x0 + i < shape[1]:
                    m[y0 + j, x0 + i] = True
    return m


def post(built, fig):
    from fabric import edge_between, fold_paint, hair_paint, hem_trim, region_mask, texture
    keys = built.keys.copy()
    drawn = drawn_mask(keys.shape)
    M = lambda n: region_mask(built, fig, n) & ~drawn  # noqa: E731
    hair = M("hair_back")
    hair_paint(keys, hair, ("H", "h", "g", "G"), origin=(94, 36), freq=34, light_x=(74, 92), y_range=(46, 93), depth=0.62,
               streak="S", bias=0.05)
    coat, coat_in, cape, legs = M("coat"), M("coat_in"), M("cape"), M("legs")
    fold_paint(keys, coat, ("R", "r", "c", "C"), origin=(89, 92), freq=30, phase=0.4, light_x=(68, 111), y_range=(100, 155),
               depth=0.55, bias=0.15)
    fold_paint(keys, coat_in, ("c", "C", "C", "q"), origin=(96, 100), freq=40, light_x=(91, 104), y_range=(110, 153), bias=0.1)
    fold_paint(keys, legs, ("r", "c", "C", "q"), origin=(90, 120), freq=40, light_x=(78, 102), y_range=(140, 156), bias=0.2)
    fold_paint(keys, cape, ("N", "n", "b", "B"), origin=(90, 62), freq=26, phase=0.9, light_x=(67, 113), y_range=(74, 101),
               depth=0.5, bias=0.2, top_gain=0.25)
    for n in ("arm_far_up", "arm_far_lo"):
        fold_paint(keys, M(n), ("r", "c", "C", "C"), origin=(70, 80), freq=30, light_x=(64, 78), y_range=(92, 122), bias=0.15)
    for n in ("arm_n_up", "arm_n_lo"):
        fold_paint(keys, M(n), ("R", "r", "c", "C"), origin=(100, 84), freq=30, light_x=(102, 118), y_range=(94, 112), bias=0.2)
    hem_trim(keys, cape, "Y", "y", "b", x_lit_until=84)
    edge_between(keys, coat, coat_in, "z")
    lo = coat.copy()
    lo[:140] = False
    hem_trim(keys, lo, "y", "z", "c", x_lit_until=80)
    # kancing perunggu di kedua tepi belahan mantel
    for y in range(114, 146, 7):
        for x in (93, 101 + (y - 114) // 9):
            if coat[y, x] or coat[y, x - 1]:
                keys[y, x] = "y"
                keys[y + 1, x] = "Z"
    # serat kayu berpilin di batang tongkat
    sh = M("staff_shaft")
    ys, xs = np.nonzero(sh)
    if len(xs):
        cx = {y: (xs[ys == y].min(), xs[ys == y].max()) for y in set(ys.tolist())}
        for y, x in zip(ys, xs):
            x0, x1 = cx[y]
            u = (x - x0) / max(1, x1 - x0)
            tw = math.cos((y * 0.55) + u * 3.2)
            k = "W" if u < 0.3 else ("w" if u < 0.7 else "v")
            if tw > 0.75 and 0.15 < u < 0.85:
                k = "v" if k != "v" else "V"
            keys[y, x] = k
    if TEX:
        texture(keys, [RAMPS["coat"], RAMPS["cape"], RAMPS["hair"], ("c", "C", "C", "q")], seed=5, rate=0.035)
    return keys
