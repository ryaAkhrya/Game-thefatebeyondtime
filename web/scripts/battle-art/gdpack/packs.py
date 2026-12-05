"""Konfigurasi paket GD R11d: Varlgrim (B04) dan bandit (M07 brute, M08 duelist, M09 archer)."""
from pathlib import Path

from gdpack import Pack, Strip

REPO = Path(__file__).resolve().parents[4]
V = REPO / "assets/characters/C04_Varlgrim/valgrimpix"
B = REPO / "assets/characters/BANDITS"


def varlgrim(P=1.0):
    return Pack("C04", [
        Strip("idle", V / "01_IDLE_STRIP_4X.png", 4, 4),
        Strip("summon", V / "02_SUMMON_CHANT_STRIP_4X.png", 4, 6),
        Strip("meteor", V / "03_METEOR_CAST_STRIP_4X.png", 4, 6, trim=(0, 16, 0, 0)),
        Strip("impact", V / "04_METEOR_IMPACT_STRIP_4X.png", 4, 5, trim=(0, 14, 0, 0)),
        Strip("nova", V / "05_DARK_NOVA_ULTIMATE_STRIP_4X.png", 4, 6, trim=(0, 12, 0, 0)),
        Strip("hit", V / "06_HIT_HURT_STRIP_4X.png", 4, 3, trim=(0, 0, 8, 0)),
        Strip("defeat", V / "07_DEFEAT_STRIP_4X.png", 4, 5, trim=(6, 0, 0, 0)),
    ], cell=(256, 176), pivot=(112, 171), P=P, bg_tol=28.0, bg_method="local", colors=40)


def bandit(folder, entity, P=1.0):
    d = B / folder / "strips"
    return Pack(entity, [
        Strip("idle", d / "IDLE_STRIP_2X.png", 2, trim=(0, 4, 0, 0), count=4),
        Strip("attack", d / "ATTACK_STRIP_2X.png", 2, trim=(0, 4, 0, 0), count=6),
        Strip("hit", d / "HIT_STRIP_2X.png", 2, trim=(0, 4, 0, 0), count=3),
        Strip("defeat", d / "DEFEAT_STRIP_2X.png", 2, trim=(0, 4, 0, 0), count=5),
    ], cell=(176, 112), pivot=(66, 110), P=P, bg_tol=36.0, bg_method="local", colors=40)
