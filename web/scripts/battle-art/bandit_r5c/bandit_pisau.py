"""Bandit Pisau (M08) — ramping lincah, kuda-kuda menerjang rendah, rambut hitam berekor kuda, masker kain merah (tanda geng),
tunik tanpa lengan, pisau genggam terbalik di tangan depan, pisau kedua di tangan belakang. Battle, menghadap KANAN, 96x96,
kaki y=94. Sebahasa dengan Bandit Golok A. DRAFT / NEEDS_REVIEW, The Fate Beyond Time R5c.

Sendi: kepala y 14-33 (maju ke kanan), bahu y 35 (x 44-63), pinggul y 60, lutut depan (64,74) / belakang (35,76),
kaki depan x 62-74, kaki belakang x 20-32 (y 88-94).
"""
from kit.construct import Figure, Light, Region, band

PALETTE = {
    "o": "#1e1017", "q": "#2c161d",
    "K": "#d0a07f", "k": "#ab7659", "j": "#7f4f3d", "J": "#552f26",
    "R": "#9a4535", "r": "#73302a", "e": "#4e1f1f",                 # kain merah geng
    "A": "#3d3433", "a": "#2a2322", "h": "#1a1514",                 # rambut hitam keunguan
    "T": "#6b5f50", "t": "#4e4539", "u": "#342e26",                 # tunik abu gelap
    "P": "#545061", "p": "#3c3946", "n": "#29262f",
    "B": "#644331", "b": "#463022", "c": "#2e1e16",
    "W": "#a89a80", "w": "#776b58",
    "X": "#c9cfd6", "x": "#8d959f", "y": "#5d646e", "z": "#383c44", "H": "#6e4a30",
}
RAMPS = {
    "skin": ("K", "k", "j", "J"), "red": ("R", "R", "r", "e"), "hair": ("A", "A", "a", "h"), "tunic": ("T", "T", "t", "u"),
    "pants": ("P", "p", "n", "n"), "boot": ("B", "b", "c", "c"), "wrap": ("W", "W", "w", "w"),
    "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "c"),
}

# kaki: depan menekuk maju, belakang terentang ke kiri
LEG_F = ((50, 60), (58, 60), (66, 70), (68, 76), (67, 88), (62, 88), (62, 78), (56, 70))
LEG_B = ((42, 60), (50, 60), (44, 68), (38, 78), (31, 88), (25, 88), (30, 76), (36, 66))
HIPS = ((41, 56), (58, 56), (59, 62), (40, 63))
WRAP_F = ((61, 80), (68, 80), (68, 84), (61, 84))
WRAP_B = ((26, 81), (33, 79), (32, 84), (25, 85))
BOOT_F = ((61, 87), (68, 87), (69, 90), (76, 91), (76, 94), (61, 94))
BOOT_B = ((24, 87), (32, 87), (31, 94), (18, 94), (19, 91), (24, 90))
# badan condong ke depan (kanan)
TORSO = ((45, 35), (60, 33), (65, 38), (64, 48), (60, 58), (42, 59), (40, 50), (41, 41))
SASH = ((40, 54), (60, 53), (60, 57), (40, 58))
SASH_TAIL = ((40, 55), (35, 60), (32, 68), (36, 67), (41, 58))
# lengan belakang: menjulur ke bawah-belakang memegang pisau kedua
ARM_B = ((43, 37), (48, 38), (44, 47), (38, 54), (34, 53), (38, 45))
HAND_B = ((32, 51), (37, 51), (38, 55), (35, 57), (31, 56))
KNIFE_B = ((32, 56), (34, 56), (29, 65), (27, 66), (28, 62))
# lengan depan: menekuk ke depan, pisau genggam terbalik (bilah ke bawah)
ARM_F = ((59, 36), (64, 37), (70, 44), (72, 48), (68, 50), (63, 44))
WRAP_AF = ((66, 44), (71, 43), (73, 47), (68, 49))
HAND_F = ((68, 45), (74, 44), (75, 49), (72, 51), (68, 50))
KNIFE_F = ((72, 50), (75, 50), (79, 60), (78, 63), (75, 59))
# kepala maju; rambut ekor kuda jatuh ke belakang
TAIL = ((51, 15), (46, 15), (40, 18), (36, 23), (34, 30), (37, 28), (39, 24), (42, 26), (44, 21), (50, 20))
HEAD = ((53, 14), (61, 13), (66, 16), (69, 21), (70, 26), (68, 30), (64, 33), (57, 33), (54, 30), (52, 24), (52, 18))
HAIR = ((52, 13), (62, 12), (68, 16), (69, 20), (63, 19), (58, 18), (55, 22), (53, 25), (51, 19))
MASK = ((56, 26), (70, 26), (71, 29), (68, 32), (63, 34), (57, 33), (55, 30))
NECK_TAIL = ((54, 30), (49, 32), (44, 36), (47, 37), (53, 34))

