"""Rubah Bayang (M11) — rubah kurus berbulu abu-ungu gelap, dada pucat, telinga tinggi, mata pucat berkilat, ekor berasap yang
terurai di ujung dengan potongan "glitch" retak waktu. Battle, menghadap KANAN, 96x96, kaki y=94. DRAFT / NEEDS_REVIEW, R5c."""
from kit.construct import Figure, Light, Region

PALETTE = {
    "o": "#1e1017", "q": "#2c161d",
    "F": "#5f5869", "f": "#433d4c", "g": "#2e2935", "G": "#1f1b25",   # bulu bayang
    "W": "#b9b1c2", "w": "#857d91",                                   # dada & ujung moncong pucat
    "S": "#7a6d9c", "s": "#544a75", "t": "#372f50",                   # asap ekor ungu
    "E": "#e8f0ff", "e": "#9fb4e0",                                   # mata
    "N": "#141018",
}
RAMPS = {"fur": ("F", "f", "g", "G"), "pale": ("W", "W", "w", "w"), "smoke": ("S", "s", "t", "t"), "nose": ("N", "N", "N", "N")}

LEG_BF = ((43, 66), (48, 67), (47, 73), (44, 78), (44, 88), (45, 93), (42, 94), (41, 88), (41, 79), (42, 72))
LEG_FF = ((64, 67), (67, 67), (67, 76), (66, 85), (68, 92), (67, 94), (64, 94), (64, 85), (64, 76))
TAIL = ((38, 60), (32, 64), (24, 63), (17, 58), (12, 50), (11, 42), (13, 35), (17, 29), (22, 26), (26, 28), (25, 33),
        (24, 39), (25, 45), (28, 51), (33, 55), (39, 57))
TAIL_TIP = ((17, 29), (14, 24), (16, 19), (20, 17), (24, 19), (26, 23), (26, 28), (22, 26))
BODY = ((35, 61), (40, 58), (47, 57), (55, 57), (62, 58), (67, 61), (68, 65), (65, 69), (58, 70), (50, 69), (43, 70),
        (38, 69), (35, 66))
LEG_BN = ((34, 61), (40, 60), (45, 63), (46, 69), (42, 75), (39, 79), (41, 86), (43, 92), (42, 94), (38, 94), (37, 88),
          (35, 81), (33, 74), (32, 67))
LEG_FN = ((58, 66), (62, 66), (61, 74), (60, 83), (61, 91), (60, 94), (57, 94), (57, 88), (57, 80), (58, 73))
CHEST = ((60, 57), (66, 54), (70, 59), (69, 64), (65, 68), (61, 67), (60, 62))
NECK = ((60, 56), (65, 50), (70, 49), (72, 54), (69, 60), (62, 61))
HEAD = ((65, 45), (70, 42), (76, 42), (81, 45), (86, 48), (90, 50), (87, 53), (80, 55), (72, 55), (67, 53), (65, 49))
SNOUT = ((80, 48), (90, 50), (87, 53), (80, 53))
EAR_F = ((72, 43), (75, 32), (79, 43))
EAR_B = ((66, 45), (68, 34), (72, 43))

REGIONS = [
    Region("leg_bf", "fur", LEG_BF, line="ink", tilt=(0, 0.2)),
    Region("leg_ff", "fur", LEG_FF, line="ink", tilt=(0, 0.2)),
    Region("tail", "fur", TAIL, line="ink", tilt=(-0.2, -0.3), groups=("tail",)),
    Region("tail_tip", "smoke", TAIL_TIP, line="ink", tilt=(-0.2, -0.4), groups=("tail",)),
    Region("body", "fur", BODY, line="ink", tilt=(0, -0.25), volume=1.0, cast=(0, 1)),
    Region("leg_bn", "fur", LEG_BN, line="ink", tilt=(-0.2, 0)),
    Region("leg_fn", "fur", LEG_FN, line="ink", tilt=(0.2, 0)),
    Region("chest", "pale", CHEST, line="shade", tilt=(0.3, 0)),
    Region("ear_b", "fur", EAR_B, line="ink"),
    Region("neck", "fur", NECK, line="ink", tilt=(0.2, -0.2)),
    Region("head", "fur", HEAD, line="ink", tilt=(0.2, -0.2), cast=(0, 1)),
    Region("snout", "pale", SNOUT, line="shade", tilt=(0.3, 0)),
    Region("ear_f", "fur", EAR_F, line="ink", tilt=(0.1, -0.3)),
]

# mata sipit berkilat, hidung hitam, bagian dalam telinga
FACE_OPS = [
    ("px", "E", [(78, 47), (79, 47)]), ("px", "e", [(77, 47), (80, 48)]),
    ("px", "N", [(89, 50), (90, 50)]),
    ("line", "g", [(81, 53), (86, 52)]),
    ("line", "w", [(75, 35), (76, 41)]), ("line", "g", [(69, 37), (70, 42)]),
    ("px", "W", [(83, 52), (84, 52), (70, 54), (72, 55)]),
]
# bulu ekor lebat + ujung berasap terurai + potongan glitch (baris bergeser) dan partikel lepas
SMOKE_OPS = [
    ("line", "F", [(18, 34), (16, 44), (20, 54)]), ("line", "g", [(22, 36), (21, 46), (27, 55)]), ("line", "F", [(14, 40), (15, 50)]),
    ("line", "g", [(18, 58), (26, 61)]), ("px", "F", [(13, 46), (16, 31), (20, 28)]),
    ("px", "W", [(15, 23), (17, 19), (21, 18), (25, 21)]),                         # ujung ekor pucat sebelum terurai
    ("px", "g", [(45, 92), (42, 93), (61, 93), (66, 93)]),                          # telapak
    ("px", "t", [(13, 26), (12, 21), (15, 17), (20, 16), (25, 18), (28, 22), (11, 29)]),
    ("px", "s", [(14, 20), (18, 15), (23, 15), (28, 19), (10, 25)]),
    ("px", "S", [(16, 13), (22, 12), (9, 21), (29, 16), (19, 26), (22, 24)]),
    ("line", "s", [(10, 36), (13, 36)]), ("line", "t", [(14, 37), (16, 37)]),     # glitch: potongan bergeser 2 px
    ("line", "s", [(9, 46), (12, 46)]), ("line", "t", [(13, 47), (15, 47)]),
    ("line", "f", [(46, 60), (54, 59)]), ("line", "g", [(42, 70), (52, 71)]),     # lekuk bulu
    ("line", "F", [(37, 62), (42, 60)]),
]

OPS = [*FACE_OPS, *SMOKE_OPS]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.6, bevel=2.5, hi=0.82, shade=0.5), OPS)
