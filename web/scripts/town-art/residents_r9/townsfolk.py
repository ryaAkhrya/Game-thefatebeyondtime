"""R9 — warga tak bernama (atlas `town_residents`) digambar ulang dengan skill pixel-art (jalur Construct), mengikuti standar NPC bernama:
sel 32x48, kaki di baris 46, dewasa ±44 px, anak ±35 px, kepala besar 15x15 (chibi seperti C05–C09), outline #1c1315, cahaya kiri-atas.
Arah: down (depan), up (belakang), side (menghadap kanan; kiri = flipX di runtime). Idle 2 frame, jalan 4 frame, + frame aktivitas samping.
Atribut varian SAMA dengan generator lama (scripts/town-art/resident-sprites.mjs) agar nama frame & runtime tidak berubah. DRAFT / NEEDS_REVIEW.
"""
import math

from kit.construct import Figure, Light, Region, band, limb

INK = "#1c1315"
SKIN = {"a": ("#e8bf9d", "#c99577", "#9c6a55"), "b": ("#d9a37e", "#b47a5c", "#875443"), "c": ("#b98463", "#94603f", "#6b4130")}
HAIR = {"dark": ("#5a3d31", "#3f2a23", "#2a1b18"), "auburn": ("#9a5638", "#743b27", "#4f261b"), "black": ("#3b3138", "#272026", "#181317"),
        "grey": ("#b8b2a8", "#8c867d", "#615c56"), "blond": ("#d9b25e", "#b08a40", "#7c5f2b")}
CLOTH = {"teal": ("#4f8a86", "#3a6a68", "#284b4b"), "mustard": ("#c9a14a", "#a07a31", "#715420"), "earth": ("#8a6a4a", "#6a4f36", "#4a3626"),
         "slate": ("#6a7a8e", "#4f5d70", "#384252"), "plum": ("#7d5478", "#5e3d5b", "#422a41"), "grass": ("#6f8f4e", "#536e3a", "#3a4f29"),
         "wood": ("#9a6b46", "#784f33", "#553724"), "rose": ("#c47a7a", "#9e5a5c", "#733f43"), "stone": ("#a09a8a", "#7c7668", "#58534a"),
         "brown": ("#6e5038", "#523a28", "#39281c"), "dark": ("#4a4250", "#35303b", "#241f29"), "grey": ("#7f7c80", "#615e63", "#454247"),
         "linen": ("#e6dcc4", "#c4b89c", "#968a70"), "iron": ("#a9b0b8", "#7c848e", "#545b65"), "red": ("#9a4535", "#73302a", "#4e1f1f"),
         "shoe": ("#5a4033", "#3f2c23", "#2a1d18"), "woodprop": ("#a8784c", "#7f5636", "#573a24"), "water": ("#a7c8d6", "#6a9ab0", "#4f7f96")}
LIGHT = Light(direction=(-0.55, -0.7, 0.85), global_weight=0.35, local_weight=0.45, bevel=2.0, hi=0.86, shade=0.5)

