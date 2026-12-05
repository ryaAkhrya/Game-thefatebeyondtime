"""R10b — perabot interior (atlas `interior_props`) digambar dengan skill pixel-art (jalur Construct).
Gaya mengikuti atlas kota (aveloria/liora): outline #1d1625, ramp kayu yang sama, shading datar 2–3 tone/material, cahaya kiri-atas,
kamera top-down 3/4 (permukaan atas tampak, sisi depan di bawahnya). Pivot semua frame: tengah-bawah (0.5, 1). DRAFT / NEEDS_REVIEW.
"""
from kit.construct import Figure, Light, Region, arc_pts

INK = "#1d1625"
MAT = {
    "wood": ("#a98355", "#85603f", "#624636", "#43302a"),
    "woodl": ("#a67c52", "#85603f", "#654530", "#47301f"),   # kayu Liora
    "stone": ("#a29ca2", "#827c84", "#625c66", "#454049"),
    "linen": ("#f0e8d4", "#d8cfb8", "#b3a88e", "#8a7f68"),
    "blue": ("#7d9aa8", "#5d7c8c", "#46616f", "#33495a"),
    "green": ("#8a9a5e", "#6b7c45", "#526034", "#3c4826"),
    "red": ("#c07a52", "#9a4e3c", "#76352d", "#561f22"),
    "ochre": ("#d6b46a", "#b48f48", "#8a6a33", "#634a24"),
    "plum": ("#94698c", "#73506e", "#573a55", "#3d2840"),
    "brick": ("#c07a58", "#9a5a42", "#744030", "#522a22"),
    "soot": ("#4a3c40", "#33282c", "#241a1e", "#170f13"),
    "ember": ("#ffe39a", "#f8b04a", "#e0702e", "#a8401e"),
    "clay": ("#c58a5c", "#a46a44", "#7c4c32", "#583424"),
    "leaf": ("#8fae62", "#6a8c48", "#4c6a36", "#344c28"),
    "bread": ("#e0a860", "#c08040", "#946030", "#6a4222"),
    "glass": ("#c8dce0", "#8eb0b8", "#6a8c96", "#4a6a74"),
    "iron": ("#8e949c", "#6a7078", "#4c5058", "#33363e"),
}
LIGHT = Light(direction=(-0.55, -0.75, 0.85), global_weight=0.15, local_weight=0.25, bevel=1.5, hi=0.86, shade=0.58)


def _pal():
    p, ramps, k = {"o": INK}, {}, 0
    letters = "ABCDEFGHIJKLMNPQRSTUVWXYZabcdefghijklmnpqrstuvwxyz0123456789!#$%&*+-=?@^~<>/|;:,"
    for m, tones in MAT.items():
        keys = letters[k:k + 4]; k += 4
        for key, col in zip(keys, tones):
            p[key] = col
        ramps[m] = tuple(keys)
        ramps[m + "_top"] = (keys[0], keys[0], keys[0], keys[3])   # permukaan atas: terang rata
        ramps[m + "_front"] = (keys[1], keys[1], keys[2], keys[3])  # muka depan: base, bayangan tepi
        ramps[m + "_side"] = (keys[2], keys[2], keys[2], keys[3])   # sisi kanan / dalam: shade rata
        ramps[m + "_deep"] = (keys[3], keys[3], keys[3], keys[3])
    return p, ramps


PAL, RAMPS = _pal()
K = {m: dict(zip(("hi", "base", "shade", "deep"), RAMPS[m])) for m in MAT}


def k(m, t):
    return K[m][t]


def R(name, mat, shape, **kw):
    kw.setdefault("volume", 0.0)
    return Region(name, mat, tuple(shape), **kw)


def rect(x0, y0, x1, y1):
    return ((x0, y0), (x1, y0), (x1, y1), (x0, y1))


def fig(size, regions, ops=()):
    return Figure(size, PAL, RAMPS, regions, LIGHT, list(ops))


