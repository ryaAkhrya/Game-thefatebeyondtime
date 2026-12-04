"""R5d — Sayap Senja duduk (peta dunia), 3/4 menghadap KIRI, kanvas 128x104, kaki y=100.
Naga muda: duduk tegak seperti kucing besar, leher S, dua tanduk melengkung ke belakang, sayap setengah terlipat tegak
dengan jari sayap & selaput jingga berlekuk, ekor melingkar ke depan berujung sirip sekop. DRAFT / NEEDS_REVIEW."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import PALETTE, RAMPS, bez, ell, tube, wing_membrane  # noqa: E402
from kit.construct import Figure, Light, Region, limb  # noqa: E402

BREATH = 0  # 0/1: frame napas (dada & sayap naik 1 px)


def spine(x, y, h=4, w=3, lean=2):
    """Duri punggung segitiga condong ke belakang (kanan)."""
    return ((x - w / 2, y + 1), (x + lean, y - h), (x + w / 2 + 1, y + 1))


NECK_PTS = [(61, 60), (54, 50), (52, 40), (54, 32), (52, 24), (48, 19)]


def regions(b=BREATH):
    up = -b
    U = lambda pts: tuple((x, y + up) for x, y in pts)
    far_wing = wing_membrane((80, 52 + up), (98, 6 + up), [(120, 10 + up), (126, 26 + up), (124, 42 + up)], 0.55)
    far_arm = tube(U([(78, 54), (88, 28), (98, 6)]), [6, 5, 3])
    near_wing = wing_membrane((70, 54 + up), (88, 8 + up), [(110, 12 + up), (120, 30 + up), (117, 50 + up), (102, 68)], 0.6)
    near_arm = tube(U([(66, 58), (72, 40), (78, 24), (88, 8)]), [10, 8, 6, 4])
    tail_back = tube(bez((92, 82), (118, 82), (117, 98), 7), [13, 12, 11, 10, 10, 9, 9])
    tail_front = tube(bez((117, 97), (100, 103), (70, 99), 8) + [(64, 96)], [9, 8, 8, 7, 6, 5, 4, 4, 3])
    tail_fin = ((68, 98), (62, 89), (55, 88), (54, 92), (58, 98), (64, 101))
    torso = ((58, 50 + up), (70, 52 + up), (82, 57 + up), (93, 67), (100, 80), (99, 93), (88, 99), (70, 99), (60, 93),
             (50, 82), (46, 68), (49, 58 + up))
    haunch = ((72, 72), (84, 68), (95, 72), (100, 82), (98, 93), (90, 97), (78, 96), (70, 90), (68, 80))
    belly = U([(48, 58), (55, 56), (57, 66)]) + ((61, 80), (65, 94), (59, 95), (53, 86), (48, 74), (45, 66))
    neck = tube(U(NECK_PTS), [18, 15, 12, 11, 10, 10])
    neck_belly = tube(U([(53, 60), (47, 50), (46, 41), (48, 33), (46, 26)]), [6, 6, 5, 4, 3])
    skull = ell(46, 18 + up, 10, 8, 20)
    snout = U([(40, 11), (32, 12), (24, 14), (19, 16), (16, 19), (17, 22), (22, 24), (36, 25), (42, 24)])
    brow = U([(34, 11), (42, 9), (48, 11), (44, 14), (36, 14)])
    jaw = U([(42, 23), (32, 25), (22, 24), (20, 26), (26, 29), (36, 30), (46, 28)])
    cheek = U([(44, 22), (54, 20), (60, 24), (56, 26), (52, 29), (46, 29)])
    horn_far = tube(U([(43, 11), (47, 5), (53, 1), (58, 1)]), [4, 3, 2, 1])
    horn_near = tube(U([(48, 12), (55, 7), (62, 4), (69, 4), (72, 6)]), [6, 5, 4, 2, 1])
    shoulder = ell(62, 66, 8, 10, 18, rot=10)
    leg_far = limb((54, 72), (48, 95), 9, 6)
    foot_far = ((42, 95), (51, 94), (53, 100), (41, 100))
    forearm = tube([(63, 72), (61, 84), (57, 94), (56, 97)], [10, 8, 7, 7])
    foot_near = ((49, 95), (59, 94), (62, 100), (48, 100))
    foot_back = ((74, 94), (88, 93), (93, 98), (92, 100), (73, 100))
    spines = [spine(x, y + (up if y < 60 else 0), h, 3, l) for x, y, h, l in
              [(60, 52, 4, 2), (62, 44, 5, 3), (61, 37, 4, 3), (61, 30, 4, 3), (59, 23, 4, 3)
               ]]
    rs = [
        Region("far_wing", "wingfar", far_wing, line="ink", volume=0.3, groups=("farw",)),
        Region("far_arm", "scalefar", far_arm, line="ink", groups=("farw",)),
        Region("horn_far", "horn", horn_far, line="ink", tilt=(0, -0.3)),
        Region("tail_back", "scale", tail_back, line="ink", tilt=(0.2, -0.2), groups=("tail",)),
    ]
    rs += [Region(f"spine{i}", "horn", p, line="ink", tilt=(0, -0.4)) for i, p in enumerate(spines)]
    rs += [
        Region("leg_far", "scalefar", leg_far, line="ink", groups=("legf",)),
        Region("foot_far", "scalefar", foot_far, line="ink", groups=("legf",)),
        Region("torso", "scale", torso, line="ink", tilt=(0.1, -0.2), volume=1.0, groups=("body",)),
        Region("neck", "scale", neck, line="ink", tilt=(0, -0.2), volume=1.0, groups=("body",)),
        Region("haunch", "scale", haunch, line="shade", tilt=(0.2, -0.3), volume=1.0, cast=(0, 1)),
        Region("belly", "belly", belly, line="shade", tilt=(-0.3, 0.1), volume=0.6),
        Region("neck_belly", "belly", neck_belly, line="shade", tilt=(-0.3, 0), volume=0.5),
        Region("foot_back", "scale", foot_back, line="ink", tilt=(0, -0.3)),
        Region("tail_front", "scale", tail_front, line="ink", tilt=(0, -0.4), groups=("tail",)),
        Region("tail_fin", "wing", tail_fin, line="ink", tilt=(0, -0.3), groups=("tail",)),
        Region("shoulder", "scale", shoulder, line="shade", tilt=(-0.2, -0.3), volume=1.0, groups=("legn",)),
        Region("forearm", "scale", forearm, line="ink", tilt=(-0.2, 0), volume=1.0, cast=(1, 1), groups=("legn",)),
        Region("foot_near", "scale", foot_near, line="ink", tilt=(0, -0.4), groups=("legn",)),
        Region("near_wing", "wing", near_wing, line="ink", volume=0.4, tilt=(0.2, -0.2), cast=(1, 1), groups=("nearw",)),
        Region("near_arm", "scale", near_arm, line="ink", tilt=(-0.1, -0.4), groups=("nearw",)),
        Region("cheek", "wing", cheek, line="ink", tilt=(0.2, 0)),
        Region("skull", "scale", skull, line="ink", tilt=(0, -0.3), volume=1.0, cast=(1, 2), groups=("head",)),
        Region("snout", "scale", snout, line=None, tilt=(-0.2, -0.3), groups=("head",)),
        Region("jaw", "scale", jaw, line="shade", tilt=(0, 0.4)),
        Region("brow", "scale", brow, line="shade", tilt=(0, -0.6)),
        Region("horn_near", "horn", horn_near, line="ink", tilt=(0, -0.3)),
    ]
    return rs


def ops(b=BREATH):
    up = -b
    o = []
    W = (88, 8 + up)
    for tip in [(110, 12), (120, 30), (117, 50)]:        # jari sayap tebal 2 px
        t = (tip[0], tip[1] + up)
        o.append(("line", "C", [W, t]))
        o.append(("line", "D", [(W[0] + 1, W[1] + 1), (t[0], t[1] + 1)]))
    o.append(("line", "K", [(98, 6 + up), (120, 10 + up)]))
    o.append(("line", "K", [(98, 6 + up), (126, 26 + up)]))
    o.append(("px", "H", [(87, 5 + up), (88, 4 + up), (86, 6 + up)]))      # cakar ibu jari sayap
    o.append(("px", "I", [(97, 3 + up), (98, 2 + up)]))
    # mata emas berkelopak, alis bertulang
    o.append(("px", "E", [(38, 15 + up), (39, 15 + up), (40, 15 + up)]))
    o.append(("px", "e", [(37, 16 + up), (41, 16 + up)]))
    o.append(("px", "o", [(39, 16 + up), (40, 16 + up)]))
    o.append(("line", "D", [(36, 14 + up), (42, 13 + up)]))
    o.append(("px", "o", [(19, 17 + up), (20, 17 + up)]))                 # lubang hidung
    o.append(("line", "D", [(20, 24 + up), (40, 25 + up)]))               # garis mulut
    o.append(("px", "H", [(25, 25 + up), (30, 25 + up), (35, 26 + up)]))  # taring kecil
    o.append(("line", "K", [(48, 24 + up), (56, 22 + up)]))               # lipatan sirip pipi
    # sisik leher (lengkung kecil di sisi gelap)
    for (x, y) in [(56, 48), (57, 40), (56, 33), (66, 62), (78, 64), (86, 72), (90, 84), (82, 88)]:
        yy = y + (up if y < 56 else 0)
        o.append(("line", "C", [(x, yy), (x + 2, yy + 1)]))
    # bentuk bayangan besar (cahaya kiri-atas): bawah sayap di punggung, sisi kanan paha, bawah rahang, belakang kaki depan
    o.append(("poly", "C", [(70, 56 + up), (84, 60), (96, 70), (100, 80), (98, 72), (90, 64), (80, 58)]))
    o.append(("poly", "C", [(97, 78), (100, 84), (98, 93), (90, 98), (80, 97), (90, 94), (96, 88)]))
    o.append(("poly", "D", [(99, 88), (98, 93), (90, 98), (94, 93)]))
    o.append(("poly", "C", [(70, 98), (78, 96), (88, 98), (70, 99)]))
    o.append(("poly", "C", [(50, 27 + up), (58, 26 + up), (60, 31 + up), (54, 30 + up)]))
    o.append(("line", "o", [(68, 70), (67, 80), (64, 90), (63, 94)]))
    o.append(("line", "C", [(67, 72), (66, 80), (63, 89)]))
    o.append(("poly", "C", [(61, 86), (64, 88), (62, 94), (58, 96)]))
    o.append(("line", "A", [(56, 74), (55, 84), (53, 92)]))            # sorot depan lengan
    o.append(("line", "A", [(74, 72), (80, 69), (88, 69)]))            # sorot atas paha
    o.append(("poly", "C", [(56, 62 + up), (64, 58 + up), (70, 60), (66, 63)]))  # bayangan sayap di bahu
    # cakar kaki
    o.append(("px", "H", [(42, 100), (45, 100), (48, 100), (51, 100), (54, 100), (57, 100), (75, 100), (79, 100), (83, 100)]))
    # pelat perut bersegmen
    for i, y in enumerate((62, 68, 74, 80, 86, 92)):
        o.append(("line", "R", [(47 + i, y), (56 + i * 1, y + 1)]))
    for i, y in enumerate((30, 36, 42, 48, 54)):
        o.append(("line", "R", [(45 - (1 if i in (1, 2) else 0), y + up), (50, y + 1 + up)]))
    return o


def figure() -> Figure:
    return Figure((128, 104), PALETTE, RAMPS, regions(), Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35,
                  local_weight=0.6, bevel=2.5, hi=0.82, shade=0.42), ops())
