#!/usr/bin/env python
"""Revision 01 Pilot (K1) — Nambo (C08) native 32x48 pixel-art exploration atlas.

Uses Yaric's (C01) native 32x48 pixel rig (head silhouette, messy spiky hair,
eyes, outline ramp, and true 4-frame walk strides) as the structural template,
then repaints Nambo's signature design (top ahoge, brass brow goggles, cheek
bandaid, cream scarf, rolled-sleeve brown tunic with cross-strap & pouches,
dark trousers, tan sock cuffs, brown boots) cleanly per pixel.

Output:
  web/public/assets/characters/final/C08_explore.png  (192x192, 6 cols x 4 rows)
  web/public/assets/characters/final/C08_explore.json
  docs/production/revision01/NAMBO_PILOT_REVIEW.png   (6x comparison sheet)
"""
from __future__ import annotations

import hashlib
import io
import json
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
YARIC_PNG = ROOT / 'web/public/assets/characters/final/C01_explore.png'
OUT_PNG = ROOT / 'web/public/assets/characters/final/C08_explore.png'
OUT_JSON = ROOT / 'web/public/assets/characters/final/C08_explore.json'
REVIEW_PNG = ROOT / 'docs/production/revision01/NAMBO_PILOT_REVIEW.png'

FW, FH = 32, 48
COLS, ROWS = 6, 4
T = (0, 0, 0, 0)

# Closed 24-color palette anchored directly to Yaric's outline, skin, and hair ramps
PAL = {
    'k': (41, 25, 27, 255),     # outline dark (from Yaric)
    'K': (28, 19, 21, 255),     # deep eye/shadow outline (from Yaric)
    'h': (120, 78, 65, 255),    # hair light (from Yaric)
    'H': (94, 61, 56, 255),     # hair mid (from Yaric)
    'd': (63, 45, 44, 255),     # hair dark (from Yaric)
    's': (231, 188, 155, 255),  # skin light (from Yaric)
    'S': (177, 132, 106, 255),  # skin shadow (from Yaric)
    'w': (242, 234, 224, 255),  # cheek bandaid
    'g': (226, 182, 85, 255),   # brass highlight (goggles & buckles)
    'G': (168, 121, 44, 255),   # brass mid/shadow
    'l': (72, 62, 76, 255),     # goggle lens
    'L': (116, 106, 122, 255),  # goggle lens sheen
    'c': (229, 213, 188, 255),  # scarf/sock highlight
    'C': (191, 170, 142, 255),  # scarf/sock mid
    'm': (148, 126, 103, 255),  # scarf shadow
    't': (143, 94, 68, 255),    # tunic light
    'T': (112, 68, 49, 255),    # tunic mid
    'b': (79, 46, 35, 255),     # tunic shadow / straps
    'p': (72, 52, 50, 255),     # pants/gloves light
    'P': (48, 34, 34, 255),     # pants dark
    'u': (131, 88, 64, 255),    # boot light
    'U': (98, 57, 42, 255),     # boot mid
    'z': (58, 34, 28, 255),     # boot sole/dark
}


