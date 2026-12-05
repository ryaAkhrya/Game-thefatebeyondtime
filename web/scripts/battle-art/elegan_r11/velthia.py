"""R11 — Velthia (C02) battle idle, 3/4 menghadap KIRI, sel 116x112, kaki y=108. Skill pixel-art jalur Construct.
Brief: siluet segitiga elegan (mantel plum mengembang ke belakang-kanan seperti jubah Yaric), rambut auburn bergelombang
bervolume, anting emas, kerah tinggi emas, bahu terbuka, capelet bertepi emas berujung V, sabuk bros bundar, gaun plum
dengan panel krem, tangan bertaut di depan. Usia: wanita dewasa (leher+kerah, bahu lebih lebar dari kepala, kepala ±19%).
Cahaya kiri-atas (sisi depan). DRAFT / NEEDS_REVIEW.
"""
import sys

import numpy as np
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curves import smooth  # noqa: E402
from kit.construct import Figure, Light, Region, band, limb  # noqa: E402

PALETTE = {
    "o": "#170c15", "q": "#2a1424",
    "K": "#ecc0a2", "k": "#d4a084", "j": "#ac785f", "J": "#784a3f",
    "I": "#a8665a", "H": "#874c42", "h": "#683731", "g": "#4a2628", "G": "#2e171c",
    "P": "#93597f", "p": "#713c63", "m": "#52284b", "M": "#341735",
    "Y": "#f2d684", "y": "#cc9d4a", "z": "#916731", "Z": "#5c3f24",
    "C": "#f4e7ca", "c": "#dcc8a1", "b": "#ae9677", "B": "#7a654b",
    "W": "#fff6d8", "R": "#b2615f", "r": "#8a4448",
}
RAMPS = {
    "skin": ("K", "k", "j", "J"), "hair": ("H", "h", "g", "G"),
    "plum": ("P", "p", "m", "M"), "plum_dk": ("p", "m", "M", "M"), "lining": ("m", "M", "M", "q"),
    "gold": ("Y", "y", "z", "Z"), "cream": ("C", "C", "c", "b"),
}

MANTLE = smooth(((54, 41), (63, 40), (67.5, 43), (69.5, 50), (71, 57), (73.5, 65), (74.5, 72), (77.5, 80), (78.5, 87), (82, 95), (86.5, 102.5),
                 (82.5, 106), (77.5, 104.5), (72.5, 107.5), (66, 106.5), (58, 107), (50, 106), (46.5, 98), (47, 80),
                 (47, 62), (46.5, 52), (48, 45)), n=5)
LINING = smooth(((69.5, 50), (71.5, 60), (74, 72), (77, 84), (81, 95), (86, 102.5), (82.5, 106), (79, 99), (75, 88),
                 (72, 76), (70, 64), (68.5, 54)), n=4)
DRESS = smooth(((52, 55), (61, 55), (63, 62), (64.5, 72), (66, 84), (67.5, 95), (68.5, 103), (63, 105), (56.5, 106),
                (50, 105), (45.5, 103), (46.5, 93), (48, 81), (49, 70), (50.5, 62)), n=5)
PANEL = smooth(((53.5, 58), (56.5, 58), (57.5, 72), (58, 88), (58.5, 104), (54, 105.5), (49.5, 104), (51, 90), (52, 76), (53, 66)), n=4)
SHOE_N = smooth(((48, 104), (53.5, 104), (54.5, 107), (52.5, 108), (47, 108), (46.5, 106)), n=3)
SHOE_F = smooth(((57, 105), (61.5, 105), (62.5, 108), (56.5, 108)), n=3)
TORSO = smooth(((50, 42.5), (63, 42.5), (64, 47), (62, 52), (61, 56), (52, 56), (51, 51), (49.3, 46.5)), n=4)
SH_N = ((46.5, 41.5), (51.5, 46))
SH_F = ((61.5, 41.5), (65.5, 45.5))
NECK = ((54, 34), (58.5, 34), (58.5, 40), (54, 40))
COLLAR = smooth(((53, 37.8), (59, 37.5), (59.6, 41.5), (56, 42.5), (53, 42)), n=3)
CAPELET = smooth(((46.5, 46), (50, 44.5), (55, 48), (60.5, 45), (65, 44.5), (67, 48), (66.5, 53), (63, 54.5), (59.5, 53.5),
                  (55, 57), (51, 54.5), (47.5, 54.5), (46, 50.5)), n=4)
