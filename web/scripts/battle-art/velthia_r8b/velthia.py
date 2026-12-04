"""R8b — Velthia (C02) battle, tampak samping menghadap KIRI, sel 116x112, kaki y=108 (pivot 58,108). Skill pixel-art, jalur Construct.
Wanita dewasa ramping: rambut cokelat-merah bergelombang sebahu, anting emas, kerah tinggi emas, bahu terbuka, capelet + jubah plum
bertepi emas dengan bros bundar, gaun plum dengan panel depan krem. Tinggi ±88 px (Yaric 94). Cahaya kiri-atas (sisi depan).
Satu fungsi pose -> semua frame (pose digambar ulang, bukan bagian digeser). DRAFT / NEEDS_REVIEW.
render_figure: R8_POSE=idle_a python -I tools/render_figure.py velthia.py OUT NAME
"""
import math
import os

from kit.construct import Figure, Light, Region, limb

PALETTE = {
    "o": "#1a0f16", "q": "#2a1520",
    # kulit
    "K": "#e9c2a3", "k": "#cf9c7f", "j": "#a46f5a", "J": "#6d4436",
    # rambut cokelat-merah
    "H": "#9c5a40", "h": "#7a3f2e", "g": "#592a20", "G": "#3b1a17",
    # plum (jubah, gaun)
    "P": "#7e4a69", "p": "#613453", "m": "#47243e", "M": "#2f152b",
    # emas
    "Y": "#e5c46e", "y": "#c09646", "z": "#8a652d", "Z": "#5b4220",
    # krem panel
    "C": "#efdfc0", "c": "#d3bf99", "b": "#a79170", "B": "#76644b",
    # cahaya sihir
    "W": "#fff6d6", "w": "#f3d98b",
}
RAMPS = {
    "skin": ("K", "K", "k", "j"), "hair": ("H", "h", "g", "G"),
    "plum": ("P", "p", "m", "M"), "plum_far": ("m", "m", "M", "M"), "cape": ("p", "p", "m", "M"),
    "gold": ("Y", "y", "z", "Z"), "cream": ("C", "C", "c", "b"),
}
LIGHT = Light(direction=(-0.6, -0.7, 0.8), global_weight=0.35, local_weight=0.5, bevel=2.5, hi=0.84, shade=0.5)

FOOT, HIP, WAIST, CX = 108, 62, 56, 58
FRAMES = ["idle_a", "idle_b", "anticipation", "cast", "heal", "shield", "summon", "followthrough", "recovery",
          "hit_recoil", "hit_recover", "death_start", "defeated"]

# bahu dekat (sebelum transformasi badan); lengan = (siku, pergelangan) relatif bahu
SHOULDER = (58, 42)
POSES = {
    "idle_a":        dict(lean=0, drop=0, arm=((-1, 11), (-3, 20)), far=None, glow=None, sway=0),
    "idle_b":        dict(lean=0, drop=1, arm=((-1, 11), (-3, 20)), far=None, glow=None, sway=1),
    "anticipation":  dict(lean=3, drop=0, arm=((2, 9), (-4, 5)), far=None, glow=(-6, 3, 1), sway=1),
    "cast":          dict(lean=-3, drop=0, arm=((-9, 2), (-19, 0)), far=None, glow=(-23, -1, 2), sway=-1),
    "heal":          dict(lean=-1, drop=0, arm=((-6, 8), (-13, 5)), far=((-3, 8), (-10, 4)), glow=(-12, -1, 2), sway=0),
    "shield":        dict(lean=-2, drop=0, arm=((-8, 1), (-13, -8)), far=None, glow=(-16, -9, 2), sway=-1),
    "summon":        dict(lean=1, drop=0, arm=((-2, -10), (-5, -20)), far=((3, -11), (2, -21)), glow=(-2, -26, 2), sway=1),
    "followthrough": dict(lean=-1, drop=0, arm=((-6, 8), (-12, 13)), far=None, glow=None, sway=0),
    "recovery":      dict(lean=0, drop=0, arm=((-1, 10), (-4, 17)), far=None, glow=None, sway=0),
    "hit_recoil":    dict(lean=8, drop=1, arm=((5, 8), (11, 13)), far=None, glow=None, sway=2),
    "hit_recover":   dict(lean=3, drop=0, arm=((1, 9), (-4, 5)), far=None, glow=None, sway=1),
    "death_start":   dict(lean=-14, drop=18, arm=((-6, 10), (-10, 24)), far=None, glow=None, sway=-1),
    "defeated":      dict(lean=0, drop=0, arm=((-1, 11), (-3, 20)), far=None, glow=None, sway=0),
}


