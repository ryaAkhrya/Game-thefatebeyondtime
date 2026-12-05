"""Probe R11e: bandingkan varian konversi (masker latar lokal, sampel tengah vs dominan, palet) untuk satu figur."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gdpack, packs

def figure(pk, si=0, fi=0, method='local', tol=10.0):
    s = pk.strips[si]; a = gdpack.load_strip(s)
    bg = gdpack.bg_mask_local(a, tol=tol, pocket_tol=5.0) if method == 'local' else gdpack.bg_mask(a, pk.bg_tol)
    fg = ~bg
    runs = gdpack.split_figures(fg, s.count, 3); x0, x1 = runs[fi]
    m = np.zeros_like(fg); m[:, x0:x1] = fg[:, x0:x1]; m = gdpack.largest(m)
    return a, m

def sample(a, m, P, mode):
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    H = int(np.ceil((y1 - y0) / P)); W = int(np.ceil((x1 - x0) / P))
    rgb = np.zeros((H, W, 3), int); al = np.zeros((H, W), bool)
    q = (a // 8) * 8 + 4
    for v in range(H):
        for u in range(W):
            sy0, sy1 = int(y0 + v * P), int(y0 + (v + 1) * P); sx0, sx1 = int(x0 + u * P), int(x0 + (u + 1) * P)
            sy1 = max(sy1, sy0 + 1); sx1 = max(sx1, sx0 + 1)
            mm = m[sy0:sy1, sx0:sx1]
            if mode == 'center':
                cy, cx = int(y0 + (v + 0.5) * P), int(x0 + (u + 0.5) * P)
                if m[cy, cx]: rgb[v, u] = a[cy, cx]; al[v, u] = True
            else:
                if mm.mean() >= 0.5:
                    cols = q[sy0:sy1, sx0:sx1][mm].reshape(-1, 3)
                    vals, cnt = np.unique(cols, axis=0, return_counts=True)
                    best = vals[cnt.argmax()]
                    # rata-rata piksel asli yang masuk warna dominan (warna tetap alami)
                    sel = (q[sy0:sy1, sx0:sx1] == best).all(-1) & mm
                    rgb[v, u] = a[sy0:sy1, sx0:sx1][sel].mean(0); al[v, u] = True
    return rgb, al

def finish(rgb, al, ncol):
    img = np.zeros(rgb.shape[:2] + (4,), np.uint8)
    q = Image.fromarray(rgb[al].reshape(-1, 1, 3).astype(np.uint8)).quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:ncol * 3]).reshape(-1, 3)
    d = ((rgb[..., None, :] - pal[None, None]) ** 2).sum(-1); px = pal[d.argmin(-1)]
    img[al, :3] = px[al]; img[al, 3] = 255
    gdpack.tint_dark_edges(img, al); gdpack.soft_outline(img, al)
    return Image.fromarray(img)

out = sys.argv[1]
tiles = []
for label, pk, si, fi in [('varl', packs.varlgrim(), 0, 0), ('varl_sum', packs.varlgrim(), 1, 2), ('brute', packs.bandit('bandit_brute', 'M07'), 0, 0), ('arch', packs.bandit('bandit_archer', 'M09'), 1, 3)]:
    a, m = figure(pk, si, fi)
    for P, mode, nc in [(1.2, 'center', 64), (1.2, 'mode', 40), (1.0, 'center', 40), (1.0, 'mode', 36)]:
        if label.startswith(('brute', 'arch')): P = {1.2: 1.18, 1.0: 1.0}[P]
        rgb, al = sample(a, m, P, mode)
        tiles.append((f'{label} P{P} {mode} {nc}', finish(rgb, al, nc)))
W = sum(t.width for _, t in tiles[:4]) + 50; rows = [tiles[i:i + 4] for i in range(0, len(tiles), 4)]
Hs = [max(t.height for _, t in r) for r in rows]
c = Image.new('RGBA', (W, sum(Hs) + 10 * len(rows)), (52, 40, 60, 255)); y = 0
for r, h in zip(rows, Hs):
    x = 5
    for _, t in r: c.alpha_composite(t, (x, y + h - t.height)); x += t.width + 12
    y += h + 10
c.resize((c.width * 3, c.height * 3), Image.NEAREST).save(out)
print(c.size, [n for n, _ in tiles[:4]])