VARIANTS = [
    dict(id="porter", skin="a", hair="dark", style="short", tunic="teal", pants="brown", carry="crate"),
    dict(id="vendor", skin="c", hair="auburn", style="bun", tunic="mustard", pants="dark", apron=True, carry="basket", acts=["sort_0", "sort_1"]),
    dict(id="sweeper", skin="b", hair="black", style="cap", tunic="earth", pants="brown", acts=["sweep_0", "sweep_1"]),
    dict(id="guard", skin="a", hair="dark", style="helm", tunic="slate", pants="grey", carry="spear"),
    dict(id="sage", skin="b", hair="grey", style="hood", tunic="plum", pants="dark", robe=True, carry="staff", beard=True),
    dict(id="gardener", skin="a", hair="dark", style="cap", tunic="grass", pants="brown", acts=["hoe_up", "hoe_down", "hoe_rest"]),
    dict(id="drawer", skin="c", hair="black", style="short", tunic="slate", pants="dark", acts=["draw_a", "draw_b", "draw_carry"]),
    dict(id="baker", skin="c", hair="auburn", style="bun", tunic="wood", pants="dark", apron=True, acts=["chat_a", "chat_b", "sort_0", "sort_1"]),
    dict(id="neighbor", skin="b", hair="blond", style="short", tunic="plum", pants="grey", acts=["chat_a", "chat_b"]),
    dict(id="child_red", skin="a", hair="auburn", style="short", tunic="rose", pants="brown", child=True),
    dict(id="farmer", skin="b", hair="dark", style="short", tunic="earth", pants="brown", acts=["hoe_up", "hoe_down", "hoe_rest", "sort_0", "sort_1"]),
    dict(id="drawer_b", skin="a", hair="grey", style="bun", tunic="teal", pants="dark", acts=["draw_a", "draw_b", "draw_carry"]),
    dict(id="villager_a", skin="c", hair="dark", style="short", tunic="wood", pants="earth", acts=["chat_a", "chat_b"]),
    dict(id="villager_b", skin="a", hair="blond", style="bun", tunic="grass", pants="grey", acts=["chat_a", "chat_b"], skirt=True),
    dict(id="child_blue", skin="c", hair="black", style="short", tunic="teal", pants="dark", child=True),
    dict(id="child_tan", skin="b", hair="blond", style="bun", tunic="mustard", pants="brown", child=True, acts=["dry_0", "dry_1"]),
    dict(id="lookout", skin="b", hair="dark", style="cap", tunic="grass", pants="earth", carry="spear"),
    dict(id="dryer", skin="b", hair="auburn", style="bun", tunic="stone", pants="brown", apron=True, acts=["dry_0", "dry_1"], skirt=True),
    dict(id="weaver", skin="c", hair="grey", style="bun", tunic="plum", pants="dark", robe=True),
    dict(id="innkeeper", skin="a", hair="dark", style="bald", tunic="wood", pants="brown", apron=True, beard=True),
    dict(id="bandit_golok", skin="a", hair="dark", style="bald", tunic="wood", pants="dark", mark="bandana"),
    dict(id="bandit_pisau", skin="c", hair="black", style="short", tunic="slate", pants="dark", mark="mask"),
    dict(id="merchant", skin="b", hair="grey", style="cap", tunic="mustard", pants="brown", apron=True, beard=True),
]


CRISIS_VARIANTS = [
    dict(id="porter", skin="a", hair="dark", style="short", tunic="teal", pants="brown", carry="crate"),
    dict(id="vendor", skin="c", hair="auburn", style="bun", tunic="mustard", pants="dark", apron=True, carry="basket"),
    dict(id="sweeper", skin="b", hair="black", style="cap", tunic="earth", pants="brown", carry="broom"),
    dict(id="citizen_a", skin="a", hair="blond", style="short", tunic="grass", pants="dark", carry="sack"),
    dict(id="citizen_b", skin="c", hair="black", style="bun", tunic="rose", pants="grey", skirt=True),
    dict(id="citizen_c", skin="b", hair="grey", style="bald", tunic="stone", pants="earth", carry="sack", beard=True),
    dict(id="guard", skin="a", hair="dark", style="helm", tunic="slate", pants="grey", carry="spear"),
    dict(id="noble_a", skin="c", hair="blond", style="short", tunic="plum", pants="dark", robe=True, trim=True),
    dict(id="noble_b", skin="b", hair="grey", style="bun", tunic="teal", pants="dark", robe=True, trim=True),
]


