"""R9 — render atlas `town_residents` (skill pixel-art kit). Usage (dari folder skill pixel-art):
  python -I <repo>/web/scripts/town-art/residents_r9/build_atlas.py OUT_DIR [RUNTIME_DIR]
Format JSON sama dengan atlas lama (TexturePacker hash, sel 32x48, padding 2, pivot y 47/48)."""
import importlib.util
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402

spec = importlib.util.spec_from_file_location("townsfolk", HERE / "townsfolk.py")
tf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tf)
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
names, cells = [], []
for v in tf.VARIANTS:
    for name, view, state, i, act in tf.frame_list(v):
        f = tf.make(v, view, state, i, act)
        im = to_image(f, build(f).keys).convert("RGBA")
        ref = cells[names.index(name[:-1] + "0")] if state == "idle" and i == 1 else None
        im = tf.finalize(im, ref)
        names.append(name); cells.append(im)
COLS, PAD = 60, 2
rows = (len(cells) + COLS - 1) // COLS
W, H = 2048, PAD + rows * (48 + PAD)
atlas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
frames = {}
for k, (n, im) in enumerate(zip(names, cells)):
    x, y = PAD + (k % COLS) * (32 + PAD), PAD + (k // COLS) * (48 + PAD)
    atlas.alpha_composite(im, (x, y))
    frames[n] = {"frame": {"x": x, "y": y, "w": 32, "h": 48}, "rotated": False, "trimmed": False,
                 "spriteSourceSize": {"x": 0, "y": 0, "w": 32, "h": 48}, "sourceSize": {"w": 32, "h": 48}, "pivot": {"x": 0.5, "y": 47 / 48}}
meta = {"frames": frames, "meta": {"app": "residents_r9/build_atlas.py (skill pixel-art)", "image": "town_residents_atlas.png", "size": {"w": W, "h": H}, "scale": "1"}}
atlas.save(out / "town_residents_atlas.png")
(out / "town_residents_atlas.json").write_text(json.dumps(meta), encoding="utf-8", newline="\n")
# pratinjau: per varian idle_down_0, walk_side_0..3, idle_up_0, aktivitas
prev = []
for v in tf.VARIANTS:
    row = [n for n in names if n.startswith(f"res_{v['id']}_") and (n.endswith("idle_down_0") or "_walk_side_" in n or n.endswith("idle_up_0") or "walk_down_0" in n)]
    row += [n for n in names if n.startswith(f"res_{v['id']}_") and not any(s in n for s in ("_idle_", "_walk_"))]
    prev.append(row)
cw = max(len(r) for r in prev)
sheet = Image.new("RGBA", (cw * 34, len(prev) * 50), (110, 120, 90, 255))
for r, row in enumerate(prev):
    for c, n in enumerate(row):
        sheet.alpha_composite(cells[names.index(n)], (c * 34, r * 50))
sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(out / "preview_3x.png")
if len(sys.argv) > 2:
    d = Path(sys.argv[2]); atlas.save(d / "town_residents_atlas.png"); (d / "town_residents_atlas.json").write_text(json.dumps(meta), encoding="utf-8", newline="\n")
    print("runtime ->", d)
print("ok", len(names), "frames", W, "x", H)
