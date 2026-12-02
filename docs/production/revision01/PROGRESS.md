# Log Progres Revisi 01 — The Fate Beyond Time

> **Catatan untuk Game Director & AI Sesi Berikutnya:**
> File ini adalah sumber kebenaran status revisi (6 Phase: R1–R6). Setiap AI yang mengeksekusi pekerjaan **wajib** memperbarui file ini sebelum/sesudah eksekusi dan memberi tahu user apa yang sedang dikerjakan.

**Terakhir diperbarui:** 2 Desember 2026  
**Phase aktif:** `R2a (mesin battle) SELESAI — berikutnya R2b (UI battle 3 jendela + layar Jurus Baru + cut-in Gema; screenshot wajib disetujui GD dulu)`  
**Status keseluruhan:** `R1: DONE` · `R2: R2a DONE, R2b–R2d PENDING` · `R3: PENDING` · `R4: PENDING` · `R5: PENDING (K1 = opsi a: tetap Phase 10, fix spesifik saja)` · `R6: PENDING`

> **Keputusan K1 ulang (Game Director, 2 Des 2026): opsi (a).** Semua cast tetap memakai sprite Phase 10. R5 hanya membenahi yang spesifik dikeluhkan: Derria (B2), Velthia battle blur (B7), warga code-drawn (B4), gerbang Aveloria (B5), plus Main Menu (B9/K10), frame lari (A2), palet outfit (H2), dan monster baru/elit (K5). **Tidak ada redraw cast penuh.**

> **Sesi 3 (2 Des 2026, Claude Code — R1 Revise):**
> - Audit ulang R1: `npm --prefix web run verify` hijau (66 file / 1599 test, tsc 0 error, build OK, privacy PASS 340 file). F9/DevMode disukai Game Director dan dipertahankan.
> - Pilot Nambo versi Antigravity dinilai "busuk/penyok". Sempat dicoba redo sebagai peta piksel tangan, tapi Game Director menilainya "obesitas" dan menghentikannya.
> - **Keputusan Game Director: pakai Nambo Phase 10.** `C08_explore.{png,json}` di-restore dari `66299d6` dan hash allowlist dikembalikan. Verify ulang hijau (66/1599, build OK, privacy PASS).
> - Script pilot `web/scripts/author-nambo-pilot.py` tetap ada tapi **JANGAN dijalankan** (akan menimpa atlas Phase 10).
> - Daftar hal yang perlu diputuskan/diubah sebelum R2: lihat ringkasan chat sesi ini (K1 jalur art, gating F9 di build publik, verifikasi visual R1 di browser).

---

## Ringkasan 6 Phase

| Phase | Fokus | Status | Catatan |
|---|---|---|---|
| **R1** | Mode Developer (lompat chapter/area + God Mode), bug cepat & fondasi (`A1, A3, B8, C1, C4, C7, E1, F1, F13, G6, H1`, seeded RNG) | `DONE` | Nambo tetap Phase 10 (pilot K1 ditolak) |
| **R2** | Overhaul battle (`C2, C3, C5, C6, D1–D4`, **Gema Takdir** `K7`, **maks 3 jurus ala Pokémon** `K8`, `D7`, intro Veyrath `D6`) | `R2a DONE` | Desain: `R2_BATTLE_DESIGN.md` (disetujui). R2b UI, R2c latar/VFX, R2d intro boss menyusul |
| **R3** | Dunia, peta, random encounter, interior, follower, aktivitas NPC, **naga jinak fast travel (`K11`)** | `PENDING` | — |
| **R4** | Narasi & dialog (`G1–G5, G7, G8, K12, K13, D6 lore`) — draft dokumen dulu sebelum masuk kode | `PENDING` | — |
| **R5** | Art spesifik (`B2, B4, B5, B7`), redesign Main Menu `B9/K10`, frame lari, palette Derria `H2`, kroco baru + elit `K5=C` | `PENDING` | K1 = opsi (a): tidak ada redraw cast penuh |
| **R6** | Polish Bab IV & Ending (`K3`), simulasi difficulty, playthrough QA bebas bug | `PENDING` | — |

---

## Rincian Pekerjaan Phase R1

