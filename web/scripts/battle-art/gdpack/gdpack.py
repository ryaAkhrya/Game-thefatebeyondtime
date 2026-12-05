"""R11d — pengolah generik paket sprite Game Director (gambar generator) -> sprite battle piksel asli.

Strip `_2X`/`_4X` paket = potongan PERSIS sheet asli diperbesar nearest-neighbor -> diturunkan kembali 1:k tanpa kehilangan.
Figur dipotong ulang lewat celah kolom kosong (README paket: potongan sama-lebar hanya perkiraan). Lalu: latar gelap -> transparan
(flood fill dari tepi strip dengan toleransi terhadap warna latar), grid tetap P px sumber/piksel dengan jangkar kaki per animasi
(tanpa getar), palet bersama, komponen badan terbesar, OUTLINE TIPIS menyatu: tinta hanya di tepi yang belum gelap, warnanya
= warna tetangga digelapkan (bukan hitam pekat, permintaan GD: outline item jangan terlalu tebal), kaki tepat di pivot.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage


@dataclass
class Strip:
    name: str                 # nama animasi (dipakai untuk nama frame)
    path: Path                # PNG strip diperbesar k kali
    k: int                    # faktor pembesaran
    count: int                # jumlah figur yang diharapkan
    skip: tuple = ()          # nomor figur (1-based) yang tidak dipakai (efek menempel)
    trim: tuple = (0, 0, 0, 0)  # buang tepi strip (kiri, atas, kanan, bawah) sebelum segmentasi


@dataclass
class Pack:
    entity: str
    strips: list
    cell: tuple               # (W, H)
    pivot: tuple              # (x, y) kaki
    P: float                  # px sumber per piksel sprite
    colors: int = 64
    bg_tol: float = 30.0
    min_gap: int = 3
    out_names: list = field(default_factory=list)


def load_strip(s: Strip) -> np.ndarray:
    im = Image.open(s.path).convert("RGB")
    a = np.array(im.resize((im.width // s.k, im.height // s.k), Image.NEAREST)).astype(int)
    l, t, r, b = s.trim
    return a[t:a.shape[0] - b if b else None, l:a.shape[1] - r if r else None]


def bg_mask(a: np.ndarray, tol: float) -> np.ndarray:
    """Latar = BUKAN figur. Figur = inti terang (kanal maks >= tol; latar sheet gelap: Varlgrim ~19, bandit <= 30 di vignette)
    + 1 px garis luar gelap di sekelilingnya, lubang di dalam badan diisi. Kotak label/pemisah sheet gelap tidak ikut;
    teks label terang terpisah dari figur (dibuang oleh komponen terbesar)."""
    core = a.max(-1) >= tol
    core = ndimage.binary_opening(core, structure=np.ones((2, 2)))
    fg = ndimage.binary_fill_holes(ndimage.binary_dilation(core, iterations=1))
    return ~fg


def split_figures(fg: np.ndarray, count: int, min_gap: int) -> list:
    cols = fg.sum(0) > 0
    runs, x = [], 0
    W = len(cols)
    while x < W:
        if cols[x]:
            x0 = x
            while x < W and cols[x]:
                x += 1
            runs.append([x0, x])
        else:
            x += 1
    # gabungkan run yang dipisah celah kecil, buang serpih
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] < min_gap:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    merged = [r for r in merged if fg[:, r[0]:r[1]].sum() > 150]
    # bila lebih dari yang diharapkan: gabungkan pasangan dengan celah terkecil; bila kurang: pecah run terlebar
    while len(merged) > count:
        gaps = [merged[i + 1][0] - merged[i][1] for i in range(len(merged) - 1)]
        i = int(np.argmin(gaps))
        merged[i][1] = merged[i + 1][1]
        del merged[i + 1]
    while len(merged) < count:
        i = int(np.argmax([r[1] - r[0] for r in merged]))
        x0, x1 = merged[i]
        prof = fg[:, x0:x1].sum(0)
        mid = x0 + (x1 - x0) // 4 + int(np.argmin(prof[(x1 - x0) // 4: 3 * (x1 - x0) // 4]))
        merged[i:i + 1] = [[x0, mid], [mid, x1]]
    return merged


def largest(mask: np.ndarray) -> np.ndarray:
    lab, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1
    ys, xs = np.nonzero(lab == big)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 2, xs.min() - 2, xs.max() + 2
    keep = [big]
    for k, s in enumerate(sizes, 1):
        if k == big or s < 4:
            continue
        ky, kx = np.nonzero(lab == k)
        if ky.min() >= y0 and ky.max() <= y1 and kx.min() >= x0 and kx.max() <= x1:
            keep.append(k)
    return ndimage.binary_fill_holes(np.isin(lab, keep))


def figures(pack: Pack):
    """-> list of (name, rgb_src, fg_src, anchor) per figur dipakai; anchor per animasi (dasar kaki, pusat kaki figur pertama)."""
    out = []
    for s in pack.strips:
        a = load_strip(s)
        bg = bg_mask(a, pack.bg_tol)
        fg = ~bg
        runs = split_figures(fg, s.count, pack.min_gap)
        crops = []
        for i, (x0, x1) in enumerate(runs, 1):
            m = np.zeros_like(fg)
            m[:, x0:x1] = fg[:, x0:x1]
            m = largest(m)
            crops.append((i, m))
        # jangkar kaki: baris opak terendah di seluruh animasi (baseline bersama), pusat kaki figur pertama yang dipakai
        yb = max(np.nonzero(m.any(1))[0].max() for _, m in crops)
        used = [(i, m) for i, m in crops if i not in s.skip]
        def torso_x(m):
            """Pusat badan = median kolom opak di pita torso (30-60% tinggi figur): stabil walau senjata/kaki bergerak."""
            ys = np.nonzero(m.any(1))[0]
            y0, h = ys.min(), ys.max() - ys.min() + 1
            band = m[y0 + int(0.3 * h):y0 + int(0.6 * h) + 1]
            xs = np.nonzero(band)[1]
            return float(np.median(xs))
        for i, m in used:
            xc = torso_x(m)
            out.append((f"{s.name}_{i:02d}", a, m, (yb, xc, s.name)))
    return out


def downscale(pack: Pack, a, m, anchor, xc_override=None):
    yb, xc, _ = anchor
    if xc_override is not None:
        xc = xc_override
    W, H = pack.cell
    px, py = pack.pivot
    # pose lebar (rebah, tebasan): geser masuk agar tidak terpotong tepi sel (sisakan 1 px untuk outline)
    xs = np.nonzero(m.any(0))[0]
    if len(xs):
        u0 = px + (xs.min() - xc) / pack.P
        u1 = px + (xs.max() + 1 - xc) / pack.P
        if u1 - u0 <= W - 4:
            if u0 < 2:
                xc -= (2 - u0) * pack.P
            elif u1 > W - 2:
                xc += (u1 - (W - 2)) * pack.P
    rgb = np.zeros((H, W, 3), int)
    al = np.zeros((H, W), bool)
    Hs, Ws = m.shape
    for v in range(H):
        sy = yb + 0.5 - (py + 1 - v - 0.5) * pack.P
        iy = int(round(sy - 0.5))
        if not 0 <= iy < Hs:
            continue
        for u in range(W):
            sx = xc + (u - px + 0.5) * pack.P
            ix = int(round(sx - 0.5))
            if 0 <= ix < Ws and m[iy, ix]:
                rgb[v, u] = a[iy, ix]
                al[v, u] = True
    return rgb, largest(al)


def soft_outline(img: np.ndarray, al: np.ndarray) -> None:
    """Tinta 1 px HANYA di tepi yang belum gelap; warnanya = rata-rata tetangga dalam x 0.42 (menyatu, tidak hitam pekat)."""
    rgb = img[..., :3].astype(float)
    lum = rgb @ [0.299, 0.587, 0.114]
    ring = ndimage.binary_dilation(al) & ~al
    H, W = al.shape
    for y, x in zip(*np.nonzero(ring)):
        acc, n, bright = np.zeros(3), 0, False
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and al[yy, xx]:
                acc += rgb[yy, xx]
                n += 1
                bright |= lum[yy, xx] > 62
        if n and bright:
            c = acc / n * 0.42
            img[y, x, :3] = np.clip(c, 0, 255).astype(np.uint8)
            img[y, x, 3] = 255


def build(pack: Pack, work: Path, x_anchor: str = "first"):
    work.mkdir(parents=True, exist_ok=True)
    figs = figures(pack)
    frames = []
    for name, a, m, anc in figs:
        rgb, al = downscale(pack, a, m, anc)
        frames.append((name, rgb, al))
    stack = np.concatenate([rgb[al] for _, rgb, al in frames])
    q = Image.fromarray(stack.reshape(-1, 1, 3).astype(np.uint8)).quantize(colors=pack.colors, method=Image.Quantize.MEDIANCUT,
                                                                             dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:pack.colors * 3]).reshape(-1, 3)
    names = []
    W, H = pack.cell
    for name, rgb, al in frames:
        d = ((rgb[..., None, :] - pal[None, None]) ** 2).sum(-1)
        px = pal[d.argmin(-1)]
        img = np.zeros((H, W, 4), np.uint8)
        img[al, :3] = px[al]
        img[al, 3] = 255
        soft_outline(img, al)
        ys = np.nonzero(img[..., 3].any(1))[0]
        if len(ys):
            dy = pack.pivot[1] - ys.max()
            if dy:
                img = np.roll(img, dy, axis=0)
        Image.fromarray(img).save(work / f"{name}.png")
        names.append(name)
    (work / "frames.json").write_text(json.dumps(names, indent=1) + "\n", encoding="utf-8", newline="\n")
    return names


def atlas(pack: Pack, work: Path, names: list, seq: dict, dur: dict, idle_ms: int, meta_extra: dict, out_name: str, dest=None):
    W, H = pack.cell
    sheet = Image.new("RGBA", (W * len(names), H), (0, 0, 0, 0))
    frames = {}
    for i, n in enumerate(names):
        sheet.alpha_composite(Image.open(work / f"{n}.png").convert("RGBA"), (i * W, 0))
        frames[n] = {"index_0_based": i, "rect": [i * W, 0, W, H], "pivot": list(pack.pivot), "duration_ms": 120}
    for n in seq.get("idle_loop", ([], 0))[0]:
        frames[n]["duration_ms"] = idle_ms
    keys = {}
    for key, (s, hit) in seq.items():
        if key == "idle_loop":
            continue
        keys[key] = dict(frames[s[min(hit, len(s) - 1)]], duration_ms=dur[key])
    il = seq["idle_loop"][0]
    keys["idle_a"] = dict(frames[il[0]], duration_ms=dur.get("idle_a", 960))
    keys["idle_b"] = dict(frames[il[len(il) // 2]], duration_ms=dur.get("idle_b", 960))
    meta = {**meta_extra, "frame_size": [W, H], "atlas_size": [sheet.width, H], "foot_pivot": list(pack.pivot),
            "frames": {**frames, **keys}, "sequences": {k: {"frames": s, "hit": h} for k, (s, h) in seq.items()}}
    ev = meta_extra["event"]["frame_key"]
    meta["event"] = {"frame_key": ev, "index_0_based": keys[ev]["index_0_based"]}
    text = json.dumps(meta, indent=2, ensure_ascii=False) + "\n"
    sheet.save(work / f"{out_name}.png")
    (work / f"{out_name}.json").write_text(text, encoding="utf-8", newline="\n")
    if dest:
        sheet.save(Path(dest) / f"{out_name}.png")
        (Path(dest) / f"{out_name}.json").write_text(text, encoding="utf-8", newline="\n")
    return meta