BELT = band(51, 62, 55.5, 2.2, 1)
BROOCH = ((54, 54), (57.6, 57.6))
ARM_F_UP = limb((64, 51), (64.5, 57), 4.5, 4)
ARM_F_LO = limb((64.5, 57), (58.5, 62), 4, 3.6)
ARM_N_UP = limb((48.5, 51), (47.8, 57), 4.8, 4.4)
ARM_N_LO = limb((47.8, 57), (52.5, 62), 4.4, 4)
CUFF_N = ((50.5, 59.5), (53.2, 63.8))
HANDS = smooth(((51.5, 61), (55, 60.2), (58.5, 61), (59, 63.5), (57, 66), (53.5, 66), (51.2, 64)), n=3)
HAIR_BACK = smooth(((48.5, 25), (50.5, 20.5), (54.5, 18), (59.5, 17.5), (63.5, 19), (66.3, 22.5), (67.4, 28), (67.8, 34),
                    (66.8, 39.5), (64.5, 42), (62, 41), (61, 36), (61.2, 30), (57.5, 26.5), (52, 27), (49, 30.5)), n=5)
FACE = smooth(((50.5, 26.5), (53, 24.6), (57, 24), (60.4, 26), (61, 30), (60, 33.5), (57.6, 36), (54.6, 37.6),
               (52.2, 37), (50.6, 34.6), (49.9, 30.6)), n=4)
FRINGE = smooth(((48.2, 25), (51, 20.8), (55.5, 19), (60.5, 19.6), (64.5, 23), (63.4, 26.6), (60.5, 25.6), (57.5, 27.4),
                 (54.3, 26.4), (51.8, 28.6), (50.2, 32.2), (48.3, 30.2)), n=4)
LOCK = smooth(((48.5, 28), (51, 29.5), (51.2, 35), (50.2, 39.5), (48.5, 40.5), (47.5, 37), (47.6, 32)), n=3)

REGIONS = [
    Region("mantle", "plum_dk", MANTLE, tilt=(0.25, 0), volume=0.6),
    Region("dress", "plum", DRESS, line="ink", tilt=(0.05, 0.05), volume=0.8),
    Region("panel", "cream", PANEL, line="shade", tilt=(-0.1, 0), volume=0.5),
    Region("shoe_f", "plum_dk", SHOE_F, line="ink"),
    Region("shoe_n", "plum", SHOE_N, line="ink"),
]

HEAD = """
..........................
.........ooooooo..........
.......ooHHHHHHhoo........
......oHHHHhhHHHhhoo......
.....oHHHhhgghHHHhhgo.....
....oHHHhggHHHhhhHhhgo....
....oHHhgHHHHhhgghHhhgo...
...oHHhgHHHhhhggHHhhhggo..
...oHhgHHHhhggHHHhhgghhgo.
...oHhgHHhhggHHhhhgGHhhgo.
...ohHgHhhggHhhhggGHHhggo.
....oHhgkhgKKkhggGHhhhggo.
.....oKKKKKKkkgGHhhhgggo..
.....oJjKKJJJkgGHhhggGo...
.....okjKkjjkkgHhhggGgo...
.....oKoKKkJokgHhgGHhgo...
....oKKkKKKkojgHgGHhhgo...
....oJjKKKkkjjgGHHhhggo...
.....oKKkkkkjjgHHhhgggGo..
.....oRRkkkjjJgHhhggGHgo..
.....ojkkkjjJJYghhgGHhhgo.
......okkjjJJoyhgGHhhhggo.
.......oooJJjjzgGHhhhgggo.
"""

