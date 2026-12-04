"""R5d — Sayap Senja: palet & helper bentuk bersama (skill pixel-art, jalur Construct). DRAFT / NEEDS_REVIEW."""
import math

PALETTE = {
    "o": "#1a1022",                                                    # tinta ungu-gelap hangat
    "A": "#7a68ad", "B": "#54448a", "C": "#3a2e66", "D": "#261d45",   # sisik senja (ungu-nila)
    "P": "#f3cf8a", "Q": "#dba25c", "R": "#ad6d3c", "S": "#7a4530",   # pelat perut amber
    "M": "#f6ad5f", "N": "#de7840", "O": "#a94c36", "K": "#6c2c34",   # selaput sayap jingga senja
    "H": "#f1e6cb", "I": "#c8b38c", "J": "#8b765a",                   # tanduk, duri, cakar
    "E": "#ffe88a", "e": "#e0a03a",                                   # mata emas
    "G": "#d9c2ff", "g": "#9a7bf0",                                   # kilau retakan waktu
}
RAMPS = {
    "scale": ("A", "B", "C", "D"),
    "belly": ("P", "Q", "R", "S"),
    "wing": ("M", "N", "O", "K"),
    "wingfar": ("O", "O", "K", "K"),
    "scalefar": ("C", "C", "D", "D"),
    "horn": ("H", "H", "I", "J"),
}


def tube(pts, widths):
    """Poligon pita mengikuti polyline `pts` dengan lebar `widths` per titik (meruncing)."""
    left, right = [], []
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        if i == 0:
            dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == n - 1:
            dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else:
            dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        L = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / L, dx / L
        w = widths[i] / 2
        left.append((x + nx * w, y + ny * w))
        right.append((x - nx * w, y - ny * w))
    return tuple(left + right[::-1])


def ell(cx, cy, rx, ry, n=20, rot=0.0):
    """Poligon elips (bisa diputar, derajat)."""
    r = math.radians(rot)
    out = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y = rx * math.cos(t), ry * math.sin(t)
        out.append((cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)))
    return tuple(out)


def bez(p0, p1, p2, n=8):
    """Titik kurva Bezier kuadrat."""
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / (n - 1) for i in range(n))]


def wing_membrane(shoulder, wrist, tips, sag=0.35, root=None, elbow=None):
    """Selaput sayap: dari bahu ke pergelangan, lalu ujung-ujung jari berlekuk (scallop) kembali ke pangkal."""
    pts = [shoulder, wrist]
    prev = wrist
    for tip in tips:
        pts.append(tip)
        prev = tip
    # tepi belakang berlekuk antar ujung jari, kembali ke badan
    back = [tips[-1]]
    anchors = list(tips[::-1]) + [shoulder]
    out = [shoulder] + ([elbow] if elbow else []) + [wrist, tips[0]]
    for a, b in zip(tips, tips[1:]):
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        cx, cy = (wrist[0] + mx) / 2, (wrist[1] + my) / 2       # lekukan ke arah pergelangan
        ctrl = (mx + (cx - mx) * sag, my + (cy - my) * sag)
        out += bez(a, ctrl, b, 6)[1:]
    last = tips[-1]
    end = root or shoulder
    mx, my = (last[0] + end[0]) / 2, (last[1] + end[1]) / 2
    ctrl = (mx + (wrist[0] - mx) * sag * 0.6, my + (wrist[1] - my) * sag * 0.6)
    out += bez(last, ctrl, end, 6)[1:]
    if root:
        out.append(((root[0] + shoulder[0]) / 2, (root[1] + shoulder[1]) / 2 + 1))
    return tuple(out)
