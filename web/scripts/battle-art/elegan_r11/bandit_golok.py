"""R11 — M07 Bandit Golok "Si Badak", battle idle, 3/4 menghadap KANAN, sel 96x96, kaki y=94. Skill pixel-art, Construct.
Brief: kekar berbentuk V (bahu lebar, pinggang lebih sempit), leher tebal, kepala plontos berikat kain merah (ujung berkibar),
bantalan bulu di bahu belakang, rompi kulit terbuka, lengan telanjang berotot dengan balutan kain, golok tegak di kepalan depan,
celana gelap, sepatu bot berbalut. Wajah: alis tebal, rahang kotak, cambang tipis, bekas luka. Cahaya kiri-atas. DRAFT.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curves import smooth  # noqa: E402
from kit.construct import Figure, Light, Region, band, limb  # noqa: E402

PALETTE = {
    "o": "#1a0f14", "q": "#2a1a1e",
    "K": "#cc9772", "k": "#a46e54", "j": "#7c4c3c", "J": "#52322b",
    "R": "#b8493a", "r": "#88342c", "e": "#5a2121",
    "L": "#7a5536", "l": "#5c3f28", "m": "#43301f", "M": "#2c1e18",
    "F": "#8f7862", "f": "#69564b", "g": "#463a30", "G": "#2c241e",
    "P": "#545264", "p": "#3d3b4b", "n": "#2a2834", "N": "#1c1b24",
    "B": "#6e4b36", "b": "#4d3527", "c": "#33231b",
    "W": "#b6a98c", "w": "#857a62",
    "X": "#dde2e7", "x": "#a2aab4", "y": "#6c737e", "z": "#43474f",
    "H": "#7b5637", "Y": "#d9b066", "Z": "#8a6a35",
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "skin_far": ("k", "k", "j", "J"), "band": ("R", "R", "r", "e"), "vest": ("L", "l", "m", "M"),
    "fur": ("F", "f", "g", "G"), "pants": ("P", "p", "n", "N"), "boot": ("B", "B", "b", "c"), "wrap": ("W", "W", "w", "w"),
    "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "c"), "belt": ("m", "M", "M", "q"), "brass": ("Y", "Y", "Z", "Z"),
}

BLADE = smooth(((60.5, 31), (66.5, 31), (68, 20), (68.5, 10), (67, 4.5), (63.5, 2.5), (61, 5), (60.5, 14)), n=3)
GRIP = ((61.5, 31), (65.8, 31), (65.8, 38), (61.5, 38))
LEG_B = smooth(((35.5, 60), (46, 60), (44, 70), (42, 79), (41, 85), (34.5, 85), (33.5, 77), (34, 68)), n=3)
LEG_F = smooth(((49.5, 60), (60, 60), (63.5, 68), (64, 75), (65.5, 85), (58, 85), (56, 76), (52, 69)), n=3)
HIPS = smooth(((35, 56.5), (61, 56.5), (62, 63), (48, 64), (34, 63)), n=3)
BOOT_B = smooth(((33.5, 83), (42, 83), (42.5, 89), (42, 92.6), (29, 92.6), (29, 90), (33.5, 88)), n=3)
BOOT_F = smooth(((57.5, 83), (65.5, 83), (66.5, 88), (71.5, 90.5), (72, 92.6), (57, 92.6)), n=3)
WRAP_B = band(33.5, 42, 80.5, 3.2, 1)
WRAP_F = band(57.5, 65.5, 80.5, 3.2, 1)
TORSO = smooth(((34, 30), (61, 30), (64.5, 34), (63.5, 44), (60.5, 51), (59.5, 57.5), (37, 57.5), (35.5, 50), (33, 40)), n=4)
CHEST = smooth(((44, 30), (54, 30), (51, 42), (48.5, 44), (46.5, 42)), n=3)
BELT = band(35, 61, 56, 3.2, 1)
BUCKLE = ((46.5, 55.5), (50.5, 55.5), (50.5, 59.5), (46.5, 59.5))
DELT_B = ((25, 29.5), (38.5, 42))
ARM_B_UP = limb((31.5, 36), (30, 47), 10.5, 8.5)
ARM_B_LO = limb((30, 47), (31, 56), 8.5, 7.5)
WRAP_AB = band(26.8, 35.2, 52, 3.8, 1)
FIST_B = smooth(((27.5, 56), (34.5, 56), (35.5, 60), (33.5, 63.5), (28.5, 63.5), (27, 60)), n=3)
DELT_F = ((57, 29), (68, 39))
ARM_F_UP = limb((63.5, 34), (68.5, 44), 9.5, 8)
ARM_F_LO = limb((68.5, 44), (65.5, 36), 8, 7)
FIST_F = smooth(((61, 31), (68.5, 31), (69.5, 35.5), (67, 38.5), (61.5, 38)), n=3)
FUR = smooth(((25, 30), (29, 25.5), (35, 26.5), (40, 24.5), (45, 28), (44, 34), (38.5, 38), (31, 38.5), (25.5, 35.5)), n=4)
NECK = smooth(((42.5, 24), (53.5, 24), (55, 31), (41.5, 31)), n=2)
HEAD = smooth(((44, 9.5), (51, 9), (55.5, 11.5), (57.5, 15), (58, 19), (59.5, 21), (58, 23.5), (56.5, 26.5), (51, 29), (46, 28),
               (43, 24.5), (42, 19), (42.2, 13.5)), n=4)
EAR = ((41.5, 16.5), (45, 22.5))
BANDANA = smooth(((42, 12), (57.2, 13.2), (57.5, 16.5), (42, 16.2)), n=2)
SCARF = smooth(((41, 27), (48, 30.5), (55, 28.5), (56.5, 31.5), (50, 35), (44, 34.5), (39, 31)), n=3)
SCARF_TAIL = smooth(((40, 29), (35, 30.5), (29, 33), (22.5, 38), (19, 43), (22.5, 41.5), (21, 46.5), (26, 41), (27, 44.5),
                     (31, 37.5), (37, 34), (41, 33)), n=3)
STRAP = smooth(((37, 33), (41, 31.5), (61, 52), (58, 55.5)), n=2)
POUCH = smooth(((52.5, 57), (58, 57), (58.5, 63), (56, 64.5), (52.5, 63.5)), n=2)
PATCH = smooth(((57, 70), (63, 70), (63.5, 75), (57.5, 75.5)), n=2)
KNOT = smooth(((35, 12.5), (42, 12), (42, 16.5), (38, 19.5), (33.5, 20.5), (36, 16.5)), n=3)

REGIONS = [
    Region("blade", "blade", BLADE, volume=0.3, tilt=(0, -0.3)),
    Region("leg_b", "pants", LEG_B, groups=("legs",), tilt=(-0.1, 0)),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.2, 0)),
    Region("hips", "pants", HIPS, groups=("legs",), line=None),
    Region("wrap_b", "wrap", WRAP_B, line="shade"),
    Region("wrap_f", "wrap", WRAP_F, line="shade"),
    Region("patch", "wrap", PATCH, line="shade"),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("delt_b", "skin", DELT_B, ellipse=True, groups=("armb",), tilt=(-0.3, -0.3)),
    Region("arm_b_up", "skin", ARM_B_UP, groups=("armb",), tilt=(-0.3, 0)),
    Region("arm_b_lo", "skin", ARM_B_LO, groups=("armb",), tilt=(-0.3, 0.1)),
    Region("wrap_ab", "wrap", WRAP_AB, line="shade"),
    Region("fist_b", "skin", FIST_B, line="ink", cast=(0, 1)),
    Region("torso", "vest", TORSO, line="ink", tilt=(0.1, 0), cast=(0, 1)),
    Region("chest", "skin", CHEST, line="shade", tilt=(0, -0.2)),
    Region("strap", "belt", STRAP, line="ink", tilt=(0.1, -0.1)),
    Region("belt", "belt", BELT, line="ink"),
    Region("buckle", "brass", BUCKLE, line="ink"),
    Region("pouch", "vest", POUCH, line="ink", tilt=(0.2, 0)),
    Region("neck", "skin", NECK, line="shade", tilt=(0.1, 0.2)),
    Region("delt_f", "skin", DELT_F, ellipse=True, groups=("armf",), line="ink", tilt=(0.25, -0.3)),
    Region("arm_f_up", "skin", ARM_F_UP, groups=("armf",), line="ink", tilt=(0.3, 0)),
    Region("arm_f_lo", "skin", ARM_F_LO, groups=("armf",), line="ink", tilt=(0.25, -0.2)),
    Region("grip", "grip", GRIP, line="ink"),
    Region("fist_f", "skin", FIST_F, line="ink", tilt=(0.2, -0.3)),
    Region("scarf_tail", "band", SCARF_TAIL, line="ink", tilt=(-0.2, -0.1)),
    Region("fur", "fur", FUR, line="ink", tilt=(-0.2, -0.4), cast=(1, 1)),
    Region("scarf", "band", SCARF, line="ink", tilt=(0, -0.3), cast=(0, 1)),
    Region("ear", "skin", EAR, ellipse=True, line="ink", tilt=(-0.2, 0)),
    Region("head", "skin", HEAD, line="ink", line_vs=(("neck", "shade"),), tilt=(0.15, -0.15), cast=(0, 2)),
    Region("knot", "band", KNOT, line="ink"),
    Region("bandana", "band", BANDANA, line="shade", tilt=(0, -0.2)),
]

HEAD_D = """
____oooooooo__________
__ooKKKKKKkkoo________
_oKKKKKjKKKkkkoo______
_oRRRRKKjKKkkkkjo_____
_oRRRRRRRRKkkkkkjo____
_orRRRRRRRRRRRRRro____
_orrRRRRRRRRRRRRrro___
_oerrrrrrrrrrrrrreo___
_ookoKKKKKKKKKKkkko___
_oKkjKKKKkJJJJJjJJo___
_oKjkKKKkkjjkjjkjkko__
_okJkKKKKkkjookkjoKKo_
_okjjKKKKKkKjkKKkkKKKo
_oojkKKKKKKjKKKKkkkKko
__okKKKKKKjKjKKkkjJJo_
__okkKKKKkkKKKkkkkko__
___okKKKkkKKkJJJJko___
___ojkKKkjkkkkjjkjo___
____ojkkjkjkjkjjJo____
_____oJjjJjjJjJJo_____
______oooooooooo______
"""
FIST_B_D = """
_ooooooo__
oKKKKkkjo_
oKjKjKjjJo
okKKkKkkJo
ojkkjkkjJo
_ojjJjjJo_
__ooooo___
"""
FIST_F_D = """
__ooooooo_
_okKKKKkjo
okjKjKjkJo
okKkKkKkJo
_ojkkjkjJo
__oJjJJJo_
___ooooo__
"""
OPS = [("block", (40, 9), HEAD_D), ("block", (26, 56), FIST_B_D), ("block", (60, 30), FIST_F_D),
       # golok: punggung terang, mata gelap, gompal, pangkal
       ("line", "X", [(61, 29), (61, 7)]), ("line", "y", [(67, 28), (67, 13)]), ("px", "X", [(63, 4), (64, 4)]),
       ("px", "z", [(66, 18), (66, 19), (65, 24), (67, 9)]), ("line", "z", [(61, 29), (66, 29)]),
       # sepatu bot: sol & sorot ujung, lipatan
       ("line", "c", [(58, 91), (71, 91)]), ("line", "c", [(30, 91), (41, 91)]), ("px", "B", [(67, 89), (68, 89), (69, 89)]),
       ("line", "b", [(59, 86), (63, 87)]), ("line", "b", [(35, 86), (40, 87)]),
       # jahitan & tali rompi
       ("px", "M", [(44, 46), (45, 49), (52, 46), (51, 49)]),
       ("px", "Y", [(44, 36), (48, 40), (52, 44), (56, 48)]), ("px", "Z", [(44, 37), (48, 41), (52, 45), (56, 49)]),
       ("line", "e", [(30, 36), (24, 41)]), ("line", "r", [(34, 33), (27, 37)]), ("px", "e", [(44, 32), (49, 33), (52, 31)]),
       ("line", "w", [(57, 72), (62, 72)]), ("px", "Y", [(55, 59)]), ("line", "m", [(38, 34), (37, 50)]), ("line", "m", [(59, 34), (58, 50)])]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.55, bevel=2.5, hi=0.82, shade=0.5), OPS)


TEX = True


def post(built, fig):
    from banditkit import drawn_mask, limb_shade, reapply
    from fabric import fold_paint, hair_paint, region_mask, texture
    keys = built.keys.copy()
    drawn = drawn_mask(OPS, keys.shape)
    M = lambda n: region_mask(built, fig, n) & ~drawn  # noqa: E731
    legs = M("leg_b") | M("leg_f") | M("hips")
    fold_paint(keys, legs, ("P", "p", "n", "N"), origin=(48, 48), freq=34, phase=0.5, light_x=(34, 64), y_range=(57, 85),
               depth=0.55, bias=0.1)
    fold_paint(keys, M("torso"), ("L", "l", "m", "M"), origin=(48, 16), freq=26, phase=1.0, light_x=(33, 65), y_range=(30, 58),
               depth=0.45, bias=0.1, top_gain=0.2)
    hair_paint(keys, M("fur"), ("F", "f", "g", "G"), origin=(36, 18), freq=40, light_x=(25, 45), y_range=(25, 39), depth=0.7,
               wave=0.9, wave_f=0.9, bias=0.1)
    limb_shade(keys, M("arm_b_up") | M("delt_b"), ("K", "k", "j", "J"), ((31.5, 33), (30, 47)), bulge=(29, 41, 4))
    limb_shade(keys, M("arm_b_lo"), ("K", "k", "j", "J"), ((30, 47), (31, 56)), bulge=(29, 49, 2.5))
    limb_shade(keys, M("arm_f_up") | M("delt_f"), ("K", "k", "j", "J"), ((63, 32), (68, 44)), bulge=(63, 34, 4))
    limb_shade(keys, M("arm_f_lo"), ("K", "k", "j", "J"), ((68, 44), (65.5, 36)))
    limb_shade(keys, M("chest"), ("K", "k", "j", "J"), ((49, 30), (49, 44)), bulge=(46, 34, 3))
    reapply(keys, OPS)
    if TEX:
        texture(keys, [("P", "p", "n", "N"), ("L", "l", "m", "M"), ("F", "f", "g", "G"), ("B", "B", "b", "c")], seed=3, rate=0.06)
    return keys