# ----------------------------------------------------------------------------- kasur
def bed(quilt="blue", wood="wood"):
    W, H = 44, 58
    regs = [
        R("frame", wood + "_side", rect(1, 8, 42, 55)),
        R("head", wood + "_front", rect(1, 0, 42, 11), line="ink"),
        R("headtop", wood + "_top", rect(1, 0, 42, 2), line="shade"),
        R("sheet", "linen_front", rect(4, 11, 39, 47), line="ink"),
        R("pillow", "linen_top", ((7, 13), (36, 13), (37, 15), (37, 20), (36, 22), (7, 22), (6, 20), (6, 15)), line="shade"),
        R("quilt", quilt + "_front", ((3, 24), (40, 24), (40, 49), (39, 50), (4, 50), (3, 49)), line="ink", cast=(0, 1)),
        R("fold", quilt + "_top", rect(3, 24, 40, 27), line="shade"),
        R("foot", wood + "_front", rect(1, 49, 42, 56), line="ink"),
        R("foottop", wood + "_top", rect(1, 49, 42, 50), line=None),
    ]
    q = K[quilt]
    ops = [
        # tiang kepala & kaki
        ("line", k(wood, "deep"), [(6, 3), (6, 10)]), ("line", k(wood, "deep"), [(37, 3), (37, 10)]),
        ("line", k(wood, "deep"), [(6, 52), (6, 55)]), ("line", k(wood, "deep"), [(37, 52), (37, 55)]),
        # lekuk bantal (dua bantal)
        ("line", k("linen", "shade"), [(21, 14), (21, 21)]), ("line", k("linen", "base"), [(22, 14), (22, 21)]),
        # lipatan selimut: dua garis jatuh dari lipatan + bayangan sisi kanan
        ("line", q["shade"], [(12, 30), (14, 40)]), ("line", q["shade"], [(28, 29), (27, 37)]),
        ("line", q["shade"], [(39, 28), (39, 48)]), ("line", q["hi"], [(5, 28), (5, 45)]),
        ("px", q["deep"], [(13, 45), (14, 46), (30, 46)]),
        # tambalan kecil (cerita: kasur dipakai lama)
        ("poly", q["hi"], [(30, 38), (34, 38), (34, 42), (30, 42)]), ("px", q["deep"], [(30, 38), (34, 42), (30, 42), (34, 38)]),
        # kaki ranjang
        ("line", "o", [(2, 57), (4, 57)]), ("line", "o", [(39, 57), (41, 57)]),
    ]
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- tungku batu (api = frame terpisah)
def hearth():
    W, H = 56, 62
    regs = [
        R("chimney", "stone_side", rect(9, 0, 46, 30)),
        R("chimtop", "stone_top", rect(9, 0, 46, 3), line="shade"),
        R("body", "stone_front", rect(2, 28, 53, 58), line="ink"),
        R("mantel", "wood_front", rect(0, 25, 55, 31), line="ink"),
        R("manteltop", "wood_top", rect(0, 25, 55, 26), line=None),
        R("mouth", "soot_front", ((15, 58), (15, 42), (17, 38), (21, 36), (34, 36), (38, 38), (40, 42), (40, 58)), line="ink"),
        R("base", "stone_top", rect(4, 55, 51, 61), line="ink"),
    ]
    s = K["stone"]
    ops = []
    # sambungan batu (berselang) pada cerobong & badan
    for y, xs in ((8, (16, 28, 40)), (15, (22, 34)), (22, (16, 28, 40))):
        ops.append(("line", s["deep"], [(10, y), (45, y)]))
        for x in xs:
            ops.append(("line", s["deep"], [(x, y - 6), (x, y - 1)]))
    for y, xs in ((37, (8,)), (45, (6, 11)), (52, (8,))):
        ops.append(("line", s["deep"], [(3, y), (13, y)])); ops.append(("line", s["deep"], [(42, y), (52, y)]))
        for x in xs:
            ops.append(("line", s["deep"], [(x, y - 7), (x, y - 1)])); ops.append(("line", s["deep"], [(55 - x, y - 7), (55 - x, y - 1)]))
    ops += [
        ("px", s["hi"], [(11, 9), (12, 9), (23, 16), (24, 16), (4, 38), (5, 38), (43, 46)]),
        # jelaga di atas mulut tungku
        ("poly", k("soot", "base"), [(22, 32), (33, 32), (31, 35), (24, 35)]),
        # kayu bakar + abu
        ("line", k("wood", "deep"), [(19, 55), (36, 55)]), ("line", k("wood", "shade"), [(20, 54), (35, 54)]),
        ("px", k("ember", "shade"), [(24, 55), (30, 55), (27, 54)]),
        # cerek di atas rak perapian
        ("poly", k("iron", "base"), [(40, 19), (47, 19), (48, 21), (48, 24), (39, 24), (39, 21)]),
        ("line", k("iron", "hi"), [(41, 20), (44, 20)]), ("line", "o", [(38, 24), (49, 24)]), ("px", "o", [(49, 20), (50, 20), (38, 21), (37, 20)]),
        # mangkuk & tanaman kering
        ("poly", k("clay", "base"), [(6, 21), (13, 21), (12, 24), (7, 24)]), ("line", k("clay", "hi"), [(7, 21), (11, 21)]), ("line", "o", [(6, 24), (13, 24)]),
    ]
    return fig((W, H), regs, ops)


