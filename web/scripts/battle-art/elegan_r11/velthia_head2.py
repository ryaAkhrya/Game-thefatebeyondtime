"""R11b — kepala Velthia digambar tangan mengikuti POTRET DIALOG (portraits_hd/C02_NEUTRAL, dicerminkan, panduan turunan
30 px dikunci ke palet): wajah frontal-3/4 menghadap kiri, belahan kiri + poni menyapu ke kanan, juntaian di pipi kiri,
bob bervolume mengembang di kanan dengan ujung mencuat, alis melengkung, mata setengah terpejam beriris amber, hidung,
bibir mawar, dagu runcing terangkat, anting gantung emas di rahang kanan. Blok (X0, Y0)."""
X0, Y0 = 43, 16
ROWS = """
_________ooooooo________
_______ooHHHHHHhoo______
_____ooHHIIIHHHhhhoo____
____oHHIIHHHHHIIhhhgo___
___oHHIHHHhhHHHIHhhggo__
___oHHHhhhggGHHHIHhhggo_
__oHHhhggGKKkjhHHIHhggo_
__oHHhggGKKKKkjhHHIHhgo_
__oHhhggjKKKKKkjhHHHhggo
__oHhgggjggKKgggjhHHhggo
__oHhggGkooKKoookjGhHhgo
__oHhggGkkyKKkyokjgGhHo_
__oHhhgjKKKKKKkkkjhgGho_
__oHHhgjKKKKkKKkkjHhggo_
__oHhhgjKKKjJKkkkjhHhgo_
__ohHhgjkKKKKKkkjjghHgo_
___oHhggjkJRRkkkjJGghgo_
___ohhgGjkkrkkkjjJYghgo_
___ohghgokKjkkjjJoyGgho_
____oghggokkkjJJooYhggo_
____oggo__oJjjjjJzyzghgo
_____oo____ojkkjJoYogo__
"""


W = 27
NL = chr(10)
# siluet rambut acak (c0..c26 = x43..69): rentang per baris, helai mencuat menyatu dengan massa
HAIR_RUNS = {
    0: [(9, 14), (16, 16)], 1: [(7, 17)], 2: [(5, 18)], 3: [(4, 19), (21, 21)], 4: [(3, 22)], 5: [(2, 22)], 6: [(2, 22)],
    7: [(1, 23)], 8: [(2, 23)], 9: [(2, 24)], 10: [(2, 23)], 11: [(1, 23)], 12: [(2, 22)], 13: [(2, 23)], 14: [(2, 24)],
    15: [(1, 22)], 16: [(3, 22)], 17: [(3, 22)], 18: [(3, 23)], 19: [(4, 8), (16, 23)], 20: [(4, 7), (17, 24)],
    21: [(5, 6), (18, 20), (22, 23)],
}
SKIN = set("KkjJyYzRroW")


def hair_tone(c, r):
    if r <= 5:                                   # mahkota: kilau melengkung kiri-atas
        if 2 <= r <= 3 and 6 <= c <= 14:
            return "I" if (c + r) % 4 else "H"
        if c <= 9:
            return "H"
        if c <= 16:
            return "H" if (c + 2 * r) % 5 else "h"
        return "h" if c <= 19 else "g"
    if c <= 7:                                   # juntaian kiri (di depan pipi)
        if (c, r) in {(4, 10), (4, 11), (5, 12), (5, 13), (4, 15), (5, 16)}:
            return "G"
        if (c, r) in {(2, 6), (3, 7), (2, 8), (3, 9), (2, 12), (3, 13), (2, 14)}:
            return "H"
        if c <= 3:
            return "h"
        return "h" if c <= 5 else "g"
    # massa kanan + poni di dahi
    waves = {(18, 9), (19, 10), (20, 11), (21, 12), (18, 14), (19, 15), (20, 16), (21, 17), (22, 18), (17, 19), (18, 20)}
    if (c, r) in waves:
        return "G"
    if (c, r) in {(18, 6), (19, 7), (20, 8), (18, 11), (19, 12), (18, 16), (19, 17), (14, 6), (15, 7)}:
        return "H"
    if c >= 22:
        return "g"
    return "h"


def block():
    rows = ROWS.strip().split(NL)
    src = [list(r.ljust(W, "_")) for r in rows]
    H = len(src)
    g = [["_"] * W for _ in range(H)]
    hair = set()
    for r, runs in HAIR_RUNS.items():
        for a, b in runs:
            for c in range(a, b + 1):
                hair.add((c, r))
    face = {(c, r) for r in range(H) for c in range(W) if src[r][c] in SKIN or (src[r][c] == "o" and 8 <= c <= 17 and 9 <= r <= 21)}
    for (c, r) in hair:
        g[r][c] = hair_tone(c, r)
    for (c, r) in face:
        g[r][c] = src[r][c]
    # wajah dibentuk mengikuti potret: rongga mata, sisi hidung, sudut senyum, dagu, sisi kanan teduh
    FACE_FIX = {
        9: "jggKKkgggj", 10: "koojKkooojk"[:10], 11: "kykKKkyoj"+"k", 12: "kkKKKKkkkj", 13: "jKKKkKKkjj",
        14: "jKKjJKkkjJ", 15: "jkKKKKkkjJ", 16: "okJRRJkjjJ", 17: "_kkjrkkjJo", 18: "_okKkkjJo_", 19: "__okkjJo__",
    }
    for r, row in FACE_FIX.items():
        for i, k in enumerate(row):
            if k != "_":
                g[r][8 + i] = k
                face.add((8 + i, r))
    # helai poni menyapu turun menutup ujung luar mata kanan (seperti potret)
    for c, r, k in [(16, 8, "H"), (17, 8, "h"), (16, 9, "h"), (17, 9, "h"), (17, 10, "h"), (17, 11, "g"), (17, 12, "g"), (16, 10, "g")]:
        g[r][c] = k
        hair.add((c, r))
        face.discard((c, r))
    filled = hair | face
    for (c, r) in list(filled):
        for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            cc, rr = c + dc, r + dr
            if 0 <= cc < W and 0 <= rr < H and (cc, rr) not in filled:
                g[rr][cc] = "o"
    # tepi wajah yang menempel rambut: bayangan, bukan tinta
    return NL.join("".join(r) for r in g)
