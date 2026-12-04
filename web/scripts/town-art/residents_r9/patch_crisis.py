"""R9 — ganti sel warga (cit_*) di atlas town_crisis dengan warga gaya baru; prop & JSON tidak berubah.
Usage (dari folder skill pixel-art): python -I <repo>/web/scripts/town-art/residents_r9/patch_crisis.py ATLAS_DIR [PREVIEW_PNG]"""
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
d = Path(sys.argv[1])
meta = json.loads((d / "town_crisis_atlas.json").read_text(encoding="utf-8"))
atlas = Image.open(d / "town_crisis_atlas.png").convert("RGBA")
by_id = {v["id"]: v for v in tf.CRISIS_VARIANTS}
n = 0
prev = []
rendered = {}
for name, fr in meta["frames"].items():
    if not name.startswith("cit_"):
        continue
    rest = name[4:]
    vid = next(k for k in sorted(by_id, key=len, reverse=True) if rest.startswith(k + "_"))
    state, view, i = rest[len(vid) + 1:].split("_")
    f = tf.make(by_id[vid], view, state, int(i))
    im = to_image(f, build(f).keys).convert("RGBA")
    im = tf.finalize(im, rendered.get(name[:-1] + "0") if state == "idle" and i == "1" else None)
    rendered[name] = im
    r = fr["frame"]
    atlas.paste(Image.new("RGBA", (r["w"], r["h"]), (0, 0, 0, 0)), (r["x"], r["y"]))
    atlas.alpha_composite(im, (r["x"], r["y"]))
    n += 1
    if i == "0" and state == "idle":
        prev.append(im)
atlas.save(d / "town_crisis_atlas.png")
if len(sys.argv) > 2:
    s = Image.new("RGBA", (34 * len(prev), 50), (110, 120, 90, 255))
    for k, im in enumerate(prev):
        s.alpha_composite(im, (k * 34, 0))
    s.resize((s.width * 3, s.height * 3), Image.NEAREST).save(sys.argv[2])
print("patched", n, "cit_ frames")
