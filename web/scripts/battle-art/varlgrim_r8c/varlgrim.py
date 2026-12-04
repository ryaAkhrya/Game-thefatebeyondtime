"""R8c — Varlgrim (C04/B04) battle, tampak samping menghadap KANAN, sel 208x176, kaki y=171 (pivot 88,171). Skill pixel-art, Construct.
Pria dewasa berwajah keras: rambut cokelat tua panjang bergelombang, janggut penuh, mantel bertudung cokelat tebal bertepi perunggu,
tali kulit bergesper menyilang dada, mantel panjang berkancing + sabuk, sepatu bot, tongkat kayu berpilin dengan pita merah.
Tinggi ±124 px (bos; Yaric 94). Cahaya kiri-atas. Satu fungsi pose -> semua frame. DRAFT / NEEDS_REVIEW.
render_figure: R8_POSE=idle_a python -I tools/render_figure.py varlgrim.py OUT NAME
"""
import math
import os

from kit.construct import Figure, Light, Region, limb

PALETTE = {
    "o": "#140a11", "q": "#24161a",
    "K": "#d9ad8b", "k": "#b98468", "j": "#8b5a48", "J": "#5c3a30",            # kulit
    "H": "#634436", "h": "#48312a", "g": "#35231f", "G": "#22171a",            # rambut & janggut
    "N": "#6d4f41", "n": "#543b31", "b": "#3d2a25", "B": "#291c1b",            # mantel bertudung
    "R": "#5c3f35", "r": "#472f28", "c": "#33221e", "C": "#221618",            # mantel panjang
    "Y": "#cf9c5e", "y": "#a6763f", "z": "#78532e", "Z": "#4f3620",            # perunggu
    "L": "#7c4f33", "l": "#5c3925",                                            # tali kulit
    "W": "#ab7a4b", "w": "#865c38", "v": "#613f28", "V": "#40291c",            # kayu tongkat
    "E": "#ad4331", "e": "#7f2e25", "d": "#541d1b",                            # pita merah
    "T": "#4b3429", "t": "#33231d",                                            # sepatu bot
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "hair": ("H", "h", "g", "G"), "mantle": ("N", "N", "n", "b"), "mantle_far": ("n", "n", "b", "B"),
    "coat": ("R", "R", "r", "c"), "coat_far": ("r", "r", "c", "C"), "bronze": ("Y", "y", "z", "Z"), "strap": ("L", "L", "l", "l"),
    "wood": ("W", "w", "v", "V"), "ribbon": ("E", "E", "e", "d"), "boot": ("T", "T", "t", "t"), "boot_far": ("t", "t", "t", "t"),
}
LIGHT = Light(direction=(-0.6, -0.7, 0.8), global_weight=0.35, local_weight=0.5, bevel=2.5, hi=0.84, shade=0.5)

FOOT, HIP, CROWN = 171, 108, 46
FRAMES = ["idle_a", "idle_b", "anticipation", "attack", "followthrough", "recovery", "hit_recoil", "hit_recover",
          "death_start", "defeated", "plant", "raise", "cast"]
SHOULDER = (92, 82)          # bahu dekat (sebelum transformasi badan)
STAFF_LEN = 116

# lean > 0 = condong ke BELAKANG (kiri), < 0 = ke depan (kanan). arm = (siku, tangan) relatif bahu.
# staff = (sudut derajat: 0 tegak, + puncak ke depan/kanan; fraksi genggam dari puncak) ; staff_hand: 'near' | 'far' | 'ground'
POSES = {
    "idle_a":        dict(lean=0, drop=0, arm=((9, 14), (20, 27)), staff=(6, 0.5), sway=0),
    "idle_b":        dict(lean=0, drop=1, arm=((9, 14), (20, 27)), staff=(6, 0.5), sway=1),
    "anticipation":  dict(lean=5, drop=1, arm=((-4, 12), (-1, 24)), staff=(-58, 0.62), sway=2),
    "attack":        dict(lean=-6, drop=2, arm=((10, 8), (22, 14)), staff=(96, 0.62), sway=-2),
    "followthrough": dict(lean=-5, drop=3, arm=((10, 12), (18, 26)), staff=(132, 0.6), sway=-2),
    "recovery":      dict(lean=-1, drop=0, arm=((9, 14), (20, 26)), staff=(16, 0.5), sway=0),
    "hit_recoil":    dict(lean=9, drop=1, arm=((8, 14), (19, 26)), staff=(10, 0.5), sway=3),
    "hit_recover":   dict(lean=4, drop=0, arm=((8, 14), (17, 27)), staff=(2, 0.5), sway=1),
    "death_start":   dict(lean=-12, drop=24, arm=((9, 12), (20, 22)), staff=(12, 0.42), sway=-1),
    "defeated":      dict(lean=0, drop=0, arm=((7, 14), (13, 30)), staff=None, sway=0),
    "plant":         dict(lean=0, drop=2, arm=((12, 9), (26, 14)), staff=(3, 0.36), sway=0),
    "raise":         dict(lean=2, drop=0, arm=((8, -12), (12, -27)), staff=(4, 0.34), sway=1),
    "cast":          dict(lean=-2, drop=0, arm=((12, 2), (26, 0)), staff=(-6, 0.42), staff_hand="far", sway=-1),
}


