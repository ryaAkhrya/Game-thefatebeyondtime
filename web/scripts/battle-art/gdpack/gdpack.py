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


MAX_TEXTURE = 4096   # batas aman lebar/tinggi tekstur WebGL di GPU umum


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
    bg_method: str = "core"   # "core" (sheet latar sangat gelap & seragam: Varlgrim) | "local" (latar bergradasi dekat warna kain: bandit)
    out_names: list = field(default_factory=list)


def load_strip(s: Strip) -> np.ndarray:
    im = Image.open(s.path).convert("RGB")
    a = np.array(im.resize((im.width // s.k, im.height // s.k), Image.NEAREST)).astype(int)
    l, t, r, b = s.trim
    return a[t:a.shape[0] - b if b else None, l:a.shape[1] - r if r else None]


def bg_mask(a: np.ndarray, tol: float) -> np.ndarray:
    """Latar = BUKAN figur. Figur = inti terang (kanal maks >= tol) + 1 px garis luar yang benar-benar LEBIH GELAP dari latar
    sheet (garis asli), lubang hanya diisi bila kecil (bintik). Celah latar yang terjepit di antara tongkat/lengan/jubah
    TETAP latar (R11d fix: dulu fill_holes penuh -> bercak hitam di sprite)."""
    core = ndimage.binary_opening(a.max(-1) >= tol, structure=np.ones((2, 2)))
    lum = a @ np.array([0.299, 0.587, 0.114])
    border = np.concatenate([lum[0], lum[-1], lum[:, 0], lum[:, -1]])
    bg_l = float(np.median(border))
    ring = ndimage.binary_dilation(core, iterations=1) & ~core & (lum < bg_l - 3)
    fg = core | ring
    holes = ndimage.binary_fill_holes(fg) & ~fg
    lab, n = ndimage.label(holes)
    if n:
        sizes = ndimage.sum(holes, lab, range(1, n + 1))
        small = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s <= 6])
        fg |= small
    return ~fg


def bg_mask_local(a: np.ndarray, tol: float = 10.0, pocket_tol: float = 5.0) -> np.ndarray:
    """Latar bergradasi (vignette panel bandit): acuan = interpolasi vertikal baris atas & bawah strip. Latar = mirip acuan dan
    tersambung ke tepi strip, ditambah kantong terjepit (>= 12 px) yang sangat mirip acuan. Kain gelap figur tetap figur."""
    H = a.shape[0]
    top = ndimage.median_filter(a[:2].mean(0), size=(15, 1))
    bot = ndimage.median_filter(a[-2:].mean(0), size=(15, 1))
    # banner/garis panel di baris atas (jauh lebih terang dari bawah) bukan latar: kolom itu memakai acuan baris bawah
    lt, lb = top @ [0.299, 0.587, 0.114], bot @ [0.299, 0.587, 0.114]
    top = np.where((lt > lb + 12)[:, None], bot, top)
    t = np.linspace(0, 1, H)[:, None, None]
    ref = (1 - t) * top[None] + t * bot[None]
    d = np.abs(a - ref).max(-1)
    near = d < tol
    lab, n = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    # kantong terjepit = latar SERAGAM (rata-rata jarak < 3, besar >= 20 px). Kain gelap bertekstur bukan latar
    # (R11f fix: dulu kain/celana gelap ikut terbuang -> tekstur bolong)
    tight = (d < pocket_tol) & ~bg
    pl, pn = ndimage.label(tight)
    if pn:
        ps = ndimage.sum(tight, pl, range(1, pn + 1))
        pm = ndimage.mean(d, pl, range(1, pn + 1))
        bg |= np.isin(pl, [i + 1 for i in range(pn) if ps[i] >= 20 and pm[i] < 3.0])
    return bg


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
        if k == big or s < max(10, 0.05 * sizes.max()):      # serpih/kerikil lepas (< 5% badan) dibuang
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


def figures(pack: Pack):
    """-> list of (name, rgb_src, fg_src, anchor) per figur dipakai; anchor per animasi (dasar kaki, pusat kaki figur pertama)."""
    out = []
    for s in pack.strips:
        a = load_strip(s)
        bg = bg_mask_local(a) if pack.bg_method == "local" else bg_mask(a, pack.bg_tol)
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


def downscale(pack: Pack, idx, pal, m, anchor, xc_override=None):
    """R11f: perkecil ke tinggi Yaric dengan WARNA DOMINAN per sel (indeks palet terbanyak di sel sumber), bukan sampel/rata-rata
    -> tanpa warna campuran yang membuat buram. Sel transparan bila < 50% sumbernya figur. Lalu despeckle piksel tunggal."""
    yb, xc, _ = anchor
    if xc_override is not None:
        xc = xc_override
    W, H = pack.cell
    px, py = pack.pivot
    P = pack.P
    xs = np.nonzero(m.any(0))[0]
    if len(xs):
        u0 = px + (xs.min() - xc) / P
        u1 = px + (xs.max() + 1 - xc) / P
        if u1 - u0 <= W - 4:
            if u0 < 2:
                xc -= (2 - u0) * P
            elif u1 > W - 2:
                xc += (u1 - (W - 2)) * P
    Hs, Ws = m.shape
    out = np.full((H, W), -1)
    for v in range(H):
        sy1 = yb + 1 - (py - v) * P
        sy0 = sy1 - P
        r0, r1 = max(0, int(np.floor(sy0 + 1e-6))), min(Hs, int(np.ceil(sy1 - 1e-6)))
        if r1 <= r0:
            continue
        for u in range(W):
            sx0 = xc + (u - px) * P
            c0, c1 = max(0, int(np.floor(sx0 + 1e-6))), min(Ws, int(np.ceil(sx0 + P - 1e-6)))
            if c1 <= c0:
                continue
            mm = m[r0:r1, c0:c1]
            if mm.mean() < 0.5:
                continue
            out[v, u] = np.bincount(idx[r0:r1, c0:c1][mm]).argmax()
    o2 = out.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            c = out[y, x]
            if c < 0:
                continue
            nb = [out[y - 1, x], out[y + 1, x], out[y, x - 1], out[y, x + 1]]
            if min(nb) >= 0 and all(n != c for n in nb):
                vals, cnt = np.unique(nb, return_counts=True)
                if cnt.max() >= 3:
                    o2[y, x] = vals[cnt.argmax()]
    al = largest(o2 >= 0)
    rgb = np.zeros((H, W, 3), int)
    rgb[al] = pal[o2[al]]
    return rgb, al


def drop_dark_bars(img: np.ndarray, al: np.ndarray) -> None:
    """Buang batang hitam ramping vertikal (lebar <= 6, tinggi >= 12, hampir hitam) yang menempel di siluet: garis/sambungan
    sheet sumber, bukan bagian karakter (GD R11d: tidak boleh ada item hitam)."""
    lum = img[..., :3].astype(float) @ [0.299, 0.587, 0.114]
    vdark = al & (lum < 22)
    lab, n = ndimage.label(vdark, structure=np.ones((3, 3)))
    for k in range(1, n + 1):
        comp = lab == k
        ys, xs = np.nonzero(comp)
        h, w = ys.max() - ys.min() + 1, xs.max() - xs.min() + 1
        thin = h >= 12 and w <= 6 and h >= 2.5 * w
        # gumpalan hitam padat yang sebagian besar kelilingnya terbuka ke area transparan (tempelan sheet, bukan kain di badan)
        ring = ndimage.binary_dilation(comp) & ~comp
        open_share = (ring & ~al).sum() / max(1, ring.sum())
        solid = h >= 10 and w >= 3 and len(ys) / (h * w) > 0.7 and open_share > 0.35
        if thin or solid:
            al[ys, xs] = False
            img[ys, xs] = 0


def tint_dark_edges(img: np.ndarray, al: np.ndarray, dark=46.0, k=0.55) -> None:
    """Piksel tepi siluet yang hitam pekat (garis asli sumber) diwarnai = rata-rata warna badan terang di sekitarnya x k,
    supaya tidak ada outline hitam tebal (GD R11d). Garis detail di DALAM badan tidak disentuh."""
    rgb = img[..., :3].astype(float)
    lum = rgb @ [0.299, 0.587, 0.114]
    edge = al & ~ndimage.binary_erosion(al)
    H, W = al.shape
    src = rgb.copy()
    for _ in range(2):   # dua lapis: garis 2 px sumber ikut terwarnai
        new = []
        for y, x in zip(*np.nonzero(edge & (lum < dark))):
            acc, n = np.zeros(3), 0
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < H and 0 <= xx < W and al[yy, xx] and lum[yy, xx] >= dark:
                        acc += src[yy, xx]
                        n += 1
            if n:
                new.append((y, x, acc / n * k))
        for y, x, c in new:
            img[y, x, :3] = np.clip(c, 0, 255).astype(np.uint8)
            lum[y, x] = c @ [0.299, 0.587, 0.114]
        edge = al & ~ndimage.binary_erosion(al, iterations=2)
    # tepi yang tetap hampir hitam (kain gelap tanpa tetangga terang): angkat ke gelap hangat, bukan hitam pekat
    rgb = img[..., :3].astype(float)
    lum = rgb @ [0.299, 0.587, 0.114]
    rim = al & ~ndimage.binary_erosion(al) & (lum < 16)
    warm = np.array([44.0, 30.0, 30.0])
    img[rim, :3] = np.clip(rgb[rim] * 0.4 + warm * 0.6, 0, 255).astype(np.uint8)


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
    # palet bersama dari piksel figur semua frame (sebelum diperkecil), lalu peta indeks per strip
    rng = np.random.default_rng(1)
    samples = np.concatenate([a[m] for _, a, m, _ in figs])
    if len(samples) > 200000:
        samples = samples[rng.choice(len(samples), 200000, replace=False)]
    q = Image.fromarray(samples.reshape(-1, 1, 3).astype(np.uint8)).quantize(colors=pack.colors, method=Image.Quantize.MEDIANCUT,
                                                                               dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:pack.colors * 3]).reshape(-1, 3)
    cache = {}
    names = []
    W, H = pack.cell
    for name, a, m, anc in figs:
        key = id(a)
        if key not in cache:
            flat = a.reshape(-1, 3)
            best = np.zeros(len(flat), int)
            bd = np.full(len(flat), np.inf)
            for i, c in enumerate(pal):
                dd = ((flat - c) ** 2).sum(1)
                better = dd < bd
                bd[better] = dd[better]
                best[better] = i
            cache[key] = best.reshape(a.shape[:2])
        rgb, al = downscale(pack, cache[key], pal, m, anc)
        img = np.zeros((H, W, 4), np.uint8)
        img[al, :3] = rgb[al]
        img[al, 3] = 255
        drop_dark_bars(img, al)
        al = largest(al)
        img[~al] = 0
        tint_dark_edges(img, al)
        soft_outline(img, al)
        ys = np.nonzero(img[..., 3].any(1))[0]
        if len(ys):
            dy = pack.pivot[1] - ys.max()
            if dy:
                img = np.roll(img, dy, axis=0)
        Image.fromarray(img).save(work / f"{name}.png")
        names.append(name)
    (work / "frames.json").write_text(json.dumps(names, indent=1) + chr(10), encoding="utf-8", newline=chr(10))
    return names


def atlas(pack: Pack, work: Path, names: list, seq: dict, dur: dict, idle_ms: int, meta_extra: dict, out_name: str, dest=None):
    W, H = pack.cell
    # R11e fix: tekstur maks 4096 px (banyak GPU laptop) -> atlas dibungkus per baris; Phaser mengiris spritesheet baris demi baris
    cols = max(1, min(len(names), MAX_TEXTURE // W))
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGBA", (W * cols, H * rows), (0, 0, 0, 0))
    frames = {}
    for i, n in enumerate(names):
        x, y = (i % cols) * W, (i // cols) * H
        sheet.alpha_composite(Image.open(work / f"{n}.png").convert("RGBA"), (x, y))
        frames[n] = {"index_0_based": i, "rect": [x, y, W, H], "pivot": list(pack.pivot), "duration_ms": 120}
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
    meta = {**meta_extra, "frame_size": [W, H], "atlas_size": [sheet.width, sheet.height], "frame_count": len(names),
            "columns": cols, "foot_pivot": list(pack.pivot),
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
