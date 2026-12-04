# Bandit R5c — tiga arah desain (DRAFT / NEEDS_REVIEW, BELUM MASUK GAME)

Dibuat dengan skill `pixel-art` (jalur Construct, tanpa image generator), referensi skala/outline/cahaya = sprite battle Yaric.
Modul figur `bandit_{a,b,c}.py` dirender dari folder skill lokal `.claude/skills/pixel-art/`:

    cd .claude/skills/pixel-art
    python -I tools/render_figure.py <repo>/web/scripts/battle-art/bandit_r5c/bandit_a.py out bandit_a --budget 40
    python -I <repo>/web/scripts/battle-art/bandit_r5c/paint.py out/bandit_a_1x.png out/bandit_a_p.png 40

`paint.py` = langkah painterly (variasi tone per cluster 1–2 px agar kerapatan tekstur sebahasa Yaric; warna aksen kecil dilindungi).
GD memilih arah A "Si Badak" untuk Bandit Golok (4 Des); B/C tidak dipakai. Modul: `bandit_a.py` (M07 Bandit Golok), `bandit_pisau.py` (M08), `bandit_kepala.py` (M09 Kepala Bandit), `kumbang_lumut.py` (M10), `rubah_bayang.py` (M11). Semua menunggu persetujuan GD sebelum masuk game.
Kit `kit.construct` milik skill pixel-art (MIT, github.com/junyudev/pixel-art @ 2ace363).