def fire(i):
    """Api tungku 20x16, tiga frame; dipasang di mulut tungku (pivot tengah-bawah)."""
    W, H = 20, 16
    shapes = [
        ((3, 15), (4, 9), (6, 6), (7, 9), (9, 3), (11, 8), (13, 5), (15, 10), (16, 15)),
        ((3, 15), (5, 8), (7, 10), (9, 5), (10, 2), (12, 7), (14, 9), (16, 15)),
        ((3, 15), (4, 10), (7, 4), (8, 8), (10, 6), (12, 9), (14, 4), (16, 15)),
    ]
    cores = [
        ((6, 15), (8, 10), (10, 8), (12, 11), (13, 15)),
        ((6, 15), (8, 11), (10, 7), (12, 10), (13, 15)),
        ((6, 15), (7, 11), (9, 9), (11, 8), (13, 15)),
    ]
    regs = [R("flame", "ember_side", shapes[i], line=None), R("mid", "ember_front", (*cores[i][:1], (5, 12), *cores[i][1:], (14, 12)), line=None),
            R("core", "ember_top", cores[i], line=None)]
    f = fig((W, H), regs)
    f.light = Light(selout=False)
    return f


# ----------------------------------------------------------------------------- karpet (tanpa outline; dilukis di bawah semua)
def rug(main="red", trim="ochre", W=96, H=36):
    regs = [R("rug", main + "_front", rect(3, 0, W - 4, H - 1), line=None), R("inner", main + "_side", rect(7, 3, W - 8, H - 4), line=None),
            R("field", main + "_front", rect(9, 5, W - 10, H - 6), line=None)]
    m, t = K[main], K[trim]
    ops = [("line", t["base"], [(11, 7), (W - 12, 7)]), ("line", t["base"], [(11, H - 8), (W - 12, H - 8)])]
    # motif belah ketupat di tengah
    cy = H // 2
    for cx in range(18, W - 14, 12):
        ops.append(("poly", t["hi"], [(cx, cy - 3), (cx + 3, cy), (cx, cy + 3), (cx - 3, cy)]))
        ops.append(("px", m["deep"], [(cx, cy)]))
    # rumbai di kedua ujung
    for y in range(1, H - 1, 2):
        ops.append(("line", t["shade"], [(0, y), (2, y)])); ops.append(("line", t["shade"], [(W - 3, y), (W - 1, y)]))
    f = fig((W, H), regs, ops)
    f.light = Light(global_weight=0.0, local_weight=0.0, selout=False)
    return f


