"""Bandit Golok — arah A "Si Badak": kekar, lebar, kepala plontos berikat kain, bantalan bahu berbulu, golok dipanggul.
Battle, menghadap KANAN (3/4), kanvas 96x96, kaki y=94. Skala & gaya: sprite battle Yaric (C01 v3.3): kepala ±20% tinggi,
outline tinta #1e1017, cahaya kiri-atas, tekstur rapat. DRAFT / NEEDS_REVIEW, The Fate Beyond Time R5c.

Sendi (canvas px): kepala y 9-28 (puncak plontos 9, dagu 28), bahu y 31 lebar x 29-66, siku belakang (31,47),
kepalan belakang (31,60), pinggang y 58, pinggul y 60-64, lutut (39,74)/(57,74), mata kaki (38,87)/(59,87), kaki y 94.
"""
from kit.construct import Figure, Light, Region, band, limb

PALETTE = {
    "o": "#1e1017", "q": "#2c161d",
    # kulit
    "K": "#d2a07e", "k": "#b07a5e", "j": "#8a5a45", "J": "#5e3a2f",
    # ikat kepala merah bata
    "R": "#9a4535", "r": "#73302a", "e": "#4e1f1f",
    # rompi kulit
    "L": "#7e5b3b", "l": "#5f432c", "m": "#45301f", "M": "#2f1f17",
    # bulu bahu
    "F": "#7a6450", "f": "#56443a", "g": "#352a24",
    # celana
    "P": "#545061", "p": "#3c3946", "n": "#29262f",
    # sepatu bot
    "B": "#644331", "b": "#463022", "c": "#2e1e16",
    # balut kain
    "W": "#a89a80", "w": "#776b58",
    # golok
    "X": "#bfc5cc", "x": "#8a929c", "y": "#636a75", "z": "#3c4048",
    "H": "#7a5536",
}
RAMPS = {
    "skin": ("K", "k", "j", "J"), "band": ("R", "R", "r", "e"), "vest": ("L", "l", "m", "M"),
    "fur": ("F", "f", "g", "g"), "pants": ("P", "p", "n", "n"), "boot": ("B", "b", "c", "c"),
    "wrap": ("W", "W", "w", "w"), "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "c"),
}

# --- golok di belakang leher (dipanggul di bahu kanan, bilah ke kiri-atas di belakang kepala)
BLADE = ((61, 30), (67, 30), (68, 12), (66, 5), (62, 3), (60, 6), (60, 12))
GRIP = ((62, 30), (66, 30), (66, 38), (62, 38))
# --- kaki: kuda-kuda lebar, lutut, betis meruncing
LEG_B = ((36, 62), (46, 62), (44, 74), (42, 86), (36, 86), (35, 75), (34, 68))
LEG_F = ((50, 62), (60, 62), (62, 70), (61, 75), (63, 86), (56, 86), (55, 76), (52, 70))
BOOT_B = ((35, 85), (43, 85), (44, 90), (43, 94), (31, 94), (31, 91), (35, 89))
BOOT_F = ((55, 85), (63, 85), (64, 89), (69, 91), (70, 94), (55, 94))
WRAP_B = band(35, 43, 81, 3, 1)
WRAP_F = band(55, 63, 81, 3, 1)
HIPS = ((35, 57), (61, 57), (62, 63), (34, 63))
# --- badan: rompi kulit tanpa lengan, dada bidang, perut sedikit maju (kanan)
TORSO = ((36, 31), (60, 31), (63, 35), (63, 46), (61, 52), (60, 58), (36, 58), (35, 50), (34, 40))
CHEST_SKIN = ((44, 31), (53, 31), (50, 41), (47, 41))           # belahan rompi (dada telanjang)
BELT = band(34, 62, 56, 3, 1)
BUCKLE = ((47, 56), (50, 56), (50, 59), (47, 59))
# --- lengan belakang (kiri layar) menggantung, kekar
ARM_B_UP = ((30, 34), (37, 34), (37, 40), (35, 47), (29, 47), (27, 41))
ARM_B_LO = ((29, 47), (35, 47), (34, 53), (33, 57), (29, 57), (28, 52))
FIST_B = ((28, 57), (34, 57), (35, 61), (33, 64), (28, 64), (27, 61))
WRAP_AB = band(28, 34, 54, 3, 1)
# --- lengan depan terangkat memegang gagang golok di bahu
ARM_F_UP = limb((61, 34), (67, 44), 8, 6)
ARM_F_LO = limb((67, 44), (65, 35), 6, 5)
FIST_F = ((62, 31), (68, 31), (69, 36), (66, 38), (62, 37))
# --- bahu berbulu (kiri/belakang, menumpang di bahu)
FUR = ((27, 29), (31, 26), (35, 27), (39, 25), (44, 28), (43, 34), (38, 37), (31, 38), (26, 35))
# --- kepala plontos + telinga + leher tebal
NECK = ((43, 25), (53, 25), (54, 31), (42, 31))
HEAD = ((44, 9), (51, 9), (55, 11), (57, 14), (58, 18), (59, 20), (58, 22), (57, 25), (55, 28), (49, 29), (45, 27), (43, 24), (42, 19), (42, 13))
EAR = ((42, 17), (44, 17), (44, 22), (42, 22))
BANDANA = ((42, 12), (57, 13), (57, 16), (42, 16))
KNOT = ((36, 13), (42, 12), (42, 16), (39, 18), (35, 19), (37, 16))

