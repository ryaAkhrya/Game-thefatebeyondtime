"""Kepala Bandit (M09, mini-boss) — paling tinggi dan lebar, mantel panjang bertambal dengan kerah bulu, berewok + bekas luka
di mata, selempang merah geng, tangan belakang berkacak pinggang (siku keluar), golok besar menjuntai di sisi depan.
Battle, menghadap KANAN, 96x96, kaki y=94. Sebahasa dengan Bandit Golok A. DRAFT / NEEDS_REVIEW, The Fate Beyond Time R5c.

Sendi: kepala y 6-27, kerah bulu y 24-34, bahu y 30 (x 31-66), siku belakang (25,46), tangan di pinggang (36,56),
siku depan (68,48), tangan depan (67,58), ujung mantel y 82, kaki y 94.
"""
from kit.construct import Figure, Light, Region, band

PALETTE = {
    "o": "#1e1017", "q": "#2c161d",
    "K": "#cc9a78", "k": "#a46f53", "j": "#7a4a39", "J": "#4f2c23",
    "D": "#4a2e25", "d": "#33201a", "g": "#211511",                 # berewok & rambut cokelat tua
    "C": "#6a3b30", "c": "#4f2a23", "v": "#361c18", "V": "#24120f",  # mantel merah tua kusam
    "Q": "#6b6655", "Y": "#4a4639",                                  # kain tambalan
    "F": "#7a6450", "f": "#56443a", "G": "#352a24",                  # kerah bulu
    "R": "#9a4535", "r": "#73302a", "e": "#4e1f1f",                  # selempang geng
    "T": "#7a6c58", "t": "#574c3d",                                  # tunik dalam
    "P": "#4a4652", "p": "#34313b", "n": "#24222a",
    "B": "#5e3f2e", "b": "#412b20", "a": "#2a1b14",
    "X": "#c3c9cf", "x": "#8a929c", "y": "#5b626c", "z": "#373b43", "H": "#6e4a30", "L": "#b8873c",
}
RAMPS = {
    "skin": ("K", "k", "j", "J"), "beard": ("D", "D", "d", "g"), "coat": ("C", "c", "v", "V"), "patch": ("Q", "Q", "Y", "Y"),
    "fur": ("F", "f", "G", "G"), "red": ("R", "R", "r", "e"), "tunic": ("T", "T", "t", "t"), "pants": ("P", "p", "n", "n"),
    "boot": ("B", "b", "a", "a"), "blade": ("X", "x", "y", "z"), "grip": ("H", "H", "b", "a"),
}

LEG_B = ((39, 78), (46, 78), (46, 88), (39, 88))
LEG_F = ((50, 78), (58, 78), (60, 88), (52, 88))
BOOT_B = ((38, 87), (46, 87), (47, 94), (33, 94), (34, 90))
BOOT_F = ((51, 87), (60, 87), (61, 90), (67, 91), (67, 94), (51, 94))
# mantel panjang mengembang, ujung bergerigi, belahan depan
COAT = ((34, 30), (64, 30), (66, 40), (67, 55), (71, 68), (74, 82), (68, 80), (62, 84), (56, 80), (50, 84), (44, 80), (38, 84),
        (32, 80), (25, 82), (28, 70), (32, 58), (31, 40))
COAT_OPEN = ((47, 36), (55, 36), (54, 58), (57, 78), (51, 80), (48, 60))
PATCH_1 = ((33, 62), (39, 61), (40, 68), (34, 69))
PATCH_2 = ((60, 66), (66, 65), (67, 71), (61, 72))
SASH = ((31, 55), (67, 53), (67, 58), (31, 60))
SASH_TAIL = ((61, 57), (66, 57), (68, 70), (64, 72), (62, 64))
# lengan belakang: siku keluar, tangan di pinggang
ARM_B_UP = ((32, 31), (38, 33), (30, 42), (24, 48), (18, 46), (24, 37))
ARM_B_LO = ((18, 44), (24, 46), (30, 51), (38, 53), (37, 58), (29, 57), (19, 50))
HAND_B = ((34, 52), (40, 52), (41, 57), (35, 59))
# lengan depan menjuntai, golok besar ujung ke bawah-depan
ARM_F = ((61, 31), (67, 33), (70, 45), (69, 57), (64, 57), (64, 45))
HAND_F = ((63, 54), (70, 54), (71, 59), (68, 61), (63, 60))
GRIP = ((65, 58), (69, 58), (70, 64), (66, 64))
BLADE = ((64, 63), (71, 62), (82, 84), (82, 89), (77, 90), (66, 70))
# kepala besar, berewok, rambut panjang diikat ke belakang, kerah bulu
HAIR_BACK = ((41, 10), (45, 8), (44, 22), (42, 33), (37, 32), (38, 20))
HEAD = ((45, 6), (54, 5), (59, 8), (61, 13), (62, 18), (61, 22), (58, 26), (51, 27), (46, 24), (44, 18), (44, 11))
HAIR_TOP = ((43, 9), (46, 5), (53, 3), (59, 5), (62, 10), (60, 11), (55, 8), (49, 8), (45, 12), (44, 16))
BEARD = ((46, 18), (51, 21), (57, 20), (62, 19), (61, 25), (58, 30), (52, 32), (47, 28))
FUR = ((33, 28), (38, 24), (44, 26), (48, 30), (56, 30), (61, 26), (66, 28), (67, 33), (61, 36), (52, 36), (44, 36), (35, 35))