# ----------------------------------------------------------------------------- oven roti (Aveloria, pembuat roti)
def oven():
    W, H = 56, 58
    regs = [
        R("pipe", "brick_side", rect(23, 0, 32, 12)),
        R("dome", "brick_front", ((4, 40), (5, 28), (9, 18), (16, 11), (27, 8), (39, 11), (46, 18), (50, 28), (51, 40)), line="ink"),
        R("domehi", "brick_top", ((9, 26), (12, 19), (18, 14), (27, 11), (30, 12), (20, 17), (14, 24), (12, 30)), line=None),
        R("plinth", "stone_front", rect(1, 38, 54, 56), line="ink"),
        R("plinthtop", "stone_top", rect(1, 38, 54, 41), line="shade"),
        R("mouth", "soot_front", ((18, 39), (18, 30), (21, 26), (27, 24), (34, 26), (37, 30), (37, 39)), line="ink"),
        R("glow", "ember_side", ((21, 39), (21, 33), (24, 30), (31, 30), (34, 33), (34, 39)), line=None),
    ]
    b = K["brick"]
    ops = [("line", b["deep"], [(8, 30), (47, 30)]), ("line", b["deep"], [(13, 21), (42, 21)]), ("line", b["deep"], [(18, 15), (37, 15)]),
           ("px", b["deep"], [(12, 25), (22, 25), (40, 25), (16, 33), (44, 34), (27, 18), (35, 18), (20, 18)]),
           ("line", k("ember", "base"), [(24, 37), (31, 37)]), ("px", k("ember", "hi"), [(26, 36), (29, 36)]),
           ("line", k("stone", "deep"), [(1, 47), (54, 47)]), ("px", k("stone", "deep"), [(14, 42), (14, 46), (40, 48), (40, 55), (27, 48), (27, 55)])]
    # tiga roti di atas alas
    for x in (5, 41):
        ops += [("poly", k("bread", "base"), [(x, 36), (x + 8, 36), (x + 9, 38), (x - 1, 38)]), ("line", k("bread", "hi"), [(x + 1, 35), (x + 6, 35)]),
                ("line", "o", [(x - 1, 39), (x + 9, 39)]), ("px", k("bread", "shade"), [(x + 3, 36), (x + 5, 37)])]
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- alat tenun (Aveloria, penenun)
def loom():
    W, H = 56, 58
    regs = [
        R("postl", "wood_front", rect(2, 2, 7, 56)), R("postr", "wood_side", rect(48, 2, 53, 56)),
        R("beam", "wood_front", rect(0, 2, 55, 8), line="ink"), R("beamtop", "wood_top", rect(0, 2, 55, 3), line=None),
        R("warp", "linen_side", rect(8, 9, 47, 30), line="shade"),
        R("cloth", "plum_front", rect(8, 30, 47, 46), line="ink"),
        R("front", "wood_front", rect(0, 44, 55, 50), line="ink"), R("fronttop", "wood_top", rect(0, 44, 55, 45), line=None),
        R("bench", "wood_side", rect(14, 52, 41, 57), line="ink"),
    ]
    ops = []
    for x in range(10, 47, 3):
        ops.append(("line", k("linen", "deep"), [(x, 9), (x, 29)]))
    ops += [("line", k("wood", "deep"), [(8, 20), (47, 20)]), ("line", k("wood", "base"), [(8, 19), (47, 19)]),  # sisir
            ("line", k("ochre", "base"), [(8, 34), (47, 34)]), ("line", k("ochre", "base"), [(8, 40), (47, 40)]),
            ("line", k("plum", "hi"), [(8, 31), (47, 31)]), ("line", k("green", "base"), [(8, 37), (47, 37)]),
            ("line", k("plum", "deep"), [(46, 31), (46, 43)]),
            # gulungan benang di bangku
            ("poly", k("ochre", "base"), [(18, 51), (23, 51), (23, 53), (18, 53)]), ("poly", k("green", "base"), [(32, 51), (37, 51), (37, 53), (32, 53)]),
            ("px", k("ochre", "hi"), [(19, 51)]), ("px", k("green", "hi"), [(33, 51)])]
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- lemari
def wardrobe(wood="wood"):
    W, H = 36, 58
    regs = [
        R("body", wood + "_front", rect(1, 6, 34, 56)),
        R("side", wood + "_side", rect(30, 6, 34, 56), line="shade"),
        R("top", wood + "_top", ((0, 2), (35, 2), (35, 7), (0, 7)), line="ink"),
        R("crown", wood + "_front", ((4, 0), (31, 0), (33, 2), (2, 2)), line="ink"),
        R("doorl", wood + "_front", rect(4, 10, 15, 46), line="shade"), R("doorr", wood + "_front", rect(17, 10, 28, 46), line="shade"),
        R("drawer", wood + "_front", rect(4, 48, 28, 53), line="shade"),
    ]
    w = K[wood]
    ops = [("px", k("ochre", "hi"), [(14, 28), (18, 28), (16, 50)]), ("px", "o", [(14, 29), (18, 29)]),
           ("line", w["shade"], [(6, 12), (6, 44)]), ("line", w["shade"], [(19, 12), (19, 44)]),
           ("line", w["hi"], [(5, 11), (14, 11)]), ("line", w["hi"], [(18, 11), (27, 11)]),
           ("line", "o", [(2, 57), (4, 57)]), ("line", "o", [(30, 57), (33, 57)])]
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- pot tanaman
def plant():
    W, H = 20, 28
    regs = [
        R("leafb", "leaf_side", ((3, 12), (5, 5), (9, 1), (13, 3), (16, 7), (17, 13), (13, 16), (6, 16))),
        R("leaff", "leaf_front", ((2, 14), (4, 10), (8, 8), (10, 11), (13, 8), (17, 11), (17, 15), (10, 17), (3, 17)), line="shade"),
        R("pot", "clay_front", ((4, 17), (15, 17), (14, 26), (5, 26)), line="ink"),
        R("rim", "clay_top", rect(3, 16, 16, 18), line="ink"),
    ]
    ops = [("px", k("leaf", "hi"), [(6, 11), (7, 10), (12, 10), (14, 11), (9, 4), (10, 3)]), ("line", k("clay", "shade"), [(13, 19), (12, 25)]),
           ("line", k("clay", "hi"), [(6, 19), (6, 24)])]
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- meja bundar + bangku kecil (rumah Liora)
def table_round(wood="woodl"):
    W, H = 46, 36
    regs = [
        R("leg_l", wood + "_side", rect(8, 18, 11, 35)), R("leg_r", wood + "_side", rect(34, 18, 37, 35)),
        R("apron", wood + "_side", ((2, 12), (43, 12), (42, 20), (36, 24), (23, 25), (9, 24), (3, 20)), line="ink"),
        R("top", wood + "_top", ((1, 10), (4, 4), (12, 1), (23, 0), (33, 1), (41, 4), (44, 10), (41, 16), (33, 19), (23, 20), (12, 19), (4, 16)), line="ink"),
    ]
    w = K[wood]
    ops = [("line", w["base"], [(6, 11), (14, 16)]), ("line", w["base"], [(26, 4), (38, 7)]),
           # mangkuk + cangkir
           ("poly", k("clay", "base"), [(14, 6), (22, 6), (21, 10), (15, 10)]), ("line", k("clay", "hi"), [(15, 6), (20, 6)]), ("line", "o", [(14, 10), (22, 10)]),
           ("px", k("bread", "base"), [(16, 7), (17, 7), (19, 7)]),
           ("poly", k("linen", "base"), [(28, 9), (31, 9), (31, 12), (28, 12)]), ("line", k("linen", "hi"), [(28, 9), (31, 9)]), ("line", "o", [(28, 13), (31, 13)]), ("px", "o", [(32, 10)])]
    return fig((W, H), regs, ops)