def palette_for(v):
    """Palet per varian: kunci huruf tetap, nilai dari material varian."""
    p = {"o": INK}
    mats = {"skin": SKIN[v["skin"]], "hair": HAIR[v["hair"]], "tunic": CLOTH[v["tunic"]], "pants": CLOTH[v["pants"]],
            "linen": CLOTH["linen"], "iron": CLOTH["iron"], "red": CLOTH["red"], "shoe": CLOTH["shoe"], "wood": CLOTH["woodprop"],
            "water": CLOTH["water"], "gold": CLOTH["mustard"], "sack": ("#b49c76", "#8f7856", "#66543b"), "cap": CLOTH[v["pants"]] if v.get("style") == "cap" else CLOTH["brown"], "hood": CLOTH[v["tunic"]]}
    keys = {"skin": "KkJ", "hair": "HhG", "tunic": "TtU", "pants": "PpQ", "linen": "LlM", "iron": "IiN", "red": "RrE",
            "shoe": "SsZ", "wood": "WwV", "water": "AaB", "cap": "CcD", "hood": "FfX", "gold": "Yyn", "sack": "Omq"}
    ramps = {}
    for m, (hi, base, sh) in mats.items():
        k = keys[m]
        p[k[0]], p[k[1]], p[k[2]] = hi, base, sh
        ramps[m] = (k[0], k[0], k[1], k[2])
    # material sisi jauh (kaki/lengan belakang): satu tingkat lebih gelap
    for m in ("tunic", "pants", "shoe", "skin"):
        k = keys[m]
        ramps[m + "_far"] = (k[1], k[1], k[2], k[2])
    return p, ramps


# ------------------------------------------------------------------ pose
def walk_phase(state, i):
    """Kembalikan (angkat kaki kiri, angkat kaki kanan, bob, ayun lengan s [-1..1])."""
    if state == "idle":
        return 0, 0, (0 if i == 0 else 1), 0.0
    return [(0, 2, 0, 1.0), (0, 0, -1, 0.0), (2, 0, 0, -1.0), (0, 0, -1, 0.0)][i]


def child_t(v):
    """Anak: kepala tetap, badan & kaki dimampatkan (17..46 -> 17..35), lalu digeser ke bawah agar kaki di baris 46."""
    if not v.get("child"):
        return lambda x, y: (x, y)
    k, top = 0.52, 17

    def t(x, y):
        yy = y if y <= top else top + (y - top) * k
        return (x, yy + (46 - (top + (46 - top) * k)))
    return t


def T(t, pts, dy=0):
    return tuple((round(t(x, y + dy)[0]), round(t(x, y + dy)[1])) for x, y in pts)