REGIONS = [
    Region("blade", "blade", BLADE, volume=0.3, tilt=(0, -0.3)),
    Region("leg_b", "pants", LEG_B, groups=("legs",), tilt=(-0.1, 0)),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.2, 0)),
    Region("hips", "pants", HIPS, groups=("legs",), line=None),
    Region("wrap_b", "wrap", WRAP_B, line="shade"),
    Region("wrap_f", "wrap", WRAP_F, line="shade"),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("arm_b_up", "skin", ARM_B_UP, groups=("armb",), tilt=(-0.3, 0)),
    Region("arm_b_lo", "skin", ARM_B_LO, groups=("armb",), tilt=(-0.3, 0.1)),
    Region("wrap_ab", "wrap", WRAP_AB, line="shade"),
    Region("fist_b", "skin", FIST_B, line="ink", cast=(0, 1)),
    Region("torso", "vest", TORSO, line="ink", tilt=(0.1, 0), cast=(0, 1)),
    Region("chest", "skin", CHEST_SKIN, line="shade", tilt=(0, -0.2)),
    Region("belt", "boot", BELT, line="shade"),
    Region("buckle", "blade", BUCKLE, line="ink"),
    Region("neck", "skin", NECK, line="shade", tilt=(0.1, 0.2)),
    Region("arm_f_up", "skin", ARM_F_UP, groups=("armf",), line="ink", tilt=(0.3, 0)),
    Region("arm_f_lo", "skin", ARM_F_LO, groups=("armf",), line="ink", tilt=(0.25, -0.2)),
    Region("grip", "grip", GRIP, line="ink"),
    Region("fist_f", "skin", FIST_F, line="ink", tilt=(0.2, -0.3)),
    Region("fur", "fur", FUR, line="ink", tilt=(-0.2, -0.4), cast=(1, 1)),
    Region("ear", "skin", EAR, line="ink", tilt=(-0.2, 0)),
    Region("head", "skin", HEAD, line="ink", line_vs=(("neck", "shade"),), tilt=(0.15, -0.15), cast=(0, 2)),
    Region("knot", "band", KNOT, line="ink"),
    Region("bandana", "band", BANDANA, line="shade", tilt=(0, -0.2)),
]

# --- jendela detail (digambar tangan, 1:1)
# wajah 3/4 kanan: rongga mata gelap, mata 2 px dengan sorot, alis tebal, hidung menonjol dengan bawah gelap,
# mulut cemberut, janggut tipis kasar di rahang (bayangan kulit), bekas luka di pelipis.
FACE = """
jjjjkkkjjjjjjjjk_
jkkkkkkkJJJJJJkK_
jJkkkkkjjjjjjjkK_
jjJkkkkjjooKjjKKo
jJJkkkkkkjjjkkKKo
jjJkkkkkkkkkkjKKo
_jjkkkkkkkkkkjJJo
_jjkkkkkkkkkkkko_
_jjjkkkkkJJJJkko_
__jjjkjkjjjjjjo__
___jJjjJjjJjjo___
____jJJJJJJo_____
"""
# kepalan tangan depan di gagang (jari & buku jari)
FIST_F_D = """
_kkk__
kjjjk_
_jJjJ_
_____J
"""
BICEP_D = """
_KK___
KkkKj_
_kkjJ_
__jjJ_
___jJ_
"""
FIST_B_D = """
_kkk__
kjjJk_
_jJjJ_
__JJ__
"""
# bulu bahu: helai kasar
FUR_D = """
_o_FF_o_F_o__
oFFfFFoFfFFo_
_fFgfFfgFffF_
_gfgg_fgfgfg_
__g___g__g___
"""
# lipatan rompi & jahitan
VEST_D = """
__l________l__
_m__________m_
___m______m___
_____M__M_____
"""

OPS = [
    ("block", (43, 17), FACE),
    ("block", (62, 31), FIST_F_D),
    ("block", (28, 58), FIST_B_D),
    ("block", (29, 35), BICEP_D),
    ("block", (28, 26), FUR_D),
    ("block", (40, 42), VEST_D),
    ("line", "X", [(61, 28), (61, 7)]),                  # punggung golok (sorot)
    ("line", "x", [(62, 28), (62, 6)]),
    ("line", "y", [(67, 28), (67, 13)]),                 # mata bilah gelap
    ("px", "X", [(63, 4), (64, 4)]),
    ("px", "z", [(66, 18), (66, 19), (65, 24)]),         # gompal & karat
    ("line", "z", [(61, 30), (67, 30)]),                 # pangkal bilah
    ("line", "m", [(38, 66), (40, 72)]),                 # kerut celana
    ("line", "n", [(54, 66), (56, 72)]),
    ("line", "p", [(41, 77), (39, 80)]),
    ("px", "W", [(49, 57)]),
    ("line", "c", [(56, 92), (69, 92)]),                 # sol
    ("line", "c", [(31, 92), (43, 92)]),
    ("px", "B", [(65, 90), (66, 90)]),                   # sorot ujung sepatu
]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.6, bevel=2.5, hi=0.82, shade=0.5), OPS)