def stool(wood="woodl"):
    W, H = 16, 16
    regs = [R("legl", wood + "_side", rect(3, 6, 5, 15)), R("legr", wood + "_side", rect(10, 6, 12, 15)),
            R("rung", wood + "_side", rect(5, 10, 10, 11), line="ink"),
            R("seat", wood + "_front", ((1, 4), (14, 4), (14, 7), (1, 7)), line="ink"),
            R("top", wood + "_top", ((1, 4), (3, 1), (12, 1), (14, 4), (12, 5), (3, 5)), line="ink")]
    ops = []
    return fig((W, H), regs, ops)


# ----------------------------------------------------------------------------- rak ramuan (tabib) / rak jaring (pencari ikan)
def herb_shelf(wood="woodl"):
    W, H = 44, 58
    regs = [
        R("back", wood + "_deep", rect(3, 2, 40, 54)),
        R("sidel", wood + "_front", rect(1, 0, 4, 56), line="ink"), R("sider", wood + "_side", rect(39, 0, 42, 56), line="ink"),
        R("top", wood + "_top", rect(1, 0, 42, 3), line="ink"),
        R("s1", wood + "_front", rect(4, 20, 39, 23), line="ink"), R("s2", wood + "_front", rect(4, 38, 39, 41), line="ink"),
        R("s3", wood + "_front", rect(4, 53, 39, 56), line="ink"),
    ]
    ops = []
    # ikatan daun digantung terbalik (baris atas)
    for i, x in enumerate((7, 14, 21, 28, 35)):
        col = ("leaf", "ochre", "leaf", "green", "leaf")[i]
        ops += [("line", k("linen", "shade"), [(x + 1, 4), (x + 1, 6)]), ("poly", k(col, "base"), [(x - 1, 7), (x + 3, 7), (x + 2, 15), (x, 15)]),
                ("line", k(col, "hi"), [(x, 8), (x, 12)]), ("px", k(col, "deep"), [(x + 2, 14)])]
    # toples (baris tengah) dan botol (baris bawah)
    for i, x in enumerate((6, 15, 24, 32)):
        c = ("glass", "clay", "glass", "clay")[i]
        ops += [("poly", k(c, "base"), [(x, 29), (x + 6, 29), (x + 6, 37), (x, 37)]), ("line", k(c, "hi"), [(x + 1, 30), (x + 1, 35)]),
                ("line", k("wood", "base"), [(x, 28), (x + 6, 28)]), ("line", "o", [(x, 38), (x + 6, 38)])]
        if c == "glass":
            ops.append(("line", k("leaf", "base"), [(x + 2, 34), (x + 5, 34)]))
    for x in (7, 13, 20, 27, 34):
        ops += [("poly", k("glass" if x % 2 else "red", "base"), [(x, 46), (x + 3, 46), (x + 3, 52), (x, 52)]), ("px", k("wood", "hi"), [(x + 1, 44), (x + 1, 45)]),
                ("line", "o", [(x, 53), (x + 3, 53)])]
    return fig((W, H), regs, ops)


