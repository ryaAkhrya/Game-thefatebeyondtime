"""R11 — pelukis kain & tekstur untuk sprite battle (dipakai setelah kit.construct.build).
Lipatan = pita cos sudut dari titik gantung (bahu/pinggang), makin dalam ke bawah; cahaya kiri-atas; hasil dikuantisasi
ke ramp palet (tetap tertutup). Tekstur = gugus 1x2 / 2x1 searah serat, geser satu tone di dalam ramp, deterministik."""
import math

import numpy as np


def region_mask(built, fig, name, interior=True):
    idx = [r.name for r in fig.regions].index(name)
    m = built.owner == idx
    if interior:
        m &= built.keys != "o"
    return m


def fold_paint(keys, mask, ramp, origin, freq, phase=0.0, light_x=(0, 1), y_range=(0, 1), depth=0.55, bias=0.0,
               light_gain=0.55, top_gain=0.0):
    """ramp = (hi, base, shade, deep[, deepest]). light_x = (x_lit, x_dark) kolom terang->gelap."""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return
    ox, oy = origin
    a = np.arctan2(xs - ox, np.maximum(ys - oy, 0.5))
    fold = np.cos(freq * a + phase)
    y0, y1 = y_range
    amp = np.clip((ys - y0) / max(1, (y1 - y0)), 0.15, 1.0)
    xl, xd = light_x
    lit = 1 - 2 * np.clip((xs - xl) / max(1, (xd - xl)), 0, 1)       # +1 terang .. -1 gelap
    top = 1 - 2 * np.clip((ys - y0) / max(1, (y1 - y0)), 0, 1)
    v = light_gain * lit + depth * amp * fold + bias + top_gain * top
    th = [0.5, 0.05, -0.4, -0.85]
    out = np.full(len(xs), ramp[0], dtype="<U1")
    for i, t in enumerate(th):
        k = ramp[min(i + 1, len(ramp) - 1)]
        out[v <= t] = k
    keys[ys, xs] = out


def hem_trim(keys, mask, light_key, key, dark_key, x_lit_until):
    """Pita emas di piksel interior terbawah tiap kolom (mengikuti hem yang bergelombang)."""
    h, w = mask.shape
    for x in range(w):
        col = np.nonzero(mask[:, x])[0]
        if len(col) == 0:
            continue
        yb = col.max()
        keys[yb, x] = light_key if x <= x_lit_until else key
        if yb - 1 >= 0 and mask[yb - 1, x]:
            keys[yb - 1, x] = dark_key


def edge_between(keys, a_mask, b_mask, key):
    """Garis di piksel a yang bertetangga 4-arah dengan b."""
    nb = np.zeros_like(b_mask)
    nb[1:, :] |= b_mask[:-1, :]
    nb[:-1, :] |= b_mask[1:, :]
    nb[:, 1:] |= b_mask[:, :-1]
    nb[:, :-1] |= b_mask[:, 1:]
    keys[a_mask & nb] = key


def texture(keys, ramps, seed=7, rate=0.11, protect=("o",), vertical=True):
    """Geser satu tone (lebih gelap/terang) dalam ramp yang sama, gugus 1x2 (vertical) — tekstur rapat ala Yaric."""
    rng = np.random.default_rng(seed)
    h, w = keys.shape
    step = {}
    for ramp in ramps:
        for i, k in enumerate(ramp):
            dn = ramp[min(i + 1, len(ramp) - 1)]
            up = ramp[max(i - 1, 0)]
            step.setdefault(k, (up, dn))
    snap = keys.copy()
    for y in range(h):
        for x in range(w):
            k = snap[y, x]
            if k in protect or k == "." or k not in step:
                continue
            if rng.random() > rate:
                continue
            up, dn = step[k]
            nk = dn if rng.random() < 0.6 else up
            # hanya di dalam bentuk yang sama warna (jangan merusak garis/tepi)
            pts = [(y, x), (y + 1, x)] if vertical else [(y, x), (y, x + 1)]
            for yy, xx in pts:
                if 0 <= yy < h and 0 <= xx < w and snap[yy, xx] == k:
                    keys[yy, xx] = nk


def hair_paint(keys, mask, ramp, origin, freq, light_x, y_range, depth=0.6, wave=0.6, wave_f=0.33, bias=0.0, light_gain=0.5,
               streak=None, streak_t=0.85):
    """Helai bergelombang: pita cos sudut dari titik asal + fase bergelombang terhadap y. streak = warna uban di puncak."""
    ys, xs = np.nonzero(mask)
    if len(xs) == 0:
        return
    ox, oy = origin
    a = np.arctan2(xs - ox, np.maximum(ys - oy, 0.5))
    ph = wave * np.sin(ys * wave_f + xs * 0.15)
    s = np.cos(freq * a + ph * 3)
    xl, xd = light_x
    lit = 1 - 2 * np.clip((xs - xl) / max(1, (xd - xl)), 0, 1)
    y0, y1 = y_range
    top = 1 - 2 * np.clip((ys - y0) / max(1, (y1 - y0)), 0, 1)
    v = light_gain * lit + depth * s + bias + 0.2 * top
    th = [0.55, 0.05, -0.45]
    out = np.full(len(xs), ramp[0], dtype="<U1")
    for i, t in enumerate(th):
        out[v <= t] = ramp[min(i + 1, len(ramp) - 1)]
    if streak:
        out[v > streak_t + 0.3] = streak
    keys[ys, xs] = out