REGIONS = [
    Region("knife_b", "blade", KNIFE_B, volume=0.3),
    Region("leg_b", "pants", LEG_B, groups=("legs",), tilt=(-0.2, 0)),
    Region("wrap_b", "wrap", WRAP_B, line="shade"),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("arm_b", "skin", ARM_B, line="ink", tilt=(-0.3, 0)),
    Region("hand_b", "skin", HAND_B, line="ink"),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.25, 0)),
    Region("hips", "pants", HIPS, groups=("legs",), line=None),
    Region("wrap_f", "wrap", WRAP_F, line="shade"),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("torso", "tunic", TORSO, line="ink", tilt=(0.15, -0.05), cast=(0, 1)),
    Region("sash", "red", SASH, line="shade"),
    Region("sash_tail", "red", SASH_TAIL, line="ink"),
    Region("tail", "hair", TAIL, line="ink", tilt=(-0.2, -0.3)),
    Region("neck_tail", "red", NECK_TAIL, line="ink"),
    Region("head", "skin", HEAD, line="ink", tilt=(0.2, 0), cast=(0, 1)),
    Region("hair", "hair", HAIR, line="shade", tilt=(0, -0.4)),
    Region("mask", "red", MASK, line="shade", tilt=(0.15, 0.1)),
    Region("arm_f", "skin", ARM_F, line="ink", tilt=(0.3, -0.1)),
    Region("wrap_af", "wrap", WRAP_AF, line="shade"),
    Region("knife_f", "blade", KNIFE_F, line="ink", volume=0.3),
    Region("hand_f", "skin", HAND_F, line="ink", tilt=(0.2, -0.2)),
]

# mata menyipit di atas masker, alis menukik, poni
FACE_D = """
_hahh_haaah__
haJjJJJJJJJk_
_jjjkkjJjkkKo
_jjoKkjjjoKKo
__jjkkkjjkKKo
___jkkkkjkKKo
"""
MASK_D = """
_rRRRRRRRRRR_
__rRRrRRRRRRo
__rrRRrrRRRo_
___errrrrro__
"""
HAND_F_D = """
_kkk__
kjjjk_
_jJjJ_
"""
TORSO_D = """
_Hb________Hb
__Hb______Hb_
___Hb____Hb__
____HbbbbHb__
_____HbbHb___
"""

OPS = [
    ("block", (55, 19), FACE_D),
    ("block", (56, 26), MASK_D),
    ("block", (68, 45), HAND_F_D),
    ("block", (46, 40), TORSO_D),
    ("line", "X", [(73, 51), (77, 59)]),
    ("line", "X", [(33, 57), (29, 63)]),
    ("line", "c", [(61, 92), (76, 92)]),
    ("line", "c", [(18, 92), (31, 92)]),
    ("line", "n", [(58, 66), (62, 72)]),
    ("line", "p", [(44, 64), (39, 72)]),
    ("px", "B", [(73, 90)]),
]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.6, bevel=2.5, hi=0.82, shade=0.5), OPS)
