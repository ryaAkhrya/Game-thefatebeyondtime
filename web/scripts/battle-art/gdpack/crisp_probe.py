"""Probe R11f: perkecil ke tinggi Yaric dengan warna dominan per sel (+despeckle) vs sampel tengah; banding dengan Yaric."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gdpack, packs

def fig(pk, si, fi):
    s = pk.strips[si]; a = gdpack.load_strip(s)
    bg = gdpack.bg_mask_local(a) if pk.bg_method == 'local' else gdpack.bg_mask(a, pk.bg_tol)
    runs = gdpack.split_figures(~bg, s.count, 3); x0, x1 = runs[fi]
    m = np.zeros_like(bg); m[:, x0:x1] = ~bg[:, x0:x1]; m = gdpack.largest(m)
    return a, m

def mode_down(a, m, P, ncol):
    ys, xs = np.nonzero(m); y1 = ys.max() + 1; x0 = xs.min()
    Hs = int(np.ceil((y1 - ys.min()) / P)) + 1; Ws = int(np.ceil((xs.max() + 1 - x0) / P)) + 1
    # palet dulu (pada piksel figur), lalu warna dominan (indeks palet) per sel = tanpa warna campuran
    q = Image.fromarray(a[m].reshape(-1, 1, 3).astype(np.uint8)).quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    idx = ((a[..., None, :] - pal[None, None]) ** 2).sum(-1).argmin(-1)
    out = np.full((Hs, Ws), -1)
    for v in range(Hs):
        sy1 = y1 - v * P; sy0 = sy1 - P
        r0, r1 = int(np.floor(max(0, sy0))), int(np.ceil(sy1))
        for u in range(Ws):
            sx0 = x0 + u * P; sx1 = sx0 + P
            c0, c1 = int(np.floor(sx0)), int(np.ceil(min(a.shape[1], sx1)))
            mm = m[r0:r1, c0:c1]
            if mm.size == 0 or mm.mean() < 0.5: continue
            vals = idx[r0:r1, c0:c1][mm]
            out[Hs - 1 - v, u] = np.bincount(vals).argmax()
    # despeckle: piksel tunggal yang beda dari semua 4 tetangganya -> mayoritas tetangga
    o2 = out.copy()
    for y in range(1, Hs - 1):
        for x in range(1, Ws - 1):
            c = out[y, x]
            if c < 0: continue
            nb = [out[y - 1, x], out[y + 1, x], out[y, x - 1], out[y, x + 1]]
            nb = [n for n in nb if n >= 0]
            if len(nb) == 4 and all(n != c for n in nb):
                vals, cnt = np.unique(nb, return_counts=True)
                if cnt.max() >= 3: o2[y, x] = vals[cnt.argmax()]
    al = o2 >= 0
    img = np.zeros((Hs, Ws, 4), np.uint8); img[al, :3] = pal[o2[al]]; img[al, 3] = 255
    gdpack.drop_dark_bars(img, al); gdpack.tint_dark_edges(img, al); gdpack.soft_outline(img, al)
    return Image.fromarray(img)

def yaric():
    m = json.load(open('d:/01_DEVELOPMENT/GAME/FINAL/web/public/assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.json', encoding='utf-8'))
    r = m['frames']['idle_a']['rect']; im = Image.open('d:/01_DEVELOPMENT/GAME/FINAL/web/public/assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.png').convert('RGBA').crop((r[0], r[1], r[0] + r[2], r[1] + r[3]))
    return im.crop(im.getbbox())

out = sys.argv[1]
tiles = [yaric()]
for pk, si, fi, H in [(packs.varlgrim(), 0, 0, 104), (packs.varlgrim(), 1, 2, 104), (packs.bandit('bandit_brute', 'M07'), 0, 0, 92), (packs.bandit('bandit_duelist', 'M08'), 0, 0, 92), (packs.bandit('bandit_archer', 'M09'), 1, 3, 92)]:
    a, m = fig(pk, si, fi)
    ys = np.nonzero(m.any(1))[0]; P = (ys.max() - ys.min() + 1) / H
    for nc in (32,):
        tiles.append(mode_down(a, m, P, nc))
W = sum(t.width for t in tiles) + 8 * len(tiles); Hh = max(t.height for t in tiles) + 8
c = Image.new('RGBA', (W, Hh), (52, 40, 60, 255)); x = 4
for t in tiles: c.alpha_composite(t, (x, Hh - 4 - t.height)); x += t.width + 8
c.resize((W * 4, Hh * 4), Image.NEAREST).save(out); print(c.size, [t.size for t in tiles])