# ------------------------------------------------------------------ kepala & rambut
def head_regions(v, view, b, t):
    R, o = [], []
    hy = 3 + b
    style = v["style"]
    if view == "side":
        R.append(Region("head", "skin", T(t, [(11, 4), (19, 3), (22, 6), (23, 10), (24, 12), (23, 13), (22, 16), (18, 18), (13, 17), (10, 13), (10, 7)], b), line="ink", cast=(0, 1), tilt=(0.2, 0)))
    else:
        R.append(Region("head", "skin", T(t, [(10, 3), (22, 17)], b), line="ink", ellipse=True, cast=(0, 1), tilt=(0, 0)))
    if style in ("short", "bun") or (style == "bald" and False):
        if view == "down":
            hair = [(9, 12), (9, 6), (11, 2), (16, 1), (21, 2), (23, 6), (23, 12), (22, 10), (21, 7), (19, 8), (18, 6), (16, 8), (14, 6), (13, 8), (11, 7), (10, 11)]
        elif view == "up":
            hair = [(9, 13), (9, 6), (11, 2), (16, 1), (21, 2), (23, 6), (23, 13), (21, 16), (19, 15), (16, 17), (13, 15), (11, 16)]
        else:
            hair = [(9, 13), (9, 6), (12, 2), (17, 1), (22, 3), (24, 7), (23, 9), (20, 7), (17, 8), (15, 10), (14, 14), (12, 15)]
        R.append(Region("hair", "hair", T(t, hair, b), line="ink", cast=(0, 1), tilt=(0, -0.35)))
        if style == "bun":
            bx = 20 if view == "side" else 16
            R.append(Region("bun", "hair", T(t, [(bx - 3, -1), (bx + 3, 4)], b), line="ink", ellipse=True, tilt=(0, -0.4)))
    if view == "up" and style in ("cap", "helm", "hood"):
        # tampak belakang: tengkuk tertutup rambut (tidak ada kulit wajah di bawah topi/helm)
        R.append(Region("backhair", "hair", T(t, [(10, 7), (22, 7), (22, 14), (19, 16), (16, 17), (13, 16), (10, 14)], b), line="ink", tilt=(0, 0.2)))
    if style == "cap":
        cap = [(8, 9), (8, 5), (11, 1), (21, 1), (24, 5), (24, 9)] if view != "side" else [(9, 9), (9, 5), (12, 1), (20, 1), (23, 4), (27, 7), (23, 8)]
        if view != "up":
            R.append(Region("capfringe", "hair", T(t, [(9, 11), (9, 8), (23, 8), (23, 11), (21, 10), (11, 10)] if view == "down" else [(9, 13), (9, 8), (14, 8), (13, 14)], b), line="ink"))
        R.append(Region("cap", "cap", T(t, cap, b), line="ink", cast=(0, 1), tilt=(0, -0.35)))
    if style == "helm":
        helm = [(8, 11), (8, 5), (11, 1), (21, 1), (24, 5), (24, 11), (22, 9), (10, 9)] if view != "side" else [(9, 12), (9, 5), (12, 1), (20, 1), (23, 4), (24, 9), (22, 9), (13, 9), (12, 13)]
        R.append(Region("helm", "iron", T(t, helm, b), line="ink", cast=(0, 1), tilt=(0, -0.35)))
        o.append(("line", "N", list(T(t, [(9, 9), (23, 9)] if view != "side" else [(12, 9), (23, 9)], b))))
    elif style == "hood":
        hood = [(7, 17), (7, 6), (11, 1), (21, 1), (25, 6), (25, 17), (22, 14), (22, 8), (10, 8), (10, 14)] if view == "down" else \
            ([(7, 18), (7, 6), (11, 1), (21, 1), (25, 6), (25, 18)] if view == "up" else [(8, 18), (8, 6), (12, 1), (20, 1), (24, 5), (24, 8), (17, 8), (14, 12), (14, 18)])
        R.append(Region("hood", "hood", T(t, hood, b), line="ink", cast=(0, 1), tilt=(0, -0.3)))
    elif style == "bald":
        if view == "down":
            R += [Region("hl", "hair", T(t, [(8, 8), (10, 8), (10, 13), (8, 12)], b), line="ink"), Region("hr", "hair", T(t, [(22, 8), (24, 8), (24, 12), (22, 13)], b), line="ink")]
        elif view == "up":
            R.append(Region("hb", "hair", T(t, [(8, 9), (24, 9), (23, 15), (16, 17), (9, 15)], b), line="ink", tilt=(0, 0.2)))
        else:
            R.append(Region("hb", "hair", T(t, [(9, 8), (13, 8), (14, 14), (11, 15), (9, 12)], b), line="ink"))
    # janggut (pria tua / pemilik penginapan / pedagang)
    if v.get("beard") and view != "up":
        beard = [(11, 13), (21, 13), (21, 16), (18, 19), (14, 19), (11, 16)] if view == "down" else [(16, 13), (23, 13), (23, 16), (20, 19), (16, 18)]
        R.append(Region("beard", "hair", T(t, beard, b), line="shade", tilt=(0, 0.2)))
    return R, o


def face_ops(v, view, b, t, blink=False):
    if view == "up":
        return []
    o = []
    P = lambda x, y: T(t, [(x, y)], b)[0]
    if view == "down":
        for ex in (12, 19):
            o.append(("px", "k" if blink else "o", [P(ex, 11), P(ex + 1, 11)]))
            if not blink:
                o.append(("px", "o", [P(ex, 12)]))
                o.append(("px", "J", [P(ex + 1, 12)]))
        o.append(("px", "k", [P(11, 14), P(21, 14)]))                  # pipi
        o.append(("px", "J", [P(16, 15)]))                              # mulut
        o.append(("px", "k", [P(16, 13)]))                              # hidung
    else:
        o.append(("px", "k" if blink else "o", [P(20, 11)]))
        if not blink:
            o.append(("px", "o", [P(20, 12)]))
        o.append(("px", "k", [P(19, 14)]))
        o.append(("px", "J", [P(22, 15)]))
    if v.get("mark") == "mask":
        mk = [(11, 13), (21, 13), (21, 17), (11, 17)] if view == "down" else [(17, 13), (24, 13), (24, 17), (17, 17)]
        o.append(("poly", "r", list(T(t, mk, b))))
        o.append(("line", "E", list(T(t, [mk[3], mk[2]], b))))
    if v.get("mark") == "bandana":
        bd = [(8, 7), (24, 7), (24, 9), (8, 9)] if view != "side" else [(9, 7), (24, 7), (24, 9), (9, 9)]
        o.append(("poly", "R", list(T(t, bd, b))))
        o.append(("line", "r", list(T(t, [bd[3], bd[2]], b))))
        if view != "down":
            kx = 7 if view == "side" else 15
            o.append(("poly", "r", list(T(t, [(kx, 8), (kx + 2, 8), (kx + 1, 12), (kx - 1, 11)], b))))
    return o


