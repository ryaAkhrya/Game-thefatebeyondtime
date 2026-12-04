"""R8c — render Varlgrim battle (skill pixel-art kit) -> frame 1x + langkah painterly + atlas B04_BATTLE_R8.
Usage (dari folder skill pixel-art):
  python -I <repo>/web/scripts/battle-art/varlgrim_r8c/build_frames.py OUT_DIR [RUNTIME_DIR]
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(Path.cwd()))
from kit.construct import build, to_image  # noqa: E402
from PIL import Image  # noqa: E402

spec = importlib.util.spec_from_file_location("varlgrim", HERE / "varlgrim.py")
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)
paint = HERE.parent / "bandit_r5c" / "paint.py"

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
W, H, PIV = 208, 176, (88, 171)
DUR = {"idle_a": 720, "idle_b": 720, "anticipation": 360, "attack": 260, "followthrough": 190, "recovery": 320, "hit_recoil": 240,
       "hit_recover": 190, "death_start": 340, "defeated": 800, "plant": 420, "raise": 520, "cast": 340}
frames = {}
for name in v.FRAMES:
    f = v.make(name)
    raw = out / f"{name}_raw.png"
    to_image(f, build(f).keys).save(raw)
    subprocess.run([sys.executable, "-I", str(paint), str(raw), str(out / f"{name}.png"), "40"], check=True)
    im = Image.open(out / f"{name}.png").convert("RGBA")
    # kaki tepat di garis pivot: geser sehingga baris piksel terbawah = PIV[1]
    bottom = im.getbbox()[3] - 1
    shifted = Image.new("RGBA", im.size, (0, 0, 0, 0))
    shifted.alpha_composite(im, (0, PIV[1] - bottom))
    frames[name] = shifted

# KO: figur (mata terpejam, tanpa tongkat) diputar 90 derajat tepat ke kiri (jatuh telentang ke belakang), tongkat tergeletak di depan.
body = frames["defeated"].crop(frames["defeated"].getbbox()).rotate(90, expand=True)
ko = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ko.alpha_composite(body, (max(0, PIV[0] - body.width // 2 - 8), PIV[1] + 1 - body.height))
staff_f = v.Figure((W, H), v.PALETTE, v.RAMPS, v.staff_regions((150, 90), 90, 0.5)[0], v.LIGHT, [])
staff_im = to_image(staff_f, build(staff_f).keys).convert("RGBA")
sb = staff_im.getbbox()
ko.alpha_composite(staff_im.crop(sb), (min(W - (sb[2] - sb[0]), PIV[0] + 6), PIV[1] + 1 - (sb[3] - sb[1])))
frames["defeated"] = ko
ko.save(out / "defeated.png")

atlas = Image.new("RGBA", (W * len(v.FRAMES), H), (0, 0, 0, 0))
meta_frames = {}
for i, name in enumerate(v.FRAMES):
    atlas.alpha_composite(frames[name], (i * W, 0))
    meta_frames[name] = {"index_0_based": i, "rect": [i * W, 0, W, H], "pivot": list(PIV), "duration_ms": DUR[name]}
meta = {
    "entity_id": "B04", "character_id": "C04", "status": "NEEDS_REVIEW", "review": "HUMAN_REVIEW_PENDING", "phase": "R8c", "facing": "right",
    "source": "web/scripts/battle-art/varlgrim_r8c/varlgrim.py (skill pixel-art, jalur Construct; referensi C04_turnaround + potret + V1)",
    "generated_by": "web/scripts/battle-art/varlgrim_r8c/build_frames.py",
    "notes": "DRAFT / NEEDS_REVIEW. Digambar ulang 1:1 (bukan turunan lukisan turnaround yang blur). Langkah painterly paint.py. "
             "KO = rotasi 90 derajat tepat + tongkat tergeletak.",
    "foot_pivot": list(PIV),
    "special_frames": {"plant": "tongkat ditanam (time_bind/phase_shift)", "raise": "tongkat diangkat, menahan langit (meteor_call/hold)",
                       "cast": "tangan terulur, tongkat di tangan belakang (distortion_wave/seal_pulse)"},
    "frame_size": [W, H], "atlas_size": [atlas.width, H],
    "event": {"frame_key": "attack", "index_0_based": v.FRAMES.index("attack")}, "frames": meta_frames,
}
atlas.save(out / "B04_BATTLE_R8.png")
(out / "B04_BATTLE_R8.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

yaric = Image.open(HERE.parents[2] / "public/assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.png").convert("RGBA").crop((0, 0, 96, 96))
cols = 7
sheet = Image.new("RGBA", (W * cols, H * 2), (92, 84, 70, 255))
sheet.alpha_composite(yaric, (60, H - 96 - 4))
for i, name in enumerate(v.FRAMES):
    k = i + 1
    sheet.alpha_composite(frames[name], ((k % cols) * W, (k // cols) * H))
sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(out / "preview_2x.png")
if len(sys.argv) > 2:
    dest = Path(sys.argv[2])
    atlas.save(dest / "B04_BATTLE_R8.png")
    (dest / "B04_BATTLE_R8.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print("runtime ->", dest)
print("ok", out)
