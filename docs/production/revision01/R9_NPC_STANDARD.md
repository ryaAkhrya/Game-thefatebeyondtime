# R9 — Standar NPC tunggal (5 Desember 2026)

Satu standar untuk semua NPC eksplorasi agar warga tak bernama sebahasa dengan cast bernama (Yaric, Azie, Talric, Zira, Nambo, Derria). Semua art di bawah berstatus **DRAFT / NEEDS_REVIEW**.

## Ukuran & proporsi
| Hal | Standar | Diukur dari |
|---|---|---|
| Kanvas | 32×48 per frame | atlas eksplorasi `characters/final/C0x_explore` |
| Garis kaki | baris piksel terbawah = **46** (origin y = 47/48) | C05/C08/C09 bbox y 1..46 |
| Tinggi dewasa | **42–46 px** | cast bernama 46 px |
| Tinggi anak | **30–36 px** (kepala tetap, badan dimampatkan) | — |
| Kepala | ±13–15 px lebar, ±15 baris (±35% tinggi, proporsi chibi) | C05 kepala baris 1..17 |
| Lebar badan | ±12–14 px (tanpa bawaan) | cast bernama ±18–20 px dengan lengan |
| Tepi sel | baris 0, baris 47, kolom 0 dan 31 kosong | kontrak atlas lama |

## Garis & warna
- Outline tinta **#1c1315** (sama dengan atlas eksplorasi cast), 1 px, di siluet dan di antara bentuk yang bertumpuk.
- Cahaya dari **kiri-atas**; tiap material 3 tone (terang, dasar, bayangan). Sisi jauh (kaki/lengan belakang) satu tingkat lebih gelap.
- Warna kain kusam (palet `CLOTH` di `scripts/town-art/residents_r9/townsfolk.py`); kulit 3 ramp (`a`, `b`, `c`).
- Detail digambar, bukan derau: kerah, kancing, manset, lipatan, helai rambut. Warga **tidak** memakai langkah painterly (`paint.py`): derau terkunci ke kanvas sehingga sprite yang berjalan tampak "mendidih".

## Arah & animasi
- Tiga arah: `down` (3/4 depan), `up` (belakang; tidak ada kulit wajah, tengkuk tertutup rambut), `side` (menghadap kanan; kiri = flipX di runtime).
- **Idle 2 frame** (2 fps): frame 1 = napas badan atas turun 1 px; baris ≥36 identik dengan frame 0 (kaki tidak bergerak).
- **Jalan 4 frame** (7 fps): kaki kanan terangkat 2 px → passing (badan naik 1 px) → kaki kiri terangkat → passing; lengan berayun berlawanan.
- Frame aktivitas tampak samping: `chat_a/b`, `sort_0/1`, `sweep_0/1`, `hoe_up/down/rest`, `draw_a/b/carry`, `dry_0/1`.

## Identitas profesi (siluet harus terbaca dari jauh)
Penjaga = helm + tombak; pengintai = topi + tombak; bijak/Pengingat Jurus = tudung + janggut + tongkat; pedagang/penjual/tukang roti/pemilik penginapan = celemek; kuli = peti; penyapu = topi + sapu; warga krisis = karung di bahu; bangsawan = jubah bertepi emas; bandit = ikat kepala atau masker merah.

## Sumber & cara membangun
- Generator: `web/scripts/town-art/residents_r9/townsfolk.py` (skill **pixel-art**, jalur Construct; atribut varian sama dengan generator R5b sehingga nama frame tidak berubah).
- Atlas `town_residents`: dari `.claude/skills/pixel-art/` jalankan `python -I web/scripts/town-art/residents_r9/build_atlas.py out/res web/public/assets/environment/town`.
- Atlas `town_crisis` (Bab III): `gen-town-art.mjs crisis` lalu `scripts/town-art/residents_r9/apply.py` (otomatis di `assets:phase10`) mengganti sel `cit_*`; prop tidak berubah.
- `gen-town-art.mjs residents` kini berhenti dengan pesan (generator kode R5b hanya riwayat; `--legacy-r5b` untuk sengaja kembali).

## Di luar cakupan R9
- Cast bernama (C01–C09) tidak digambar ulang: sudah memakai sprite Phase 10 yang menjadi patokan standar ini. **Derria tidak diubah** (keputusan GD).
- Pilot Nambo lama (`author-nambo-pilot.py`) tetap dilarang.
