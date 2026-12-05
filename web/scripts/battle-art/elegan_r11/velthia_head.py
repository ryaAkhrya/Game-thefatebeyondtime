"""R11b — kepala + badan atas Velthia mengikuti POTRET DIALOG (portraits_hd/C02_*): bob pendek acak disibak ke samping
(belahan dalam di belakang, poni menyapu ke depan, ujung mencuat di rahang), wajah dewasa percaya diri dengan dagu terangkat,
mata setengah terpejam beriris amber, alis melengkung, hidung tegas, bibir penuh, rahang tajam, anting gantung emas panjang,
kerah tinggi mandarin plum bertepi emas dengan bukaan leher, capelet tersampir di bahu dekat + bros bundar, bahu jauh terbuka,
garis leher bertepi emas. Menghadap KIRI 3/4. Menghasilkan blok teks (x0=44, y0=15) untuk kit.construct ops.
"""
import math

X0, Y0, W, H = 44, 15, 28, 52


class Grid:
    def __init__(self):
        self.g = [["_"] * W for _ in range(H)]

    def put(self, x, y, k):
        if X0 <= x < X0 + W and Y0 <= y < Y0 + H:
            self.g[y - Y0][x - X0] = k

    def get(self, x, y):
        return self.g[y - Y0][x - X0]

    def seg(self, y, x, s):
        for i, ch in enumerate(s):
            if ch != " ":
                self.put(x + i, y, ch)

    def text(self):
        return "\n".join("".join(r) for r in self.g)


# ---------------------------------------------------------------- rambut
HAIR = {  # y: (x0, x1) siluet luar rambut (inklusif)
    16: (54, 60), 17: (52, 62), 18: (51, 63), 19: (50, 64), 20: (49, 65), 21: (48, 66), 22: (48, 66), 23: (47, 67),
    24: (47, 67), 25: (46, 67), 26: (47, 67), 27: (48, 67), 28: (48, 67), 29: (60, 67), 30: (60, 67), 31: (60, 67),
    32: (60, 67), 33: (60, 68), 34: (60, 68), 35: (60, 68), 36: (60, 68), 37: (61, 68), 38: (63, 68),
}
# kulit wajah (x0, x1) — profil kiri menempel latar: dahi, hidung (x47), bibir, dagu terangkat
FACE = {
    25: (57, 59), 26: (53, 59), 27: (50, 59), 28: (49, 59), 29: (49, 59), 30: (49, 59), 31: (48, 59), 32: (47, 59),
    33: (48, 59), 34: (49, 58), 35: (49, 58), 36: (50, 57), 37: (51, 55),
}
# tepi bawah poni: (x, y) di atas ini rambut menutup dahi
PART = (61, 17)


def hair_tone(x, y):
    """Helai: depan belahan menyapu turun-kiri, belakang jatuh ke bawah-kanan; cahaya kiri-atas."""
    px, py = PART
    if x <= px + (y - py) * 0.15:      # depan: arah (-16, 10)
        dx, dy = -16, 10
    else:                               # belakang: arah (3, 10)
        dx, dy = 3, 10
    n = math.hypot(dx, dy)
    s = ((x - px) * dy - (y - py) * dx) / n        # koordinat tegak lurus helai
    t = ((x - px) * dx + (y - py) * dy) / n        # sepanjang helai
    wob = 0.35 * math.sin(t * 0.45 + s * 0.2)
    band = math.cos((s + wob) * 2 * math.pi / 4.6)
    lit = -(x - 50) / 18 - (y - 18) / 14 + 0.55
    v = 0.55 * lit + 0.6 * band
    if v > 0.8:
        return "I"
    if v > 0.25:
        return "H"
    if v > -0.35:
        return "h"
    if v > -0.85:
        return "g"
    return "G"


