"""R11c — Velthia battle dari paket sprite GD (assets/characters/C02_Velthia/r11c_gd_pack/*_FRAME_XX_8X.png).
Frame 8X = kanvas referensi asli diperbesar 8x nearest-neighbor -> diturunkan kembali 1:8 (tanpa kehilangan).
Lalu: buang pendar VFX (lingkaran emas, sabetan/nyala ungu; efek battle digambar sistem VFX game), turunkan ke piksel
asli dengan GRID TETAP (skala sama untuk semua frame, jangkar kaki per grup -> tanpa getar), satu palet bersama,
latar hitam -> transparan, komponen terbesar, garis tinta 1 px, taruh di sel 116x112 dengan kaki di pivot (58,108).
Menghadap KIRI (sesuai README paket). Usage: python -I extract.py OUT_DIR
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "gdpack"))
from gdpack import soft_outline, tint_dark_edges  # noqa: E402

REPO = Path(__file__).resolve().parents[4]
SRC = REPO / "assets/characters/C02_Velthia/r11c_gd_pack"   # paket GD (dipindah dari web/public agar tidak ikut build)
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

CELL_W, CELL_H, PIV = 116, 112, (58, 108)
P = 2.06                     # px sumber per piksel sprite (R11d: ±82 px; lajur belakang, GD: dulu kebesaran vs Yaric 94)
INK = (24, 13, 21)
GROUPS = [("01_IDLE", 4), ("02_READY", 4), ("03_CAST_MAGIC", 7), ("04_ATTACK_STRIKE", 6), ("05_SKILL_AREA_MAGIC", 6),
          ("06_HIT_HURT", 4), ("07_KO_DEFEATED", 5), ("08_VICTORY", 5)]
BG_T = 34                    # max kanal < BG_T = latar hitam
# Frame dengan efek sihir MENEMPEL di tangan (pendar redup tak terpisahkan dari bayangan rambut/kain) TIDAK dipakai;
# efek battle digambar sistem VFX game. strip_vfx() disimpan untuk eksperimen, tidak dijalankan.
VFX_FRAMES = {}
SKIP = {("03_CAST_MAGIC", 4), ("03_CAST_MAGIC", 5), ("04_ATTACK_STRIKE", 4), ("04_ATTACK_STRIKE", 5),
        ("05_SKILL_AREA_MAGIC", 1), ("05_SKILL_AREA_MAGIC", 2), ("05_SKILL_AREA_MAGIC", 3), ("05_SKILL_AREA_MAGIC", 4),
        ("05_SKILL_AREA_MAGIC", 5)}
EDGE = 4                     # potongan frame tetangga di tepi kanvas paket dibuang


def load(group, i):
    im = Image.open(SRC / f"{group}_FRAME_{i:02d}_8X.png").convert("RGB")
    a = np.array(im.resize((im.width // 8, im.height // 8), Image.NEAREST)).astype(int)
    e = 10 if group == "04_ATTACK_STRIKE" else EDGE
    a[:, :e] = 0
    a[:, -e:] = 0
    return a


def strip_vfx(a):
    """Buang efek sihir secara GEOMETRIS: efek berpusat di tangan & menjorok ke depan (kiri). Per gumpalan inti terang:
    cakram (pusat, jari-jari inti + 6) -> sisi depan (x < pusat + 0.5r) dihapus total; sisanya hanya piksel berwarna
    pendar. Glyph lantai (inti di bawah 80% tinggi) -> pendar di kotak sekitarnya dihapus."""
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    Rf = np.maximum(R, 1)
    mx = a.max(-1)
    H, W = mx.shape
    yy, xx = np.mgrid[0:H, 0:W]
    gold_core = (R > 235) & (G > 185) & (B < 150)
    violet_core = (R > 140) & (B > 140) & (G < 0.75 * np.minimum(R, B))
    glow = ((B < 0.5 * Rf) & (mx > 22) & ~((R > 170) & (G > 110) & (B > 0.5 * Rf))) | (
        (B > 0.7 * Rf) & (G < 0.62 * np.minimum(R, B)) & (mx > 55))
    removed = np.zeros(mx.shape, bool)
    for core in (gold_core, violet_core):
        lab, n = ndimage.label(ndimage.binary_dilation(core, iterations=1))
        for k in range(1, n + 1):
            comp = lab == k
            if comp.sum() < 25:
                continue
            ys, xs = np.nonzero(comp)
            cy, cx = ys.mean(), xs.mean()
            if ys.max() > 0.8 * H:            # glyph lantai
                box = (yy >= ys.min() - 4) & (yy <= ys.max() + 3) & (xx >= xs.min() - 8) & (xx <= xs.max() + 8)
                removed |= box & (glow | core)
                continue
            r = np.sqrt((ys - cy) ** 2 + (xs - cx) ** 2).max()
            disk = (yy - cy) ** 2 + (xx - cx) ** 2 < (r + 6) ** 2
            removed |= disk & (xx < cx + 0.5 * r)
            removed |= disk & (glow | core)
    out = a.copy()
    out[removed] = 0
    return out


def background(a):
    """Latar = hitam yang tersambung ke tepi kanvas (garis gelap di dalam badan tetap warna)."""
    dark = a.max(-1) < 14
    lab, n = ndimage.label(dark)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    # R11d: kantong latar hitam murni yang terjepit (antara lengan & badan, di bawah gaun) juga latar, bukan bercak hitam
    if n:
        sizes = ndimage.sum(dark, lab, range(1, n + 1))
        edge |= {i + 1 for i, s in enumerate(sizes) if s >= 10}
    bg = np.isin(lab, list(edge))
    return bg


def feet_anchor(a):
    m = ~background(a)
    ys, xs = np.nonzero(m)
    yb = ys.max()
    foot = m[max(0, yb - 8):yb + 1]
    fx = np.nonzero(foot.any(0))[0]
    return yb, (fx.min() + fx.max()) / 2


def downscale(a, anchor):
    bgm = background(a)
    """Grid tetap: piksel sprite (u, v) relatif jangkar kaki -> sampel pusat sel sumber."""
    yb, xc = anchor
    out = np.zeros((CELL_H, CELL_W, 3), int)
    alpha = np.zeros((CELL_H, CELL_W), bool)
    H, W = a.shape[:2]
    for v in range(CELL_H):
        sy = yb + 0.5 - (PIV[1] + 1 - v - 0.5) * P
        for u in range(CELL_W):
            sx = xc + (u - PIV[0] + 0.5) * P
            iy, ix = int(round(sy - 0.5)), int(round(sx - 0.5))
            if 0 <= iy < H and 0 <= ix < W:
                c = a[iy, ix]
                if not bgm[iy, ix]:
                    out[v, u] = c
                    alpha[v, u] = True
    return out, alpha


def clean(alpha):
    """Komponen badan terbesar (+ bagian kecil di dalam kotaknya); potongan frame tetangga & sisa efek dibuang."""
    lab, n = ndimage.label(alpha)
    if n == 0:
        return alpha
    sizes = ndimage.sum(alpha, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1
    ys, xs = np.nonzero(lab == big)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 2, xs.min() - 2, xs.max() + 2
    keep = [big]
    for k, s in enumerate(sizes, 1):
        if k == big or s < 3:
            continue
        ky, kx = np.nonzero(lab == k)
        if ky.min() >= y0 and ky.max() <= y1 and kx.min() >= x0 and kx.max() <= x1:
            keep.append(k)
    m = np.isin(lab, keep)
    holes = ndimage.binary_fill_holes(m) & ~m
    hl, hn = ndimage.label(holes)
    if hn:
        hs = ndimage.sum(holes, hl, range(1, hn + 1))
        m |= np.isin(hl, [i + 1 for i, s in enumerate(hs) if s <= 3])
    return m


frames, alphas, names = [], [], []
for group, n in GROUPS:
    idx = [i for i in range(1, n + 1) if (group, i) not in SKIP]
    raw = [load(group, i) for i in idx]
    # jangkar per grup: dasar kaki terendah & pusat kaki rata-rata (kanvas grup berbagi baseline) -> gerak tetap utuh
    anchors = [feet_anchor(a) for a in raw]
    yb = max(y for y, _ in anchors)
    xc = float(np.mean([x for _, x in anchors[:1]]))   # frame pertama grup = pose netral
    for i, a in zip(idx, raw):
        rgb, al = downscale(a, (yb, xc))
        al = clean(al)
        frames.append(rgb)
        alphas.append(al)
        names.append(f"{group}_{i:02d}")

# palet bersama (median cut atas semua piksel opak semua frame)
stack = np.concatenate([f[al] for f, al in zip(frames, alphas)])
pal_img = Image.fromarray(stack.reshape(-1, 1, 3).astype(np.uint8))
q = pal_img.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
palette = np.array(q.getpalette()[:64 * 3]).reshape(-1, 3)


def snap(rgb):
    d = ((rgb[..., None, :] - palette[None, None]) ** 2).sum(-1)
    return palette[d.argmin(-1)]


cells = {}
for name, rgb, al in zip(names, frames, alphas):
    px = snap(rgb)
    img = np.zeros((CELL_H, CELL_W, 4), np.uint8)
    px[al & (rgb.max(-1) == 0)] = INK
    img[al, :3] = px[al]
    img[al, 3] = 255
    # R11d: outline tipis menyatu (GD: outline item jangan terlalu tebal) -- tinta hanya di tepi yang belum gelap,
    # warnanya = warna tetangga digelapkan; dulu cincin INK hitam penuh di luar garis gelap sumber (efektif 2 px pekat)
    tint_dark_edges(img, al)
    soft_outline(img, al)
    # kaki tepat di pivot: geser vertikal agar baris opak terbawah = PIV[1]
    ys = np.nonzero(img[..., 3].any(1))[0]
    dy = PIV[1] - ys.max()
    if dy:
        img = np.roll(img, dy, axis=0)
    cells[name] = img
    Image.fromarray(img).save(OUT / f"{name}.png")

(OUT / "frames.json").write_text(json.dumps(names, indent=1) + "\n", encoding="utf-8", newline="\n")
print("frames", len(names), "palette", len(palette))
