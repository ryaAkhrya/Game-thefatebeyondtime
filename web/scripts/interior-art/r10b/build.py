"""R10b — atlas perabot `interior_props` + latar ruangan interior (kayu/plester/batu), dipanggang tanpa derau.
Usage (dari folder skill pixel-art):  python -I <repo>/web/scripts/interior-art/r10b/build.py OUT_DIR [RUNTIME_DIR]
Latar menggantikan lukisan kanvas runtime lama di InteriorScene (noise per piksel + gradasi cahaya halus). Ukuran ruangan & garis
lantai sama dengan world/interiors.ts (ROOM_W 416, ROOM_H 288, ROOM_FLOOR_TOP 76, keset ROOM_EXIT). DRAFT / NEEDS_REVIEW.
"""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402

spec = importlib.util.spec_from_file_location("props", HERE / "props.py")
pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)

ROOM_W, ROOM_H, FLOOR_TOP = 416, 288, 76
EXIT = (184, 270, 48, 18)
SIDE = 16          # tebal tutup dinding samping (tampak atas)
FRONT = 278        # baris awal tutup dinding depan
INK = (0x1d, 0x16, 0x25)


def hx(s):
    s = s.lstrip("#"); return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def h32(x, y, seed=0):
    v = (x * 374761393 + y * 668265263 + seed * 2246822519) & 0xFFFFFFFF
    v = ((v ^ (v >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((v ^ (v >> 16)) & 0xFFFFFFFF) / 4294967296


# ---------------------------------------------------------------------------------------------- palet per gaya
STYLES = {
    # Liora: papan vertikal hangat
    "wood": dict(
        wall=["#8c6a4c", "#7c5d42", "#6c4f38", "#4c3626"], cap=["#5a4030", "#3e2c22"], trim=["#6a4a32", "#4e3624"],
        floor=["#86634a", "#79583f", "#6c4e37", "#4c3626"], lit=["#a07a58", "#94704f", "#866446"], shadow="#5a412f",
        windows=(72, 208, 344), curtain=["#8a9a5e", "#6b7c45"]),
    # Aveloria rumah: plester krem bertiang kayu (setengah kayu, sebahasa dengan fasad kota)
    "plaster": dict(
        wall=["#ddcbac", "#cdb999", "#b9a383", "#6b4a33"], cap=["#6b4a33", "#4a3222"], trim=["#7a5a3e", "#5a3e2a"],
        floor=["#8e6a4c", "#816043", "#73553b", "#523a28"], lit=["#a8825e", "#9c7856", "#8e6c4c"], shadow="#5e4430",
        windows=(72, 208, 344), curtain=["#9a4e3c", "#76352d"]),
    # Arsip: batu dingin, lantai ubin batu
    "stone": dict(
        wall=["#5e6068", "#53555c", "#484a51", "#2e2f35"], cap=["#3e3f46", "#2a2a30"], trim=["#4a3a30", "#33271f"],
        floor=["#6c6a6e", "#626064", "#57555a", "#3c3a40"], lit=["#838086", "#7a777d", "#6e6b72"], shadow="#48464c",
        windows=(208,), curtain=None),
}


POSTS = (18, 137, 273, 392)   # tiang setengah-kayu di antara jendela


def room(style):
    S = STYLES[style]
    img = np.zeros((ROOM_H, ROOM_W, 3), np.uint8)
    put = lambda x0, y0, x1, y1, c: img.__setitem__((slice(y0, y1), slice(x0, x1)), hx(c) if isinstance(c, str) else c)
    W = [hx(c) for c in S["wall"]]
    F = [hx(c) for c in S["floor"]]
    L = [hx(c) for c in S["lit"]]
    # ---- lantai
    tone = np.zeros((ROOM_H, ROOM_W), np.int8)   # 0..2 = tone papan, 3 = sambungan
    if style == "stone":
        rh, cw = 18, 30
        for y in range(FLOOR_TOP - 6, ROOM_H):
            r = (y - (FLOOR_TOP - 6)) // rh
            for x in range(ROOM_W):
                off = (r % 2) * (cw // 2)
                c = (x + off) // cw
                if (y - (FLOOR_TOP - 6)) % rh == 0 or (x + off) % cw == 0:
                    tone[y, x] = 3
                else:
                    tone[y, x] = int(h32(c, r, 3) * 3)
                    # retak tipis pada sebagian ubin
                    if h32(c, r, 9) > 0.95 and (x + off) % cw == (y % rh) + 4:
                        tone[y, x] = 3
    else:
        rh = 10
        for y in range(FLOOR_TOP - 6, ROOM_H):
            r = (y - (FLOOR_TOP - 6)) // rh
            yy = (y - (FLOOR_TOP - 6)) % rh
            for x in range(ROOM_W):
                ln = 56 + int(h32(r, 0, 1) * 24)
                off = int(h32(r, 1, 2) * ln)
                p = (x + off) // ln
                if yy == 0 or (x + off) % ln == 0:
                    tone[y, x] = 3
                else:
                    t = int(h32(p, r, 4) * 3)
                    # serat: satu garis putus di tengah sebagian papan, tanpa titik acak
                    if yy == 5 and h32(p, r, 5) > 0.45 and ((x + off) % ln) % 18 < 11:
                        t = min(t + 1, 2)
                    # mata kayu: blok 2x2 sesekali
                    kx = int(h32(p, r, 6) * (ln - 8)) + 4
                    if h32(p, r, 7) > 0.9 and ((x + off) % ln) in (kx, kx + 1, kx + 2) and yy in (4, 5):
                        t = 2
                    tone[y, x] = t
    for y in range(FLOOR_TOP - 6, ROOM_H):
        for x in range(ROOM_W):
            img[y, x] = F[tone[y, x]]
    # ---- berkas cahaya jendela di lantai: jajaran genjang bertangga, tone dinaikkan satu tingkat (keras)
    for wx in S["windows"]:
        for y in range(FLOOR_TOP, FLOOR_TOP + 86):
            d = y - FLOOR_TOP
            x0 = wx - 14 + (d * 3) // 5
            x1 = wx + 14 + (d * 4) // 5
            # ujung bawah memudar dengan tangga papan (setiap 2 baris berkurang 2 px)
            if d > 64:
                cut = (d - 64) * 2
                x0 += cut; x1 -= cut
            for x in range(max(SIDE, x0), min(ROOM_W - SIDE, x1)):
                t = tone[y, x]
                if t < 3:
                    img[y, x] = L[t]
    # ---- dinding belakang
    for y in range(0, FLOOR_TOP - 6):
        for x in range(ROOM_W):
            if style == "wood":
                seam = x % 20 == 0
                t = 3 if seam else (0 if x % 20 == 1 else 1 + int(h32(x // 20, 0, 8) * 2))
                if y in (22, 23) and not seam:   # balok melintang
                    t = 3 if y == 23 else 0
                img[y, x] = W[t]
            elif style == "plaster":
                post = any(0 <= x - px0 < 6 for px0 in POSTS)
                beam = y in range(24, 29)
                if post or beam:
                    img[y, x] = hx(S["trim"][0]) if not (any(x - px0 == 5 for px0 in POSTS) or y == 28) else hx(S["trim"][1])
                else:
                    # plester: dua tone bergumpal halus (blok 8x6), tanpa derau per piksel
                    img[y, x] = W[0] if h32(x // 8, y // 6, 11) > 0.35 else W[1]
                    if any(x - px0 in (6, 7) for px0 in POSTS) or y in (29, 30):
                        img[y, x] = W[2]   # bayangan di bawah balok & sisi kanan tiang
            else:
                r = y // 12
                off = (r % 2) * 14
                if y % 12 == 0 or (x + off) % 28 == 0:
                    img[y, x] = W[3]
                else:
                    t = int(h32((x + off) // 28, r, 12) * 3)
                    img[y, x] = W[t]
                    if y % 12 == 1:
                        img[y, x] = W[0] if t > 0 else W[0]
    # lis bawah dinding (wainscot)
    put(0, FLOOR_TOP - 14, ROOM_W, FLOOR_TOP - 7, S["trim"][0])
    put(0, FLOOR_TOP - 14, ROOM_W, FLOOR_TOP - 13, S["trim"][1] if style == "stone" else hx(S["wall"][0]))
    put(0, FLOOR_TOP - 8, ROOM_W, FLOOR_TOP - 6, S["trim"][1])
    # tutup dinding atas (dilihat dari atas)
    put(0, 0, ROOM_W, 6, S["cap"][0]); put(0, 5, ROOM_W, 6, S["cap"][1]); put(0, 0, ROOM_W, 1, INK)
    # ---- jendela
    for wx in S["windows"]:
        w = 30 if style != "stone" else 22
        top = 14 if style != "stone" else 10
        hgt = 30 if style != "stone" else 34
        put(wx - w // 2 - 3, top - 3, wx + w // 2 + 3, top + hgt + 3, INK)
        put(wx - w // 2 - 2, top - 2, wx + w // 2 + 2, top + hgt + 2, S["trim"][1])
        put(wx - w // 2, top, wx + w // 2, top + hgt, "#9ec2d2")
        put(wx - w // 2, top, wx + w // 2, top + hgt // 2 - 2, "#c4dde6")
        put(wx - w // 2, top, wx - w // 2 + 6, top + 6, "#e4f0f2")
        put(wx - 1, top, wx + 1, top + hgt, S["trim"][1])
        put(wx - w // 2, top + hgt // 2 - 1, wx + w // 2, top + hgt // 2 + 1, S["trim"][1])
        if style == "stone":   # puncak busur jendela batu
            for i in range(6):
                put(wx - w // 2 - 3 + i, top - 4 - (6 - i) // 2, wx + w // 2 + 3 - i, top - 3, S["wall"][3])
        # ambang
        put(wx - w // 2 - 5, top + hgt + 2, wx + w // 2 + 5, top + hgt + 5, S["trim"][0])
        put(wx - w // 2 - 5, top + hgt + 5, wx + w // 2 + 5, top + hgt + 6, INK)
        if S["curtain"]:
            c0, c1 = hx(S["curtain"][0]), hx(S["curtain"][1])
            for side in (-1, 1):
                xa = wx - w // 2 - 7 if side < 0 else wx + w // 2 + 1
                for y in range(top - 4, top + hgt + 1):
                    widen = max(0, (y - (top + hgt - 10)) // 3)
                    for x in range(xa - (widen if side < 0 else 0), xa + 6 + (widen if side > 0 else 0)):
                        edge = x == xa + 5 + (widen if side > 0 else 0) if side < 0 else x == xa - (0)
                        img[y, x] = c1 if (x - xa) % 3 == 2 or edge else c0
            put(wx - w // 2 - 9, top - 6, wx + w // 2 + 9, top - 4, INK)   # batang gorden
    # ---- bayangan kontak dinding belakang di lantai (2 tingkat, keras)
    sh = hx(S["shadow"])
    for y in range(FLOOR_TOP - 6, FLOOR_TOP - 1):
        img[y, :] = F[3]
    for y in range(FLOOR_TOP - 1, FLOOR_TOP + 3):
        for x in range(ROOM_W):
            if tone[y, x] < 3 or y < FLOOR_TOP + 1:
                img[y, x] = sh
    # ---- dinding samping: tutup atas + bayangan di lantai sisi kiri (cahaya dari kiri-atas)
    cap0, cap1 = hx(S["cap"][0]), hx(S["cap"][1])
    for y in range(ROOM_H):
        img[y, 0:SIDE] = cap0; img[y, ROOM_W - SIDE:] = cap0
        img[y, SIDE - 2] = cap1; img[y, ROOM_W - SIDE + 1] = cap1
        img[y, SIDE - 1] = INK; img[y, ROOM_W - SIDE] = INK
        img[y, 0] = INK; img[y, ROOM_W - 1] = INK
        if y >= FLOOR_TOP - 6:
            for x in range(SIDE, SIDE + 5):
                if tone[y, x] < 3:
                    img[y, x] = sh
    # ---- dinding depan + ambang pintu
    ex, ey, ew, eh = EXIT
    for y in range(FRONT, ROOM_H):
        for x in range(ROOM_W):
            if ex <= x < ex + ew:
                continue
            img[y, x] = cap0
    put(0, FRONT, ex, FRONT + 1, INK); put(ex + ew, FRONT, ROOM_W, FRONT + 1, INK)
    put(0, FRONT + 1, ex, FRONT + 2, cap1); put(ex + ew, FRONT + 1, ROOM_W, FRONT + 2, cap1)
    put(ex - 1, FRONT, ex, ROOM_H, INK); put(ex + ew, FRONT, ex + ew + 1, ROOM_H, INK)
    put(0, ROOM_H - 1, ROOM_W, ROOM_H, INK)
    # keset: tenun bergaris dengan rumbai
    mx0, my0 = ex + 4, ey - 2
    put(mx0, my0, mx0 + ew - 8, my0 + 12, "#6a2e2a")
    put(mx0 + 2, my0 + 2, mx0 + ew - 10, my0 + 10, "#8a443a")
    put(mx0 + 4, my0 + 5, mx0 + ew - 12, my0 + 7, "#b48f48")
    for x in range(mx0, mx0 + ew - 8, 2):
        img[my0 + 12, x] = hx("#8a6a33")
    # ambang batu di celah pintu
    put(ex, ROOM_H - 6, ex + ew, ROOM_H - 1, "#6e686c"); put(ex, ROOM_H - 6, ex + ew, ROOM_H - 5, "#8a848a")
    return Image.fromarray(img, "RGB").convert("RGBA")


# ---------------------------------------------------------------------------------------------- atlas perabot
def props_atlas():
    names, ims = [], []
    for name, mk in pr.PROPS.items():
        f = mk(); ims.append(to_image(f, build(f).keys).convert("RGBA")); names.append(name)
    PAD, W = 2, 512
    x = y = PAD; rowh = 0; frames = {}
    placed = []
    for n, im in zip(names, ims):
        if x + im.width + PAD > W:
            x = PAD; y += rowh + PAD; rowh = 0
        placed.append((n, im, x, y)); x += im.width + PAD; rowh = max(rowh, im.height)
    H = y + rowh + PAD
    atlas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for n, im, px, py in placed:
        atlas.alpha_composite(im, (px, py))
        frames[n] = {"frame": {"x": px, "y": py, "w": im.width, "h": im.height}, "rotated": False, "trimmed": False,
                     "spriteSourceSize": {"x": 0, "y": 0, "w": im.width, "h": im.height}, "sourceSize": {"w": im.width, "h": im.height},
                     "pivot": {"x": 0.5, "y": 1}}
    meta = {"frames": frames, "meta": {"app": "interior-art/r10b/build.py (skill pixel-art)", "image": "interior_props.png", "size": {"w": W, "h": H}, "scale": "1"}}
    return atlas, meta


out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
atlas, meta = props_atlas()
rooms = {s: room(s) for s in STYLES}
targets = [out] + ([Path(sys.argv[2])] if len(sys.argv) > 2 else [])
for d in targets:
    d.mkdir(parents=True, exist_ok=True)
    atlas.save(d / "interior_props.png")
    (d / "interior_props.json").write_text(json.dumps(meta), encoding="utf-8", newline="\n")
    for s, im in rooms.items():
        im.save(d / f"room_{s}.png")
for s, im in rooms.items():
    im.resize((ROOM_W * 2, ROOM_H * 2), Image.NEAREST).save(out / f"room_{s}_2x.png")
print("ok", len(meta["frames"]), "frames", atlas.size, "rooms", list(rooms))