def body_t(pose):
    lean, drop = pose["lean"], pose["drop"]

    def t(x, y):
        if y <= HIP:
            return (round(x - lean * (HIP - y) / (HIP - CROWN)), y + drop)
        k = (FOOT - y) / (FOOT - HIP)
        return (round(x), round(y + drop * k))
    return t


def tp(t, pts):
    return tuple(t(x, y) for x, y in pts)


def staff_regions(grip, ang, frac, tag="staff", mat="wood"):
    """Tongkat: batang meruncing + kepala berpilin (kait) di puncak + pita merah menjuntai (selalu ke bawah)."""
    a = math.radians(ang)
    ux, uy = math.sin(a), -math.cos(a)               # arah ke puncak
    top = (grip[0] + ux * STAFF_LEN * frac, grip[1] + uy * STAFF_LEN * frac)
    bot = (grip[0] - ux * STAFF_LEN * (1 - frac), grip[1] - uy * STAFF_LEN * (1 - frac))
    R = [Region(f"{tag}_shaft", mat, limb(bot, top, 5.0, 6.4), line="ink", groups=(tag,), tilt=(-0.2, 0))]
    # kait berpilin: lingkar radius 8 yang menekuk ke depan dari puncak, ditutup lengkung kecil ke dalam
    px, py = uy, -ux                                   # tegak lurus (ke depan/kanan untuk tongkat tegak)
    c = (top[0] + px * 9 - ux * 1, top[1] + py * 9 - uy * 1)
    pts = []
    base = math.atan2(top[1] - c[1], top[0] - c[0])
    n = 22
    for i in range(n):
        th = base - i * math.radians(22)            # ±1,3 putaran: spiral, bukan cincin
        r = 10 - i * 0.33
        pts.append((c[0] + math.cos(th) * r, c[1] + math.sin(th) * r))
    for i, (p0, p1) in enumerate(zip(pts, pts[1:])):
        w = 6.0 - i * 0.18
        R.append(Region(f"{tag}_hook{i}", mat, limb(p0, p1, w, w - 0.18), line="ink", groups=(tag,), tilt=(0, -0.3)))
    return R, top, bot, c


def ribbon_regions(anchor, sway):
    ax, ay = anchor
    s = sway
    strip1 = ((ax - 1, ay), (ax + 3, ay), (ax + 4 + s, ay + 10), (ax + 3 + s * 2, ay + 22), (ax + 1 + s * 2, ay + 24), (ax + s, ay + 12))
    strip2 = ((ax + 2, ay + 1), (ax + 5, ay + 2), (ax + 8 + s, ay + 12), (ax + 9 + s * 2, ay + 19), (ax + 6 + s * 2, ay + 18), (ax + 4 + s, ay + 10))
    return [Region("rib1", "ribbon", strip1, line="ink", tilt=(-0.2, 0)), Region("rib2", "ribbon", strip2, line="ink", tilt=(0.3, 0))]


