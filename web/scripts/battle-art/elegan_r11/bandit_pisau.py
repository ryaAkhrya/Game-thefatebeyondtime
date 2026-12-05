"""R11 — M08 Bandit Pisau, battle idle, 3/4 menghadap KANAN, sel 96x96, kaki y=94. Skill pixel-art, Construct.
Brief: ramping & lincah, kuda-kuda menerjang rendah (lutut depan menekuk, kaki belakang terentang). Rambut hitam berekor kuda
yang berkibar, masker kain merah geng menutup hidung-dagu, mata tajam bersorot. Tudung abu kehijauan tersampir di bahu, tunik
tanpa lengan, selempang merah berekor, balutan lengan & betis, pisau genggam terbalik di kedua tangan. Nilai dingin (abu-hijau)
supaya beda dari Bandit Golok yang cokelat. Cahaya kiri-atas. DRAFT.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from curves import smooth  # noqa: E402
from kit.construct import Figure, Light, Region, band, limb  # noqa: E402

PALETTE = {
    "o": "#1a0f14", "q": "#2a1a1e",
    "K": "#cc9772", "k": "#a46e54", "j": "#7c4c3c", "J": "#52322b",
    "R": "#b8493a", "r": "#88342c", "e": "#5a2121",
    "A": "#4a4042", "a": "#2f2829", "h": "#1c1718",
    "T": "#616a66", "t": "#474f4c", "u": "#323835", "U": "#212624",
    "P": "#4d4b5c", "p": "#383646", "n": "#272532", "N": "#1b1a23",
    "B": "#5e4232", "b": "#432f24", "c": "#2c1f18",
    "W": "#aa9d82", "w": "#7c715b",
    "X": "#e2e6ea", "x": "#a2aab4", "y": "#6c737e", "z": "#43474f", "H": "#6e4a30",
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "red": ("R", "R", "r", "e"), "hair": ("A", "a", "h", "h"), "tunic": ("T", "t", "u", "U"),
    "hood": ("t", "u", "U", "U"), "pants": ("P", "p", "n", "N"), "boot": ("B", "B", "b", "c"), "wrap": ("W", "W", "w", "w"),
    "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "c"),
}

LEG_B = smooth(((42, 59), (50, 60), (45, 68), (39, 77), (32.5, 87.5), (26, 87.5), (30.5, 76), (36, 66)), n=3)
LEG_F = smooth(((49, 59), (58.5, 59.5), (66, 68), (68.5, 75.5), (67.5, 87.5), (61.5, 87.5), (61.5, 78), (55.5, 70)), n=3)
HIPS = smooth(((40.5, 55), (58.5, 55), (59.5, 61.5), (49, 63), (40, 62)), n=3)
WRAP_B = smooth(((26.5, 81), (33.5, 79), (32.5, 84.5), (25.5, 85.5)), n=2)
WRAP_F = band(61, 68.2, 81, 3.4, 1)
BOOT_B = smooth(((24.5, 86), (32.5, 86), (31.5, 92.6), (18, 92.6), (19, 90), (24.5, 89)), n=3)
BOOT_F = smooth(((61, 86), (68, 86), (69.5, 89.5), (76, 90.5), (76.5, 92.6), (61, 92.6)), n=3)
TORSO = smooth(((46, 35), (58.5, 33), (62.5, 37.5), (61, 45), (57.5, 51), (58.5, 56.5), (44, 57.5), (43.5, 51), (42, 46), (43, 40)), n=4)
SASH = band(42.5, 59.5, 53.5, 3.6, 1)
SASH_TAIL = smooth(((40, 55), (35, 59), (30.5, 66), (28, 72), (31.5, 70), (33, 74), (36, 66), (41.5, 58.5)), n=3)
HOOD = smooth(((44, 33), (49.5, 30.5), (56, 30.5), (60.5, 33), (62, 36.5), (57, 39), (51, 39.5), (45.5, 38.5), (42.5, 36)), n=4)
HOOD_TAIL = smooth(((43, 34), (37.5, 37), (34, 42), (35.5, 47), (38.5, 44), (41.5, 46), (43.5, 40)), n=3)
ARM_B_UP = limb((45, 38), (40, 46), 5.5, 4.8)
ARM_B_LO = limb((40, 46), (35, 53), 4.8, 4.2)
WRAP_AB = smooth(((35, 49), (39.5, 50.5), (38, 54), (33.5, 53)), n=2)
HAND_B = smooth(((31.5, 51), (36.5, 51), (37.5, 55), (35, 57), (31, 56)), n=2)
KNIFE_B = smooth(((32, 56), (34.5, 56), (30, 65), (27, 67.5), (28, 62.5)), n=2)
ARM_F_UP = limb((60.5, 37), (67, 43.5), 5.5, 5)
ARM_F_LO = limb((67, 43.5), (71.5, 47.5), 5, 4.6)
WRAP_AF = smooth(((66, 43.5), (71, 42.5), (73, 46.5), (68, 49)), n=2)
HAND_F = smooth(((68, 45), (74, 44), (75, 49), (72, 51), (68, 50)), n=2)
KNIFE_F = smooth(((72, 50), (75, 50), (79.5, 59), (79, 64), (75, 59.5)), n=2)
TAIL = smooth(((51, 15), (45, 14.5), (39, 17.5), (34.5, 22.5), (31, 29), (35.5, 26.5), (35, 31.5), (39.5, 25), (42.5, 26.5),
               (45, 21), (50.5, 20)), n=3)
HEAD = smooth(((53, 14), (61, 13), (66, 16), (69, 21), (70.5, 26), (68.5, 30), (64, 33), (57, 33), (54, 30), (52, 24), (52, 18)), n=3)
NECK = smooth(((55, 29), (62, 29), (62, 35), (55, 35)), n=2)

REGIONS = [
    Region("knife_b", "blade", KNIFE_B, volume=0.3),
    Region("leg_b", "pants", LEG_B, groups=("legs",), tilt=(-0.2, 0)),
    Region("wrap_b", "wrap", WRAP_B, line="shade"),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("hood_tail", "hood", HOOD_TAIL, line="ink", tilt=(-0.2, 0)),
    Region("arm_b_up", "skin", ARM_B_UP, line="ink", groups=("armb",), tilt=(-0.3, 0)),
    Region("arm_b_lo", "skin", ARM_B_LO, line="ink", groups=("armb",), tilt=(-0.3, 0)),
    Region("wrap_ab", "wrap", WRAP_AB, line="shade"),
    Region("hand_b", "skin", HAND_B, line="ink"),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.25, 0)),
    Region("hips", "pants", HIPS, groups=("legs",), line=None),
    Region("wrap_f", "wrap", WRAP_F, line="shade"),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("torso", "tunic", TORSO, line="ink", tilt=(0.15, -0.05), cast=(0, 1)),
    Region("sash", "red", SASH, line="shade"),
    Region("sash_tail", "red", SASH_TAIL, line="ink"),
    Region("tail", "hair", TAIL, line="ink", tilt=(-0.2, -0.3)),
    Region("neck", "skin", NECK, line="ink", tilt=(0.1, 0.2)),
    Region("hood", "hood", HOOD, line="ink", tilt=(0, -0.35), cast=(0, 1)),
    Region("head", "skin", HEAD, line="ink", tilt=(0.2, 0), cast=(0, 1)),
    Region("arm_f_up", "skin", ARM_F_UP, line="ink", groups=("armf",), tilt=(0.3, -0.1)),
    Region("arm_f_lo", "skin", ARM_F_LO, line="ink", groups=("armf",), tilt=(0.3, -0.1)),
    Region("wrap_af", "wrap", WRAP_AF, line="shade"),
    Region("knife_f", "blade", KNIFE_F, line="ink", volume=0.3),
    Region("hand_f", "skin", HAND_F, line="ink"),
]

HEAD_D = """
____oooooooo__________
__ooAAAAaaaaoo________
_oAAAAaAAaaahho_______
_oAAaAAaaAaaahho______
oAAaAaaAaaaahahho_____
oAaAaaAaahaahhahho____
oaAaahaahahhahhhhho___
oaahaahhahKKKkhKkho___
oahahhahjKKKKKKKkko___
ohahahokjKKKJJhhhKko__
oahahokJjKKkjoXojKKko_
ohahhojkjKKKkjjkKKKKo_
_ohahojkKKKrRRRRRRRro_
__ohhokKKrRRRRRRRRRRro
___oojkKrRRRrRRRRRRro_
____ojkrRRrRRrRRRRro__
____ojrrRrRRrRRRrro___
_____orerRrrRrrreo____
______oerrerrereo_____
_______ooeeeeooo______
"""
FIST_F = """
_ooooo_
okKKkjo
oKjKjJo
ojkjkJo
_oJJJo_
"""
FIST_B = """
_oooo_
okKkjo
ojKjJo
_oJJo_
"""
OPS = [
    ("block", (50, 12), HEAD_D), ("block", (68, 44), FIST_F), ("block", (31, 51), FIST_B),
    ("line", "X", [(75, 52), (78, 60)]), ("line", "X", [(32, 58), (29, 64)]),
    ("line", "e", [(33, 62), (30, 68)]), ("px", "e", [(57, 55), (49, 56)]),
    ("line", "c", [(62, 91), (75, 91)]), ("line", "c", [(19, 91), (31, 91)]), ("px", "B", [(71, 89), (72, 89)]),
    ("line", "u", [(52, 41), (54, 49)]), ("line", "u", [(47, 42), (48, 50)]),
]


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
    fold_paint(keys, M("leg_b") | M("leg_f") | M("hips"), ("P", "p", "n", "N"), origin=(50, 45), freq=30, phase=0.2,
               light_x=(24, 70), y_range=(56, 88), depth=0.5, bias=0.1)
    fold_paint(keys, M("torso"), ("T", "t", "u", "U"), origin=(52, 20), freq=26, light_x=(40, 65), y_range=(33, 58), depth=0.45,
               bias=0.15, top_gain=0.2)
    fold_paint(keys, M("hood") | M("hood_tail"), ("T", "t", "u", "U"), origin=(52, 22), freq=30, light_x=(34, 64),
               y_range=(29, 47), depth=0.5, bias=0.1, top_gain=0.3)
    hair_paint(keys, M("tail"), ("A", "a", "h", "h"), origin=(52, 10), freq=22, light_x=(31, 52), y_range=(14, 32), depth=0.6,
               wave=0.8, wave_f=0.6, bias=0.2)
    limb_shade(keys, M("arm_b_up") | M("arm_b_lo"), ("K", "k", "j", "J"), ((44, 38), (35, 53)))
    limb_shade(keys, M("arm_f_up") | M("arm_f_lo"), ("K", "k", "j", "J"), ((60.5, 37), (71.5, 47.5)), bulge=(62, 38, 3))
    reapply(keys, OPS)
    if TEX:
        texture(keys, [("P", "p", "n", "N"), ("T", "t", "u", "U"), ("B", "B", "b", "c")], seed=8, rate=0.06)
    return keys
