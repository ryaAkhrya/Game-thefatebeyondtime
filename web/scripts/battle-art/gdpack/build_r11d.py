"""R11d — atlas battle Varlgrim (B04) + bandit (M07 brute, M08 duelist, M09 archer) dari paket sprite Game Director.
Usage: python -I build_r11d.py WORK_DIR [RUNTIME_DIR]
Frame dengan efek sihir menempel (Varlgrim: summon 4-6, meteor 3-6, impact 2-5, nova 2-6; archer attack 6 = panah lepas)
tidak dipakai; efek battle dibuat dengan skill pixelfx (web/scripts/vfx/pixelfx_r11d.mjs).
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import gdpack  # noqa: E402
import packs  # noqa: E402

work = Path(sys.argv[1])
dest = sys.argv[2] if len(sys.argv) > 2 else None
SRC = "Paket sprite dari Game Director (gambar generator; README paket: referensi, perlu dibersihkan)"


def f(prefix, *nums):
    return [f"{prefix}_{n:02d}" for n in nums]


# ------------------------------------------------------------------ Varlgrim
vp = packs.varlgrim(P=1.45)   # R11f: setinggi Yaric (badan ±96, dengan kait tongkat ±104), warna dominan per sel; sel 192x128
skip = {"summon": (4, 5, 6), "meteor": (3, 4, 5, 6), "impact": (1, 2, 3, 4, 5), "nova": (2, 3, 4, 5, 6)}  # impact 1 menempel meteor
for s in vp.strips:
    s.skip = skip.get(s.name, ())
names = gdpack.build(vp, work / "B04")
seq = {
    "idle_loop": (f("idle", 1, 2, 3, 4), 0),
    "anticipation": (f("summon", 1, 2), 1),
    "attack": (f("summon", 2, 3), 1),
    "followthrough": (f("summon", 3), 0),
    "recovery": (f("summon", 1), 0),
    "cast": (f("meteor", 1, 2), 1),
    "plant": (f("meteor", 1), 0),
    "raise": (f("summon", 3), 0),
    "special": (f("nova", 1), 0),
    "hit_recoil": (f("hit", 1, 2), 0),
    "hit_recover": (f("hit", 3), 0),
    "death_start": (f("defeat", 1, 2, 3, 4), 0),
    "defeated": (f("defeat", 5), 0),
}
dur = {"idle_a": 960, "idle_b": 960, "anticipation": 360, "attack": 300, "followthrough": 190, "recovery": 320, "cast": 340,
       "plant": 420, "raise": 520, "special": 420, "hit_recoil": 240, "hit_recover": 190, "death_start": 420, "defeated": 800}
gdpack.atlas(vp, work / "B04", names, seq, dur, 200, {
    "entity_id": "B04", "character_id": "C04", "status": "NEEDS_REVIEW", "review": "HUMAN_REVIEW_PENDING", "phase": "R11d",
    "facing": "right", "source": f"assets/characters/C04_Varlgrim/valgrimpix/ ({SRC})",
    "generated_by": "web/scripts/battle-art/gdpack/build_r11d.py",
    "notes": "R11d: Varlgrim dari paket GD, setinggi Yaric (P 1.45), warna dominan per sel (tanpa warna campuran), masker latar lokal, palet bersama 64, outline tipis menyatu. Frame berefek "
             "menempel tidak dipakai; efek api/meteor dari pixelfx. `sequences` = animasi multi-frame.",
    "event": {"frame_key": "attack"}}, "B04_BATTLE_R11", dest)
print("B04", len(names), "frames")

# ------------------------------------------------------------------ bandit
BANDITS = [("bandit_brute", "M07", "Bandit Golok (brute berkapak)", (2, 3, 4, 5), 2, 6),
           ("bandit_duelist", "M08", "Bandit Pisau (duelist belati ganda)", (2, 3, 4, 5), 2, 6),
           ("bandit_archer", "M09", "Kepala Bandit (pemanah)", (2, 3, 4, 5), 3, 5)]
for folder, eid, label, atk, hit, follow in BANDITS:
    pk = packs.bandit(folder, eid, P={"M07": 1.15, "M08": 1.11, "M09": 1.14}[eid])   # R11f: ±92 px (Yaric 94), warna dominan per sel; sel 152x100
    if eid == "M09":
        for s in pk.strips:
            if s.name == "attack":
                s.skip = (6,)
    names = gdpack.build(pk, work / eid)
    seq = {
        "idle_loop": (f("idle", 1, 2, 3, 4), 0),
        "anticipation": (f("attack", 1), 0),
        "attack": (f("attack", *atk), hit),
        "followthrough": (f("attack", follow), 0),
        "recovery": (f("idle", 1), 0),
        "cast": (f("attack", 1), 0),
        "guard": (f("hit", 1), 0),
        "special": (f("attack", *atk), hit),
        "hit_recoil": (f("hit", 1, 2), 0),
        "hit_recover": (f("hit", 1), 0),
        "death_start": (f("defeat", 1, 2, 3, 4), 0),
        "defeated": (f("defeat", 5), 0),
    }
    dur = {"idle_a": 880, "idle_b": 880, "anticipation": 280, "attack": 320, "followthrough": 180, "recovery": 260, "cast": 300,
           "guard": 320, "special": 320, "hit_recoil": 240, "hit_recover": 180, "death_start": 420, "defeated": 700}
    gdpack.atlas(pk, work / eid, names, seq, dur, 180, {
        "entity_id": eid, "name": label, "status": "NEEDS_REVIEW", "review": "HUMAN_REVIEW_PENDING", "phase": "R11d",
        "facing": "right", "source": f"assets/characters/BANDITS/{folder}/ ({SRC})",
        "generated_by": "web/scripts/battle-art/gdpack/build_r11d.py",
        "notes": "R11d: bandit dari paket GD, setinggi Yaric (±92 px), warna dominan per sel (tanpa warna campuran), palet bersama 64, outline tipis menyatu, sel 152x100 "
                 "(jejak senjata di frame serang). `sequences` = animasi multi-frame.",
        "event": {"frame_key": "attack"}}, f"{eid}_BATTLE_R11", dest)
    print(eid, len(names), "frames")
