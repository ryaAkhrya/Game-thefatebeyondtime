"""R7 — dua karakter modern fiktif untuk adegan jalan tepi sungai (Ending). Skill pixel-art, jalur Construct.
Tampak samping menghadap KANAN, sel 32x48, garis kaki y=46 (sama dengan atlas eksplorasi Yaric).
Yudis ±44 px, Saffa ±41 px. Tinta #1c1315 dan kulit dari palet Yaric. Tidak meniru orang nyata; tanpa foto acuan.
Frame: walk0..walk5 (kontak -> passing -> kontak cermin), idle0/idle1 (kedip). DRAFT / NEEDS_REVIEW.

Usage modul (dari folder skill pixel-art): render_figure.py modern.py OUT NAME  (CHAR & FRAME lewat env R7_CHAR/R7_FRAME).
"""
import math
import os

from kit.construct import Figure, Light, Region, band, limb

PALETTE = {
    "o": "#1c1315",
    # kulit (palet Yaric)
    "K": "#e7bc9b", "k": "#c9967a", "j": "#9c6c56",
    # rambut gelap
    "H": "#4a3734", "h": "#30221f",
    # Yudis: overshirt zaitun, kaos krem, jins, sneaker
    "A": "#77784f", "a": "#5c5e3d", "b": "#42452e",
    "T": "#ddd0b5", "t": "#b0a387",
    "N": "#4f5a78", "n": "#3c4560", "m": "#2b3147",
    "W": "#d6cfc0", "w": "#a69d8e", "s": "#5f574d",
    # Saffa: kardigan, atasan krem (T/t), rok teal, stoking, flat, tas
    "R": "#bd8580", "r": "#986663", "q": "#704a49",
    "G": "#57706a", "g": "#435753", "e": "#313f3c",
    "D": "#4a3f44", "d": "#342c31",
    "F": "#86573f", "f": "#5e3d2c",
    "L": "#a7825a", "l": "#7d603f",
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "hair": ("H", "H", "h", "h"),
    "jacket": ("A", "A", "a", "b"), "jacket_far": ("a", "a", "b", "b"),
    "tee": ("T", "T", "t", "t"),
    "jeans": ("N", "N", "n", "m"), "jeans_far": ("n", "n", "m", "m"),
    "shoe": ("W", "W", "w", "s"), "shoe_far": ("w", "w", "s", "s"),
    "cardi": ("R", "R", "r", "q"), "cardi_far": ("r", "r", "q", "q"),
    "skirt": ("G", "G", "g", "e"),
    "tights": ("D", "D", "d", "d"), "tights_far": ("d", "d", "d", "d"),
    "flat": ("F", "F", "f", "f"), "flat_far": ("f", "f", "f", "f"),
    "bag": ("L", "L", "l", "l"),
}
LIGHT = Light(direction=(-0.55, -0.7, 0.85), global_weight=0.35, local_weight=0.45, bevel=2.0, hi=0.86, shade=0.5)

FRAMES = ["walk0", "walk1", "walk2", "walk3", "walk4", "walk5", "idle0", "idle1"]


def gait(frame):
    """Fase langkah. Kembalikan (dx kaki dekat, angkat dekat, dx kaki jauh, angkat jauh, bob badan, ayun lengan dekat)."""
    if frame.startswith("idle"):
        return 1, 0, -1, 0, 0, 0.0
    k = int(frame[4:])
    phi = math.radians(30 + 60 * k)
    near_dx, far_dx = 4.6 * math.cos(phi), 4.6 * math.cos(phi + math.pi)
    near_lift, far_lift = round(2 * max(0, -math.sin(phi))), round(2 * max(0, -math.sin(phi + math.pi)))
    bob = -1 if abs(math.cos(phi)) < 0.3 else 0
    return near_dx, near_lift, far_dx, far_lift, bob, -math.cos(phi)


def leg(hip, ankle, w0, w1, w2):
    """Paha + betis meruncing, lutut maju sedikit (+x) bila kaki terangkat/di depan."""
    hx, hy = hip
    ax, ay = ankle
    bend = 1.0 + 0.6 * (ax > hx)
    knee = ((hx + ax) / 2 + bend, (hy + ay) / 2)
    return limb(hip, knee, w0, w1), limb(knee, ankle, w1, w2)