def body_t(pose):
    """Transformasi badan: condong (geser x sebanding tinggi di atas pinggul) + turun (rok dimampatkan)."""
    lean, drop = pose["lean"], pose["drop"]

    def t(x, y):
        if y <= HIP:
            dx = lean * (HIP - y) / (HIP - 20)
            return (round(x + dx), y + drop)
        k = (FOOT - y) / (FOOT - HIP)  # 1 di pinggul, 0 di kaki
        return (round(x), round(y + drop * k))
    return t


def tp(t, pts):
    return tuple(t(x, y) for x, y in pts)


def regions(name):
    pose = POSES[name]
    t = body_t(pose)
    sway = pose["sway"]
    R = []
    sh = t(*SHOULDER)
    # ---- lengan jauh (di belakang badan; hanya pose dua tangan)
    if pose["far"]:
        fs = (sh[0] + 3, sh[1] + 1)
        (ex, ey), (wx, wy) = pose["far"]
        e, w = (fs[0] + ex, fs[1] + ey), (fs[0] + wx, fs[1] + wy)
        R += [Region("farm_up", "plum_far", limb(fs, e, 3.6, 3.0), groups=("farm",)),
              Region("farm_lo", "plum_far", limb(e, w, 3.0, 2.6), groups=("farm",)),
              Region("fhand", "skin", hand(w, e), line="ink", tilt=(-0.3, 0))]
    # ---- jubah belakang: lebar, mengalir di punggung, ujung bergelombang (ikut berayun)
    cape = [(60, 42), (65, 41), (69, 45), (72, 55), (76, 70), (79 + sway, 86), (81 + sway, 98), (80 + sway, 104), (76 + sway, 101), (72 + sway, 105),
            (68, 101), (65, 84), (64, 62)]
    R.append(Region("cape", "cape", tp(t, cape), line="ink", tilt=(0.3, 0)))
    ko = name == "death_start"
    tl = (lambda x, y: (x, y)) if ko else t   # berlutut: tubuh bawah ditulis langsung (rok tergenang di lantai)
    # ---- sepatu (ujung terlihat di bawah keliman)
    if not ko:
        R.append(Region("shoe_b", "plum_far", tp(t, [(58, 105), (63, 105), (64, 108), (57, 108)]), line="ink"))
        R.append(Region("shoe_f", "plum", tp(t, [(48, 104), (53, 104), (54, 108), (44, 108), (44, 106)]), line="ink", tilt=(0, -0.3)))
    # ---- gaun (rok A-line mengembang ke belakang, keliman bergelombang) + panel krem di depan
    if ko:
        skirt = [(53, 70), (63, 70), (68, 78), (74, 92), (79, 103), (78, 108), (70, 107), (62, 108), (52, 107), (44, 108), (38, 107), (39, 102), (43, 92), (48, 80)]
        panel = [(50, 72), (53, 72), (49, 86), (45, 100), (43, 107), (38, 107), (39, 102), (43, 92), (47, 82)]
    else:
        skirt = [(53, 56), (63, 56), (65, 62), (67, 76), (70, 92), (73, 103), (74, 107), (68, 108), (62, 107), (56, 108), (50, 107), (44, 107),
                 (45, 104), (47, 90), (49, 75), (51, 62)]
        panel = [(51, 62), (54, 62), (52, 80), (50, 96), (49, 106), (44, 106), (45, 104), (47, 90), (49, 75)]
    R.append(Region("skirt", "plum", tp(tl, skirt), line="ink", cast=(0, 1), tilt=(0.1, 0)))
    R.append(Region("panel", "cream", tp(tl, panel), line=None, tilt=(-0.3, 0)))
    # ---- badan (korset plum), bahu terbuka, leher, kerah emas
    torso = [(55, 38), (61, 38), (64, 42), (64, 50), (63, 56), (53, 56), (51, 51), (50, 46), (52, 42)]
    R.append(Region("torso", "plum", tp(t, torso), line="ink", cast=(0, 1), tilt=(-0.1, 0)))
    R.append(Region("shoulder", "skin", tp(t, [(54, 39), (62, 39), (64, 41), (60, 43), (53, 42)]), line="shade", tilt=(0, -0.4)))
    R.append(Region("neck", "skin", tp(t, [(55, 33), (59, 33), (59, 39), (55, 39)]), line="shade", tilt=(0.2, 0.3)))
    R.append(Region("collar", "gold", tp(t, [(54, 35), (60, 35), (60, 38), (54, 38)]), line="ink", tilt=(-0.1, 0)))
    # ---- capelet di atas bahu/lengan atas (tepi emas digambar sebagai op)
    capelet = [(53, 42), (64, 41), (67, 46), (64, 51), (57, 51), (53, 47)]
    R.append(Region("capelet", "cape", tp(t, capelet), line="ink", cast=(0, 1), tilt=(0.05, -0.2)))
    # ---- kepala & rambut bervolume bergelombang (sejumput di depan telinga membingkai wajah)
    head = [(55, 21), (60, 20), (63, 22), (64, 26), (63, 30), (61, 33), (58, 35), (55, 35), (53, 33), (52, 31), (50, 29), (51, 28), (52, 26), (52, 23)]
    R.append(Region("head", "skin", tp(t, head), line="ink", cast=(1, 2), tilt=(-0.25, 0)))
    hair = [(51, 24), (52, 20), (55, 17), (59, 15), (64, 15), (68, 17), (71, 21), (72, 25), (73 + sway, 29), (72 + sway, 33), (73 + sway, 37),
            (71 + sway, 40), (67, 41), (64, 39), (62, 35), (61, 31), (62, 27), (60, 24), (56, 24), (53, 26)]
    R.append(Region("hair", "hair", tp(t, hair), line="ink", cast=(0, 1), tilt=(0.1, -0.35)))
    lock = [(56, 23), (59, 24), (59, 30), (58, 35), (57, 38), (55, 36), (56, 31)]
    R.append(Region("lock", "hair", tp(t, lock), line="shade", groups=("hair",), tilt=(-0.1, 0)))
    # ---- lengan dekat (lengan gaun plum + tangan)
    (ex, ey), (wx, wy) = pose["arm"]
    e, w = (sh[0] + ex, sh[1] + ey), (sh[0] + wx, sh[1] + wy)
    R += [Region("arm_up", "plum", limb(sh, e, 4.2, 3.4), groups=("arm",), line="ink", tilt=(-0.2, 0)),
          Region("arm_lo", "plum", limb(e, w, 3.4, 2.8), groups=("arm",), line="ink", tilt=(-0.2, 0)),
          Region("hand", "skin", hand(w, e), line="ink", cast=(0, 1), tilt=(-0.3, 0))]
    return R, t, (e, w)


