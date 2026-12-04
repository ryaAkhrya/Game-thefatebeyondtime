"""Kumbang Lumut (M10) — kumbang sebesar anjing, cangkang kubah berlumut dengan retakan bercahaya senja, rahang capit, 6 kaki
beruas. Battle, menghadap KANAN, 96x96, kaki y=94. Sebahasa dengan monster Hollowling/Briaroot. DRAFT / NEEDS_REVIEW, R5c."""
from kit.construct import Figure, Light, Region, limb

PALETTE = {
    "o": "#1e1017", "q": "#2c161d",
    "S": "#4a4a3a", "s": "#34342a", "v": "#23231d", "V": "#171713",   # cangkang hijau-hitam
    "M": "#7d9a4e", "m": "#5a7a3a", "l": "#3e5a2a",                   # lumut
    "E": "#ffd27a", "O": "#e0782e", "Z": "#8c3a2e",                   # retakan bara senja
    "U": "#3a2e2a", "u": "#2a201d", "w": "#1c1513",                   # kaki & bawah badan
    "N": "#8a7a62", "n": "#5e5243",                                   # rahang tulang
}
RAMPS = {
    "shell": ("S", "S", "s", "v"), "moss": ("M", "m", "l", "l"), "leg": ("U", "U", "u", "w"),
    "belly": ("U", "u", "w", "w"), "jaw": ("N", "N", "n", "n"), "head": ("s", "s", "v", "V"),
}

def leg(a, b, c, w=3):
    return limb(a, b, w, w - 1) + limb(b, c, w - 1, 2)[::-1]


LEGS_FAR = [leg((34, 76), (26, 82), (24, 94)), leg((48, 78), (44, 85), (44, 94)), leg((60, 77), (68, 84), (70, 94))]
LEGS_NEAR = [leg((38, 78), (29, 86), (30, 94), 4), leg((52, 80), (50, 87), (52, 94), 4), leg((64, 78), (74, 86), (77, 94), 4)]
BELLY = ((26, 72), (70, 72), (72, 79), (60, 83), (36, 83), (26, 79))
SHELL = ((21, 72), (22, 61), (27, 51), (36, 44), (48, 41), (59, 43), (67, 50), (72, 60), (73, 72), (62, 77), (36, 77), (24, 77))
HEAD = ((67, 58), (76, 56), (83, 60), (86, 67), (84, 74), (76, 77), (69, 74))
JAW_U = ((82, 62), (89, 60), (94, 64), (90, 66), (85, 67))
JAW_L = ((82, 71), (89, 74), (93, 71), (90, 70), (85, 70))
HORN = ((73, 58), (77, 48), (81, 42), (83, 45), (79, 57))

REGIONS = [
    *[Region(f"legf{i}", "leg", L, line="ink", tilt=(0, 0.2)) for i, L in enumerate(LEGS_FAR)],
    Region("belly", "belly", BELLY, line="ink", tilt=(0, 0.4)),
    *[Region(f"legn{i}", "leg", L, line="ink", tilt=(0.1, 0)) for i, L in enumerate(LEGS_NEAR)],
    Region("shell", "shell", SHELL, line="ink", tilt=(0, -0.3), cast=(0, 2)),
    Region("head", "head", HEAD, line="ink", tilt=(0.3, 0)),
    Region("horn", "shell", HORN, line="ink", tilt=(0.2, -0.4)),
    Region("jaw_u", "jaw", JAW_U, line="ink"),
    Region("jaw_l", "jaw", JAW_L, line="ink"),
]

# lumut berumpun di punggung cangkang (sisi terang kiri-atas lebih hijau)
MOSS_D = """
____________lMMm_lMm___________
________lMMmMMMMmMMMMml_lm_____
_____lMMMMmMMmMMMmMMmMMmMMml___
___lMMmMMlmMMMmmMmMlMMmlMMmMl__
__lMmMMMMmMMMmMMMmMMmMMMmmMMl__
_lmMmMmlmmMlmlmmlmMmMlmMMlmMl__
_lmMml_lmmMl_lmmlmMmMlmMMl_ml__
__lml___lml_l_ml__lmm__lml__l__
___l_____l_______l______l______
"""
# retakan bercahaya di cangkang
CRACK = [(32, 56), (33, 58), (34, 60), (34, 62), (35, 64), (36, 66), (36, 68), (50, 50), (51, 52), (50, 54), (52, 56), (53, 58),
         (54, 60), (55, 62), (62, 54), (63, 56), (65, 58), (66, 60), (67, 62)]
CRACK_HOT = [(34, 60), (51, 52), (53, 58), (63, 56)]
EYE = [(78, 62), (79, 62)]

OPS = [
    ("block", (22, 40), MOSS_D),
    ("px", "Z", CRACK),
    ("px", "O", [p for i, p in enumerate(CRACK) if i % 2 == 0]),
    ("px", "E", CRACK_HOT + EYE),
    ("px", "o", [(80, 62)]),
    ("line", "v", [(47, 46), (46, 76)]),          # sambungan dua sayap cangkang
    ("line", "S", [(30, 54), (38, 47)]),          # sorot kubah kiri-atas
]


def figure() -> Figure:
    return Figure((96, 96), PALETTE, RAMPS, REGIONS,
                  Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35, local_weight=0.6, bevel=2.5, hi=0.82, shade=0.5), OPS)