def shoe(ankle, lift, long=4):
    ax, ay = round(ankle[0]), round(ankle[1])
    toe_up = 1 if lift else 0
    return ((ax - 2, ay), (ax + 1, ay), (ax + long - 1, ay + 1 - toe_up), (ax + long, ay + 2 - toe_up),
            (ax + long - 1, ay + 3 - toe_up), (ax - 2, ay + 3))


def arm(shoulder, s, b, upper=6.5, fore=6.0):
    """Lengan berayun: s = -1 (belakang) .. +1 (depan). Siku menekuk ke depan saat mengayun maju."""
    sx, sy = shoulder
    a1 = math.radians(90 - 26 * s)          # sudut lengan atas dari horizontal (90 = lurus ke bawah)
    elbow = (sx + upper * math.cos(a1), sy + upper * math.sin(a1))
    a2 = a1 - math.radians(18 + 22 * max(0, s))
    hand = (elbow[0] + fore * math.cos(a2), elbow[1] + fore * math.sin(a2))
    return elbow, hand


def hand_poly(hand):
    x, y = round(hand[0]), round(hand[1])
    return ((x - 1, y - 1), (x + 1, y - 1), (x + 2, y), (x + 2, y + 2), (x, y + 3), (x - 1, y + 2))


# ---------------------------------------------------------------- Yudis
def yudis(frame):
    ndx, nl, fdx, fl, b, s = gait(frame)
    cx = 16
    hip_y = 27 + b
    regs, ops = [], []
    # lengan jauh (di belakang badan)
    sh_far = (cx - 1, 15 + b)
    e, h = arm(sh_far, -s, b)
    regs += [Region("farm_up", "jacket_far", limb(sh_far, e, 3.6, 3.0), groups=("farm",), tilt=(-0.2, 0)),
             Region("farm_lo", "jacket_far", limb(e, h, 3.0, 2.4), groups=("farm",), tilt=(-0.2, 0)),
             Region("fhand", "skin", hand_poly(h), line="ink", tilt=(-0.3, 0))]
    # kaki jauh
    fa = (cx + fdx, 43 - fl)
    up, lo = leg((cx - 0.5, hip_y), fa, 4.6, 3.8, 3.0)
    regs += [Region("fthigh", "jeans_far", up, groups=("fleg",)), Region("fshin", "jeans_far", lo, groups=("fleg",)),
             Region("fshoe", "shoe_far", shoe(fa, fl), line="ink", tilt=(0, -0.2))]
    # kaki dekat
    na = (cx + ndx, 43 - nl)
    up, lo = leg((cx + 0.5, hip_y), na, 5.0, 4.0, 3.2)
    regs += [Region("hips", "jeans", ((cx - 4, hip_y - 2), (cx + 4, hip_y - 2), (cx + 4, hip_y + 2), (cx - 4, hip_y + 2)),
                    groups=("nleg",), line="ink"),
             Region("nthigh", "jeans", up, groups=("nleg",), tilt=(0.15, 0)),
             Region("nshin", "jeans", lo, groups=("nleg",), tilt=(0.15, 0)),
             Region("nshoe", "shoe", shoe(na, nl), line="ink", tilt=(0, -0.3))]
    # badan: overshirt terbuka, kaos terlihat di depan dada
    y0 = 13 + b
    torso = ((cx - 3, y0), (cx + 2, y0), (cx + 4, y0 + 2), (cx + 5, y0 + 6), (cx + 4, y0 + 11), (cx + 4, y0 + 15),
             (cx - 4, y0 + 15), (cx - 4, y0 + 9), (cx - 5, y0 + 4), (cx - 4, y0 + 1))
    tee = ((cx + 3, y0 + 1), (cx + 4, y0 + 2), (cx + 5, y0 + 6), (cx + 4, y0 + 10), (cx + 4, y0 + 4))
    regs += [Region("torso", "jacket", torso, line="ink", cast=(0, 1), tilt=(0.05, 0)),
             Region("tee", "tee", tee, line=None, tilt=(0.3, 0))]
    # leher & kepala
    regs += [Region("neck", "skin", ((cx - 1, y0 - 3), (cx + 2, y0 - 3), (cx + 2, y0 + 1), (cx - 1, y0 + 1)), line="shade", tilt=(0.2, 0.3))]
    hy = 2 + b
    # lengan dekat (di depan badan)
    sh = (cx, 15 + b)
    e, h = arm(sh, s, b)
    regs += [Region("narm_up", "jacket", limb(sh, e, 4.0, 3.4), groups=("narm",), line="ink", tilt=(0.1, 0)),
             Region("narm_lo", "jacket", limb(e, h, 3.4, 2.8), groups=("narm",), line="ink", tilt=(0.1, 0)),
             Region("nhand", "skin", hand_poly(h), line="ink", cast=(0, 1), tilt=(0.2, 0))]
    ops += face_yudis(cx, hy, frame)
    # sol sepatu
    for a_, l_ in ((fa, fl), (na, nl)):
        ax, ay = round(a_[0]), round(a_[1])
        ops.append(("line", "s", [(ax - 1, ay + 3), (ax + 3, ay + 3 - (1 if l_ else 0))]))
    return regs, ops


