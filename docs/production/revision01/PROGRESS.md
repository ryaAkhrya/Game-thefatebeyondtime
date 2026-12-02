# Log Progres Revisi 01 — The Fate Beyond Time

> **Catatan untuk Game Director & AI Sesi Berikutnya:**
> File ini adalah sumber kebenaran status revisi (6 Phase: R1–R6). Setiap AI yang mengeksekusi pekerjaan **wajib** memperbarui file ini sebelum/sesudah eksekusi dan memberi tahu user apa yang sedang dikerjakan.

**Terakhir diperbarui:** 2 Desember 2026  
**Phase aktif:** `R2b selesai (Gate 1 + Poin 3–6 disetujui & di-commit). Berikutnya: R2c`  
**Status keseluruhan:** `R1: DONE` · `R2: R2a DONE, R2b Gate 1 DONE (edf7957), R2b Poin 3–6 DONE (disetujui GD), R2c–R2d PENDING` · `R3: PENDING` · `R4: PENDING` · `R5: PENDING (K1 = opsi a: tetap Phase 10, fix spesifik saja)` · `R6: PENDING`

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
| **R2** | Overhaul battle (`C2, C3, C5, C6, D1–D4`, **Gema Takdir** `K7`, **maks 3 jurus ala Pokémon** `K8`, `D7`, intro Veyrath `D6`) | `R2a DONE · R2b Gate 1 DONE` | Desain: `R2_BATTLE_DESIGN.md` (disetujui). Sisa: R2b poin 3–6, R2c latar per area/VFX, R2d intro boss |
| **R3** | Dunia, peta, random encounter, interior, follower, aktivitas NPC, **naga jinak fast travel (`K11`)** | `PENDING` | — |
| **R4** | Narasi & dialog (`G1–G5, G7, G8, K12, K13, D6 lore`) — draft dokumen dulu sebelum masuk kode | `PENDING` | — |
| **R5** | Art spesifik (`B2, B4, B5, B7`), redesign Main Menu `B9/K10`, frame lari, palette Derria `H2`, kroco baru + elit `K5=C` | `PENDING` | K1 = opsi (a): tidak ada redraw cast penuh |
| **R6** | Polish Bab IV & Ending (`K3`), simulasi difficulty, playthrough QA bebas bug | `PENDING` | — |

---

## Rekap: Yang Sudah Dibenerin (per 2 Des 2026, commit terakhir `edf7957`)

Bahasa sehari-hari, dikelompokkan per keluhan playtest. Kode ID mengacu ke `REVISION01_ANALYSIS.md`.

### R1 — Fondasi & bug cepat (`d15d100`, `0118a47`)
| Keluhan | Sekarang |
|---|---|
| Susah ngetes bab/boss tertentu | **Mode Developer `F9`**: 15 preset lompat bab/area/boss, God Mode, Menang Instan, pulihkan, naik level, +emas/potion |
| A1 prompt interaksi kepanjangan | Cukup kotak **"E"** mengambang berdenyut |
| A3 suara langkah kayak kaca | SFX langkah batu dibuat ulang; suara ikut permukaan tile, variasi kaki kiri/kanan & lari |
| B8 karakter melayang di battle | Kaki dihitung dari piksel sprite; bayangan per aktor; Riftborn tidak dobel melayang |
| C1 battle kebesaran | Zoom battle turun satu tingkat (3× di 1080p) |
| C4 musuh mati masih idle | Musuh mati memudar bareng bayangannya |
| C7 "Kembali" di jurus kepotong | Submenu jurus bisa digulir + indikator ▲▼ |
| E1 tombol "Ke Judul" buang hasil battle | Hasil disimpan duluan; tombol dihapus; struk **MENANG** beranimasi (EXP, emas, drop, naik level) |
| F1 nggak tahu lagi di area mana | Banner nama area di kanan bawah tiap masuk area |
| F13 pindah tempat terasa patah | Transisi gelap (fade) di relokasi & adegan cerita |
| G6 jurnal update diam-diam | Toast "Jurnal diperbarui" + ikon buku + SFX; baris Velthia/Azie pakai speaker yang benar |
| H1 Simpan & Muat jadi satu | Dipisah jadi dua menu di menu jeda |
| Acak tidak konsisten | Fondasi RNG ber-seed untuk battle |
| K1 sprite Nambo | Dua pilot ditolak → **tetap sprite Phase 10** (keputusan GD) |