# ------------------------------------------------------------------ badan
def body_regions(v, view, state, i, t, act=None):
    lk, rk, b, s = walk_phase(state, i)
    R, o = [], []
    robe, apron, skirt = v.get("robe"), v.get("apron"), v.get("skirt")
    if view in ("down", "up"):
        front = view == "down"
        # lengan di belakang badan untuk tampak belakang digambar setelah badan; tampak depan juga (lengan di sisi badan)
        # kaki
        for side_, (x0, lift) in (("l", (12, lk)), ("r", (17, rk))):
            if not robe:
                R.append(Region(f"leg_{side_}", "pants", T(t, [(x0, 32), (x0 + 3, 32), (x0 + 3, 43 - lift), (x0, 43 - lift)], b * 0), line="ink", groups=("legs",)))
            sx = x0 - 1 if side_ == "l" else x0
            R.append(Region(f"shoe_{side_}", "shoe", T(t, [(sx, 43 - lift), (sx + 4, 43 - lift), (sx + 4, 46 - lift), (sx, 46 - lift)]), line="ink", tilt=(0, -0.3)))
        # badan / tunik (+ jubah, rok)
        hem = 44 if robe else (38 if skirt else 33)
        tunic = [(11, 18), (21, 18), (23, 21), (23, hem - 1), (21, hem), (16, hem + 1), (11, hem), (9, hem - 1), (9, 21)]
        R.append(Region("tunic", "tunic", T(t, tunic, b if not robe else 0), line="ink", cast=(0, 1)))
        R.append(Region("neck", "skin", T(t, [(14, 16), (18, 16), (18, 19), (14, 19)], b), line="shade"))
        if not robe and not skirt:
            R.append(Region("belt", "pants", T(t, band(9, 23, 29, 2, 1), b), line="shade"))
        if front and not robe:
            o.append(("line", "t", list(T(t, [(13, 19), (16, 21), (19, 19)], b))))           # kerah V
            if not apron:
                o += [("px", "U", [T(t, [(16, y)], b)[0]]) for y in (23, 26)]               # kancing
            o.append(("line", "U", list(T(t, [(11, 22), (11, 31)], b))))                    # lipatan sisi
        if robe and v.get("trim"):
            o.append(("line", "y", list(T(t, [(9, 43), (16, 44), (23, 43)], 0))))
            if front:
                o.append(("line", "Y", list(T(t, [(16, 20), (16, 43)], 0))))
        if robe and front and not v.get("trim"):
            o.append(("line", "U", list(T(t, [(16, 22), (16, 43)], 0))))
            o.append(("line", "t", list(T(t, [(12, 26), (11, 42)], 0))))
        if apron and front:
            R.append(Region("apron", "linen", T(t, [(11, 22), (21, 22), (22, 36), (16, 37), (10, 36)], b), line="shade", tilt=(0, 0)))
            o.append(("line", "l", list(T(t, [(11, 22), (13, 18)], b))))
            o.append(("line", "l", list(T(t, [(21, 22), (19, 18)], b))))
        if apron and not front:
            o.append(("line", "l", list(T(t, [(8, 27), (24, 27)], b))))
            o.append(("line", "l", list(T(t, [(16, 27), (16, 31)], b))))
        # lengan + tangan (ayun: depan = tangan turun sedikit & ke tengah)
        for side_, sh, d in (("l", (10, 20), -1), ("r", (22, 20), 1)):
            sw = s if side_ == "l" else -s
            hand = (sh[0] + d * 1, 30 + round(sw) + b)
            R.append(Region(f"arm_{side_}", "tunic", limb((sh[0], sh[1] + b), (hand[0], hand[1] - 2), 3.2, 2.6), line="ink", groups=(f"a{side_}",), tilt=(d * 0.2, 0)))
            R.append(Region(f"hand_{side_}", "skin", T(t, [(hand[0] - 1, hand[1] - 2), (hand[0] + 1, hand[1] - 2), (hand[0] + 2, hand[1]), (hand[0], hand[1] + 1), (hand[0] - 2, hand[1])]), line="ink"))
        return R, o, b
    # ---------------- tampak samping (menghadap kanan)
    ns = s
    # kaki: belakang (jauh) lalu depan (dekat)
    feet = {"far": 16 - round(3 * ns), "near": 16 + round(3 * ns)} if state == "walk" else {"far": 15, "near": 17}
    lifts = {"far": rk if state == "walk" else 0, "near": lk if state == "walk" else 0}
    for nm in ("far", "near"):
        fx, lift = feet[nm], lifts[nm]
        mat = "pants_far" if nm == "far" else "pants"
        if not robe:
            R.append(Region(f"leg_{nm}", mat, limb((16, 32), (fx, 43 - lift), 4.6, 3.8), line="ink", groups=(f"l{nm}",)))
        R.append(Region(f"shoe_{nm}", "shoe_far" if nm == "far" else "shoe", T(t, [(fx - 2, 42 - lift), (fx + 2, 42 - lift), (fx + 4, 44 - lift), (fx + 4, 46 - lift), (fx - 2, 46 - lift)]), line="ink", tilt=(0, -0.3)))
    hem = 44 if robe else (38 if skirt else 33)
    tunic = [(12, 18), (19, 18), (21, 21), (22, hem - 1), (20, hem), (12, hem), (10, hem - 1), (11, 21)]
    R.append(Region("tunic", "tunic", T(t, tunic, b if not robe else 0), line="ink", cast=(0, 1)))
    R.append(Region("neck", "skin", T(t, [(14, 16), (18, 16), (18, 19), (14, 19)], b), line="shade"))
    if not robe and not skirt:
        R.append(Region("belt", "pants", T(t, band(10, 22, 29, 2, 1), b), line="shade"))
    if apron:
        R.append(Region("apron", "linen", T(t, [(18, 21), (22, 22), (23, 36), (19, 36)], b), line="shade"))
        o.append(("line", "l", list(T(t, [(18, 21), (15, 18)], b))))
    # lengan dekat (aktivitas memberi posisi tangan sendiri)
    sh = (15, 20 + b)
    if act is not None:
        hand = (act[0], act[1] + b)
    else:
        hand = (15 + round(4 * -ns), 30 + b)
    elbow = ((sh[0] + hand[0]) / 2 - 1, (sh[1] + hand[1]) / 2 + 1)
    R.append(Region("arm_up", "tunic", limb(sh, elbow, 3.8, 3.2), line="ink", groups=("arm",)))
    R.append(Region("arm_lo", "tunic", limb(elbow, hand, 3.2, 2.8), line="ink", groups=("arm",)))
    R.append(Region("hand", "skin", T(t, [(hand[0] - 1, hand[1] - 1), (hand[0] + 2, hand[1] - 1), (hand[0] + 2, hand[1] + 2), (hand[0] - 1, hand[1] + 2)]), line="ink"))
    return R, o, b