YUDIS_HEAD = """
_____oooooo_____
____oHHHHHHoo___
___oHHHHHHHHHo__
__ohHHHHHHHHHHo_
__ohHHHHHHHHhHHo
__ohhHHHHHHhKhoo
__ohhHHHHhKKKKo_
__ohhHHHkKKhhKo_
___ohHkjkKKKoKo_
___ohhkkKKKKKKKo
____ohkKKKKKKjo_
_____okKKKKKjKo_
______okkKKKKo__
"""


def face_yudis(cx, hy, frame):
    """Kepala profil kanan digambar tangan (16x13): poni ke depan, telinga, alis, mata, hidung, mulut, dagu."""
    o = [("block", (cx - 8, hy - 1), YUDIS_HEAD)]
    if frame == "idle1":
        o.append(("px", "k", [(cx + 4, hy + 7)]))
    return o


# ---------------------------------------------------------------- Saffa
PREV = {"walk0": "walk5", "walk1": "walk0", "walk2": "walk1", "walk3": "walk2", "walk4": "walk3", "walk5": "walk4",
        "idle0": "idle0", "idle1": "idle0"}


def saffa(frame):
    ndx, nl, fdx, fl, b, s = gait(frame)
    ndx, fdx = ndx * 0.85, fdx * 0.85   # langkah sedikit lebih pendek
    pb = gait(PREV[frame])[4]           # kuncir & rok terlambat satu frame
    cx = 16
    hip_y = 28 + b
    regs, ops = [], []
    # kuncir (di belakang kepala, ikut terlambat)
    hy = 5 + b
    sway = 1 if pb < b else (-1 if pb > b else 0)
    swing = 0 if frame.startswith("idle") else 1
    tail = ((cx - 4, hy + 4), (cx - 2, hy + 5), (cx - 3, hy + 9), (cx - 4 - swing, hy + 13 + sway), (cx - 6 - swing, hy + 14 + sway),
            (cx - 7 - swing, hy + 11), (cx - 6, hy + 7))
    regs.append(Region("tail", "hair", tail, line="ink", tilt=(-0.2, 0)))
    # lengan jauh
    sh_far = (cx - 1, 17 + b)
    e, h = arm(sh_far, -s * 0.8, b, 6.0, 5.5)
    regs += [Region("farm_up", "cardi_far", limb(sh_far, e, 3.2, 2.8), groups=("farm",)),
             Region("farm_lo", "cardi_far", limb(e, h, 2.8, 2.2), groups=("farm",)),
             Region("fhand", "skin", hand_poly(h), line="ink", tilt=(-0.3, 0))]
    # kaki
    fa = (cx + fdx, 43 - fl)
    up, lo = leg((cx - 0.5, hip_y), fa, 4.0, 3.2, 2.6)
    regs += [Region("fthigh", "tights_far", up, groups=("fleg",)), Region("fshin", "tights_far", lo, groups=("fleg",)),
             Region("fshoe", "flat_far", shoe(fa, fl, 3), line="ink")]
    na = (cx + ndx, 43 - nl)
    up, lo = leg((cx + 0.5, hip_y), na, 4.2, 3.4, 2.8)
    regs += [Region("nthigh", "tights", up, groups=("nleg",), tilt=(0.15, 0)), Region("nshin", "tights", lo, groups=("nleg",), tilt=(0.15, 0)),
             Region("nshoe", "flat", shoe(na, nl, 3), line="ink", tilt=(0, -0.3))]
    # tas selempang di pinggul belakang
    by = 27 + b
    regs.append(Region("bag", "bag", ((cx - 8, by), (cx - 4, by), (cx - 3, by + 2), (cx - 4, by + 5), (cx - 8, by + 5), (cx - 9, by + 2)),
                       line="ink", tilt=(-0.1, -0.2)))
    # rok A-line selutut, ujung depan ikut lutut dekat
    ky = 36 + b
    fwd = max(0, round(ndx * 0.5)) if not frame.startswith("idle") else 0
    back = 1 + (1 if pb > b else 0) if not frame.startswith("idle") else 1
    ky = 35 + b
    skirt = ((cx - 4, 26 + b), (cx + 4, 26 + b), (cx + 5, 30 + b), (cx + 5 + fwd, ky), (cx + 1, ky + 1), (cx - 4 - back, ky),
             (cx - 5, 30 + b))
    regs.append(Region("skirt", "skirt", skirt, line="ink", cast=(0, 1), volume=0.5, tilt=(0.05, 0)))
    # badan: kardigan, atasan krem di depan
    y0 = 15 + b
    torso = ((cx - 3, y0), (cx + 2, y0), (cx + 4, y0 + 2), (cx + 5, y0 + 6), (cx + 4, y0 + 10), (cx + 4, y0 + 13),
             (cx - 4, y0 + 13), (cx - 4, y0 + 8), (cx - 4, y0 + 3))
    top = ((cx + 3, y0 + 1), (cx + 4, y0 + 2), (cx + 5, y0 + 6), (cx + 4, y0 + 9), (cx + 4, y0 + 4))
    regs += [Region("torso", "cardi", torso, line="ink", cast=(0, 1)),
             Region("top", "tee", top, line=None, tilt=(0.3, 0))]
    regs.append(Region("neck", "skin", ((cx - 1, y0 - 3), (cx + 2, y0 - 3), (cx + 2, y0 + 1), (cx - 1, y0 + 1)), line="shade", tilt=(0.2, 0.3)))
    # lengan dekat
    sh = (cx, 17 + b)
    e, h = arm(sh, s * 0.8, b, 6.0, 5.5)
    regs += [Region("narm_up", "cardi", limb(sh, e, 3.6, 3.0), groups=("narm",), line="ink"),
             Region("narm_lo", "cardi", limb(e, h, 3.0, 2.6), groups=("narm",), line="ink"),
             Region("nhand", "skin", hand_poly(h), line="ink", cast=(0, 1), tilt=(0.2, 0))]
    # tali tas menyilang dari bahu dekat ke tas
    ops.append(("line", "l", [(cx + 3, y0 + 1), (cx - 4, by)]))
    ops += face_saffa(cx, hy, frame)
    # ikat rambut di pangkal kuncir
    ops.append(("px", "r", [(cx - 6, hy + 5), (cx - 6, hy + 6)]))
    return regs, ops


SAFFA_HEAD = """
_____ooooo______
____oHHHHHoo____
___oHHHHHHHHo___
__ohHHHHHHHHHo__
__ohHHHHHHHHHHo_
__ohHHHHHHhKKKo_
__ohhHHHHhKKKKo_
__ohhHHHkKhhKKo_
__ohhHHkjkKKoKKo
__ohhHHkkKKKKKjo
__ohhhHokKKKKqo_
___ohhho_okkko__
"""


def face_saffa(cx, hy, frame):
    """Kepala profil kanan digambar tangan (16x12): rambut diselipkan ke belakang telinga, poni menyamping."""
    o = [("block", (cx - 8, hy - 1), SAFFA_HEAD)]
    if frame == "idle1":
        o.append(("px", "k", [(cx + 4, hy + 7)]))
    return o


BUILD = {"yudis": yudis, "saffa": saffa}


def make(char, frame):
    regs, ops = BUILD[char](frame)
    return Figure((32, 48), PALETTE, RAMPS, regs, LIGHT, ops)


def figure() -> Figure:
    return make(os.environ.get("R7_CHAR", "yudis"), os.environ.get("R7_FRAME", "walk0"))
