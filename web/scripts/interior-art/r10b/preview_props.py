"""R10b — pratinjau perabot (dari folder skill pixel-art): python -I <repo>/web/scripts/interior-art/r10b/preview_props.py OUT_DIR"""
import importlib.util
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402

spec = importlib.util.spec_from_file_location("props", HERE / "props.py")
pr = importlib.util.module_from_spec(spec); spec.loader.exec_module(pr)
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
ims = []
for name, mk in pr.PROPS.items():
    f = mk(); im = to_image(f, build(f).keys).convert("RGBA"); im.save(out / f"{name}.png"); ims.append(im)
W = sum(i.width + 4 for i in ims) + 4; H = max(i.height for i in ims) + 8
sheet = Image.new("RGBA", (W, H), (114, 81, 58, 255))
x = 4
for im in ims:
    sheet.alpha_composite(im, (x, H - 4 - im.height)); x += im.width + 4
sheet.resize((W * 3, H * 3), Image.NEAREST).save(out / "props_3x.png")
print("ok", len(ims))