BODY_ROWS = """
........oYYYYYyo............
........oykypmmo............
.....ooooyjypmMo............
..oooooooyjypmoooooo........
.oKKKkkjyKkjyYyPPPppo.......
oKKKkkjjykjmYWzyPPPppo......
okKKkkjopyjmyzZmyPPppo......
oyyYyyjoppympppmmmyPpp......
oPPPppmopppyppmmmmyPpo......
oPPppmmopppmypmmmmmypo......
oPppmmopPpppmmmmMmmmyo......
oPpmmpoPppppmmoppmmMyo......
oPpmppoPppppmmopmmMyo.......
oPPmpppppppmmmoppmMMo.......
oPPmpPpppppmmmopmmMMo.......
oPpmppppppmmmMopmMMMo.......
oppmpmppmoommMommMMMo.......
oppmoyyyoYyoyyyommMMo.......
oPPpozzzoyzozzzomMMMo.......
oPPppmoppmmoommmomMo........
.oPPppmommppmmommMo.........
.ooPPppmomppmomMMo..........
..ooPpYyooooooymMo..........
...opyYKKKKKkkyzMo..........
...oozyKKjKKkkkzo...........
....oozkKKjKkkjo............
.....ojkkkjkjJo.............
......ojjJjjJo..............
.......oooooo...............
"""


def body_block():
    rows = [r for r in BODY_ROWS.strip().splitlines()]
    out = []
    for i, r in enumerate(rows):
        y = 38 + i
        assert len(r) == 28, (y, len(r))
        if y >= 41:
            k = len(r.rstrip('.'))
            r = r[:k] + '_' * (28 - k)
        if y >= 57:
            k = len(r) - len(r.lstrip('.'))
            r = '_' * k + r[k:]
        out.append(r)
    return chr(10).join(out)

def head_block():
    import importlib
    import velthia_head3
    importlib.reload(velthia_head3)
    return velthia_head3.block()


USE_BODY_R11B = True
OPS = [("block", (44, 38), body_block()), ("block", (39, 17), head_block())]


def figure() -> Figure:
    return Figure((116, 112), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.6, -0.7, 0.8), global_weight=0.35, local_weight=0.5, bevel=2.5, hi=0.84, shade=0.52), OPS)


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
    from fabric import edge_between, fold_paint, hem_trim, region_mask, texture
    keys = built.keys.copy()
    drawn = drawn_mask(keys.shape)
    mant = region_mask(built, fig, "mantle") & ~drawn
    dress = region_mask(built, fig, "dress") & ~drawn
    panel = region_mask(built, fig, "panel") & ~drawn
    fold_paint(keys, mant, ("p", "m", "M", "q", "q"), origin=(58, 30), freq=24, phase=0.6, light_x=(62, 88),
               y_range=(44, 107), depth=0.75, bias=0.1, light_gain=0.4)
    fold_paint(keys, dress, ("P", "p", "m", "M"), origin=(56, 44), freq=30, phase=0.3, light_x=(45, 69),
               y_range=(57, 106), depth=0.5, bias=0.12)
    fold_paint(keys, panel, ("C", "c", "b", "B"), origin=(54, 44), freq=38, phase=1.2, light_x=(47, 60),
               y_range=(58, 105), depth=0.5, bias=0.05)
    # tepi emas: panel, hem gaun+panel, lapisan mantel, hem mantel
    edge_between(keys, panel, dress, "z")
    hem_trim(keys, dress | panel, "Y", "y", None or "z", x_lit_until=53)
    right = mant.copy()
    right[:, :68] = False
    hem_trim(keys, right, "y", "z", "M", x_lit_until=0)
    if TEX: texture(keys, [RAMPS["plum"], ("p", "m", "M", "q"), RAMPS["cream"]], seed=11, rate=0.035)
    return keys
