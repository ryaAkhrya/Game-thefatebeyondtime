"""Render semua frame naga (skill pixel-art kit) -> PNG 1x + langkah painterly. Usage (dari folder skill pixel-art):
python -I <repo>/web/scripts/world-art/dragon_r5d/build_frames.py OUT_DIR"""
import importlib.util, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image, Figure  # noqa: E402

def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / f"{name}.py"); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
paint = HERE.parent.parent / "battle-art" / "bandit_r5c" / "paint.py"
jobs = []
sit = load("sit")
for b in (0, 1):
    f = Figure((128, 104), sit.PALETTE, sit.RAMPS, sit.regions(b), sit.figure().light, sit.ops(b)); jobs.append((f"sit_{b}", f))
fly = load("fly")
for p in ("up", "mid", "down"):
    f = Figure((160, 120), fly.PALETTE, fly.RAMPS, fly.regions(p), fly.figure().light, fly.ops(p)); jobs.append((f"fly_{p}", f))
for name, f in jobs:
    raw = out / f"{name}_raw.png"
    to_image(f, build(f).keys).save(raw)
    subprocess.run([sys.executable, "-I", str(paint), str(raw), str(out / f"{name}.png"), "40"], check=True)
    print("ok", name)

# ---- pecahan retakan waktu (jalur Grid, 12x16, ditulis tangan) ----
SHARD = """
.....o......
....oGo.....
....oGGo....
...oGGgo....
...oGGgo....
..oGGGggo...
..oGGgggo...
.oGGGgggo...
.oGGgggggo..
..oGgggggo..
..oGgggDo...
...oggDDo...
...ogDDo....
....oDo.....
....oo......
............
"""
from PIL import Image  # noqa: E402
PAL = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for k, v in sit.PALETTE.items()}
rows = [r for r in SHARD.strip("\n").split("\n")]
sh = Image.new("RGBA", (12, 16), (0, 0, 0, 0))
for y, r in enumerate(rows):
    for x, ch in enumerate(r):
        if ch != ".": sh.putpixel((x, y), PAL[ch])
(out / "SHARD.txt").write_text("palette: o=#1a1022 G=#d9c2ff g=#9a7bf0 D=#261d45\n" + SHARD.strip("\n") + "\n", encoding="utf-8")

# ---- ekspor sheet runtime ----
dest = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if dest:
    dest.mkdir(parents=True, exist_ok=True)
    def strip(names, w, h):
        s = Image.new("RGBA", (w * len(names), h), (0, 0, 0, 0))
        for i, n in enumerate(names): s.alpha_composite(Image.open(out / f"{n}.png").convert("RGBA"), (i * w, 0))
        return s
    strip(["sit_0", "sit_1"], 128, 104).save(dest / "sayap_senja_sit.png")
    strip(["fly_up", "fly_mid", "fly_down"], 160, 120).save(dest / "sayap_senja_fly.png")
    sh.save(dest / "sayap_senja_shard.png")
    print("exported to", dest)
