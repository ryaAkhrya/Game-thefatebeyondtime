"""R5d — Sayap Senja terbang, samping menghadap KANAN, kanvas 160x120. POSE = 'up' | 'mid' | 'down' (kepakan).
Badan memanjang, leher menjulur ke depan, kepala sedikit menunduk, kaki terlipat, ekor berujung sirip menjuntai di belakang.
DRAFT / NEEDS_REVIEW."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import PALETTE, RAMPS, bez, ell, tube, wing_membrane  # noqa: E402
from kit.construct import Figure, Light, Region  # noqa: E402

POSE = "mid"
OY = 16  # geser semua ke bawah agar ujung sayap atas muat
S = (88, 46)     # bahu sayap dekat
ROOT = (62, 52)  # pangkal belakang selaput (pinggul)
WINGS = {  # (siku, pergelangan, ujung jari) relatif ke bahu
    "up": ((6, -24), (0, -52), [(-22, -50), (-40, -40), (-52, -24), (-48, -8)]),
    "mid": ((12, -10), (22, -22), [(-12, -34), (-38, -32), (-58, -22), (-60, -8)]),
    "down": ((10, 10), (14, 26), [(2, 48), (-18, 50), (-34, 42), (-40, 26)]),
}
BOB = {"up": 2, "mid": 0, "down": -2}  # badan naik saat sayap mengayun ke bawah


def _wing(pose, dx=0, dy=0):
    (ex, ey), (wx, wy), tips = WINGS[pose]
    sh = (S[0] + dx, S[1] + dy + BOB[pose])
    return sh, (sh[0] + ex, sh[1] + ey), (sh[0] + wx, sh[1] + wy), [(sh[0] + tx, sh[1] + ty) for tx, ty in tips]


def regions(pose=None):
    pose = pose or POSE
    b = BOB[pose]
    B = lambda pts: tuple((x, y + b) for x, y in pts)
    fsh, fel, fwr, ftips = _wing(pose, 8, -5)
    sh, el, wr, tips = _wing(pose)
    froot = (ROOT[0] + 8, ROOT[1] - 5 + b)
    far_wing = wing_membrane(fsh, fwr, [(x + 4, y - 2) for x, y in ftips], 0.5, root=froot, elbow=fel)
    far_arm = tube([fsh, fel, fwr], [7, 5, 3])
    near_wing = wing_membrane(sh, wr, tips, 0.5, root=(ROOT[0], ROOT[1] + b), elbow=el)
    near_arm = tube([(sh[0] - 1, sh[1] + 2), el, wr], [10, 7, 4])
    torso = ell(80, 54 + b, 24, 12, 24, rot=-6)
    belly = B(((62, 60), (78, 62), (96, 58), (100, 55), (96, 63), (80, 66), (64, 64)))
    neck = tube(B([(94, 52), (106, 45), (116, 40), (124, 38)]), [18, 13, 10, 9])
    neck_belly = tube(B([(98, 56), (108, 49), (118, 45), (124, 43)]), [5, 4, 4, 3])
    skull = ell(128, 37 + b, 9, 7, 18)
    snout = B(((132, 32), (140, 33), (147, 35), (151, 38), (150, 41), (144, 43), (132, 43)))
    jaw = B(((132, 42), (146, 43), (148, 45), (140, 47), (130, 46)))
    brow = B(((124, 31), (132, 30), (138, 33), (132, 34)))
    cheek = B(((118, 40), (124, 40), (128, 44), (122, 46), (116, 46)))
    horn_far = tube(B([(126, 31), (121, 25), (115, 22), (110, 22)]), [4, 3, 2, 1])
    horn_near = tube(B([(124, 33), (118, 27), (111, 24), (104, 24), (101, 26)]), [6, 5, 4, 2, 1])
    tail = tube(B(bez((60, 56), (34, 66), (10, 54), 10)), [14, 12, 11, 9, 8, 7, 6, 5, 4, 3])
    fin = B(((14, 55), (6, 48), (2, 54), (5, 60), (12, 60)))
    leg_back = tube(B([(68, 64), (64, 70), (57, 73), (52, 73)]), [7, 6, 5, 4])
    leg_front = tube(B([(96, 58), (100, 65), (96, 69), (91, 69)]), [7, 5, 4, 3])
    leg_back_far = tube(B([(72, 60), (77, 67), (72, 70)]), [7, 5, 4])
    spines = [((x - 2, y + b + 1), (x - 3, y + b - 3), (x + 2, y + b + 1)) for x, y in
              [(104, 41), (112, 36), (119, 33), (74, 42), (64, 44), (50, 52), (40, 54), (30, 54)]]
    thigh = ell(66, 60 + b, 8, 7, 16, rot=20)
    rs = [
        Region("far_wing", "wingfar", far_wing, line="ink", volume=0.3, groups=("farw",)),
        Region("far_arm", "scalefar", far_arm, line="ink", groups=("farw",)),
        Region("leg_back_far", "scalefar", leg_back_far, line="ink"),
        Region("horn_far", "horn", horn_far, line="ink", tilt=(0, -0.3)),
        Region("tail", "scale", tail, line="ink", tilt=(0, -0.4), volume=1.0, groups=("body",)),
        Region("fin", "wing", fin, line="ink", groups=("body",)),
        Region("torso", "scale", torso, line="ink", tilt=(0, -0.3), volume=1.0, groups=("body",)),
        Region("neck", "scale", neck, line="ink", tilt=(0, -0.3), volume=1.0, groups=("body",)),
        Region("belly", "belly", belly, line="shade", tilt=(0, 0.6), volume=0.5),
        Region("neck_belly", "belly", neck_belly, line="shade", tilt=(0, 0.5), volume=0.5),
        Region("leg_back", "scale", leg_back, line="ink", tilt=(0, 0.2), groups=("legb",)),
        Region("thigh", "scale", thigh, line="shade", tilt=(0, -0.2), volume=1.0, cast=(0, 1), groups=("legb",)),
        Region("leg_front", "scale", leg_front, line="ink", tilt=(0, 0.2)),
        Region("cheek", "wing", cheek, line="ink", tilt=(0.2, 0)),
        Region("skull", "scale", skull, line="ink", tilt=(0, -0.3), volume=1.0, cast=(-1, 2), groups=("head",)),
        Region("snout", "scale", snout, line=None, tilt=(0.2, -0.3), groups=("head",)),
        Region("jaw", "scale", jaw, line="shade", tilt=(0, 0.5)),
        Region("brow", "scale", brow, line="shade", tilt=(0, -0.6)),
        Region("horn_near", "horn", horn_near, line="ink", tilt=(0, -0.3)),
        *[Region(f"spine{i}", "horn", p, line="ink", tilt=(0, -0.4)) for i, p in enumerate(spines)],
        Region("near_wing", "wing", near_wing, line="ink", volume=0.4, tilt=(0, -0.3 if pose != "down" else 0.3),
               groups=("nearw",)),
        Region("near_arm", "scale", near_arm, line="ink", tilt=(0, -0.4), groups=("nearw",)),
    ]
    return [Region(r.name, r.material, tuple((x, y + OY) for x, y in r.shape), line=r.line, volume=r.volume, cast=r.cast,
                   groups=r.groups, tilt=r.tilt) for r in rs]


def ops(pose=None):
    pose = pose or POSE
    b = BOB[pose]
    o = []
    sh, el, wr, tips = _wing(pose)
    for t in tips[:3]:
        o.append(("line", "C", [wr, t]))
        o.append(("line", "D", [(wr[0], wr[1] + 1), (t[0], t[1] + 1)]))
    fsh, fel, fwr, ftips = _wing(pose, 8, -5)
    for t in ftips[:3]:
        o.append(("line", "K", [fwr, (t[0] + 4, t[1] - 2)]))
    o.append(("px", "H", [(wr[0] + 1, wr[1] - 1), (wr[0] + 2, wr[1] - 2)]))
    # mata, alis, hidung, mulut
    o.append(("px", "E", [(135, 35 + b), (136, 35 + b), (137, 35 + b)]))
    o.append(("px", "o", [(136, 36 + b), (135, 36 + b)]))
    o.append(("px", "e", [(134, 36 + b), (138, 36 + b)]))
    o.append(("line", "D", [(133, 34 + b), (139, 33 + b)]))
    o.append(("px", "o", [(148, 37 + b), (149, 37 + b)]))
    o.append(("line", "D", [(134, 43 + b), (149, 42 + b)]))
    o.append(("px", "H", [(140, 43 + b), (145, 43 + b)]))
    # pelat perut, cakar
    for x in (68, 74, 80, 86, 92):
        o.append(("line", "R", [(x, 61 + b), (x + 1, 65 + b)]))
    for x in (102, 106, 110, 114, 118):
        o.append(("line", "R", [(x, 47 + b - (x - 102) // 4), (x + 1, 51 + b - (x - 102) // 4)]))
    o.append(("px", "H", [(55, 74 + b), (57, 74 + b), (90, 70 + b), (92, 70 + b)]))
    return [(op[0], op[1], [(x, y + OY) for x, y in op[2]]) for op in o]


def figure() -> Figure:
    return Figure((160, 120), PALETTE, RAMPS, regions(), Light(direction=(-0.55, -0.7, 0.8), global_weight=0.35,
                  local_weight=0.6, bevel=2.5, hi=0.82, shade=0.45), ops())