### R2a — Mesin battle (`e07b8a1`)
| Keluhan | Sekarang |
|---|---|
| D1 serangan selalu kena, datar | Ada **meleset** dan **kritis** (fisik & sihir); boss bertelegraf, Meteor, Perlindungan, Gema & heal tetap pasti |
| D2 status cuma sedikit/nggak pernah muncul | **10 status** (Racun, Stun, SPD↓, ATK↓, DEF↓, Akurasi↓, ATK↑, DEF↑, Regen, Shield); SPD↓ benar-benar mengubah urutan giliran |
| D3 musuh selalu nyerang Yaric, monoton | AI kroco berbobot: tiap monster 3–4 jurus, target acak (25% incar HP terendah); Wisplet jadi penyihir (bug #8) |
| Boss kurang variasi | Tiap boss dapat satu jurus status (Lolongan, Sumpah Penjaga, Putar Waktu+SPD↓, dll.); boss kebal Stun |
| K8 sistem poin jurus ribet | **Poin jurus dihapus**; jurus didapat per level, **maks 3 aktif**, bisa lupakan/tolak; save lama otomatis dikonversi |
| K7 tidak ada limit break | **Gema Takdir** per karakter (Tebasan Tanpa Nama, Keajaiban Kecil, Titah Fajar), gauge reset tiap battle |
| Difficulty belum terukur | Simulasi 200 seed/encounter: kroco 100% menang; boss percobaan pertama 84–89% (target 75–90%) |

### R2b Gate 1 — UI battle (`edf7957`)
| Keluhan | Sekarang |
|---|---|
| C3 UI battle polos | **3 jendela berbingkai** (Perintah / jurus·item·target / status party), kursor panah berkedip, baris terpilih menyala, kotak deskripsi satu baris; palet ungu tua + emas kusam + jade |
| Urutan giliran tidak kelihatan | **Strip urutan giliran** di atas layar, termasuk pratinjau ronde berikutnya |
| Latar battle kelihatan setengah jadi | Panggung hutan & Benteng dipoles: langit/kanopi bergradasi, pohon jauh, tanah bertekstur, kabut, berkas cahaya, kunang-kunang, vinyet; Benteng bata + ubin + cahaya anglo |
| (bug baru ketemu) preset F9 Varlgrim nyangkut | Diperbaiki (flag konfrontasi dipasang) |

### R2b Poin 3–6 — UI battle lanjutan (disetujui GD, 3 Des 2026)
| Keluhan / permintaan | Sekarang |
|---|---|
| Status cuma chip teks (`Racun 3`) | **Ikon piksel 7×7** untuk 13 status + Bertahan/Tangkis, di kartu party, daftar musuh, dan di atas kepala musuh. Angka sisa giliran muncul saat memilih target; kotak deskripsi tetap menyebut statusnya dengan kata |
| Angka damage cuma naik lalu hilang | Popup **lompat-jatuh** (<1 detik, tidak menahan giliran): **KRITIS!** emas + angka besar, **MELESET** abu-abu bergoyang, buff/debuff = ikon + nama status. Semua pakai outline gelap biar kebaca di hutan |
| Gema Takdir tanpa momen | **Cut-in ±0,85 detik**: pita diagonal ungu-emas, potret karakter, garis cahaya, nama jurus besar. Sebelum nama dikenal: tanpa label "Yaric" |
| Jurus baru saat slot penuh hanya bisa diurus di menu | Setelah MENANG muncul layar **JURUS BARU** (kartu jurus baru + pilih yang dilupakan / "Jangan pelajari" + konfirmasi; Esc tidak bisa melewati). Untuk Yaric didahului momen **"kok bisa?"**: badan bersinar, gelembung "?!", satu baris bingung (DRAFT_IMPL) |

### Belum dikerjakan (urutan berikutnya)
- **R2c:** latar battle per area (Kuil Jejak untuk Chronolith, Tepi Hutan, dst.), VFX diperlambat + hitstop, idle per kondisi.
- **R2d:** intro sinematik Veyrath + dialog Oathguard.
- **R3–R6:** dunia/peta/naga fast travel, narasi & label "???", art spesifik + Main Menu, polish Bab IV/Ending + QA menyeluruh.
- NPC Pengingat Jurus di dunia (fungsinya sudah ada).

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

## Phase R2b — UI Battle (Gate 1 Menunggu Persetujuan)

- **Gate 1 (Poin 1 + Poin 2 — `DONE — MENUNGGU APPROVAL GD`):**
  - Poin 1: UI battle 3 jendela berbingkai 9-slice (`battleFrame` di `ui/components/frame.ts`: gradasi ungu tua, bevel emas kusam, ornamen sudut jade selaras Title), kotak deskripsi satu baris di atas panel, jendela kiri (`Serang`, `Jurus`, `Gema Takdir` saat penuh, `Bertahan`, `Item`, `Kabur`, plus `Perlindungan` saat Meteor tergantung), jendela tengah (sub-daftar jurus/item, daftar target dengan nama musuh, atau daftar musuh aktif saat idle), jendela kanan (nama dengan helper `???`, HP/MP angka + bar sejajar, gauge Gema Takdir, slot status), kursor panah berkedip + baris terpilih menyala (`MenuList.ts` mode `'arrow'`).
  - Poin 2: Strip urutan giliran di atas layar (P7) via `turnQueuePreview()` di `combat/BattleEngine.ts` (menampilkan sisa ronde ini + pratinjau ronde berikutnya yang responsif terhadap `SPD↓` / `orderLocked`).
  - **File diubah/ditambah:** `web/src/game/config/palette.ts`, `web/src/game/combat/BattleEngine.ts`, `web/src/ui/components/frame.ts`, `web/src/ui/components/MenuList.ts`, `web/src/ui/components/BattlePanel.ts`, `web/src/game/scenes/BattleScene.ts`, `web/tests/unit/revision01-r2.test.ts`, `web/tests/e2e/r1-qa.mjs`, `web/tests/e2e/r2b-gate1-qa.mjs`.
  - **Verifikasi Gate 1:**
    - `npm --prefix web run verify`: exit 0 (`tsc --noEmit` 0 error, **68 file / 1593 unit test lulus**, `vite build` sukses, privacy audit PASS 340 file).
    - `node web/tests/e2e/r1-qa.mjs` (Edge headless): **8/8 PASS**, 0 error konsol/pageerror.
    - `node web/tests/e2e/r2b-gate1-qa.mjs` (Edge headless di `1920x1080` & `1366x768`): **13/13 PASS** (Chronolith + submenu Jurus, Veyrath, Battle Duo + mode target, Hollowling anonim `???`), 0 layoutIssues, 0 error konsol/pageerror.
  - **Screenshot Gate 1:** `.dev-cache/test-artifacts/r2b-gate1/` (`chronolith_main_{1920,1366}.png`, `chronolith_skill_{1920,1366}.png`, `veyrath_main_{1920,1366}.png`, `duo_main_{1920,1366}.png`, `duo_target_{1920,1366}.png`).
  - **Gate wajib:** Berhenti dan tunggu persetujuan Game Director sebelum lanjut ke Poin 3–6 (ikon status 7×7, popup beranimasi, layar Jurus Baru + mini cutscene "kok bisa?", cut-in Gema Takdir). Belum di-commit.
- **Sesi 5 (2 Des 2026, Claude Code) — Gate 1 dipoles ulang (`DONE — MENUNGGU APPROVAL GD`):**
  - Permintaan GD: latar battle harus terlihat "dipoles matang". Audit screenshot Gate 1 lama: latar hutan cuma 3 kotak warna rata + 6 pohon (langit pita hijau polos, tanah cokelat rata, pohon melayang di atas garis tanah).
  - **Dikerjakan:** modul baru `web/src/game/scenes/battleStage.ts` yang memoles **dua panggung yang sudah ada** (hutan & Benteng), bukan latar per area (tetap jatah R2c). Semua digambar prosedural di resolusi panggung dengan palet terbatas + dither Bayer + noise ber-seed (hasil identik tiap sesi), palet diambil dari peta `forest1`:
    - Hutan: langit/kanopi bergradasi ber-dither, kanopi gantung di tepi atas, 2 barisan siluet pohon jauh, lantai hutan bertekstur (lebih gelap di bawah kanopi) + lahan tanah tempat petarung berdiri (tepi tak beraturan, kerikil menggerombol, helai rumput), kabut cakrawala, 8 pohon tengah bervariasi + semak di pangkal (tidak ada lagi pohon melayang), detail lantai hanya di zona aman (tidak menempel di kepala aktor), berkas cahaya miring (ADD), kunang-kunang, vinyet.
    - Benteng (Bab IV): dinding bata bergradasi + list bawah, lantai ubin batu berperspektif, bayangan kontak dinding-lantai, cahaya hangat anglo (ADD, berdenyut), debu melayang, vinyet ungu. Props lama tetap.
    - `reduced_flashes` = aktif → berkas cahaya/kunang-kunang diam (tanpa tween).
    - `BattlePanel.build()`: alas gelap bergradasi di belakang 3 jendela supaya celah antarjendela & tepi bawah tidak memperlihatkan tanah polos.
  - **Bug lama R1 ditemukan & diperbaiki:** preset F9 `Bab IV · Boss Varlgrim (Battle)` membuat game nyangkut di `TransitionScene` (pageerror `Varlgrim requires the checkpoint and the confrontation`) karena preset tidak memasang `C4.confront`. `c4VarlgrimReady()` di `systems/DevMode.ts` kini memasang `C4.confront` + `FORT.bossIntroSeen`.
  - **File diubah sesi ini:** `web/src/game/scenes/battleStage.ts` (baru), `web/src/game/scenes/BattleScene.ts` (`drawForest` memanggil `paintForestStage`/`paintFortressStage`, tween panggung dimatikan sebelum relayout), `web/src/ui/components/BattlePanel.ts` (alas gelap panel), `web/src/game/systems/DevMode.ts` (preset Varlgrim), `web/tests/e2e/r2b-gate1-qa.mjs` (+ skenario Varlgrim/Benteng).
  - **Verifikasi:** `npm --prefix web run verify` exit 0 (tsc 0 error, **68 file / 1593 test**, build OK, privacy PASS 340 file). `node web/tests/e2e/r1-qa.mjs` 8/8 PASS. `node web/tests/e2e/r2b-gate1-qa.mjs` **17/17 PASS** (1920x1080 & 1366x768: Chronolith + submenu Jurus, Veyrath, Varlgrim, Duo + mode target, Hollowling anonim `???`), 0 layoutIssues, 0 error konsol/pageerror.
  - **Screenshot:** `.dev-cache/test-artifacts/r2b-gate1/` (12 PNG) + lembar gabungan `_REVIEW_SHEET_gate1.png`.
  - **Catatan:** Chronolith masih bertarung di panggung hutan (latar Kuil Jejak = R2c, sesuai §8.3). Status: BERHENTI, menunggu approval GD sebelum Poin 3–6. **Di-commit & push atas instruksi GD: `edf7957` (origin/main).**
- **Sesi 6 (2 Des 2026, Antigravity) — R2b Poin 3–6 (`IN_PROGRESS`):**
  - Rencana bertahap: Poin 3 (`statusIcons.ts` 7×7 untuk 13 status + defending/counter di kartu party, atas kepala musuh, daftar musuh, & mode target) → Poin 4 (popup lompat-jatuh KRITIS!/MELESET/status) → Poin 6 (cut-in Gema ±0.8s) → Poin 5 (layar Jurus Baru + momen "kok bisa?" C01 `DRAFT_IMPL` di `r2bLines.ts`) → unit test + `r2b-gate2-qa.mjs` + `_REVIEW_SHEET_gate2.png`.
  - Poin 3 (`statusIcons.ts`), Poin 4 (popup lompat-jatuh `KRITIS!`/`MELESET`/status), & Poin 6 (`GemaCutIn.ts` pita diagonal + potret ter-clip + garis cahaya ±0.8s, bebas bocor `Yaric` sebelum `name_known`) sudah terpasang & lulus QA visual (`19/19 PASS` di `1920x1080` & `1366x768`).
  - Langkah aktif sekarang: **Poin 5 — Layar "Jurus Baru" pasca-battle & momen "kok bisa?" C01 (`DRAFT_IMPL`)**.
- **Sesi 7 (2 Des 2026, Claude Code) — melanjutkan & merapikan R2b Poin 3–6 dari Antigravity (`DONE — MENUNGGU APPROVAL GD`):**
  - Titik awal: Antigravity berhenti di Poin 5 sebelum typecheck. `NewMoveModal.ts` belum terkompilasi (9 error TS: `battleFrame` dipakai sebagai array, `MenuList.handle` tidak ada). Hook `qa.newMoveBattle` memakai encounter `c3_chronolith` yang tidak ada dan `baseStats` yang tidak sesuai kurva, sehingga ditolak validator. Di screenshot pertama, layar Jurus Baru rusak: judul raksasa terpotong jadi "??? MEMPELAJA…" dan tumpang tindih, MP tampil dobel. Kotak dialog "kok bisa?" menutupi badan Yaric, jadi sinarnya tak terlihat.
  - **Poin 3 ikon status (Antigravity, dirapikan) · DONE:** jangkar kepala kini diukur dari piksel nyata frame yang sedang tampil (`headWorld`, di-cache per frame), dipakai untuk ikon kepala, gelembung "?!", dan popup. Offset ikon kepala dirapatkan −28 → −24. Data murni dipisah ke `statusIconData.ts` agar bisa dites.
  - **Poin 4 popup (Antigravity) · DONE:** dicek visual (KRITIS!/MELESET/status + ikon); tidak diubah selain jangkar kepala.
  - **Poin 5 Jurus Baru + "kok bisa?" · DONE (ditulis ulang):** `NewMoveModal.ts` didesain ulang senada struk MENANG: judul JURUS BARU + motif, kartu jurus baru (potret, "<Nama> mempelajari", nama, MP, jenis·target, deskripsi tanpa awalan "N MP."), daftar "Jurus aktif sudah 3. Lupakan satu?" dengan pemisah sebelum "Jangan pelajari", deskripsi jurus yang disorot, dan petunjuk tombol di dalam bingkai. Konfirmasi Ya/Tidak; pesan hasil ±1,1 detik; Esc hanya memberi peringatan di daftar dan kembali dari konfirmasi. "Kok bisa?": halo hangat gradasi radial + salinan sprite ADD (dua denyut lalu aura samar) + partikel piksel naik, gelembung "?!" berekor dengan pop, kotak dialog di bawah panggung (panel battle diredupkan), auto ±1,8 detik atau Enter, sekali per kemenangan. Hormat `reduced_flashes` (aura statis, partikel lebih jarang). Baris DRAFT_IMPL di `dialogue/r2bLines.ts`. Logika murni di `rpg/newMoveQueue.ts`. Target jurus `'yaric'` tampil `Kau` sebelum nama dikenal.
  - **Poin 6 cut-in Gema (Antigravity, dirapikan) · DONE:** durasi kini dijaga jam nyata (`performance.now()`) karena jam scene memakai delta yang dihaluskan dan pernah selesai di 666 ms. Terukur 837–880 ms (spes 700–900). SFX Torvan diganti `SFX_MAGIC_TORVAN` (sebelumnya memakai SFX Velthia). `GEMA_UI` dipindah ke `game/combat/gemaInfo.ts` sebagai satu sumber; BattlePanel me-re-export.
  - **Perubahan di luar cakupan:** tidak ada. Mesin battle, balance, dan linimasa tidak disentuh; `r2-balance.test.ts` hijau.
  - **File diubah/ditambah:** `web/src/ui/components/{NewMoveModal,GemaCutIn,statusIcons,statusIconData,BattlePanel}.ts`, `web/src/game/scenes/BattleScene.ts`, `web/src/game/combat/gemaInfo.ts`, `web/src/game/rpg/newMoveQueue.ts`, `web/src/game/dialogue/r2bLines.ts`, `web/src/game/config/palette.ts` (+`poison`), `web/src/main.ts` (hook QA `battleGema/battleStatus/battlePopup/battleWin/newMoveBattle('yaric_anon'|'duo'|'torvan')`), `web/tests/unit/revision01-r2b.test.ts` (11 tes), `web/tests/e2e/r2b-gate2-qa.mjs` (+ bagian Poin 5, filter `GATE2_ONLY`), `web/tests/e2e/make-review-sheet.py`.
  - **Verifikasi:** `npm --prefix web run verify` exit 0 (tsc 0 error, **69 file / 1604 test**, build OK, privacy PASS 340 file). `r1-qa` 8/8, `r2b-gate1-qa` 17/17, `r2b-gate2-qa` **49/49** (1920×1080 & 1366×768), 0 layoutIssues, 0 error konsol/pageerror.
  - **Screenshot:** `.dev-cache/test-artifacts/r2b-gate2/` (24 PNG + crop zoom di `zoom/`) + `_REVIEW_SHEET_gate2.png` (dibuat ulang dengan `python web/tests/e2e/make-review-sheet.py …`). Semua sudah dilihat sendiri.
  - **Catatan/sisa:** (1) QA Gate 2 sempat 2× timeout di run pertama tepat setelah build (cold start); 4 run berikutnya lolos. Pantau jika berulang. (2) Ikon status di 1366×768 kecil (blok piksel 2 px) tapi tajam. (3) Potret cut-in/Jurus Baru diskalakan halus (potret lukis, bukan pixel art). (4) Baris "kok bisa?" masih DRAFT_IMPL, naskah final di R4.
  - **Disetujui GD dan di-commit & push atas instruksi GD (3 Des 2026).**
