"""R11c — susun atlas runtime Velthia dari frame extract.py: C02_BATTLE_R11.{png,json} (key manifest C02_BATTLE_V1 tetap).
Kunci pose lama (idle_a, anticipation, cast, heal, shield, summon, special, attack, followthrough, recovery, hit_recoil,
hit_recover, death_start, defeated) tetap ada (kontrak BattleScene); `sequences` = animasi multi-frame per kunci yang diputar
BattleScene.play() (durasi kunci dibagi rata ke sub-frame; dampak/onFrame di sub-frame `hit`). `idle_loop` = napas 4 frame.
Usage: python -I build_atlas.py WORK_DIR [RUNTIME_DIR]
"""
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
work = Path(sys.argv[1])
subprocess.run([sys.executable, "-I", str(HERE / "extract.py"), str(work)], check=True)
names = json.loads((work / "frames.json").read_text(encoding="utf-8"))
W, H, PIV = 116, 112, (58, 108)

atlas = Image.new("RGBA", (W * len(names), H), (0, 0, 0, 0))
frames = {}
for i, n in enumerate(names):
    atlas.alpha_composite(Image.open(work / f"{n}.png").convert("RGBA"), (i * W, 0))
    frames[n] = {"index_0_based": i, "rect": [i * W, 0, W, H], "pivot": list(PIV), "duration_ms": 120}

ID = "01_IDLE_0{}".format
RD = "02_READY_0{}".format
CA = "03_CAST_MAGIC_0{}".format
AT = "04_ATTACK_STRIKE_0{}".format
HT = "06_HIT_HURT_0{}".format
KO = "07_KO_DEFEATED_0{}".format
VI = "08_VICTORY_0{}".format
for k in range(1, 5):
    frames[ID(k)]["duration_ms"] = 240          # napas idle
SEQ = {
    "idle_loop":     ([ID(1), ID(2), ID(3), ID(4)], 0),
    "anticipation":  ([RD(1), RD(2)], 1),
    "cast":          ([CA(1), CA(2), CA(3)], 2),
    "heal":          ([CA(2), CA(3)], 1),
    "summon":        ([RD(3), CA(2), CA(3)], 2),
    "shield":        ([AT(1), AT(2)], 1),
    "special":       ([AT(1), AT(2), AT(3)], 2),
    "attack":        ([AT(1), AT(2), AT(3)], 2),
    "followthrough": ([AT(6)], 0),
    "recovery":      ([CA(6), CA(7)], 0),
    "hit_recoil":    ([HT(2), HT(3)], 0),
    "hit_recover":   ([HT(4)], 0),
    "death_start":   ([KO(1), KO(2), KO(3), KO(4)], 0),
    "defeated":      ([KO(5)], 0),
    "victory":       ([VI(1), VI(2), VI(3), VI(4), VI(5)], 2),
}
# kunci pose = frame dampak sekuens (setFrame tunggal tetap benar); durasi kunci = total sekuens
DUR = {"idle_a": 960, "idle_b": 960, "anticipation": 300, "cast": 340, "heal": 360, "summon": 420, "shield": 340, "special": 420,
       "attack": 340, "followthrough": 180, "recovery": 300, "hit_recoil": 240, "hit_recover": 180, "death_start": 420,
       "defeated": 700, "victory": 900}
keys = {}
for key, (seq, hit) in SEQ.items():
    if key == "idle_loop":
        continue
    f = dict(frames[seq[hit]])
    f["duration_ms"] = DUR[key]
    keys[key] = f
keys["idle_a"] = dict(frames[ID(1)], duration_ms=DUR["idle_a"])
keys["idle_b"] = dict(frames[ID(3)], duration_ms=DUR["idle_b"])
all_frames = {**frames, **keys}
meta = {
    "entity_id": "C02", "status": "NEEDS_REVIEW", "review": "HUMAN_REVIEW_PENDING", "phase": "R11c", "facing": "left",
    "source": "assets/characters/C02_Velthia/r11c_gd_pack/ (paket sprite dari Game Director, generator; frame _8X diturunkan 1:8)",
    "generated_by": "web/scripts/battle-art/velthia_r11c/build_atlas.py (+ extract.py)",
    "notes": "R11c: sprite battle Velthia dari paket GD (menghadap kiri). Grid tetap 2.06 px sumber/piksel (tinggi +-82; lajur belakang, Yaric 94), "
             "palet bersama 64 warna, latar hitam -> transparan, garis tinta 1 px, kaki di pivot. Frame dengan efek sihir menempel "
             "(cast 4-5, attack 4-5, skill 1-5) TIDAK dipakai; efek battle dari sistem VFX game. `sequences` = animasi multi-frame.",
    "frame_size": [W, H], "atlas_size": [atlas.width, H], "foot_pivot": list(PIV),
    "event": {"frame_key": "cast", "index_0_based": keys["cast"]["index_0_based"]},
    "frames": all_frames,
    "sequences": {k: {"frames": s, "hit": h} for k, (s, h) in SEQ.items()},
}
atlas.save(work / "C02_BATTLE_R11.png")
text = json.dumps(meta, indent=2, ensure_ascii=False) + "\n"
(work / "C02_BATTLE_R11.json").write_text(text, encoding="utf-8", newline="\n")
if len(sys.argv) > 2:
    dest = Path(sys.argv[2])
    atlas.save(dest / "C02_BATTLE_R11.png")
    (dest / "C02_BATTLE_R11.json").write_text(text, encoding="utf-8", newline="\n")
    print("runtime ->", dest)
print("atlas", atlas.size, "frames", len(names))