REGIONS = [
    Region("blade", "blade", BLADE, volume=0.3, tilt=(0.2, -0.3)),
    Region("leg_b", "pants", LEG_B, groups=("legs",)),
    Region("leg_f", "pants", LEG_F, groups=("legs",), tilt=(0.2, 0)),
    Region("boot_b", "boot", BOOT_B, line="ink", tilt=(-0.1, -0.2)),
    Region("boot_f", "boot", BOOT_F, line="ink", tilt=(0.2, -0.2)),
    Region("hair_back", "beard", HAIR_BACK, line="ink", tilt=(-0.2, -0.2)),
    Region("coat", "coat", COAT, line="ink", tilt=(0.05, 0), cast=(0, 1)),
    Region("open", "tunic", COAT_OPEN, line="shade", tilt=(0.2, 0)),
    Region("patch1", "patch", PATCH_1, line="shade"),
    Region("patch2", "patch", PATCH_2, line="shade"),
    Region("sash", "red", SASH, line="shade"),
    Region("sash_tail", "red", SASH_TAIL, line="shade"),
    Region("arm_b_up", "coat", ARM_B_UP, groups=("armb",), line="ink", tilt=(-0.3, -0.1)),
    Region("arm_b_lo", "coat", ARM_B_LO, groups=("armb",), line="ink", tilt=(-0.1, -0.1)),
    Region("hand_b", "skin", HAND_B, line="ink"),
    Region("arm_f", "coat", ARM_F, line="ink", tilt=(0.3, 0)),
    Region("grip", "grip", GRIP, line="ink"),
    Region("hand_f", "skin", HAND_F, line="ink", tilt=(0.2, -0.2)),
    Region("fur", "fur", FUR, line="ink", tilt=(0, -0.4), cast=(0, 1)),
    Region("head", "skin", HEAD, line="ink", tilt=(0.15, -0.1), cast=(0, 1)),
    Region("beard", "beard", BEARD, line="shade", tilt=(0.1, 0.2)),
    Region("hair_top", "beard", HAIR_TOP, line="ink", tilt=(0, -0.4)),
]

# alis tebal, bekas luka miring melintang mata kanan (mata terlihat sipit), hidung besar, kumis menyatu berewok
FACE_D = """
_DDdd____dd__
DdJJJJjjJJJj_
_jjjjjjjJjjk_
_jjoKjjj_JoKo
__jjjjjjJjkKo
__jjjjjjjjKKo
___jjjjjJJJk_
"""
SCAR = [(55, 9), (56, 10), (57, 11), (58, 12), (59, 14), (60, 15)]
BEARD_D = """
_d___ddddd__
dDd_dDDDdDd_
_dDdDdDDDdd_
__dDddDdDd__
___ddddd____
"""
FUR_D = """
_o_FF_o_F__FF_o__F_o_
oFFfFFoFfFoFfFFoFfFFo
_fFgfFfGFffGfFfgFffF_
"""
COAT_D = """
__v___________v___
__v____________v__
___V____________v_
___V_____________V
"""

OPS = [
    ("block", (45, 9), FACE_D),
    ("px", "j", SCAR),
    ("block", (48, 20), BEARD_D),
    ("block", (34, 25), FUR_D),
    ("block", (34, 62), COAT_D),
    ("line", "X", [(67, 64), (80, 84)]),
    ("line", "y", [(70, 63), (81, 82)]),
    ("px", "z", [(74, 72), (76, 75), (79, 81)]),
    ("px", "L", [(66, 58), (69, 58)]),
    ("line", "a", [(51, 92), (67, 92)]),
    ("line", "a", [(33, 92), (46, 92)]),
]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.6, bevel=2.5, hi=0.82, shade=0.5), OPS)
