#!/usr/bin/env python
"""Revision 01 — Contoh 1 Karakter: Nambo (C08) native 32x48 pixel-art exploration atlas.

Hand-polished 32x48 pixel-art sprite combining Yaric's (C01) crisp warm dark
outlines (#29191b / #1c1315), expressive eyes, and dynamic walk cycles with
Nambo's canonical Scrap Wanderer silhouette and proportions:
  - Fluffy messy chestnut hair + top ahoge + compact brass goggles in hair
  - Expressive eyes + diagonal cream bandaid on right cheek (asymmetric L/R)
  - Sleek curved cream scarf below chin + back/side scarf drape
  - Rolled sleeves (cream cuffs, bare forearms, fingerless gloves)
  - Brown adventurer shirt, leather harness/belt w/ brass buckles, hip pouches
  - Baggy puffy cuffed dark trousers, tan socks, sturdy brown boots (y=46)
  - Dynamic 4-frame walk (sturdy alternating stride + arm swing) & 4-frame idle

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

# Closed 24-color palette anchored to Yaric's exact outline, skin & contrast ramp
PAL = {
    '.': T,
    'k': (41, 25, 27, 255),     # warm dark outline (exact match to Yaric)
    'K': (28, 19, 21, 255),     # deep eyes / boot sole / crease
    'h': (130, 84, 64, 255),    # hair chestnut highlight
    'H': (98, 61, 49, 255),     # hair mid
    'd': (66, 43, 39, 255),     # hair shadow / sel-out
    's': (238, 196, 160, 255),  # skin highlight
    'S': (191, 142, 112, 255),  # skin mid shadow
    'n': (146, 100, 80, 255),   # skin deep / nose / jaw shadow
    'w': (246, 236, 224, 255),  # diagonal cheek bandaid / buckle sheen
    'g': (224, 176, 84, 255),   # brass highlight (goggles & buckles)
    'G': (164, 112, 44, 255),   # brass mid/shadow
    'l': (68, 74, 86, 255),     # goggle slate glass
    'L': (132, 146, 162, 255),  # goggle lens sheen
    'c': (229, 212, 186, 255),  # scarf / rolled cuff / shirt highlight
    'C': (190, 168, 139, 255),  # scarf / rolled cuff / sock mid
    'm': (146, 122, 98, 255),   # scarf fold / sock shadow
    't': (146, 94, 64, 255),    # tunic highlight
    'T': (112, 68, 46, 255),    # tunic mid
    'b': (79, 46, 34, 255),     # leather strap / pouch trim / shadow
    'p': (76, 54, 50, 255),     # baggy pants / gloves highlight
    'P': (52, 36, 36, 255),     # baggy pants / gloves shadow
    'u': (136, 88, 60, 255),    # boot highlight
    'U': (98, 58, 42, 255),     # boot mid
    'z': (56, 32, 26, 255),     # boot sole / deep shadow
}

# Down (Front) — messy spiky bangs, compact brass goggles in hair, crisp eyes,
# diagonal bandaid on viewer-left cheek, compact curved scarf, rolled cuffs,
# harness + pouches, baggy 5px cuffed trousers, tan socks, grounded boots.
BASE_DOWN = [
    "................................",  # 00
    "...............kk...............",  # 01 ahoge
    "..............kHhk..............",  # 02
    "...........kkkHHhk..............",  # 03 crown hair
    "..........kHhHdHhHHk............",  # 04 messy crown
    ".........kHhkgGgkkgGgk..........",  # 05 compact goggles tucked into messy hair
    "........kHdkglLGkklLGkHk........",  # 06 slate glass + spiky side locks
    "........kHdhkGGGkbGGGkHdk.......",  # 07 messy spiky hair contour (no bear ears!)
    ".......kHdhHhhHhhHhhHhdHk.......",  # 08 spiky bangs sweeping across brow
    ".......kHdkdHsHhhdHsHdkHk.......",  # 09 messy bangs dipping between brows!
    "........kkhSsdSsKdSsdHkk........",  # 10 bangs center tip + sharp anime eyes (x=13,x=18? wait check symmetry!)
    ".........kHdsKsSSsKsHdk.........",  # 11 -> align x=12..13 & x=18..19 symmetrically!
    "..........kHswsssssSHk..........",  # 12 diagonal bandaid on viewer-left cheek
    "...........kSssnnssSk...........",  # 13 chin + subtle mouth crease
    "...........kcssssscck...........",  # 14 -> jawline clean!
    "..........kCmCcCCmCmk...........",  # 15 sleek curved scarf hugging collar
    ".........kCcCCCCCCcCck..........",  # 16 draped scarf fold
    ".........kCcmCCCCmcCbk..........",  # 17 lower scarf crease onto shoulders
    "........kbtkkCCCCkktbk..........",  # 18 sloping shoulders + undershirt V
    ".......kTTtbTcCCcTbTTTk.........",  # 19 leather straps + cream V collar
    ".......kTttbkbTbgkbttTk.........",  # 20 upper sleeves + chest strap buckle
    ".......kTttbktTTTtkbTtk.........",  # 21 sleeves + fitted chest
    ".......kcCckbtTbbtkcCck.........",  # 22 rolled cream sleeve cuffs
    ".......kCCmkbbTgbkkmCCk.........",  # 23 cuff fold + harness taper
    ".......kSskkbbbbbbkkSsk.........",  # 24 bare forearms + waist belt
    ".......ksskbbtggbtbkssk.........",  # 25 forearms + brass center belt buckle
    ".......kpPkkbTTbbTkkPpk.........",  # 26 fingerless gloves + apron belt
    ".......kPPkbTTbTTbkbPPk.........",  # 27 gloves + hip tool pouches
    ".......kSskkTTgbTTkkSsk.........",  # 28 fingertips + pouch brass clasps
    ".......ksskkTTbTTbkkssk.........",  # 29 apron skirt + split hem crease
    "........kk.kTtbTtbk.kk..........",  # 30 skirt taper
    "...........kbbkkbbk.............",  # 31 hem edge
    ".........kkTTTTbTTTkk...........",  # 32 lower hip overlap
    "..........kkkkkkkkkk............",  # 33 waist-to-trouser shadow
    "..........kpPpkpPpPk............",  # 34 baggy dark trousers top
    ".........kpPppkpppPpk...........",  # 35 puffy outer thigh curve
    ".........kpppPkpPpppk...........",  # 36 thigh shading
    ".........kppPPkPPpppk...........",  # 37 knee fold
    "..........kPPk..kPPk............",  # 38 split ankle gather
    "..........kzzk..kzzk............",  # 39 dark cuff band
    "..........kCmk..kmCk............",  # 40 ribbed tan socks
    ".........kUuuuk.kUuuuk..........",  # 41 boot collars
    ".........kUUUzk.kzUUUk..........",  # 42 boot shafts
    "..........kUuk...kUuk...........",  # 43 ankle crease
    ".........kUuUuk.kUuUuk..........",  # 44 boot toes highlight
    ".........kUUUUk.kUUUUk..........",  # 45 boot bodies
    ".........kkkkkk.kkkkkk..........",  # 46 grounded boot soles
    "................................",  # 47
]

# Fine-tune BASE_DOWN rows 7..14: organic asymmetric bangs, calm confident eyes, subtle cream cheek tape
BASE_DOWN[7]  = "........kHdhkGGGkHGGGkHdk......."
BASE_DOWN[8]  = ".......kHdhHhhdHdHhhdhHdk......."
BASE_DOWN[9]  = ".......kHdkHhhHdddHhhdkHk......."
BASE_DOWN[10] = "........kkdSsKdHHHdKsSdk........"
BASE_DOWN[11] = ".........kHsSKsdHdKSsHdk........"
BASE_DOWN[12] = ".........kHcsssssssSHk.........."
BASE_DOWN[13] = "..........kHSsnnnnsSk..........."
BASE_DOWN[14] = "...........kkssssskk............"

# Right (Side facing right, anchored cleanly to Old Nambo silhouette & C08_TURNAROUND_SIDE!)
# Features: full fluffy back hair, tilted goggle on brow, bandaid on visible right cheek,
# scarf drape w/ soft back tail, rolled sleeve + strap + pouch, puffy cuffed pants, boot.
BASE_RIGHT = [
    "................................",  # 00
    "...............kkk..............",  # 01 ahoge
    "..............kkHhk.............",  # 02 crown hair
    "...........kk.kkkHHkk...........",  # 03
    "..........kHhkHHHHkggk..........",  # 04 messy crown + goggle top
    ".........kHhhHHhhdgLlGk.........",  # 05 spiky hair + goggle slate lens
    "........kdddHHdHHdgGGgk.........",  # 06 goggle rim + dark strap wrap
    ".........kdHHHdhHdkggkHk........",  # 07 messy bangs forward
    "........kHHddhhdkddHHdk.........",  # 08 full back head + ear lock
    ".......kHddHHdhkdHgkHk..........",  # 09 fluffy back hair + brow
    "........kkddHdHHdkkSsk..........",  # 10 crisp right-facing dark eye
    "..........ddHbdHSssKsk..........",  # 11 nose + dark eye + cheek
    ".........kkdHHHswssssk..........",  # 12 diagonal bandaid on right cheek!
    "...........kddHdnssssk..........",  # 13 chin + jawline
    "............kkkkkkssk...........",  # 14 clean chin outline
    "...........kkCCCCCCk............",  # 15 curved scarf wrap
    "...........kCmcCCcmCk...........",  # 16 soft scarf drape + upper fold
    "..........kCmkCCCCcCmk..........",  # 17 drooping scarf tail on back!
    "..........kccCkkkmcck...........",  # 18 scarf V over brown collar
    ".........kcCmTTTtbbkk...........",  # 19 scarf tip + chest strap + buckle
    "..........kkTTTTktbk............",  # 20 upper arm + back tunic
    "...........ktTttkTbk............",  # 21 sleeve top
    "...........kcCcckTkk............",  # 22 rolled cream cuff
    "...........kCCmmkTkk............",  # 23 cuff fold + front vest
    "...........kkkggkkkkkk..........",  # 24 waist belt + brass front buckle
    "............bkssbTttbk..........",  # 25 bare forearm + front tunic
    "............kksskkkkPk..........",  # 26 forearm + wrist
    "...........kpPkpktTTk...........",  # 27 dark glove + front apron
    "..........ktTbbpkTgTtk..........",  # 28 side hip pouch + clasp
    "..........ktTbbPtgTtbk..........",  # 29 pouch + lower flap
    "..........kTbpPPssTttk..........",  # 30 glove fingertips tucked at hip
    "..........ttkkppkkkTtk..........",  # 31 hem edge
    "..........ttkbbbTTTTtt..........",  # 32 lower skirt flare (add crisp k!)
    "..........kkkbtTTtTtkk..........",  # 33 -> refine 32..33 cleanly below!
    "............kkkkkkkPk...........",  # 34 waist shadow
    ".............kppPPppk...........",  # 35 puffy bagged thigh!
    "............kpppPPppk...........",  # 36 baggy knee puff
    "............kPPppPPPk...........",  # 37 knee fold
    ".............kPPPPPpk...........",  # 38 gathered ankle cuff
    "..............kzzzk.............",  # 39 dark cuff band
    "..............CmCmk.............",  # 40 ribbed tan sock
    ".............kUUUbk.............",  # 41 boot top
    ".............kUuuUk.............",  # 42 boot vamp
    "..............kUuk..............",  # 43 ankle crease
    ".............kUuUUbbk...........",  # 44 rounded boot toe forward
    ".............kUUUuuUuk..........",  # 45
    ".............kkkkkkkkk..........",  # 46 grounded boot sole
    "................................",  # 47
]

# Wait — polish lines 19..46 of BASE_RIGHT so there are zero missing outline pixels (like y=32 missing k on edge or y=40 missing left k on sock)
BASE_RIGHT = [
    "................................",  # 00
    "...............kkk..............",  # 01 ahoge
    "..............kkHhk.............",  # 02 crown hair
    "...........kk.kkkHHkk...........",  # 03
    "..........kHhkHHHHkggk..........",  # 04 messy crown + goggle brass top
    ".........kHhhHHhhdgLlGk.........",  # 05 spiky hair + goggle glass lens
    "........kdddHHdHHdgGGgk.........",  # 06 goggle rim + dark strap wrap
    ".........kdHHHdhHdkggkHk........",  # 07 messy bangs forward
    "........kHHddhhdkddHHdk.........",  # 08 full back head + side lock
    ".......kHddHHdhkdHsSHk..........",  # 09 fluffy back hair + brow
    "........kkddHdHHdKsSsk..........",  # 10 crisp right eye under brow!
    "..........ddHddHSKsSsk..........",  # 11 eye + cheek + nose
    ".........kkdHHHswssssk..........",  # 12 diagonal bandaid on right cheek
    "...........kddHdnssssk..........",  # 13 chin + jaw
    "............kkkkkkssk...........",  # 14 clean chin outline
    "...........kkCCCCCCk............",  # 15 curved scarf wrap
    "...........kCmcCCcmCk...........",  # 16 soft scarf drape + upper fold
    "..........kCmkCCCCcCmk..........",  # 17 drooping scarf tail behind neck
    "..........kmcckkkmcck...........",  # 18 collar fold + shoulder
    "...........kCmkTTTtbkk..........",  # 19 scarf tip + leather chest strap
    "...........kkTTTTktbk...........",  # 20 upper arm + vest
    "...........ktTttkTbk............",  # 21 sleeve top
    "...........kcCcckTkk............",  # 22 rolled cream cuff
    "...........kCCmmkTkk............",  # 23 cuff fold + front vest
    "...........kkkggkkkkkk..........",  # 24 waist belt + brass front buckle
    "............bksskTttbk..........",  # 25 bare forearm + front tunic
    "............kksskkbTbk..........",  # 26 forearm + lower belt trim
    "...........kpPkpkTTTTk..........",  # 27 dark fingerless glove + apron
    "..........kTtbppkTgTtk..........",  # 28 side hip pouch + clasp
    "..........kTtbPPtgTtbk..........",  # 29 pouch depth + flap
    "..........kTbkPPssTTtk..........",  # 30 glove fingertips
    "..........kTkkppkkkkTk..........",  # 31 lower hem detail
    "..........kTkbkkTTTTTk..........",  # 32 skirt hem
    "..........kkkbTTTTTtkk..........",  # 33 skirt tail
    "............kkkkkkkPk...........",  # 34 waist shadow
    ".............kppPPppk...........",  # 35 puffy baggy trouser thigh
    "............kpppPPppk...........",  # 36 puffy outer volume
    "............kPPppPPPk...........",  # 37 knee fold
    ".............kPPPPPpk...........",  # 38 gathered ankle cuff
    "..............kzzzk.............",  # 39 dark cuff band
    ".............kCmCmk.............",  # 40 ribbed tan sock
    ".............kUUUbk.............",  # 41 boot top
    ".............kUuuUk.............",  # 42 boot shaft
    "..............kUuk..............",  # 43 ankle crease
    ".............kUuUUbbk...........",  # 44 rounded boot toe
    ".............kUUUuuUuk..........",  # 45 boot sole edge
    ".............kkkkkkkkk..........",  # 46 grounded sole
    "................................",  # 47
]

# Back (Up) — messy spiky back hair, dark goggle strap wrapping around head,
# draped hood/scarf fold, twin back leather straps + studs, rolled cuffs, twin pouches,
# split baggy pants, tan socks, grounded boot heels.
BASE_UP = [
    "................................",  # 00
    "..............kk................",  # 01 ahoge
    ".............kHhP...............",  # 02 crown
    "............kkHHkkk.............",  # 03
    "..........kHHHHdHHHHk...........",  # 04 messy back hair
    ".........kHHHHHHHdHHkk..........",  # 05
    "........kGbbbHHbdHHbbbGk........",  # 06 goggle hinges & leather strap
    ".........kHdhHHHHdHHdk.k........",  # 07 spiky tufts
    "........kHhhdbHHHHddHHdk........",  # 08
    "........kdddHHdHHHHdHdk.........",  # 09 lower messy back locks
    ".........kddHdddddddHdk.........",  # 10
    ".........kHHHHddHdddHHdk........",  # 11
    ".........kkHddHddHdHdkk.........",  # 12 nape hair tips
    "..........kdddHddHddk...........",  # 13 nape shadow
    "...........kkkkkkkkk............",  # 14 collar line
    "..........kCCCCCCmCmk...........",  # 15 draped back scarf hood
    ".........kCCmCCCCmmCCk..........",  # 16 hood drape
    ".........kCCcTTTTcCCCk..........",  # 17 V-fold hood center
    "........kTtkCCCCCCCCktk.........",  # 18 V-point onto upper back
    "........kTtkkCCCCCCkktk.........",  # 19 back shoulders
    "........kttkbckkkkgkttk.........",  # 20 twin leather straps + brass studs
    "........kTtkkbkbkbkkTtk.........",  # 21
    ".......kcCTkbtTTtkbkTCck........",  # 22 rolled cream cuffs
    ".......kCCmkbtTTtkbkmCCk........",  # 23 cuff shadows
    "........kSskkkkkkkkkkSsk........",  # 24 bare forearms + belt
    "........ksskTtTdTdTtTkssk.......",  # 25 forearms + twin belt pouches? wait -> len 32!
    "........kbbkkkkbkkkkkPPk........",  # 26 -> check line length 25..29!
    "........kTtTbkgggkTTTbk.........",  # 27
    ".......kbkttkdTTtkbttkbk........",  # 28
    ".......kPckkkTTTTTkkkcbk........",  # 29
    "........skttktTTttkttss.........",  # 30
    ".........kttkTTTTtkttk..........",  # 31
    ".........kkkPTtkTTkkkP..........",  # 32
    "..........kkkkkkkkkkkk..........",  # 33
    "..........kPppPkkpPpPk..........",  # 34 baggy back trousers
    ".........kpppppkpppppk..........",  # 35
    ".........kpppppPpppppk..........",  # 36
    "..........kPPppkppPPk...........",  # 37
    "...........kPpk..kPPk...........",  # 38
    "...........kzzk..kzzk...........",  # 39 cuff bands
    "...........kCmk..kmCk...........",  # 40 tan socks
    "..........kUuuuk.kUuuuk.........",  # 41 boots
    "..........kUUUuk.kUUUuk.........",  # 42
    "..........kUuuUk.kUuuUk.........",  # 43
    ".........kUUUUuk.kUUUUk.........",  # 44
    ".........kzzzzzk.kzzzzk.........",  # 45
    ".........kkkkkkk.kkkkkk.........",  # 46 grounded heels
    "................................",  # 47
]

# Fix exact 32-char widths & clean symmetric hands/pouches on BASE_UP rows 25..33:
BASE_UP[2]  = ".............kHhk..............."
BASE_UP[24] = "........kSskkkkkkkkkkSsk........"
BASE_UP[25] = "........ksskbTbTbTbTkssk........"
BASE_UP[26] = "........kpPkkTggbggTkPpk........"
BASE_UP[27] = ".......kPPkbTTbTTbTTbkPPk......."
BASE_UP[28] = ".......ksskbTgbTTbgTbkssk......."
BASE_UP[29] = "........kk.kTTbTTbTTk.kk........"
BASE_UP[30] = "...........kTttTTttTk..........."
BASE_UP[31] = "...........kTTtTTtTTk..........."
BASE_UP[32] = "..........kTbbTTTTbbTk.........."
BASE_UP[33] = "..........kkkkkkkkkkkk.........."


def parse_grid(rows: list[str]) -> list[list[str]]:
    assert len(rows) == FH, f'Expected {FH} rows, got {len(rows)}'
    g = []
    for i, r in enumerate(rows):
        assert len(r) == FW, f'Row {i} len={len(r)} != {FW}: {r!r}'
        for ch in r:
            assert ch in PAL, f'Unknown palette key {ch!r} at row {i}'
        g.append(list(r))
    return g


def clone(g):
    return [row[:] for row in g]


def flip_h(g):
    return [row[::-1] for row in g]


def put_key(g, x: int, y: int, ch: str):
    if 1 <= x <= 30 and 1 <= y <= 46:
        g[y][x] = ch


def shift_rows(g, y0: int, y1: int, dy: int):
    out = clone(g)
    for y in range(y0, y1 + 1):
        out[y] = ['.'] * FW
    for y in range(y0, y1 + 1):
        ny = y + dy
        if 1 <= ny <= 46:
            out[ny] = g[y][:]
    return out


def remove_isolated(g):
    out = clone(g)
    for y in range(1, FH - 1):
        for x in range(1, FW - 1):
            if g[y][x] == '.':
                continue
            n = sum(
                1 for dy in (-1, 0, 1) for dx in (-1, 0, 1)
                if (dx or dy) and g[y + dy][x + dx] != '.'
            )
            if n == 0:
                out[y][x] = '.'
    return out


def make_base_left(right_grid):
    """Mirror BASE_RIGHT and remove the right-cheek bandaid (on far cheek when facing left)."""
    left = flip_h(right_grid)
    for y in range(10, 14):
        for x in range(FW):
            if left[y][x] == 'w':
                left[y][x] = 's'
    return left


def shift_patch(g, x0: int, y0: int, x1: int, y1: int, dx: int = 0, dy: int = 0, bg: str = '.'):
    patch = [g[y][x0:x1 + 1] for y in range(y0, y1 + 1)]
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = bg
    for iy, row in enumerate(patch):
        for ix, ch in enumerate(row):
            if ch != '.':
                put_key(g, x0 + ix + dx, y0 + iy + dy, ch)


def make_down_up_walk(base, is_left_step: bool, is_back: bool):
    """Front/back walk: 1px bob + opposing arm swing + sturdy alternating leg stride."""
    g = shift_rows(base, 1, 33, 1)  # upper body bobs 1px down smoothly

    # Swing left/right arms opposing step while keeping shoulder curve connected at y=20..21
    if is_left_step:
        shift_patch(g, 6, 21, 10, 31, dx=0, dy=1)
        put_key(g, 8, 20, 'k'); put_key(g, 9, 20, 'T'); put_key(g, 10, 20, 'T')
        put_key(g, 8, 21, 'T'); put_key(g, 9, 21, 't')
        shift_patch(g, 21, 21, 25, 31, dx=0, dy=-1)
    else:
        shift_patch(g, 6, 21, 10, 31, dx=0, dy=-1)
        shift_patch(g, 21, 21, 25, 31, dx=0, dy=1)
        put_key(g, 21, 20, 'T'); put_key(g, 22, 20, 'T'); put_key(g, 23, 20, 'k')
        put_key(g, 21, 21, 't'); put_key(g, 22, 21, 'T')

    lx0, lx1 = 8, 15
    rx0, rx1 = 16, 23
    l_leg = [base[y][lx0:lx1 + 1] for y in range(34, 47)]
    r_leg = [base[y][rx0:rx1 + 1] for y in range(34, 47)]
    for y in range(34, 47):
        for x in range(lx0, rx1 + 1):
            g[y][x] = '.'

    def paste_leg(leg_rows, x_start, lift: bool):
        if not lift:
            for iy, r in enumerate(leg_rows):
                for ix, ch in enumerate(r):
                    if ch != '.':
                        put_key(g, x_start + ix, 34 + iy, ch)
        else:
            # Keep stout upper thigh connected at y=34..37 (shifted +1 from bob),
            # raise cuff/sock/boot cleanly by 2px so heel/toe lifts convincingly!
            for iy in range(0, 4):
                for ix, ch in enumerate(leg_rows[iy]):
                    if ch != '.':
                        put_key(g, x_start + ix, 35 + iy, ch)
            for iy in range(5, 13):
                for ix, ch in enumerate(leg_rows[iy]):
                    if ch != '.':
                        put_key(g, x_start + ix, 32 + iy, ch)
            if not is_back:
                for x in range(x_start + 1, x_start + 6):
                    if g[43][x] in ('u', 'U'):
                        g[43][x] = 'u'

    paste_leg(l_leg, lx0, lift=is_left_step)
    paste_leg(r_leg, rx0, lift=not is_left_step)
    return remove_isolated(g)


def make_side_walk(base, facing: str, phase: int):
    """Side walk with sturdy 4px-wide baggy trousers & dynamic Yaric-matched stride + arm swing."""
    g = [['.' for _ in range(FW)] for _ in range(FH)]
    for y in range(1, 34):
        g[y + 1] = base[y][:]

    if facing == 'right':
        # Redraw torso side-vest cleanly behind swinging near arm (x=10..15, y=21..32)
        for y, pat in [
            (21, "..........kkTTTTtbk............."),
            (22, "...........kTTTTtTk............."),
            (23, "...........kTTttTTk............."),
            (24, "...........kTTbTTTkk............"),
            (25, "...........kbbbbbbbk............"),
            (26, "...........kTTbbTTtk............"),
            (27, "...........kTTgTTTtk............"),
            (28, "...........kTTbTTTtk............"),
            (29, "..........kTtbTTTTbk............"),
            (30, "..........kTTbTTtTtk............"),
            (31, "..........kTbbTTTTtk............"),
            (32, "..........kTkkTTTTtk............"),
        ]:
            for x in range(10, 17):
                if pat[x] != '.':
                    put_key(g, x, y, pat[x])
                elif x <= 10:
                    g[y][x] = '.'

        if phase == 1:
            # Near arm swings forward (+2px)
            arm_rows = {
                21: (12, "kTTtk"),
                22: (13, "kcCck"),
                23: (14, "kCCmk"),
                24: (15, "kSskk"),
                25: (16, "ksskk"),
                26: (17, "kpPpk"),
                27: (17, "kPsk"),
            }
            # Sturdy baggy scissor stride: back leg bent trailing (x=7..13), front leg bold forward (x=16..23)
            stride_rows = [
                (34, "..........kppPPPPppk............"),
                (35, ".........kppPppkpppPpk.........."),
                (36, "........kppPPpk.kppPpk.........."),
                (37, "........kPPPpk...kPPppk........."),
                (38, ".......kPPPpk.....kPPPk........."),
                (39, ".......kzzzk.......kzzzk........"),
                (40, ".......kCmCk.......kCmCk........"),
                (41, "......kUUUbk.......kUUUbk......."),
                (42, "......kUuuUk.......kUuuUk......."),
                (43, ".......kUuk.........kUuk........"),
                (44, "......kUuUuk.......kUuUUbbk....."),
                (45, "......kUUUuk.......kUUUuuUuk...."),
                (46, "......kkkkkk.......kkkkkkkkk...."),
            ]
        else:
            # Near arm swings back (-2px)
            arm_rows = {
                21: (10, "kTTtk"),
                22: (9,  "kcCck"),
                23: (8,  "kCCmk"),
                24: (8,  "kSskk"),
                25: (8,  "ksskk"),
                26: (8,  "kpPpk"),
                27: (8,  "ksPk"),
            }
            # Stride phase 2: opposite leg stepping forward (near leg trailing/bent, far leg forward & shadowed cleanly!)
            stride_rows = [
                (34, "..........kppPPPPppk............"),
                (35, ".........kPppPpkpppPpk.........."),
                (36, "........kPPppk..kpppPpk........."),
                (37, ".......kPPppk....kPPppk........."),
                (38, ".......kPPPk......kPPPk........."),
                (39, "......kzzzk........kzzzk........"),
                (40, "......kCmCk........kCmCk........"),
                (41, ".....kUUUbk........kUUUbk......."),
                (42, ".....kUuuUk........kUuuUk......."),
                (43, "......kUuk..........kUuk........"),
                (44, ".....kUuUubk.......kUUUubk......"),
                (45, ".....kUUUuuUk......kzzzzzk......"),
                (46, "......kkkkkk........kkkkkk......"),
            ]
        for y, pat in stride_rows:
            g[y] = list(pat)
        for y, (xs, txt) in arm_rows.items():
            for ix, ch in enumerate(txt):
                put_key(g, xs + ix, y, ch)
        return remove_isolated(g)
    else:
        # Mirror cleanly from right-side walk logic while preserving left-facing head/bandaid removal!
        for y in range(1, 34):
            g[y + 1] = base[y][:]
        for y, pat in [
            (21, ".............kTTTTtkk..........."),
            (22, ".............kTtTTTk............"),
            (23, ".............kTTttTk............"),
            (24, "............kkTTTbTTk...........",),
            (25, "............kbbbbbbbk...........",),
            (26, ".............kTTbbTTk...........",),
            (27, ".............kTTTgTTk...........",),
            (28, ".............kTTTbTTk...........",),
            (29, ".............kbTTTTbTk.........."),
            (30, ".............kTtTTbTTk.........."),
            (31, ".............kTTTTbbTk.........."),
            (32, ".............kTTTTkkTk.........."),
        ]:
            for x in range(15, 22):
                if pat[x] != '.':
                    put_key(g, x, y, pat[x])
                elif x >= 21:
                    g[y][x] = '.'

        if phase == 1:
            arm_rows = {
                21: (15, "kTTtk"),
                22: (14, "kcCck"),
                23: (13, "kmCCk"),
                24: (11, "kkSsk"),
                25: (11, "kkssk"),
                26: (10, "kpPpk"),
                27: (11, "ksPk"),
            }
            stride_rows = [
                (34, "............kppPPPPppk.........."),
                (35, "..........kPpppkppPppk.........."),
                (36, "..........kpPppk.kpPPppk........"),
                (37, ".........kppPPk...kpPPPk........"),
                (38, ".........kPPPk.....kpPPPk......."),
                (39, "........kzzzk.......kzzzk......."),
                (40, "........kCmCk.......kCmCk......."),
                (41, ".......kbUUUk.......kbUUUk......"),
                (42, ".......kUuuUk.......kUuuUk......"),
                (43, "........kUuk.........kUuk......."),
                (44, ".....kbbUUuUk.......kUuUuUk....."),
                (45, "....kUuuUUUUk.......kUUUUuk....."),
                (46, "....kkkkkkkkk.......kkkkkk......"),
            ]
        else:
            arm_rows = {
                21: (17, "kTTtk"),
                22: (18, "kcCck"),
                23: (19, "kmCCk"),
                24: (19, "kksSk"),
                25: (19, "kkssk"),
                26: (19, "kpPpk"),
                27: (20, "kPsk"),
            }
            stride_rows = [
                (34, "............kppPPPPppk.........."),
                (35, "..........kppPppkppPppPk........"),
                (36, ".........kppPppk..kppPPk........"),
                (37, ".........kppPPk....kppPPk......."),
                (38, ".........kPPPk......kPPPk......."),
                (39, "........kzzzk........kzzzk......"),
                (40, "........kCmCk........kCmCk......"),
                (41, ".......kbUUUk........kbUUUk....."),
                (42, ".......kUuuUk........kUuuUk....."),
                (43, "........kUuk..........kUuk......"),
                (44, "......kbuUUUk.......kbuUuUk....."),
                (45, "......kzzzzzk.......kUuuUUUk...."),
                (46, "......kkkkkk.........kkkkkk....."),
            ]
        for y, pat in stride_rows:
            g[y] = list(pat)
        for y, (xs, txt) in arm_rows.items():
            for ix, ch in enumerate(txt):
                put_key(g, xs + ix, y, ch)
        return remove_isolated(g)


def make_idle_frames(stand, direction: str):
    """4-frame idle: Stand, Inhale (1px upper-body breathe, feet locked y>=39), Breeze (ahoge+scarf), Combined."""
    f3 = clone(stand)
    for y in range(1, 34):
        f3[y + 1] = stand[y][:]
    f3[1] = ['.'] * FW
    for y in range(35, 47):
        f3[y] = stand[y][:]
    f3[34] = stand[34][:]

    f4 = clone(stand)
    f4[1] = ['.'] * FW
    for x in range(FW):
        if stand[1][x] != '.':
            put_key(f4, x + 1, 1, stand[1][x])
    for y in (15, 16, 17):
        for x in range(8, 24):
            if f4[y][x] == 'c':
                f4[y][x] = 'C'
            elif f4[y][x] == 'C' and x % 3 == 0:
                f4[y][x] = 'c'

    f5 = clone(f3)
    f5[2] = f4[1][:] if any(ch != '.' for ch in f4[1]) else f5[2]
    f5[1] = ['.'] * FW
    for y in (16, 17, 18):
        for x in range(8, 24):
            if f5[y][x] == 'c':
                f5[y][x] = 'C'
            elif f5[y][x] == 'C' and x % 3 == 1:
                f5[y][x] = 'c'
    for f in (f3, f4, f5):
        for y in range(39, 48):
            f[y] = stand[y][:]
    return [remove_isolated(f) for f in (f3, f4, f5)]


def to_image(grid) -> Image.Image:
    im = Image.new('RGBA', (FW, FH))
    px = im.load()
    for y in range(FH):
        for x in range(FW):
            px[x, y] = PAL[grid[y][x]]
    return im


def main():
    stand_down = remove_isolated(parse_grid(BASE_DOWN))
    stand_right = remove_isolated(parse_grid(BASE_RIGHT))
    stand_left = remove_isolated(make_base_left(stand_right))
    stand_up = remove_isolated(parse_grid(BASE_UP))

    bases = {'down': stand_down, 'left': stand_left, 'right': stand_right, 'up': stand_up}
    rows = {}
    for d in ('down', 'left', 'right', 'up'):
        stand = bases[d]
        if d in ('down', 'up'):
            walk1 = make_down_up_walk(stand, is_left_step=True, is_back=(d == 'up'))
            walk2 = make_down_up_walk(stand, is_left_step=False, is_back=(d == 'up'))
        else:
            walk1 = make_side_walk(stand, d, phase=1)
            walk2 = make_side_walk(stand, d, phase=2)
        idles = make_idle_frames(stand, d)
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
        'provenance': 'Hand-pixeled native 32x48 Scrap Wanderer sprite in Yaric (C01) outline & shading style.',
        'frame_size': [FW, FH],
        'atlas_size': [FW * COLS, FH * ROWS],
        'cols': COLS,
        'pivot': [16, 46],
        'baseline_y': 46,
        'frames': {},
        'anims': {},
        'notes': [
            'Revision 01 K1 Sample #1 (Nambo - The Scrap Wanderer): hand-pixeled 32x48.',
            'Hard alpha (0/255), <= 24 closed palette colors, 0 border pixels, feet anchored at y=46.',
        ],
    }

    dirs = ['down', 'left', 'right', 'up']
    prefixes = ['front', 'left', 'right', 'back']
    for r, d in enumerate(dirs):
        for c, grid in enumerate(rows[d]):
            im = to_image(grid)
            bb = im.getbbox()
            assert bb is not None
            x0, y0, x1_ex, y1_ex = bb
            assert x0 >= 1 and x1_ex - 1 <= 30 and y0 >= 1, f'{d} {c} margin {bb}'
            if c in (0, 3, 4, 5):
                assert y1_ex - 1 == 46, f'{d} {c} foot y1={y1_ex - 1}'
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

    y_im = Image.open(YARIC_PNG).convert('RGBA')
    try:
        old_bytes = subprocess.run(
            ['git', 'show', '66299d6:web/public/assets/characters/final/C08_explore.png'],
            cwd=ROOT, capture_output=True, check=True,
        ).stdout
        old_nambo = Image.open(io.BytesIO(old_bytes)).convert('RGBA')
    except Exception:
        old_nambo = atlas

    scale = 6
    cw, ch = FW * scale, FH * scale
    sheet = Image.new('RGB', (cw * 5 + 40, ch * 4 + 70), '#2b2434')
    draw = ImageDraw.Draw(sheet)
    draw.text((12, 10), 'K1 CONTOH #1: NAMBO (C08)  |  Col 1: Yaric (C01)   Col 2: Old Phase10   Col 3-5: New Hand-Pixeled (Stand / Walk1 / Walk2)', fill='#eee0c8')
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