| ID | Tugas | Status | File terkait |
|---|---|---|---|
| **DEV** | Mode Developer (`F9` kapan saja / menu Pause): 15 preset lompat chapter/area/boss valid, God Mode (kebal damage + MP penuh + 9999 dmg), Menang Instan Battle, Pulihkan/Naik Level/+Emas & Potion | `DONE` | `web/src/game/systems/DevMode.ts`, `web/src/game/scenes/DevMenuScene.ts`, `web/src/game/core/InputManager.ts`, `web/src/game/combat/BattleEngine.ts`, `web/src/game/scenes/PauseScene.ts`, `web/src/game/scenes/TitleScene.ts`, `web/src/main.ts` |
| **A1** | Prompt interaksi cukup kotak **"E"** mengambang & berdenyut (tanpa label verb) | `DONE` | `web/src/game/scenes/HudScene.ts` |
| **A3** | SFX langkah `SFX_STEP_STONE` dibuat ulang tanpa dentingan kaca; deteksi permukaan per tile (`surfaceAt`); variasi pitch/volume/kaki L-R & langkah lari | `DONE` | `web/scripts/sfx/catalog.mjs`, `web/src/game/world/footsteps.ts`, `web/src/game/scenes/WorldScene.ts`, `web/public/assets/audio/sfx/SFX_STEP_*` |
| **B8** | Hitung baris kaki piksel dari atlas (`measureIdleFoot`), hilangkan double-hover Riftborn, bayangan dinamis per aktor, bayangan Mournfang di peta | `DONE` | `web/src/game/scenes/BattleScene.ts`, `web/src/game/scenes/WorldScene.ts` |
| **C1** | Turunkan zoom battle satu tingkat (3× di 1080p) | `DONE` | `web/src/game/systems/DisplayScale.ts`, `web/tests/unit/display.test.ts` |
| **C4** | Musuh mati di battle berhenti idle, memudar bersama bayangannya lalu disembunyikan | `DONE` | `web/src/game/scenes/BattleScene.ts` |
| **C7** | Opsi "Kembali" di submenu jurus battle scrollable dengan `maxRows: 5` + indikator ▲▼ | `DONE` | `web/src/ui/components/BattlePanel.ts` |
| **E1** | `commitVictory()` di awal menang (fix bug "Ke Judul" buang hasil), hapus tombol "Ke Judul" & "Lanjutkan", struk **"MENANG"** beranimasi (EXP bertahap tiap anggota + emas + drop + naik level) | `DONE` | `web/src/game/combat/BattleSession.ts`, `web/src/game/scenes/BattleScene.ts`, `web/src/ui/components/BattlePanel.ts` |
| **F1** | Banner nama area di kanan bawah tiap masuk area (±2.5 detik; hilang bersih bila overlay dibuka) | `DONE` | `web/src/game/scenes/HudScene.ts`, `web/src/game/scenes/WorldScene.ts` |
| **F13** | Transisi gelap (`fadeCamera` pada relokasi Talric di gerbang Aveloria + aksi cerita `fadeCut`) | `DONE` | `web/src/game/story/Chapter1Story.ts`, `web/src/game/scenes/WorldScene.ts` |
| **G6** | Toast **"Jurnal diperbarui"** berikon buku & SFX saat entri jurnal bertambah; fix baris Velthia & Azie di `Chapter2Story.ts` agar memakai speaker `'C02'`/`'C05'` bukan `'SYSTEM'` | `DONE` | `web/src/game/scenes/HudScene.ts`, `web/src/game/scenes/WorldScene.ts`, `web/src/game/story/Chapter2Story.ts` |
| **H1** | Pisahkan menu **Simpan** dan **Muat** di menu jeda (`SaveLoadScene` terima parameter `mode`) | `DONE` | `web/src/game/scenes/PauseScene.ts`, `web/src/game/scenes/SaveLoadScene.ts` |
| **D1-seed** | Fondasi RNG ber-seed (`createSeededRng`) di `BattleEngine` & `BattleSession` | `DONE` | `web/src/game/combat/BattleEngine.ts`, `web/src/game/combat/BattleSession.ts` |
| **K1-sample** | Contoh #1 karakter (**Nambo / C08** *Scrap Wanderer*) digambar piksel per piksel di resolusi asli 32×48 (`author-nambo-pilot.py`, gaya outline/shading Yaric + proporsi turnaround resmi) + lembar review 6× (`NEEDS_REVIEW`) | `DONE (NEEDS_REVIEW)` | `web/scripts/author-nambo-pilot.py`, `web/public/assets/characters/final/C08_explore.{png,json}`, `docs/production/revision01/NAMBO_PILOT_REVIEW.png`, `ASSET_INDEX.md` |

