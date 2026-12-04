"""Langkah painterly (R5c): variasi tone per cluster 1-2 px seperti sprite battle Yaric (speckle tinggi, cluster kecil).
Outline (warna paling gelap, di tepi siluet) tidak disentuh. Deterministik. Usage: python -I paint.py in.png out.png [colors]"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

src, dst = sys.argv[1], sys.argv[2]
ncol = int(sys.argv[3]) if len(sys.argv) > 3 else 40
a = np.array(Image.open(src).convert('RGBA')).astype(float)
op = a[..., 3] > 0
edge = op & ~ndimage.binary_erosion(op)
lum = a[..., :3] @ [0.299, 0.587, 0.114]
ink = edge & (lum < 40)
rng = np.random.default_rng(23)
H, W = op.shape
n1 = rng.integers(-1, 2, (H, W)).astype(float)                       # derau 1 px
n2 = np.kron(rng.integers(-1, 2, (H // 2 + 1, W // 2 + 1)), np.ones((2, 2)))[:H, :W]   # cluster 2 px
n = 0.8 * n1 + 0.5 * n2
f = 1 + 0.10 * n
sel = op & ~ink
out = a.copy()
out[sel, :3] = np.clip(a[sel, :3] * f[sel, None], 0, 255)
# kuantisasi ulang supaya palet tetap tertutup (~ncol warna, ink tetap)
img = Image.fromarray(out[..., :3].astype(np.uint8))
q = img.quantize(colors=ncol, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
res = np.dstack([np.array(q), (op * 255).astype(np.uint8)])
res[ink, :3] = a[ink, :3]
# warna aksen kecil (mata, sorot, gesper) dilindungi dari kuantisasi: piksel yang warnanya jarang (< 12 px) dikembalikan
flat = a[..., :3].astype(np.uint8).reshape(-1, 3)
cols, inv, cnt = np.unique(flat[op.ravel()], axis=0, return_inverse=True, return_counts=True)
rare = np.zeros(op.shape, bool)
rare[op] = cnt[inv.ravel()] < 12
lum0 = a[..., :3] @ [0.299, 0.587, 0.114]
keep = rare & ((lum0 > 150) | (a[..., 0] - a[..., 2] > 90))
res[keep, :3] = a[keep, :3]
res[~op] = 0
Image.fromarray(res).save(dst)