# ------------------------------------------------------------------ bawaan & aktivitas
def carry_regions(v, view, b, t):
    c = v.get("carry")
    R = []
    if c == "crate":
        box = {"down": [(9, 21), (23, 21), (23, 30), (9, 30)], "side": [(17, 21), (26, 21), (26, 29), (17, 29)], "up": [(9, 24), (23, 24), (23, 27), (9, 27)]}[view]
        R.append(Region("crate", "wood", T(t, box, b), line="ink", cast=(0, 1), tilt=(0, -0.3)))
    elif c == "basket" and view != "up":
        bx = (21, 27) if view == "down" else (18, 26)
        R.append(Region("basket", "wood", T(t, [(bx[0], 26), (bx[0] + 7, 26), (bx[0] + 6, 32), (bx[0] + 1, 32)], b), line="ink", tilt=(0, -0.3)))
    elif c == "sack":
        sk = {"down": [(18, 13), (26, 13), (27, 19), (24, 23), (18, 21)], "side": [(8, 14), (14, 13), (15, 21), (11, 24), (7, 21)], "up": [(17, 12), (25, 12), (26, 19), (22, 23), (16, 20)]}[view]
        R.append(Region("sack", "sack", T(t, sk, b), line="ink", cast=(0, 1), tilt=(0, -0.3)))
    elif c == "broom":
        x = {"down": 25, "side": 23, "up": 7}[view]
        R.append(Region("pole", "wood", T(t, [(x, 12), (x + 1, 12), (x + 1, 40), (x, 40)]), line="ink"))
        R.append(Region("bristle", "cap", T(t, [(x - 2, 40), (x + 3, 40), (x + 4, 45), (x - 3, 45)]), line="ink"))
    elif c in ("spear", "staff"):
        x = {"down": 25, "side": 23, "up": 7}[view]
        top = 0 if c == "spear" else 5
        R.append(Region("pole", "wood", T(t, [(x, top + 3), (x + 1, top + 3), (x + 1, 45), (x, 45)]), line="ink"))
        if c == "spear":
            R.append(Region("tip", "iron", T(t, [(x, 0), (x + 2, 3), (x + 1, 5), (x - 1, 3)]), line="ink"))
        else:
            R.append(Region("knob", "wood", T(t, [(x - 1, 2), (x + 3, 6)]), line="ink", ellipse=True))
    return R


