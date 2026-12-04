"""R8b — render Velthia battle (skill pixel-art kit) -> frame 1x + langkah painterly + atlas C02_BATTLE_R8.
Usage (dari folder skill pixel-art):
  python -I <repo>/web/scripts/battle-art/velthia_r8b/build_frames.py OUT_DIR [RUNTIME_DIR]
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

spec = importlib.util.spec_from_file_location("velthia", HERE / "velthia.py")
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)
paint = HERE.parent / "bandit_r5c" / "paint.py"

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
W, H, PIV = 116, 112, (58, 108)
DUR = {"idle_a": 700, "idle_b": 700, "anticipation": 300, "cast": 280, "heal": 380, "shield": 360, "summon": 420, "followthrough": 180,
       "recovery": 300, "hit_recoil": 220, "hit_recover": 180, "death_start": 300, "defeated": 700}
frames = {}
for name in v.FRAMES:
    pose = "death_start" if name == "defeated" else name
    f = v.make(pose if name != "defeated" else "defeated")
    raw = out / f"{name}_raw.png"
    to_image(f, build(f).keys).save(raw)
    subprocess.run([sys.executable, "-I", str(paint), str(raw), str(out / f"{name}.png"), "40"], check=True)
    im = Image.open(out / f"{name}.png").convert("RGBA")
    # garis tinta sepatu jatuh 1 px di bawah pivot: geser naik agar kaki tepat di y=108 (sama dengan V3/Yaric)
    lifted = Image.new("RGBA", im.size, (0, 0, 0, 0))
    lifted.alpha_composite(im.crop((0, 1, im.width, im.height)), (0, 0))
    frames[name] = lifted

# KO: figur (mata terpejam) diputar 90 derajat tepat (piksel utuh), kepala jatuh ke belakang (kanan), rebah di garis tanah.
lie = frames["defeated"].crop(frames["defeated"].getbbox()).rotate(-90, expand=True)
ko = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ko.alpha_composite(lie, (max(0, PIV[0] - lie.width // 2 + 6), PIV[1] + 1 - lie.height))
frames["defeated"] = ko
ko.save(out / "defeated.png")

atlas = Image.new("RGBA", (W * len(v.FRAMES), H), (0, 0, 0, 0))
meta_frames = {}
for i, name in enumerate(v.FRAMES):
    atlas.alpha_composite(frames[name], (i * W, 0))
    meta_frames[name] = {"index_0_based": i, "rect": [i * W, 0, W, H], "pivot": list(PIV), "duration_ms": DUR[name]}
meta_frames["attack"] = dict(meta_frames["cast"])
meta = {
    "entity_id": "C02", "status": "NEEDS_REVIEW", "review": "HUMAN_REVIEW_PENDING", "phase": "R8b", "facing": "left",
    "source": "web/scripts/battle-art/velthia_r8b/velthia.py (skill pixel-art, jalur Construct; referensi C02_turnaround side + potret)",
    "generated_by": "web/scripts/battle-art/velthia_r8b/build_frames.py",
    "notes": "DRAFT / NEEDS_REVIEW. Digambar ulang dari tampak SAMPING (ramping), bukan panel depan papan kostum (V3 terlihat gemuk). "
             "Kepadatan piksel asli 1:1 seperti Yaric, langkah painterly paint.py. KO = rotasi 90 derajat tepat. attack = alias cast.",
    "frame_size": [W, H], "atlas_size": [atlas.width, H], "foot_pivot": list(PIV),
    "event": {"frame_key": "cast", "index_0_based": v.FRAMES.index("cast")}, "frames": meta_frames,
}
atlas.save(out / "C02_BATTLE_R8.png")
(out / "C02_BATTLE_R8.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

# pratinjau: Yaric idle + semua frame Velthia, 3x, di atas warna panggung
yaric = Image.open(HERE.parents[2] / "public/assets/battle/C01_ATLAS_PIXEL_PASS_V3_3.png").convert("RGBA").crop((0, 0, 96, 96))
cols = 7
sheet = Image.new("RGBA", (W * cols, H * 2 + 4), (92, 84, 70, 255))
sheet.alpha_composite(yaric, (10, H - 96 + PIV[1] - 108 + 12 - 12))
for i, name in enumerate(v.FRAMES):
    c = (i + 1) % cols if i + 1 < cols else (i + 1) % cols
    r = (i + 1) // cols
    sheet.alpha_composite(frames[name], (c * W, r * (H + 4)))
sheet.resize((sheet.width * 3, sheet.height * 3), Image.NEAREST).save(out / "preview_3x.png")
if len(sys.argv) > 2:
    dest = Path(sys.argv[2])
    atlas.save(dest / "C02_BATTLE_R8.png")
    (dest / "C02_BATTLE_R8.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print("runtime ->", dest)
print("ok", out)