def net_rack(wood="woodl"):
    """Jaring ikan dijemur di rak (Rumah Pencari Ikan)."""
    W, H = 48, 50
    regs = [R("postl", wood + "_front", rect(2, 4, 5, 49)), R("postr", wood + "_side", rect(42, 4, 45, 49)),
            R("bar", wood + "_top", rect(0, 2, 47, 6), line="ink"),
            R("net", "linen_side", ((6, 7), (41, 7), (39, 34), (33, 40), (24, 42), (14, 40), (8, 34)), line="shade")]
    ops = []
    for x in range(8, 41, 4):
        ops.append(("line", k("linen", "deep"), [(x, 7), (x + (24 - x) // 6, 40)]))
    for y in range(12, 40, 5):
        ops.append(("line", k("linen", "deep"), [(7 + (y - 7) // 8, y), (40 - (y - 7) // 8, y)]))
    ops += [("px", k("ochre", "base"), [(12, 30), (30, 25), (22, 36)]), ("px", "o", [(12, 31), (30, 26), (22, 37)])]  # pelampung
    return fig((W, H), regs, ops)


PROPS = {
    "int_bed_blue": lambda: bed("blue", "wood"),
    "int_bed_green": lambda: bed("green", "woodl"),
    "int_bed_red": lambda: bed("red", "woodl"),
    "int_hearth": hearth,
    "int_fire_0": lambda: fire(0), "int_fire_1": lambda: fire(1), "int_fire_2": lambda: fire(2),
    "int_rug_red": lambda: rug("red", "ochre"),
    "int_rug_green": lambda: rug("green", "ochre", 84, 34),
    "int_rug_plum": lambda: rug("plum", "linen", 80, 32),
    "int_oven": oven,
    "int_loom": loom,
    "int_wardrobe": lambda: wardrobe("wood"),
    "int_wardrobe_l": lambda: wardrobe("woodl"),
    "int_plant": plant,
    "int_table_round": table_round,
    "int_stool": stool,
    "int_herb_shelf": herb_shelf,
    "int_net_rack": net_rack,
}