def act_spec(name):
    """Aktivitas (tampak samping): posisi tangan + region/ops bawaan. Koordinat mengikuti generator lama."""
    props, ops = [], []
    if name == "hoe_up":
        hand = (19, 11); props = [("pole", "wood", limb((12, 3), (22, 17), 2, 2)), ("blade", "iron", ((8, 1), (14, 1), (14, 4), (9, 4)))]
    elif name == "hoe_down":
        hand = (20, 21); props = [("pole", "wood", limb((19, 21), (27, 41), 2, 2)), ("blade", "iron", ((25, 41), (29, 41), (29, 45), (25, 45)))]
    elif name == "hoe_rest":
        hand = (21, 22); props = [("pole", "wood", limb((23, 15), (23, 42), 2, 2)), ("blade", "iron", ((21, 42), (28, 42), (28, 45), (21, 45)))]
    elif name == "draw_a":
        hand = (21, 11); ops = [("line", "w", [(22, 0), (22, 12)])]
    elif name == "draw_b":
        hand = (21, 19); ops = [("line", "w", [(22, 0), (22, 20)])]
    elif name == "draw_carry":
        hand = (20, 25); props = [("bucket", "wood", ((19, 29), (27, 29), (26, 37), (20, 37)))]; ops = [("line", "a", [(20, 30), (25, 30)])]
    elif name == "chat_a":
        hand = (17, 23)
    elif name == "chat_b":
        hand = (21, 13)
    elif name in ("sweep_0", "sweep_1"):
        k = 0 if name == "sweep_0" else 3
        hand = (19 + (name == "sweep_1"), 22 - (name == "sweep_1"))
        props = [("pole", "wood", limb((18, 15), (24 + k, 41), 2, 2)), ("broom", "cap", ((21 + k, 41), (29 + k, 41), (30 + k, 45), (20 + k, 45)))]
    elif name in ("sort_0", "sort_1"):
        hand = (19, 21) if name == "sort_0" else (21, 17)
        props = [("basket", "wood", ((17, 23), (28, 23), (27, 30), (18, 30)))]
        ops = [("px", "R", [(20, 22), (21, 22)]), ("px", "T", [(24, 22), (25, 22)])]
        if name == "sort_1":
            ops.append(("px", "R", [(23, 16)]))
    elif name in ("dry_0", "dry_1"):
        hand = (20, 16) if name == "dry_0" else (20, 14)
        pts = ((21, 13), (29, 12), (30, 24), (22, 25)) if name == "dry_1" else ((21, 15), (28, 16), (28, 28), (21, 27))
        props = [("cloth", "linen", pts)]
    else:
        raise KeyError(name)
    return hand, props, ops