def hand(w, e):
    """Tangan 4x4 mengikuti arah lengan bawah."""
    dx, dy = w[0] - e[0], w[1] - e[1]
    n = math.hypot(dx, dy) or 1
    ux, uy = dx / n, dy / n
    cx, cy = w[0] + ux * 2, w[1] + uy * 2
    px, py = -uy, ux
    pts = [(cx - ux * 2 + px * 2, cy - uy * 2 + py * 2), (cx + ux * 2 + px * 1.5, cy + uy * 2 + py * 1.5),
           (cx + ux * 2.5, cy + uy * 2.5), (cx + ux * 2 - px * 1.5, cy + uy * 2 - py * 1.5), (cx - ux * 2 - px * 2, cy - uy * 2 - py * 2)]
    return tuple((round(x), round(y)) for x, y in pts)


def ops(name, t, arm):
    pose = POSES[name]
    o = []
    # tepi emas: keliman rok, garis panel, tepi capelet, tepi jubah belakang
    sway = pose["sway"]
    if name == "death_start":
        o.append(("line", "y", [(39, 106), (44, 107), (52, 106), (62, 107), (70, 106), (77, 107)]))
        o.append(("line", "y", [(53, 73), (49, 86), (45, 100), (43, 106)]))
        for a_, b_ in (((58, 73), (56, 106)), ((63, 74), (68, 106)), ((67, 82), (74, 104))):
            o.append(("line", "m", [a_, b_]))
    else:
        o.append(("line", "y", list(tp(t, [(45, 106), (50, 106), (56, 107), (62, 106), (68, 107), (73, 106)]))))
        o.append(("line", "y", list(tp(t, [(54, 63), (52, 80), (50, 96), (49, 105)]))))
        # lipatan rok: bayangan meruncing dari pinggang ke keliman
        for a_, b_ in (((57, 64), (56, 105)), ((61, 64), (64, 105)), ((64, 70), (70, 104))):
            o.append(("line", "m", list(tp(t, [a_, b_]))))
        o.append(("line", "P", list(tp(t, [(55, 66), (53, 103)]))))
    # tepi emas jubah belakang
    o.append(("line", "z", list(tp(t, [(69, 46), (72, 55), (76, 70), (79 + sway, 86), (81 + sway, 98), (80 + sway, 103)]))))
    # helai rambut (gelombang) dan kilau
    for pts in ([(58, 17), (63, 20), (66, 26), (67, 33)], [(62, 16), (68, 21), (70, 28), (70, 36)], [(55, 19), (59, 21), (61, 26)]):
        o.append(("line", "g", list(tp(t, pts))))
    o.append(("line", "H", list(tp(t, [(56, 18), (60, 17), (64, 17)]))))
    o.append(("line", "y", list(tp(t, [(53, 47), (57, 51), (64, 51), (67, 46)]))))
    o.append(("line", "z", list(tp(t, [(72 + pose["sway"], 104), (76 + pose["sway"], 100)]))))
    # ikat pinggang emas
    o.append(("line", "y", list(tp(t, [(52, 55), (63, 56)]))))
    # bros bundar di capelet
    bx, by = t(55, 45)
    o.append(("px", "Y", [(bx, by - 1), (bx - 1, by), (bx + 1, by), (bx, by + 1)]))
    o.append(("px", "z", [(bx, by)]))
    # anting emas menjuntai di bawah telinga
    ex, ey = t(59, 31)
    o.append(("line", "y", [(ex, ey), (ex, ey + 4)]))
    o.append(("px", "Y", [(ex, ey + 1)]))
    o += face(name, t)
    # cahaya sihir di tangan
    if pose["glow"]:
        sh = t(*SHOULDER)
        gx, gy, r = pose["glow"]
        gx, gy = sh[0] + gx, sh[1] + gy
        o.append(("px", "w", [(gx + dx, gy + dy) for dx in range(-r, r + 1) for dy in range(-r, r + 1) if abs(dx) + abs(dy) == r + 1 or (abs(dx) + abs(dy) <= r and abs(dx) + abs(dy) == r)]))
        o.append(("px", "W", [(gx + dx, gy + dy) for dx in range(-r + 1, r) for dy in range(-r + 1, r) if abs(dx) + abs(dy) < r]))
    return o


