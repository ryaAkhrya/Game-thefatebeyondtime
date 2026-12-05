"""R11c — kepala Velthia: tata letak diambil dari potret dialog (portraits_hd/C02_NEUTRAL, dicerminkan, diturunkan ke 28x24
sebagai panduan siluet/letak), lalu digambar ulang per piksel: belahan kiri berkilau, poni menyapu diagonal ke kanan
(berhenti di ujung alis kanan), juntaian membingkai pipi kiri, bob bervolume bergaris gelombang di kanan, alis melengkung,
kelopak tebal beriris amber, hidung + cuping, bibir mawar dengan sudut senyum, dagu runcing, anting gantung bertingkat."""
X0, Y0 = 39, 17
NL = chr(10)
ROWS = """
.............ooooo..........
...........ooHHHhho.........
..........oHHIHHhhho........
.........oHIHHGIHhhho.......
........oHIHhGHIHhhhgo......
........oHHhGjHHIHhhgo......
.......oHhhGKkhHHIHhhgo.....
.......oHhGKKKkhHHHhhhgo....
......oHhgjKKKKkhHHhhhgo....
......oHhgggKKkgghHhhggo....
.....oHhhjooKKooojhHhhggo...
.....oHhgkykKKkyojghHhggo...
....oHhhgkkKKKKkkjhghHhgo...
....oHhhgjKKKkKKkjhGhhHggo..
....ohHhgjKKjJKkkjghGhhggo..
....ohHhgkKKKKKkkjjghGhgo...
....ohhHgkkJRRJkkjJghhGgo...
....ohgHgkkkrkkkjjJYghhgo...
....ohghGjkKjkkjjJoyGghgo...
....ohgghokkkjjJJooYgGho....
.....oghgooJjjjjjJzyzggo....
..................oYo.......
"""


# volume acak: perpanjangan siluet rambut kiri/kanan per baris (helai mencuat yang menyatu)
EXT_L = {4: 1, 5: 1, 6: 1, 7: 2, 8: 1, 10: 1, 11: 2, 12: 1, 13: 1, 14: 2, 15: 1, 17: 1, 18: 2, 19: 1, 20: 1}
EXT_R = {2: 1, 3: 1, 4: 1, 5: 2, 6: 1, 7: 1, 8: 2, 9: 1, 10: 1, 11: 2, 12: 2, 13: 1, 14: 1, 15: 2, 16: 1, 17: 2, 18: 1,
         19: 1, 20: 2}
HAIR = set("IHhgG")


def block():
    rows = ROWS.strip().split(NL)
    for i, r in enumerate(rows):
        assert len(r) == 28, (Y0 + i, len(r), r)
    W = 32
    g = [list(("..") + r + ("..")) for r in rows]
    H = len(g)
    for r in range(H):
        row = g[r]
        cells = [c for c in range(W) if row[c] != "."]
        if not cells:
            continue
        a, b = cells[0], cells[-1]
        # tinta luar lama -> rambut, lalu tambah helai keluar
        if row[a] == "o" and a + 1 < W and row[a + 1] in HAIR:
            el = EXT_L.get(r, 0)
            row[a] = "h"
            for k in range(1, el + 1):
                row[a - k] = "g" if k == el else "h"
            if el == 0:
                row[a] = "o"
        if row[b] == "o" and row[b - 1] in HAIR:
            er = EXT_R.get(r, 0)
            row[b] = "g"
            for k in range(1, er + 1):
                row[b + k] = "G" if k == er else "g"
            if er == 0:
                row[b] = "o"
    filled = {(c, r) for r in range(H) for c in range(W) if g[r][c] not in ".o"}
    for (c, r) in list(filled):
        for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            cc, rr = c + dc, r + dr
            if 0 <= cc < W and 0 <= rr < H and g[rr][cc] == ".":
                g[rr][cc] = "o"
    return NL.join("".join(r).replace(".", "_") for r in g)