def build():
    G = Grid()
    hair_px = set()
    for y, (a, b) in HAIR.items():
        for x in range(a, b + 1):
            hair_px.add((x, y))
    # helai mencuat (bob acak): atas-kiri, belakang, ujung bawah, ujung poni di pelipis
    hair_px |= {(47, 21), (46, 22), (68, 24), (69, 25), (68, 29), (69, 30), (69, 34), (69, 35), (70, 36), (61, 38), (62, 39),
                (65, 39), (66, 40), (68, 39), (69, 39), (48, 29), (47, 29)}
    hair_px -= {(62, 38), (64, 38)}
    face_px = set()
    for y, (a, b) in FACE.items():
        for x in range(a, b + 1):
            face_px.add((x, y))
    # telinga (tersibak di belakang telinga), leher
    ear = {(59, 30), (59, 31), (59, 32), (60, 31)}
    neck = {(x, y) for y in range(35, 38) for x in range(53, 59)}
    body = hair_px | face_px | ear | neck
    for (x, y) in hair_px:
        G.put(x, y, hair_tone(x, y))
    for (x, y) in neck:
        G.put(x, y, "k" if x < 57 else "j")
    for (x, y) in face_px:
        G.put(x, y, "K")
    for (x, y) in ear:
        G.put(x, y, "k")
    # ---- bentuk wajah (cahaya kiri-atas): sisi pipi kanan, rongga mata, kontur tulang pipi, rahang
    for y in range(28, 37):
        G.put(58, y, "k")
        if y >= 31:
            G.put(57, y, "k")
    for x, y in [(56, 33), (57, 33), (56, 34), (55, 35), (56, 35), (54, 36), (55, 36), (56, 36), (57, 36), (51, 37), (52, 37),
                 (53, 37), (54, 37), (55, 37)]:
        G.put(x, y, "k")
    for x, y in [(57, 34), (57, 35), (58, 33), (58, 34), (58, 35), (57, 36), (55, 37)]:
        G.put(x, y, "j")
    # bayangan rambut di dahi
    for x, y in [(53, 26), (54, 26), (58, 26), (50, 27), (51, 27)]:
        G.put(x, y, "k")
    # alis melengkung (jauh: dekat hidung; dekat: lengkung tinggi)
    G.seg(28, 50, "gg")
    G.seg(27, 55, " ggg")
    G.put(55, 28, "g")
    G.put(58, 28, "j")
    # mata setengah terpejam: kelopak tebal + iris amber + sayap luar
    G.seg(29, 54, "kkkk")
    G.put(58, 29, "o")
    G.seg(30, 55, "ooo")
    G.seg(31, 55, "kyok")
    G.seg(30, 50, "oo")
    G.put(51, 31, "k")
    G.put(50, 29, "k")
    # hidung: batang terang, ujung, bawah gelap + cuping
    G.put(49, 31, "K")
    G.put(48, 32, "K")
    G.seg(33, 48, "jJ")
    G.put(50, 32, "k")
    # bibir penuh (merah mawar redup), sudut mulut, bayangan bawah bibir, dagu
    G.seg(34, 49, "RJ")
    G.seg(35, 49, "rk")
    G.seg(36, 50, "j")
    # bayangan dagu di leher
    G.seg(37, 56, "jJ")
    G.put(57, 37, "J")
    # ---- garis tinta luar (kepala + leher)
    shape = body
    for (x, y) in list(shape):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in shape and Y0 <= q[1] < 41 and not (52 <= q[0] <= 59 and q[1] >= 38):
                G.put(q[0], q[1], "o")
    # tepi wajah yang menempel rambut: garis bayangan, bukan tinta
    for (x, y) in face_px:
        for dx in (1, -1):
            if (x + dx, y) in hair_px and G.get(x, y) in "Kk":
                G.put(x, y, "j" if dx > 0 else "k")
    # helai poni yang menjuntai di pelipis (ujung mencuat ke kiri), ujung bob mencuat di rahang
    # ---- anting gantung emas panjang (dari cuping telinga, x60)
    for y, k in [(32, "Y"), (33, "y"), (34, "Y"), (35, "z"), (36, "Y")]:
        G.put(60, y, k)
    G.seg(37, 59, "yYy")
    G.seg(38, 59, "zYz")
    G.put(60, 39, "y")
    G.put(60, 40, "Z")
    for y in range(32, 41):
        if G.get(61, y) not in "oghG":
            G.put(61, y, "o")
    return G


# ---------------------------------------------------------------- badan atas (y38..66), segmen per baris (x, teks)
BODY = {
    # kerah tinggi mandarin plum bertepi emas, bukaan leher di depan (kiri)
    38: [(52, "oYYoyYYYYyo")],
    39: [(52, "oykomppppzo")],
    40: [(52, "oykKommmMzo")],
    41: [(46, "oooooy"), (52, "ozjkoMMMZoo"), (63, "oo")],
    # bahu: dekat ditutup capelet tersampir, jauh terbuka (kulit) — bros bundar di pangkal kerah kiri
    42: [(44, "ooPPPPyy"), (52, "oYyoKkkjjkkKo")],
    43: [(43, "oPPPPPPpy"), (52, "oyYzokkjjkKKKo")],
    44: [(43, "oPPPPPpppy"), (53, "ozoykjjkkKKko")],
    45: [(42, "oPPPPPpppmy"), (53, "oyKkkjykkkkjo")],
    46: [(42, "oPPPPpppmmpy"), (54, "yKkjyPyjkkjo")],
    47: [(42, "oPPPppppmmppy"), (55, "yjyPPpyjjjo")],
    48: [(42, "oPPPpppmmppppy"), (56, "yPPppyoMo")],
    49: [(42, "oPPpppmmpppppmy"), (57, "yPppmyMo")],
    50: [(42, "oPPppmmppppppmmy"), (58, "ypmmyMo")],
    51: [(42, "oPpppmmpppppmmmMy"), (59, "yYyMMo")],
    52: [(42, "oPppmmppppppmmmMMy"), (60, "oMMMo")],
    53: [(42, "oppmmpppppppmmmMMMyo"), (62, "MMo")],
    54: [(42, "ompmpppppppmmmMMMMMyo"), (63, "Mo")],
    55: [(42, "oyypppppppmmmMMMMyyyyo")],
    56: [(43, "oyyyppppmmmMMyyzzzMo")],
    57: [(44, "oooyyyyyzzzyzzzMMo")],
}
# bros bundar
BROOCH = [(53, 42, "o"), (54, 42, "Y"), (55, 42, "y"), (56, 42, "o")]


def body_into(G):
    for y, segs in BODY.items():
        for x, s in segs:
            G.seg(y, x, s)


def block():
    G = build()
    body_into(G)
    return G.text()


if __name__ == "__main__":
    print(block())