FACE = """
____oGHHHhhhhh
___oHHHhhhhhgh
__oHHhhhhghhgh
__oHhgKKjghhgg
__ohKKKKKjghhg
__oKggKKKkjghg
__oKoJKKKkkjhg
_oKKkkKKKKkjgg
_oKKKKKKKKkJgh
_ojKKKKKKkkygh
__oKKKKKKkjYgh
__oKKKKKkkjygg
__oJJKKKkj_Ygg
__oKkKKkjo_ygh
___oKkkjo__zgg
____oojKKo__gg
"""


def face(name, t):
    """Wajah profil kiri digambar tangan (14x16 di x48..61, y19..34): poni tersibak, alis, mata, hidung, bibir, dagu, anting."""
    ox, oy = t(48, 26)
    ox, oy = ox, oy - 7
    o = [("block", (ox, oy), FACE)]
    if name in ("hit_recoil", "death_start", "defeated"):
        o.append(("px", "j", [(ox + 4, oy + 6), (ox + 5, oy + 6)]))   # mata terpejam
        o.append(("px", "J", [(ox + 4, oy + 7)]))
    return o


def make(name):
    regs, t, arm = regions(name)
    return Figure((116, 112), PALETTE, RAMPS, regs, LIGHT, ops(name, t, arm))


def figure() -> Figure:
    return make(os.environ.get("R8_POSE", "idle_a"))