def regions(name):
    pose = POSES[name]
    t = body_t(pose)
    sway = pose["sway"]
    ko = name == "death_start"
    R = []
    sh = t(*SHOULDER)
    (ex, ey), (hx, hy) = pose["arm"]
    elbow, hand = (sh[0] + ex, sh[1] + ey), (sh[0] + hx, sh[1] + hy)
    far_staff = pose.get("staff_hand") == "far"
    staff_parts = []
    if pose["staff"]:
        ang, frac = pose["staff"]
        grip = (t(80, 106)[0], t(80, 106)[1]) if far_staff else hand
        staff_parts, top, bot, hook_c = staff_regions(grip, ang, frac)
        ua = math.radians(ang)
        anchor = (round(top[0] - math.sin(ua) * 7), round(top[1] + math.cos(ua) * 7))
        rib = ribbon_regions(anchor, sway)
    # ---- tudung (terlipat di tengkuk) & tongkat di tangan belakang
    if far_staff:
        R += staff_parts + rib
    R.append(Region("hood", "mantle_far", tp(t, [(70, 64), (78, 58), (85, 64), (86, 76), (72, 80), (66, 72)]), line="ink", tilt=(-0.3, -0.2)))
    # ---- sepatu bot & kaki
    tl = (lambda x, y: (x, y)) if ko else t
    if ko:
        # berlutut satu kaki: lutut belakang di tanah, kaki depan menekuk ke depan
        R.append(Region("boot_b", "boot_far", ((66, 158), (80, 160), (82, 171), (62, 171), (62, 166)), line="ink"))
        R.append(Region("leg_f", "coat_far", ((88, 136), (104, 136), (108, 150), (104, 158), (94, 150)), line="ink"))
        R.append(Region("boot_f", "boot", ((100, 148), (110, 150), (112, 166), (118, 171), (98, 171), (99, 160)), line="ink", tilt=(0, -0.3)))
    else:
        R.append(Region("boot_b", "boot_far", tp(t, [(78, 150), (88, 150), (88, 166), (90, 171), (76, 171), (77, 160)]), line="ink"))
        R.append(Region("legs", "coat_far", tp(t, [(79, 136), (97, 136), (98, 152), (80, 152)]), line="ink"))
        R.append(Region("boot_f", "boot", tp(t, [(90, 150), (100, 150), (101, 163), (108, 167), (109, 171), (89, 171), (89, 160)]), line="ink", tilt=(0, -0.3)))
    # ---- mantel panjang: bagian bawah terbelah di depan (rok mantel), torso, sabuk, tali dada
    if ko:
        coat_lo = [(74, 128), (100, 128), (104, 140), (108, 158), (100, 162), (90, 156), (80, 166), (66, 168), (64, 160), (70, 140)]
    else:
        coat_lo = [(74, 106), (100, 106), (103, 125), (107, 148), (104, 155), (96, 153), (92, 144), (89, 153), (76, 156), (71, 150), (73, 125)]
    R.append(Region("coat_lo", "coat", tp(tl, coat_lo) if not ko else tuple(coat_lo), line="ink", cast=(0, 1), tilt=(0.1, 0)))
    R.append(Region("coat", "coat", tp(t, [(76, 78), (98, 78), (102, 84), (103, 108), (74, 108), (73, 90)]), line="ink", cast=(0, 1), tilt=(0.1, 0)))
    R.append(Region("belt", "strap", tp(t, [(73, 103), (103, 103), (103, 108), (73, 108)]), line="shade"))
    R.append(Region("buckle", "bronze", tp(t, [(97, 102), (102, 102), (102, 109), (97, 109)]), line="ink"))
    R.append(Region("strap", "strap", tp(t, [(80, 81), (85, 81), (103, 99), (103, 104), (99, 104)]), line="shade", tilt=(0.1, -0.1)))
    # ---- mantel bertudung (capelet besar di atas bahu)
    mantle = [(68, 76), (77, 70), (92, 69), (102, 72), (108, 80), (111, 92), (106, 98), (93, 100), (80, 99), (70, 97), (66, 88)]
    R.append(Region("mantle", "mantle", tp(t, mantle), line="ink", cast=(0, 1), tilt=(0.05, -0.3)))
    # ---- kepala, rambut panjang bergelombang, janggut
    head = [(83, 50), (90, 48), (96, 51), (99, 56), (101, 60), (99, 62), (99, 66), (95, 71), (89, 72), (85, 69), (82, 63), (81, 56)]
    R.append(Region("head", "skin", tp(t, head), line="ink", cast=(-1, 2), tilt=(0.25, 0)))
    hair = [(78, 52), (82, 46), (90, 43), (97, 45), (101, 50), (100, 54), (96, 53), (91, 55), (87, 57), (86, 64), (87, 72 + sway), (85, 80 + sway),
            (79, 82 + sway), (74, 78), (72, 70), (74, 60)]
    R.append(Region("hair", "hair", tp(t, hair), line="ink", cast=(0, 1), tilt=(-0.1, -0.35)))
    beard = [(88, 63), (95, 63), (99, 64), (99, 69), (96, 74), (90, 76), (86, 72), (86, 66)]
    R.append(Region("beard", "hair", tp(t, beard), line="shade", tilt=(0.2, 0.1)))
    # ---- tongkat di tangan dekat (di depan badan), lalu lengan & tangan
    if pose["staff"] and not far_staff:
        R += staff_parts + rib
    R += [Region("arm_up", "coat", limb(sh, elbow, 6.0, 5.0), groups=("arm",), line="ink", tilt=(0.1, 0)),
          Region("arm_lo", "coat", limb(elbow, hand, 5.0, 4.4), groups=("arm",), line="ink", tilt=(0.1, 0)),
          Region("hand", "skin", fist(hand, elbow), line="ink", cast=(0, 1), tilt=(0.2, 0))]
    # lengan atas tertutup mantel: mantel digambar ulang di atas bahu
    R.append(Region("mantle_top", "mantle", tp(t, [(80, 70), (92, 69), (102, 72), (106, 80), (100, 88), (88, 88), (82, 82)]), line=None, groups=("mantle",), tilt=(0.05, -0.35)))
    return R, t


