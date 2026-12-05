"""R11 — pembantu bersama bandit: masker blok tangan, pewarnaan otot lengan, post standar."""
import numpy as np

from fabric import fold_paint, hair_paint, region_mask, texture


def drawn_mask(ops, shape):
    m = np.zeros(shape, bool)
    for op in ops:
        if op[0] != "block":
            continue
        (x0, y0), rows = op[1], [r.strip() for r in op[2].strip().splitlines() if r.strip()]
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != "_" and 0 <= y0 + j < shape[0] and 0 <= x0 + i < shape[1]:
                    m[y0 + j, x0 + i] = True
    return m


def limb_shade(keys, mask, ramp, axis_pts, lit_side=-1, bulge=None):
    """Lengan sebagai silinder: terang di sisi cahaya (kiri), gelap di sisi lain, + tonjolan otot (cx, cy, r)."""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return
    (ax, ay), (bx, by) = axis_pts
    dx, dy = bx - ax, by - ay
    L = max(1e-6, (dx * dx + dy * dy) ** 0.5)
    nx, ny = -dy / L, dx / L
    if nx * lit_side < 0:
        nx, ny = -nx, -ny
    d = (xs - ax) * nx + (ys - ay) * ny               # + = sisi cahaya
    d = d - (d.max() + d.min()) / 2
    w = np.abs(d).max() or 1
    v = d / w
    if bulge:
        cx, cy, r = bulge
        v = v + 0.5 * np.clip(1 - ((xs - cx) ** 2 + (ys - cy) ** 2) / (r * r), 0, 1)
    out = np.where(v > 0.5, ramp[0], np.where(v > -0.05, ramp[1], np.where(v > -0.6, ramp[2], ramp[3])))
    keys[ys, xs] = out


def reapply(keys, ops):
    """Garis/piksel detail digambar ulang SETELAH pelukis kain (blok tangan sudah dilindungi masker)."""
    from kit.construct import apply_op
    for op in ops:
        if op[0] in ("line", "px", "poly"):
            apply_op(keys, op)