---

## Log Sesi & Verifikasi

- **2 Desember 2026 (Sesi 1 — R1 Selesai):**
  - `npm --prefix web run verify`: `tsc --noEmit` 0 error; **66 file test / 1599 unit test lulus** (termasuk `revision01-r1.test.ts`); `vite build` sukses; `audit-ending-build.mjs` PASS (340 file).
  - Browser QA (`node web/tests/e2e/r1-qa.mjs` via Edge headless): **PASS semua 8 cek** (`battleZoom = 3`, Title/DevMenu layout clean, `F9` toggle, Pause `Simpan`/`Muat` terpisah, Victory `MENANG` tanpa tombol Ke Judul/Lanjutkan, submenu Jurus Velthia menampilkan `Kembali` + `▲`, 0 error konsol/pageerror).
  - Screenshot QA disimpan di `.dev-cache/test-artifacts/r1/` dan sheet Contoh #1 Nambo di `docs/production/revision01/NAMBO_PILOT_REVIEW.png`.
- **2 Desember 2026 (Sesi 2 — Perbaikan Visual Sprite Nambo K1):**
  - Memperbaiki sprite overworld Nambo (`C08_explore.{png,json}`) dari versi kotak/rect menjadi pixel art 32×48 berdetail organik (rambut berantakan + kacamata petualang kuningan di rambut + syal melengkung + manset gulung + sabuk/kantong perkakas + celana longgar + animasi jalan 4-arah dinamis). Catatan istilah: "pilot" pada K1 sebelumnya berarti "contoh karakter ke-1", bukan profesi karakter.
  - **Berikutnya:** Tunggu review Contoh #1 Nambo dari Game Director, lalu lanjut ke **Phase R2 — Overhaul Battle**.

## Phase R2a — Mesin Battle (SELESAI, 2 Desember 2026)

Dasar: `docs/production/revision01/R2_BATTLE_DESIGN.md` (disetujui; keputusan final §0.1).