def load_yaric():
    im = Image.open(YARIC_PNG).convert('RGBA')
    px = im.load()
    frames = {}
    for r in range(im.height // FH):
        for c in range(4):
            frames[(r, c)] = [[px[c * FW + x, r * FH + y] for x in range(FW)] for y in range(FH)]
    return frames


def clone(f):
    return [row[:] for row in f]


def flip_h(f):
    return [row[::-1] for row in f]


def put(f, x, y, key):
    if 1 <= x <= 30 and 1 <= y <= 46:
        f[y][x] = PAL[key] if key != '.' else T


def paint_rect(f, x0, y0, x1, y1, key):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(f, x, y, key)


def nearest_pal(p):
    """Map Yaric's original pixel into our clean closed Nambo palette, preserving hair/skin/outline & converting red cloak to tunic/pants."""
    r, g, b, a = p
    if a == 0:
        return T
    # Outline / very dark
    if r <= 48 and g <= 36 and b <= 36:
        return PAL['k'] if r > 33 else PAL['K']
    # Skin
    if r >= 200 and g >= 165:
        return PAL['s']
    if r >= 155 and g >= 115:
        return PAL['S']
    # Red cloak (high R vs G/B) -> tunic / leather tones
    if r - g >= 35 and r >= 85:
        if r >= 132:
            return PAL['t']
        if r >= 105:
            return PAL['T']
        return PAL['b']
    # Mid warm brown (hair / boots / leather)
    if r >= 110 and g >= 72:
        return PAL['h']
    if r >= 82 and g >= 52:
        return PAL['H']
    if r >= 58 and g >= 40:
        return PAL['d']
    return PAL['P']


def remove_isolated(f):
    """Hapus piksel terisolasi (0 tetangga 8-arah) agar tidak ada titik melayang."""
    out = clone(f)
    for y in range(1, FH - 1):
        for x in range(1, FW - 1):
            if f[y][x][3] == 0:
                continue
            n = 0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if (dx or dy) and f[y + dy][x + dx][3] > 0:
                        n += 1
            if n == 0:
                out[y][x] = T
    return out


def convert_base(yaric_frame, direction: str, bob_y: int = 0):
    """Convert a Yaric frame cleanly onto Nambo's rig without changing feet/head proportions."""
    f = [[nearest_pal(p) for p in row] for row in yaric_frame]

    # 1. Trim Yaric's flaring cloak wings so Nambo has a neat fitted adventurer jacket + visible arms
    if direction in ('down', 'up'):
        for y in range(18, 43):
            for x in range(1, 31):
                if (x <= 6 or x >= 25) and y >= 24:
                    f[y][x] = T
                if (x <= 7 or x >= 24) and y >= 28:
                    f[y][x] = T
                if (x <= 9 or x >= 22) and y >= 31:
                    f[y][x] = T
                if (x <= 8 or x >= 23) and y >= 34:
                    f[y][x] = T
        for y in range(25, 39):
            xs = [x for x in range(1, 31) if f[y][x][3] > 0]
            if xs:
                f[y][xs[0]] = PAL['k']
                f[y][xs[-1]] = PAL['k']
    elif direction == 'left':
        for y in range(19, 44):
            for x in range(20, 31):
                f[y][x] = T
        for y in range(22, 40):
            xs = [x for x in range(1, 31) if f[y][x][3] > 0]
            if xs:
                f[y][xs[-1]] = PAL['k']
    elif direction == 'right':
        for y in range(19, 44):
            for x in range(1, 12):
                f[y][x] = T
        for y in range(22, 40):
            xs = [x for x in range(1, 31) if f[y][x][3] > 0]
            if xs:
                f[y][xs[0]] = PAL['k']

    # 2. Apply Nambo's signature features cleanly at head/neck/torso/legs
    hy = bob_y  # +1 on breathing/stride-down frames

    # Top ahoge tuft (y=1..2)
    if direction in ('down', 'up'):
        put(f, 15, 1 + hy, 'k'); put(f, 16, 1 + hy, 'k'); put(f, 17, 1 + hy, 'k')
        put(f, 15, 2 + hy, 'H'); put(f, 16, 2 + hy, 'h')

    # Brass goggles on brow (y=5..7)
    if direction == 'down':
        for x, ch in [(10,'k'),(11,'g'),(12,'g'),(13,'g'),(14,'k'),(15,'b'),(16,'k'),(17,'g'),(18,'g'),(19,'g'),(20,'k')]:
            put(f, x, 5 + hy, ch)
        for x, ch in [(10,'k'),(11,'L'),(12,'l'),(13,'G'),(14,'k'),(15,'b'),(16,'k'),(17,'L'),(18,'l'),(19,'G'),(20,'k')]:
            put(f, x, 6 + hy, ch)
        for x, ch in [(10,'k'),(11,'G'),(12,'G'),(13,'G'),(14,'k'),(15,'k'),(16,'k'),(17,'G'),(18,'G'),(19,'G'),(20,'k')]:
            put(f, x, 7 + hy, ch)
        put(f, 12, 12 + hy, 'w'); put(f, 13, 12 + hy, 'w')
    elif direction == 'left':
        for x, ch in [(10,'k'),(11,'g'),(12,'g'),(13,'g'),(14,'k')]:
            put(f, x, 5 + hy, ch)
        for x, ch in [(9,'k'),(10,'L'),(11,'l'),(12,'G'),(13,'k')]:
            put(f, x, 6 + hy, ch)
        for x, ch in [(10,'k'),(11,'G'),(12,'G'),(13,'k')]:
            put(f, x, 7 + hy, ch)
        put(f, 14, 6 + hy, 'b'); put(f, 15, 6 + hy, 'b'); put(f, 16, 6 + hy, 'b')
        put(f, 13, 12 + hy, 'w')  # inside cheek, away from front nose outline
    elif direction == 'right':
        for x, ch in [(17,'k'),(18,'g'),(19,'g'),(20,'g'),(21,'k')]:
            put(f, x, 5 + hy, ch)
        for x, ch in [(18,'k'),(19,'G'),(20,'l'),(21,'L'),(22,'k')]:
            put(f, x, 6 + hy, ch)
        for x, ch in [(18,'k'),(19,'G'),(20,'G'),(21,'k')]:
            put(f, x, 7 + hy, ch)
        put(f, 15, 6 + hy, 'b'); put(f, 16, 6 + hy, 'b'); put(f, 17, 6 + hy, 'b')
        put(f, 18, 12 + hy, 'w')
    elif direction == 'up':
        for x in range(10, 22):
            put(f, x, 6 + hy, 'G' if x in (10, 11, 20, 21) else 'b')

    # Cream scarf around neck (y=14..17)
    if direction in ('down', 'up'):
        for x in range(10, 22):
            put(f, x, 14 + hy, 'k' if x in (10, 21) else 'C')
            put(f, x, 15 + hy, 'k' if x in (10, 21) else ('c' if 12 <= x <= 19 else 'C'))
            put(f, x, 16 + hy, 'k' if x in (10, 21) else ('C' if 12 <= x <= 19 else 'm'))
        for x in range(11, 21):
            put(f, x, 17 + hy, 'k' if x in (11, 20) else 'm')
    elif direction == 'left':
        for x in range(11, 20):
            put(f, x, 14 + hy, 'k' if x in (11, 19) else 'C')
            put(f, x, 15 + hy, 'k' if x in (11, 19) else ('c' if x <= 16 else 'C'))
            put(f, x, 16 + hy, 'k' if x in (11, 19) else 'm')
        for x in range(12, 19):
            put(f, x, 17 + hy, 'k' if x in (12, 18) else 'm')
    elif direction == 'right':
        for x in range(12, 21):
            put(f, x, 14 + hy, 'k' if x in (12, 20) else 'C')
            put(f, x, 15 + hy, 'k' if x in (12, 20) else ('c' if x >= 15 else 'C'))
            put(f, x, 16 + hy, 'k' if x in (12, 20) else 'm')
        for x in range(13, 20):
            put(f, x, 17 + hy, 'k' if x in (13, 19) else 'm')

    # Fitted brown adventurer tunic, clear separated arms with rolled cuffs & fingerless gloves (y=18..31)
    if direction == 'down':
        # Torso x=11..20
        for y in range(18, 25):
            for x in range(11, 21):
                put(f, x, y + hy, 't' if (x + y) % 3 == 0 else 'T')
        # Diagonal cross-strap + gold buckles
        for i, (sx, sy) in enumerate([(12, 18), (13, 19), (14, 20), (15, 21), (16, 22), (17, 23)]):
            put(f, sx, sy + hy, 'g' if i in (1, 3) else 'b')
        # Belt + center gold buckle
        for x in range(11, 21):
            put(f, x, 25 + hy, 'g' if x in (15, 16) else 'b')
        # Lower tunic flaps + tool pouches
        for y in range(26, 32):
            for x in range(11, 21):
                put(f, x, y + hy, 'b' if x in (15, 16) or y == 31 else 'T')
        put(f, 13, 28 + hy, 'g'); put(f, 18, 28 + hy, 'g')
        # Crisp arm separation outline at x=10 & x=21
        for y in range(19, 29):
            put(f, 10, y + hy, 'k'); put(f, 21, y + hy, 'k')
        # Left & right arms: sleeve (18..21), rolled cuff (22), forearm skin (23..24), fingerless glove (25..27)
        for ax_out, ax_in in [(7, 9), (22, 24)]:
            for y in range(18, 28):
                for x in range(ax_out, ax_in + 1):
                    edge = (x == ax_out and ax_out == 7) or (x == ax_in and ax_in == 24)
                    if y == 18:
                        put(f, x, y + hy, 'k')
                    elif y <= 21:
                        put(f, x, y + hy, 'k' if edge else 'T')
                    elif y == 22:
                        put(f, x, y + hy, 'k' if edge else 'c')
                    elif y <= 24:
                        put(f, x, y + hy, 'k' if edge else 's')
                    elif y <= 26:
                        put(f, x, y + hy, 'k' if edge else 'p')
                    else:
                        put(f, x, y + hy, 'k')
            # clear anything outside arms
            for y in range(18, 29):
                put(f, 6 if ax_out == 7 else 25, y + hy, '.')
    elif direction == 'up':
        for y in range(18, 25):
            for x in range(11, 21):
                put(f, x, y + hy, 'b' if x in (13, 18) else 'T')
        for x in range(11, 21):
            put(f, x, 25 + hy, 'G' if x in (13, 18) else 'b')
        for y in range(26, 32):
            for x in range(11, 21):
                put(f, x, y + hy, 'b' if y == 31 else 'T')
        put(f, 13, 28 + hy, 'g'); put(f, 18, 28 + hy, 'g')
        for y in range(19, 29):
            put(f, 10, y + hy, 'k'); put(f, 21, y + hy, 'k')
        for ax_out, ax_in in [(7, 9), (22, 24)]:
            for y in range(18, 28):
                for x in range(ax_out, ax_in + 1):
                    edge = (x == ax_out and ax_out == 7) or (x == ax_in and ax_in == 24)
                    if y == 18:
                        put(f, x, y + hy, 'k')
                    elif y <= 21:
                        put(f, x, y + hy, 'k' if edge else 'T')
                    elif y == 22:
                        put(f, x, y + hy, 'k' if edge else 'c')
                    elif y <= 24:
                        put(f, x, y + hy, 'k' if edge else 'S')
                    elif y <= 26:
                        put(f, x, y + hy, 'k' if edge else 'P')
                    else:
                        put(f, x, y + hy, 'k')
            for y in range(18, 29):
                put(f, 6 if ax_out == 7 else 25, y + hy, '.')
    else:
        # Left/Right: paint over any stray red/skin pixels on chest y=18..31 with clean tunic & belt
        for y in range(18, 25):
            for x in range(10, 21):
                if f[y + hy][x][3] > 0 and f[y + hy][x] != PAL['k']:
                    f[y + hy][x] = PAL['T']
        for x in range(11, 20):
            if f[25 + hy][x][3] > 0 and f[25 + hy][x] != PAL['k']:
                f[25 + hy][x] = PAL['g'] if x in (13, 18) else PAL['b']
        for y in range(26, 32):
            for x in range(10, 21):
                if f[y + hy][x][3] > 0 and f[y + hy][x] != PAL['k']:
                    f[y + hy][x] = PAL['T']
        # Side rolled cuff & hand accent
        cx = 15 if direction == 'left' else 16
        put(f, cx, 22 + hy, 'c'); put(f, cx + (1 if direction == 'left' else -1), 22 + hy, 'c')
        put(f, cx, 23 + hy, 's'); put(f, cx, 24 + hy, 'p')

    # Pants (y=32..39), cream socks (y=40..41), brown boots (y=42..46)
    for y in range(32, 40):
        for x in range(1, 31):
            if f[y][x][3] > 0 and f[y][x] != PAL['k']:
                f[y][x] = PAL['p'] if y <= 35 else PAL['P']
    if direction in ('down', 'up') and bob_y == 0:
        for y in range(37, 40):
            put(f, 14, y, 'k'); put(f, 15, y, '.'); put(f, 16, y, '.'); put(f, 17, y, 'k')
    for y in (40, 41):
        for x in range(1, 31):
            if f[y][x][3] > 0 and f[y][x] != PAL['k']:
                f[y][x] = PAL['c'] if y == 40 else PAL['C']
    for y in range(42, 47):
        for x in range(1, 31):
            if f[y][x][3] > 0 and f[y][x] != PAL['k']:
                f[y][x] = PAL['z'] if y == 46 else (PAL['u'] if y == 44 else PAL['U'])

    return remove_isolated(f)


def make_idle_derivatives(stand, yaric_idles, direction: str):
    """Use Yaric's exact idle head/torso rhythm while keeping feet (y>=40) identical."""
    # Frame 3: subtle inhale (head/torso down 1px via Yaric idle frame 2 converted)
    f3 = convert_base(yaric_idles[2], direction, bob_y=1)
    # Frame 4: breeze on ahoge & scarf
    f4 = clone(stand)
    # Shift ahoge tuft 1px right
    for x in range(14, 19):
        put(f4, x, 1, '.')
    put(f4, 16, 1, 'k'); put(f4, 17, 1, 'k'); put(f4, 18, 1, 'k')
    # Shift scarf highlight subtly
    for x in range(11, 20):
        if f4[15][x] == PAL['c']:
            f4[15][x] = PAL['C']
        elif f4[15][x] == PAL['C']:
            f4[15][x] = PAL['c']
    # Frame 5: exhale + scarf breeze combined
    f5 = clone(f3)
    for x in range(11, 20):
        if f5[16][x] == PAL['c']:
            f5[16][x] = PAL['C']
        elif f5[16][x] == PAL['C']:
            f5[16][x] = PAL['c']
    # Guarantee identical foot rows y>=40 across idle
    for f in (f3, f4, f5):
        for y in range(40, 48):
            f[y] = stand[y][:]
    return [f3, f4, f5]


def to_image(grid) -> Image.Image:
    im = Image.new('RGBA', (FW, FH))
    px = im.load()
    for y in range(FH):
        for x in range(FW):
            px[x, y] = grid[y][x]
    return im


def main():
    yaric = load_yaric()
    dirs = ['down', 'left', 'right', 'up']
    rows = {}
    for r, d in enumerate(dirs):
        # Yaric walk row = r, cols 0..3; Yaric idle row = 4+r, cols 0..3
        stand = convert_base(yaric[(r, 0)], d, bob_y=0)
        walk1 = convert_base(yaric[(r, 1)], d, bob_y=1)
        walk2 = convert_base(yaric[(r, 3)], d, bob_y=1)
        idles = make_idle_derivatives(stand, [yaric[(4 + r, k)] for k in range(4)], d)
        rows[d] = [stand, walk1, walk2, *idles]

    atlas = Image.new('RGBA', (FW * COLS, FH * ROWS))
    meta = {
        'entity_id': 'C08',
        'status': 'NEEDS_REVIEW',
        'review': 'HUMAN_REVIEW_PENDING',
        'generated_by': 'web/scripts/author-nambo-pilot.py',
        'phase': 'Revision 01 Pilot',
        'source': 'assets/phase10/sources/C08_turnaround.png',
        'source_sha256': hashlib.sha256((ROOT / 'assets/phase10/sources/C08_turnaround.png').read_bytes()).hexdigest(),
        'provenance': 'Native 32x48 pixel-art pilot built directly on Yaric (C01) body rig, outline ramp, and walk strides.',
        'frame_size': [FW, FH],
        'atlas_size': [FW * COLS, FH * ROWS],
        'cols': COLS,
        'pivot': [16, 46],
        'baseline_y': 46,
        'frames': {},
        'anims': {},
        'notes': [
            'Revision 01 K1 pilot: native 32x48 pixel art using Yaric (C01) body/head/walk rig.',
            'Hard alpha (0/255), <= 24 closed palette colors, 0 border pixels, feet anchored at y=46.',
        ],
    }

    prefixes = ['front', 'left', 'right', 'back']
    for r, d in enumerate(dirs):
        for c, grid in enumerate(rows[d]):
            im = to_image(grid)
            bb = im.getbbox()
            assert bb is not None
            x0, y0, x1_ex, y1_ex = bb
            assert y1_ex - 1 == 46, f'{d} {c} foot y1={y1_ex - 1}'
            assert x0 >= 1 and x1_ex - 1 <= 30 and y0 >= 1, f'{d} {c} margin {bb}'
            atlas.paste(im, (c * FW, r * FH))
            meta['frames'][f'{prefixes[r]}_{c}'] = {
                'rect': [c * FW, r * FH, FW, FH],
                'pivot': [16, 46],
                'bbox': {'x0': x0, 'y0': y0, 'x1': x1_ex - 1, 'y1': y1_ex - 1, 'w': x1_ex - x0, 'h': y1_ex - y0},
            }
        meta['anims'][d] = {
            'idle': {'frames': [r * COLS + c for c in [0, 3, 4, 5]], 'fps': 3},
            'walk': {'frames': [r * COLS + c for c in [0, 1, 0, 2]], 'fps': 7},
        }

    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT_PNG)
    OUT_JSON.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')

    # Build 6x review sheet comparing Yaric | Old Nambo (git HEAD) | Pilot Nambo
    y_im = Image.open(YARIC_PNG).convert('RGBA')
    try:
        old_bytes = subprocess.run(
            ['git', 'show', 'HEAD:web/public/assets/characters/final/C08_explore.png'],
            cwd=ROOT, capture_output=True, check=True,
        ).stdout
        old_nambo = Image.open(io.BytesIO(old_bytes)).convert('RGBA')
    except Exception:
        old_nambo = atlas

    scale = 6
    cw, ch = FW * scale, FH * scale
    sheet = Image.new('RGB', (cw * 5 + 40, ch * 4 + 70), '#2b2434')
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 10), 'K1 PILOT NAMBO (C08)  |  Col 1: Yaric (C01)   Col 2: Old Nambo   Col 3-5: Pilot Nambo (Stand / Walk1 / Walk2)', fill='#eee0c8')
    for r in range(4):
        y = 44 + r * ch
        y_cell = y_im.crop((0, r * FH, FW, (r + 1) * FH)).resize((cw, ch), Image.Resampling.NEAREST)
        o_cell = old_nambo.crop((0, r * FH, FW, (r + 1) * FH)).resize((cw, ch), Image.Resampling.NEAREST)
        sheet.paste(y_cell, (12, y), y_cell)
        sheet.paste(o_cell, (20 + cw, y), o_cell)
        for k, col_idx in enumerate([0, 1, 2]):
            p_cell = atlas.crop((col_idx * FW, r * FH, (col_idx + 1) * FW, (r + 1) * FH)).resize((cw, ch), Image.Resampling.NEAREST)
            sheet.paste(p_cell, (28 + (2 + k) * cw, y), p_cell)
    REVIEW_PNG.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(REVIEW_PNG)
    print(f'Saved {OUT_PNG.relative_to(ROOT)} and {REVIEW_PNG.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