def fist(h, e):
    dx, dy = h[0] - e[0], h[1] - e[1]
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    cx, cy = h[0] + ux * 2, h[1] + uy * 2
    px, py = -uy, ux
    pts = [(cx - ux * 3 + px * 3, cy - uy * 3 + py * 3), (cx + ux * 3 + px * 3, cy + uy * 3 + py * 3), (cx + ux * 4, cy + uy * 4),
           (cx + ux * 3 - px * 3, cy + uy * 3 - py * 3), (cx - ux * 3 - px * 3, cy - uy * 3 - py * 3)]
    return tuple((round(x), round(y)) for x, y in pts)


def ops(name, t):
    pose = POSES[name]
    o = []
    # tepi perunggu mantel bertudung (keliman bawah) + kancing mantel + jahitan tudung
    o.append(("line", "y", list(tp(t, [(66, 88), (70, 97), (80, 99), (93, 100), (106, 98), (111, 92)]))))
    o.append(("line", "z", list(tp(t, [(70, 64), (78, 58)]))))
    for y in (86, 93, 99):
        o.append(("px", "y", [t(100, y)]))
    o.append(("px", "Y", [t(84, 82), t(85, 82)]))          # gesper tali dada
    if name != "death_start":
        o.append(("line", "y", list(tp(t, [(71, 150), (76, 156), (89, 153)]))))
        o.append(("line", "z", list(tp(t, [(92, 144), (96, 153), (104, 155)]))))
        for a_, b_ in (((80, 110), (77, 150)), ((88, 110), (87, 146)), ((97, 112), (101, 148))):
            o.append(("line", "c", list(tp(t, [a_, b_]))))
    # helai rambut
    for pts in ([(84, 47), (80, 56), (78, 68), (80, 78)], [(90, 45), (86, 52), (84, 62)], [(95, 47), (98, 51)]):
        o.append(("line", "g", list(tp(t, pts))))
    o += face(name, t)
    return o


FACE = """
hhhhHHHoo___
hghhHHHHHo__
hgkKKKKKKo__
hgkKKGGGkKo_
hgkKKKJoKKo_
hgjkKKKkKKKo
hgjkKKKKKkjo
hgjjkKKKgggo
hggggggggggo
_hgghhhhhgo_
__ghhhhhgo__
___oghhgo___
"""


def face(name, t):
    """Wajah profil kanan digambar tangan (12x12 dari x88,y53): alis tebal, mata cekung, hidung, kumis + janggut."""
    ox, oy = t(88, 53)
    o = [("block", (ox, oy), FACE)]
    if name in ("hit_recoil", "death_start", "defeated"):
        o.append(("px", "j", [(ox + 6, oy + 4), (ox + 7, oy + 4)]))
    return o


def make(name):
    regs, t = regions(name)
    return Figure((208, 176), PALETTE, RAMPS, regs, LIGHT, ops(name, t))


def figure() -> Figure:
    return make(os.environ.get("R8_POSE", "idle_a"))
