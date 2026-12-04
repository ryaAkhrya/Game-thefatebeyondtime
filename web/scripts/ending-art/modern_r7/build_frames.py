"""R7 — render karakter modern (skill pixel-art kit) -> frame 1x, sheet runtime, pratinjau.
Usage (dari folder skill pixel-art):
  python -I <repo>/web/scripts/ending-art/modern_r7/build_frames.py OUT_DIR [RUNTIME_PNG]
Sheet runtime: 8 kolom (walk0..5, idle0, idle1) x 2 baris (0 Yudis, 1 Saffa), sel 32x48, pivot (16, 46)."""
import importlib.util
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402

spec = importlib.util.spec_from_file_location("modern", HERE / "modern.py")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
CHARS = ["yudis", "saffa"]
sheet = Image.new("RGBA", (32 * len(m.FRAMES), 48 * len(CHARS)), (0, 0, 0, 0))
for row, ch in enumerate(CHARS):
    for col, fr in enumerate(m.FRAMES):
        f = m.make(ch, fr)
        im = to_image(f, build(f).keys).convert("RGBA")
        im.save(out / f"{ch}_{fr}.png")
        sheet.alpha_composite(im, (col * 32, row * 48))
sheet.save(out / "modern_walk_1x.png")

# pratinjau 6x di atas warna trotoar adegan (bukan aset runtime)
bg = Image.new("RGBA", sheet.size, (138, 104, 98, 255))
bg.alpha_composite(sheet)
bg.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(out / "preview_6x.png")
if len(sys.argv) > 2:
    sheet.save(sys.argv[2])
    print("runtime ->", sys.argv[2])
print("ok", out)