| Item | Hasil | File utama |
|---|---|---|
| D1 kena/meleset/kritis (P5: fisik + sihir) | `hitChance` = clamp(95 + 2×ΔSPD, 75, 99), Akurasi↓ −20 (min 55); kritis 6% ×1.5. Pengecualian: boss/musuh berpola Bab IV, Meteor, Perlindungan, Gema Takdir, heal/buff/item. Popup **MELESET** / **KRITIS!** | `combat/BattleEngine.ts`, `scenes/BattleScene.ts` |
| K6 sepuluh status | + `spd_down` ×0.7, `atk_down`/`def_down` ×0.75, `acc_down`; naik↔turun saling batal; boss kebal Stun (P6), debuff boss maks 2 giliran; Stun tidak bisa beruntun; urutan giliran dihitung ulang di awal ronde bila SPD↓ berubah (rewind/time_bind tetap dihormati satu ronde) | `combat/BattleEngine.ts`, `ui/components/BattlePanel.ts` |
| D3 AI kroco | Tabel berbobot `KROCO_MOVES` (Hollowling, Briaroot, Wisplet, Oathguard; 3–4 jurus), tidak jurus khusus 2× berturut-turut, tidak menumpuk debuff, target acak (25% HP terendah). Wisplet kini sihir (bug #8). Hollowling pertama = tutorial (Cakar + satu Jerit Hampa) | `combat/BattleEngine.ts`, `combat/BattleSession.ts` |
| Boss: jurus status sekali per battle | Mournfang **Lolongan** (ATK↓, menggantikan jeda goyah ≤50% HP), Veyrath **Sumpah Penjaga** (DEF↑), Chronolith Putar Waktu + SPD↓, Gravorn **Getar Lantai**, Riftborn **Silau Retak**. Riftborn Penguji & Varlgrim tanpa jurus baru | `combat/BattleEngine.ts` |
| K8 jurus per level, maks 3 | `rpg/moves.ts` (satu sumber): Yaric 1/3/5/7 (Ground Slam, Tebas Kembar, Tangkis Balik, Pecah Zirah), Torvan 1/1/1/2 (+Getah Lengket), Velthia 1/1/2/6/8. Antrean `pendingMoves`, `resolvePendingMove` (lupakan/tolak) dan `relearnMove` (NPC Pengingat Jurus, P2). **Poin jurus dihapus**; menu Jurus di menu jeda kini daftar 3 jurus aktif + pilih lupakan bila ada jurus baru | `rpg/moves.ts`, `rpg/actions.ts`, `rpg/progression.ts`, `scenes/RpgMenuScene.ts` |
| P3 pasif dilebur | `levelBonuses` di profil Yaric/Velthia (jadwal sama dengan pasif lama paling cepat). Stat L10 = stat lama + semua pasif | `rpg/definitions.ts` |
| Migrasi save | Schema tetap 2. Save lama (`unlockedSkills/skillPoints`) otomatis jadi 3 jurus aktif + antrean; stat dasar dihitung ulang. Format baru divalidasi ketat | `rpg/validation.ts` |
| K7 Gema Takdir (P4 reset tiap battle) | Isi: memberi kerusakan +6 (kritis +12), support +5, menerima kerusakan (dmg/HPmaks×80), sekutu tumbang +20; Meteor tidak mengisi. Yaric *Tebasan Tanpa Nama* (×2 pasti kritis), Torvan *Keajaiban Kecil*, Velthia *Titah Fajar* (P8). Tidak memberi `aegis`. Menu utama memunculkan perintahnya saat penuh; gauge tipis di kartu party | `combat/BattleEngine.ts`, `ui/components/BattlePanel.ts` |
| Tangkis Balik | Bertahan + balas serangan fisik ×0.8 sampai aksi berikutnya | `combat/BattleEngine.ts` |
| §9 simulasi difficulty | `tests/unit/r2-balance.test.ts` (200 seed/encounter, pemain wajar + "percobaan pertama" = tidak baca telegraf + 30% aksi asal). Hasil: kroco 100% menang, 3–6 ronde; **Mournfang 84%, Veyrath 87%, Chronolith 89%** percobaan pertama | `tests/unit/r2-balance.test.ts`, `.dev-cache/r2-balance.json` |
| Stat musuh disetel ulang (DRAFT) | Mournfang HP 224→255 ATK 18→21; Veyrath HP 240→490 ATK 18→42 (ATK >43 = Tusukan sekali-bunuh Torvan); Chronolith HP 360→410 ATK 38→39; Oathguard HP 118→220; Briaroot 70→85; Wisplet 78→90; Varlgrim HP 1150→1240 ATK 50→58 MAG 44→48 (semua tes keadilan meteor & balance Bab IV hijau) | `combat/encounters.ts`, `combat/varlgrim.ts` |

**QA R2a:** `npm --prefix web run verify` exit 0 — tsc 0 error, **68 file / 1592 test lulus** (baru: `revision01-r2.test.ts`, `r2-balance.test.ts`; test lama yang mengunci poin jurus/stat lama diperbarui), build OK, privacy PASS 340 file. Browser QA `node web/tests/e2e/r1-qa.mjs` (Edge headless): 8/8 PASS, 0 error konsol (cek C7 diperbarui: daftar jurus kini muat tanpa gulir).

**Catatan teknis:** tes unit memakai RNG tetap 0.5 lewat `tests/unit/setup.ts` (`BattleSession.defaultRandom`); game selalu memakai RNG ber-seed. Fuzz Meteor kini memakai RNG ber-seed (Meteor/Perlindungan tetap terbukti tanpa RNG di `revision01-r2.test.ts`).

**Belum (sengaja, langkah R2 berikutnya):** R2b UI 3 jendela + strip urutan giliran (P7) + layar "Jurus Baru" pasca-battle + cut-in Gema + cutscene "kok bisa?" (D5); R2c latar battle per area + VFX/hitstop + idle per kondisi; R2d intro Veyrath + dialog Oathguard; NPC Pengingat Jurus di dunia (fungsi `relearnMove` sudah ada). Hasil belum di-commit.
