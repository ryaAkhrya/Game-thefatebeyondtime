"""R11 render: modul figur -> build (kit.construct) -> post(built, fig) modul -> 1x PNG + pratinjau.
Jalankan dari folder skill pixel-art:  python -I <repo>/web/scripts/battle-art/elegan_r11/render.py MODULE.py OUT_DIR NAME [POSE]
Modul boleh mendefinisikan figure(pose) dan post(built, fig, pose) -> keys."""
import importlib.util
import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402


def load(path):
    spec = importlib.util.spec_from_file_location(Path(path).stem, path)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def render(mod, pose=None):
    fig = mod.figure(pose) if pose is not None else mod.figure()
    built = build(fig)
    keys = built.keys
    if hasattr(mod, "post"):
        keys = mod.post(built, fig, pose) if pose is not None else mod.post(built, fig)
    return fig, to_image(fig, keys), keys


if __name__ == "__main__":
    mod = load(sys.argv[1])
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    name = sys.argv[3]
    pose = sys.argv[4] if len(sys.argv) > 4 else None
    fig, img, keys = render(mod, pose)
    img.save(out / f"{name}_1x.png")
    used = sorted(set(keys[keys != "."].ravel()))
    bb = img.getbbox()
    print(f"{name}: bbox {bb} -> {bb[2]-bb[0]}x{bb[3]-bb[1]}, colors {len(used)}")
    bg = Image.new("RGBA", img.size, (58, 48, 66, 255))
    bg.alpha_composite(img)
    bg.crop(bb).resize(((bb[2] - bb[0]) * 6, (bb[3] - bb[1]) * 6), Image.NEAREST).save(out / f"{name}_x6.png")
