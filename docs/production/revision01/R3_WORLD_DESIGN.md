# R3 — Dunia, Peta & Naga Fast Travel (Desain Kerja)

**Tanggal:** 3 Desember 2026 · **Status:** `DIKERJAKAN (3 Des 2026) — R3a–R3e selesai, F9 ditunda ke R5; menunggu review GD`. Rincian hasil & QA: PROGRESS.md. Keputusan di §2 adalah usulan default saya; GD boleh membalik kapan pun. Angka dan dialog DRAFT (naskah final R4, art final R5).

**Dasar:** `REVISION01_ANALYSIS.md` §5 baris R3 — F2, F3, F4, F6, F7, F8, F9, F10, F11, F12, B6, A2 (kode), K9, K11. Gate tahap: *playthrough Bab I–III tanpa teleport, encounter rate wajar, save lama tetap bisa dimuat.*

---

## 1. Pecahan kerja (urut, tiap langkah build + test hijau)

| Langkah | Isi | Item |
|---|---|---|
| **R3a** Sistem inti | Follower global berbasis jejak langkah; akselerasi/deselerasi lari; random encounter (zona, ambang langkah, cooldown, tabel berbobot, rumput bergoyang); istirahat beranimasi (HP/MP naik bertahap); Mournfang muncul dari tanah | B6, A2, F4, F6, F11, F12 |
| **R3b** Graf dunia | Peta baru **Jalan Barat** (Aveloria ⇄ Liora); transisi tepi peta dua arah tanpa tombol "Ke X"; Hutan Awal ⇄ Tepi Hutan ⇄ Aveloria bisa bolak-balik; laporan Bab II tanpa teleport | F2, F3, F10 |
| **R3c** Interior + Liora | Sistem interior generik (pintu → fade → ruangan kit-tile); Liora semua rumah; Aveloria 4–5 rumah + istana, sisanya sign "Hmm, pemiliknya lagi nggak ada."; Liora diperluas | F8, F9, K9 |
| **R3d** NPC hidup | Modul aktivitas warga (jalan berpatroli, menyapu, menimba, ngobrol berpasangan) dari sistem krisis Bab III, dipakai di Aveloria & Liora Bab I–II | F7 |
| **R3e** Naga | Event naga di Jalan Barat → battle → dijinakkan → **Terbang** (fast travel antarkota yang sudah dikunjungi) | K11 |

## 2. Keputusan default (bisa dibalik GD)

| # | Keputusan | Alasan |
|---|---|---|
| D1 | Random encounter hanya di **Hutan Awal (sesudah Hollowling pertama), Jalan Barat, Hutan Lama (sesudah Torvan bergabung)**. Tidak ada di kota, kuil, benteng | Kota aman; Bab III–IV sudah padat battle naskah |
| D2 | Ambang 14–26 langkah di zona rumput tinggi, cooldown 8 langkah sesudah battle, Kabur 75% tetap. EXP/emas kecil (±35% battle naskah) dan **tidak memberi item** | Sesuai GAME_SYSTEMS "tanpa grinding"; mencegah over-level |
| D3 | Tabel encounter memakai **monster yang sudah ada** (M01–M03). Kroco/bandit baru = R5 (K5) | Tanpa art baru di R3 |
| D4 | Follower: semua anggota party aktif ikut di semua area luar & kota, mengikuti **jejak langkah** pemain (jarak 18 langkah-piksel), bukan meluncur | B6 |
| D5 | Istirahat: layar meredup, angka HP/MP naik bertahap ±1,2 detik dengan kilau + chime. Frame duduk eksplorasi menyusul di R5 (art) | F11 tanpa redraw |
| D6 | Mournfang: tanah kosong → gempa + debu + retakan → naik dari tanah (mask reveal) → idle. Baris Yaric DRAFT_IMPL | F12 |
| D7 | Jalan Barat ±60×30 tile, dilukis prosedural memakai atlas hutan yang ada (sama seperti panggung battle R2c) | Tanpa aset baru |
| D8 | Batas bab dijaga **dialog/penghalang yang masuk akal**, bukan dinding gaib: Bab III Aveloria krisis menahan pemain ke barat ("Kuil dulu"), Bab IV tidak keluar Benteng | F2 |
| D9 | Naga (DRAFT): **"Sayap Senja"**, naga muda yang terluka retakan waktu di Tebing Angin (ujung Jalan Barat), bisa sejak kunjungan pertama ke Jalan Barat (Bab II). Jalur *berkenalan* (cabut pecahan), tanpa battle. Opsional. Sesudah dijinakkan: menu **Terbang** di area luar ke kota yang pernah dikunjungi (Aveloria, Liora) | K11; tidak mengubah canon utama |
| D10 | Fast travel nonaktif saat Bab III krisis dan Bab IV (cerita menahan) | Konsisten D8 |

## 3. Save

Schema tetap 2, kunci tetap. Area baru `west_road` ditambahkan aditif ke daftar area; flag baru berawalan `r3.`. Save lama tanpa flag R3 tetap valid; posisi lama di Liora yang tidak bisa dipijak setelah perluasan dikembalikan ke spawn aman (mekanisme yang sudah ada).

## 4. QA

Unit: ambang/cooldown encounter, tabel berbobot, graf transisi dua arah (setiap pintu keluar punya pintu balik yang bisa dipijak), validasi save lama. Browser: playthrough Bab I–II tanpa `changeArea` teleport, encounter muncul di zona & tidak di kota, follower ikut di semua area, Terbang naga.