# ------------------------------------------------------------------ figur
def make(v, view, state, i, act=None):
    """state: 'idle' | 'walk' | 'act'. view: down|up|side. Aktivitas selalu tampak samping."""
    t = lambda x, y: (x, y)          # dibangun dalam ruang dewasa; transformasi anak diterapkan sekali di akhir
    pal, ramps = palette_for(v)
    hand_act, props, aops = (None, [], [])
    if state == "act":
        hand_act, props, aops = act_spec(act)
        view = "side"
    st = "idle" if state == "act" else state
    body, bops, b = body_regions(v, view, st, i, t, act=hand_act)
    head, hops = head_regions(v, view, b, t)
    regs = []
    if view == "up":
        regs += carry_regions(v, view, b, t) if v.get("carry") in ("spear", "staff", "broom") else []
        regs += body + head
        regs += [] if v.get("carry") in ("spear", "staff", "broom") else carry_regions(v, view, b, t)
    else:
        if view == "side" and state != "act":
            regs += [r for r in carry_regions(v, view, b, t) if v.get("carry") in ("spear", "staff", "broom", "sack")]
        # tampak depan/samping: badan, kepala, lalu lengan sudah di dalam body; bawaan di depan
        arms = [r for r in body if r.name.startswith(("arm", "hand"))]
        torso = [r for r in body if not r.name.startswith(("arm", "hand"))]
        regs += torso + head
        if state != "act" and v.get("carry") not in ("spear", "staff", "broom") and not (view == "side" and v.get("carry") == "sack"):
            regs += carry_regions(v, view, b, t)
        for nm, mat, shape in props:
            regs.append(Region(f"p_{nm}", mat, T(t, shape, b if nm in ("basket", "bucket", "cloth") else 0), line="ink", tilt=(0, -0.2)))
        regs += arms
        if view == "down" and v.get("carry") in ("spear", "staff", "broom"):
            regs += carry_regions(v, view, b, t)
    ops = bops + hops + face_ops(v, view, b, t, blink=(state == "idle" and i == 1 and view != "up"))
    ops += [(k, key, list(T(t, pts, b))) for k, key, pts in aops]
    ct = child_t(v)
    if v.get("child"):
        from dataclasses import replace
        regs = [replace(r, shape=tuple((round(ct(x, y)[0]), round(ct(x, y)[1])) for x, y in r.shape)) for r in regs]
        ops = [(k, key, [(round(ct(x, y)[0]), round(ct(x, y)[1])) for x, y in pts]) for k, key, pts in ops]
    return Figure((32, 48), pal, ramps, regs, LIGHT, ops)


def frame_list(v):
    """(nama frame, view, state, i, act) sesuai kontrak atlas lama."""
    out = []
    for view in ("down", "side", "up"):
        out += [(f"res_{v['id']}_idle_{view}_{i}", view, "idle", i, None) for i in range(2)]
        out += [(f"res_{v['id']}_walk_{view}_{i}", view, "walk", i, None) for i in range(4)]
    for a in v.get("acts", []):
        out.append((f"res_{v['id']}_{a}", "side", "act", 0, a))
    return out


def finalize(im, ref=None):
    """Kontrak atlas: kaki (baris terbawah) di y=46, tidak ada piksel di baris 0 (outline dipindah ke baris 1),
    dan idle frame 1 = napas badan atas saja: baris >= 36 disalin dari idle frame 0 (kaki tidak bergerak)."""
    from PIL import Image
    bb = im.getbbox()
    if bb and bb[3] != 47:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.alpha_composite(im, (0, 47 - bb[3])); im = sh
    px = im.load()
    for x in range(im.width):
        if px[x, 0][3]:
            px[x, 1] = px[x, 0]
            px[x, 0] = (0, 0, 0, 0)
    if ref is not None:
        im.paste(ref.crop((0, 36, 32, 48)), (0, 36))
    return im
