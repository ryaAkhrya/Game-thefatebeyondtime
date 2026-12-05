"""R11 — M09 Kepala Bandit (mini-boss), battle idle, 3/4 menghadap KANAN, sel 96x96, kaki y=94. Skill pixel-art, Construct.
Brief: paling besar; mantel bangsawan curian merah tua kusam bertepi kuningan pudar + kancing, kerah bulu tebal bergumpal,
berewok penuh, bekas luka melintang mata, anting emas, rambut diikat ke belakang. Selempang merah geng, tangan belakang
berkacak pinggang (siku keluar), pedang lengkung lebar menjuntai di tangan depan. Ujung mantel bergerigi. Cahaya kiri-atas. DRAFT.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curves import smooth  # noqa: E402
from kit.construct import Figure, Light, Region, band, limb  # noqa: E402

PALETTE = {
    "o": "#1a0f14", "q": "#2a1a1e",
    "K": "#cc9772", "k": "#a46e54", "j": "#7c4c3c", "J": "#52322b",
    "E": "#6c4636", "D": "#4d3026", "d": "#36211b", "g": "#231612",
    "C": "#7a3a31", "c": "#5c2a25", "v": "#401c1a", "V": "#2a1213",
    "F": "#8f7862", "f": "#69564b", "G": "#463a30", "Q": "#2c241e",
    "R": "#b8493a", "r": "#88342c", "e": "#5a2121",
    "T": "#5e5446", "t": "#433b31",
    "P": "#4a4652", "p": "#34313b", "n": "#24222a",
    "B": "#5e3f2e", "b": "#412b20", "a": "#2a1b14",
    "X": "#e0e4e8", "x": "#a2aab4", "y": "#6c737e", "z": "#43474f", "H": "#6e4a30",
    "L": "#d9b066", "l": "#9a7536", "Z": "#5e4422",
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "beard": ("E", "D", "d", "g"), "coat": ("C", "c", "v", "V"), "fur": ("F", "f", "G", "Q"),
    "red": ("R", "R", "r", "e"), "tunic": ("T", "T", "t", "t"), "pants": ("P", "p", "n", "n"), "boot": ("B", "B", "b", "a"),
    "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "a"), "brass": ("L", "L", "l", "Z"),
}

LEG_B = ((39, 78), (46.5, 78), (46, 88), (39, 88))
LEG_F = ((50, 78), (58, 78), (60, 88), (52, 88))
BOOT_B = smooth(((37.5, 86.5), (46, 86.5), (47, 92.6), (33, 92.6), (33.5, 90)), n=3)
BOOT_F = smooth(((51, 86.5), (60, 86.5), (61, 89.5), (67, 90.5), (67.5, 92.6), (51, 92.6)), n=3)
COAT = smooth(((34, 30), (64, 30), (66.5, 40), (67.5, 55), (71, 68), (74.5, 82), (69, 80.5), (63, 84), (57, 80.5), (51, 84),
               (45, 80.5), (39, 84), (33, 80.5), (25.5, 82.5), (28, 70), (32, 58), (31, 40)), n=4)
COAT_OPEN = smooth(((47.5, 36), (55, 36), (54.5, 56), (57.5, 78.5), (51.5, 80.5), (48.5, 60)), n=3)
SASH = band(31, 67.5, 55, 4.4, 1.4)
SASH_TAIL = smooth(((61, 57), (66, 57), (68.5, 66), (67.5, 72.5), (64.5, 71), (62.5, 64)), n=3)
BUCKLE = ((47, 54.5), (52, 54.5), (52, 59.5), (47, 59.5))
ARM_B_UP = limb((33, 34), (21.5, 46.5), 9, 7.5)
ARM_B_LO = limb((21.5, 46.5), (36, 55), 7.5, 6.5)
CUFF_B = smooth(((30, 50.5), (34.5, 52), (33, 58), (28.5, 56.5)), n=2)
HAND_B = smooth(((33.5, 52), (40, 52), (41, 57), (35, 59)), n=2)
ARM_F = smooth(((61, 31), (67, 33), (70.5, 45), (69.5, 55), (64, 55), (63.5, 44)), n=3)
CUFF_F = band(63.5, 70, 52.5, 3.2, 0.8)
HAND_F = smooth(((63, 54.5), (70, 54.5), (71, 59), (68, 61), (63, 60)), n=2)
GUARD = smooth(((61.5, 59.5), (72.5, 58), (73, 60.5), (62, 62)), n=2)
GRIP = ((65, 55), (69, 55), (69, 59), (65, 59))
BLADE = smooth(((64.5, 62), (71, 61), (76, 69), (81, 79), (83, 87), (80, 90), (76.5, 84), (70.5, 74), (66.5, 68)), n=3)
HAIR_BACK = smooth(((41.5, 9), (45.5, 7.5), (44.5, 18), (43, 26), (39.5, 32), (36.5, 31), (38, 21)), n=3)
HEAD = smooth(((45, 4), (54, 3.5), (59.5, 7), (62, 12), (63.5, 16), (62, 21), (58, 26), (51, 27), (46, 24), (44, 18), (43.5, 10)), n=3)
FUR = smooth(((32, 29), (37.5, 23.5), (44, 25.5), (48, 29.5), (56, 29.5), (61, 25.5), (66.5, 28), (68, 33), (61.5, 37),
              (52, 37), (44, 37), (34.5, 36)), n=4)

REGIONS = [
    Region("blade", "blade", BLADE, volume=0.3, tilt=(0.2, -0.3)),
    Region("leg_b", "pants", LEG_B, groups=("legs",)),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.2, 0)),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("hair_back", "beard", HAIR_BACK, line="ink", tilt=(-0.2, -0.2)),
    Region("arm_b_up", "coat", ARM_B_UP, line="ink", groups=("armb",), tilt=(-0.3, -0.1)),
    Region("arm_b_lo", "coat", ARM_B_LO, line="ink", groups=("armb",), tilt=(-0.1, 0.2)),
    Region("coat", "coat", COAT, line="ink", tilt=(0.05, 0), cast=(0, 1)),
    Region("coat_open", "tunic", COAT_OPEN, line="ink", tilt=(0.1, 0)),
    Region("sash", "red", SASH, line="ink"),
    Region("buckle", "brass", BUCKLE, line="ink"),
    Region("cuff_b", "brass", CUFF_B, line="ink"),
    Region("hand_b", "skin", HAND_B, line="ink"),
    Region("arm_f", "coat", ARM_F, line="ink", tilt=(0.3, 0)),
    Region("cuff_f", "brass", CUFF_F, line="shade"),
    Region("grip", "grip", GRIP, line="ink"),
    Region("hand_f", "skin", HAND_F, line="ink", cast=(0, 1)),
    Region("guard", "brass", GUARD, line="ink"),
    Region("fur", "fur", FUR, line="ink", tilt=(0, -0.4), cast=(0, 1)),
    Region("head", "skin", HEAD, line="ink", tilt=(0.15, 0), cast=(0, 1)),
]

HEAD_D = """
____oooooooo__________
__ooEEEDDDDdoo________
_oEEEDEDDdDdddoo______
_oEDEDDdEDdDddgdo_____
oEDDdEDdDddEdgdggo____
oDDdDddDdgddgdggggo___
oDddgdgdggKKKKkgdgo___
oddgdggjKKKKjKKKkko___
odgdgjkKKKKKjKKKKkko__
ogdokjKKKKkJjJJJJkko__
odgoKjkKKKJJjJJgJJko__
ogdokJkKKkoJjkkjokKKo_
odgokjkKKkjkjKkkjKKKo_
ogdojkDjKKKkjKKkkKKKko
odgoLDDdjKKKkKKkkkJJjo
ogdooDdDdjKkDDEDDDddo_
odggoDEDdDdDEDdJJJddo_
_oggoDDEDdEDDdEDdDdo__
_ogodDEDDdDEDdDDEdo___
__ooddDEDdDDdEDdDdo___
___ogdDDEdDEDdDddo____
____ogdDdDEDdDdgo_____
_____ogdDdDdDdgo______
______ogdgdgdgo_______
_______oogogoo________
"""
FIST_B = """
_ooooo_
okKKkjo
oKjKjJo
_ojJJo_
"""
OPS = [
    ("block", (43, 3), HEAD_D), ("block", (34, 52), FIST_B),
    # tepi kuningan mantel (belahan depan) + kancing
    ("line", "l", [(47, 37), (48, 54)]), ("line", "l", [(55, 37), (54, 54)]),
    ("line", "l", [(49, 61), (51, 80)]), ("line", "l", [(55, 61), (57, 78)]),
    ("px", "L", [(45, 41), (45, 46), (57, 41), (57, 46), (46, 64), (58, 66), (47, 70), (59, 72)]),
    ("px", "Z", [(45, 42), (45, 47), (57, 42), (57, 47), (46, 65), (58, 67), (47, 71), (59, 73)]),
    # bilah: punggung terang, sorot, darah kering di ujung
    ("line", "X", [(66, 63), (71, 70), (76, 79), (80, 87)]), ("px", "e", [(81, 86), (82, 87)]),
    ("line", "a", [(34, 91), (46, 91)]), ("line", "a", [(52, 91), (66, 91)]), ("px", "B", [(63, 89), (64, 89)]),
]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.55, bevel=2.5, hi=0.82, shade=0.5), OPS)


TEX = True


def post(built, fig):
    import numpy as np
    from banditkit import drawn_mask, limb_shade, reapply
    from fabric import fold_paint, hair_paint, hem_trim, region_mask, texture
    keys = built.keys.copy()
    drawn = drawn_mask(OPS, keys.shape)
    M = lambda n: region_mask(built, fig, n) & ~drawn  # noqa: E731
    coat = M("coat")
    fold_paint(keys, coat, ("C", "c", "v", "V"), origin=(50, 22), freq=26, phase=0.3, light_x=(26, 74), y_range=(30, 84),
               depth=0.55, bias=0.12, top_gain=0.15)
    fold_paint(keys, M("arm_b_up") | M("arm_b_lo"), ("C", "c", "v", "V"), origin=(28, 30), freq=30, light_x=(16, 38),
               y_range=(30, 58), bias=0.15)
    fold_paint(keys, M("arm_f"), ("C", "c", "v", "V"), origin=(66, 26), freq=30, light_x=(62, 71), y_range=(31, 55), bias=0.0)
    fold_paint(keys, M("coat_open"), ("T", "T", "t", "t"), origin=(51, 30), freq=40, light_x=(48, 57), y_range=(36, 80), bias=0.1)
    hair_paint(keys, M("fur"), ("F", "f", "G", "Q"), origin=(50, 14), freq=44, light_x=(32, 68), y_range=(23, 37), depth=0.7,
               wave=1.0, wave_f=1.1, bias=0.15)
    hair_paint(keys, M("hair_back"), ("E", "D", "d", "g"), origin=(44, 2), freq=26, light_x=(36, 46), y_range=(8, 32), bias=0.2)
    lo = coat.copy()
    lo[:70] = False
    hem_trim(keys, lo, "l", "Z", "v", x_lit_until=40)
    reapply(keys, OPS)
    if TEX:
        texture(keys, [("C", "c", "v", "V"), ("P", "p", "n", "n"), ("B", "B", "b", "a"), ("T", "T", "t", "t")], seed=4, rate=0.06)
    return keys
