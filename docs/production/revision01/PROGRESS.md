# Log Progres Revisi 01 — The Fate Beyond Time

> **Catatan untuk Game Director & AI Sesi Berikutnya:**
> File ini adalah sumber kebenaran status revisi (6 Phase: R1–R6). Setiap AI yang mengeksekusi pekerjaan **wajib** memperbarui file ini sebelum/sesudah eksekusi dan memberi tahu user apa yang sedang dikerjakan.

**Terakhir diperbarui:** 4 Desember 2026  
**Phase aktif:** `R6 DONE (4 Des 2026) — di-commit & push atas instruksi GD; Revisi 01 R1–R6 selesai`  
**Status keseluruhan:** `R1: DONE` · `R2: DONE` · `R3: DONE` · `R4: DONE` · `R5: DONE (naga + Liora R5d disetujui GD 4 Des)` · `R6: DONE (di-push)`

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
| **R4** | Narasi & dialog (`G1–G5, G7, G8, K12, K13, D6 lore`) — draft dokumen dulu sebelum masuk kode | `DONE (53a974d)` | `R4_NASKAH_DRAFT.md` |
| **R5** | Art spesifik (`B2, B4, B5, B7`), redesign Main Menu `B9/K10`, frame lari, palette Derria `H2`, kroco baru + elit `K5=C` | `PENDING` | K1 = opsi (a): tidak ada redraw cast penuh |
| **R6** | Polish Bab IV & Ending (`K3`), simulasi difficulty, playthrough QA bebas bug | `DONE` | Menunggu review GD; lihat bagian R6 |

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

## Phase R2c–R2d + NPC Pengingat Jurus (Sesi 8, 3 Des 2026, Claude Code) — `DONE (MENUNGGU REVIEW GD)`

Instruksi GD: "lanjutin R2c sampai R2d sampai NPC Pengingat Jurus di dunia, sampai R3". Ditafsirkan: selesaikan semua sisa R2, lalu berhenti sebelum R3 (R3 butuh dokumen desain sendiri). Gate screenshot per latar (§11) tetap dibuat sebagai lembar review, tapi pekerjaan tidak berhenti menunggu karena GD meminta lanjut terus.

Rencana urut:
1. **R2c-1 Latar per area (§8.3):** `stageForEncounter()` murni + 6 panggung: Hutan Awal (Hollowling), Tepi Hutan (Mournfang), Hutan Lama (duo/patroli/Veyrath), Kuil Jejak (Oathguard/campuran/Chronolith), Benteng Penjaga (Bab IV), Puncak Benteng (Varlgrim).
2. **R2c-2 VFX diperlambat & sinkron (§8.4):** tempo VFX per efek (±1.7×), dampak sihir proyektil menunggu proyektil tiba.
3. **R2c-3 Hitstop nyata:** layar membeku 60–90 ms (kritis 120 ms), kilat putih singkat saat kritis, afterimage saat Yaric menerjang.
4. **R2c-4 Idle per kondisi:** HP <30% (napas lambat, terhuyung, kedip merah), Racun (tint hijau + gelembung), Stun (bintang + miring), SPD↓ (merunduk + tint biru), KO (pose jatuh).
5. **R2d:** intro sinematik Veyrath (§10.1) + dialog Oathguard (§10.2), baris DRAFT_IMPL.
6. **NPC Pengingat Jurus** di dunia (memakai `relearnMove`).
7. Test unit + QA browser + lembar screenshot, update dokumen ini.

### Hasil Sesi 8 — R2c, R2d, NPC Pengingat Jurus (`DONE`, belum di-commit)

| Item | Hasil | File utama |
|---|---|---|
| R2c-1 Latar per area | 6 panggung prosedural: Hutan Awal (= R2b, tidak berubah), Tepi Hutan (langit senja, bukit, pohon di tepi), Hutan Lama (pohon tua forest2, nisan, kabut kaki), Kuil Jejak (dinding batu, ceruk berlengkung, pita glif, lingkar waktu di lantai, cahaya ungu), Benteng (= R2b), Puncak Benteng (atap runtuh → langit malam, lambang Heart + menara Heart). Prop yang menempel di kepala petarung digeser | `combat/stageMap.ts` (baru), `scenes/battleStage.ts` |
| R2c-2 VFX | Tempo VFX per efek: sabetan ×1.35, proyektil ×1.5, dampak ×1.8, meteor/Perlindungan terkunci ×1. Dampak sihir proyektil (Ranting Nakal, Getah Lengket, Denyut Telapak) kini menunggu proyektil tiba | `vfx/Vfx.ts` (tempo, setPaused, travelArrivalMs), `combat/presentation.ts` (vfxTempo) |
| R2c-3 Hitstop | Panggung benar-benar membeku (jam scene, tween, VFX) 60–90 ms, kritis 120 ms; kilat putih 45 ms saat kritis (hormati Reduced Flashes); afterimage saat Yaric menerjang; Tebas Kembar/Pecah Zirah/Gema Yaric/Tarikan Bayang/Hantam Sumpah kini menerjang; terjangan kroco menuju target berbobot yang benar | `scenes/BattleScene.ts`, `combat/presentation.ts` (hitstopFor) |
| R2c-4 Idle kondisi | HP<30% kedip merah + terhuyung + napas lambat; Racun tint hijau + gelembung; Stun bintang berputar + miring; SPD↓ merunduk + tint biru; KO pose `defeated` + redup | `combat/conditionIdle.ts` (baru), `scenes/BattleScene.ts` |
| R2d Veyrath | Zirah redup "tertancap" sebelum intro → kabut lembut + ambience berhenti → kamera pelan ke zirah → derit + getar → bangkit → plakat "VEYRATH · Penjaga yang Tak Pulang" → dialog §10.1 → kamera kembali → battle. Sesudah kalah: satu baris, tanpa sinematik ulang (flag `c2.veyrath_intro_seen`) | `dialogue/r2dLines.ts` (baru), `story/Chapter2Story.ts`, `world/Chapter2View.ts`, `scenes/WorldScene.ts`, `scenes/HudScene.ts` (showNameplate) |
| R2d Oathguard | Dialog §10.2 menggantikan toast "Sosok berzirah…" | `story/c3/temple.ts` |
| Preset F9 baru | `c2_veyrath_intro` (Bab II · Sebelum Veyrath), `c3_oathguard` (Kuil · Sebelum Oathguard); sakelar "Tanpa Encounter Acak" | `systems/DevMode.ts`, `scenes/DevMenuScene.ts` |
| NPC Pengingat Jurus | Orang tua berkerudung bertongkat (varian warga `sage`), gratis. Alur: anggota → jurus terlupa → (slot penuh) pilih yang dilupakan / Batal. Ditempatkan di alun-alun Aveloria (Bab I–II) **dan** perkemahan kurir Benteng (Bab IV, karena lupa-jurus Yaric/Velthia baru terjadi di sana). Nama Yaric tetap "???" sebelum dikenal | `scenes/MoveReminderScene.ts`, `rpg/moveReminder.ts`, `story/moveReminderStory.ts`, `dialogue/moveReminderLines.ts` (baru) |

**QA Sesi 8 (R2):** `npm --prefix web run verify` exit 0 — tsc 0 error, **71 file / 1625 test**, build OK, privacy PASS 340 file. Browser: `r1-qa` PASS (skrip kini memilih preset per id), `r2b-gate1-qa` PASS, `r2b-gate2-qa` PASS, `r2c-qa` **45/45**, `r2d-qa` **8/8**, `r2-reminder-qa` **23/23**, 0 error konsol. Screenshot: `.dev-cache/test-artifacts/{r2c,r2d,r2-reminder}/`.
**Catatan:** disk D: sempat penuh (0 byte) di tengah sesi karena unduhan di luar proyek; tidak ada file proyek yang rusak (diverifikasi tsc + test). Semua baris baru DRAFT_IMPL; art latar DRAFT/NEEDS_REVIEW.

## Phase R3 — Dunia, Peta & Naga (Sesi 8 lanjutan, 3 Des 2026) — `IN_PROGRESS`

GD: "lanjut sampai R3 selesai". Desain kerja + keputusan default: `R3_WORLD_DESIGN.md` (R3a–R3e).

### R3a Sistem inti — `DONE`
| Item | Hasil | File |
|---|---|---|
| B6 follower | Modul jejak langkah (`FollowTrail`): follower berbelok di tikungan yang sama, tidak meluncur. Follower generik di Hutan Awal, Tepi Hutan, Aveloria (Bab I–II), Liora, **Kuil Jejak (Velthia dulu tidak tampil)**, Jalan Barat. Torvan (Hutan Lama) dan Velthia (Benteng) dipindah ke jejak langkah; Velthia berjalan kembali dari pengunci, tidak muncul tiba-tiba | `world/followTrail.ts`, `world/PartyFollowers.ts`, `world/Chapter2View.ts`, `world/FortressView.ts` |
| A2 lari (kode) | Akselerasi ke kecepatan lari ±150 ms; lepas tombol tetap berhenti seketika. Frame lari baru = R5 | `world/movement.ts` |
| F4/F6 encounter | Zona rumput tinggi (rumpun piksel bergoyang, tepi organik); ambang 14–26 langkah; tabel berbobot M01–M03; gerbang cerita (Hutan Awal sesudah Hollowling + lorong, Hutan Lama sesudah tutorial duo, Jalan Barat Bab I–II); tidak ada di kota/kuil/benteng. Hadiah kecil berulang (tanpa flag ledger), Kabur 75% menyimpan HP, kembali ke tempat yang sama, panggung sesuai area | `world/wildEncounters.ts`, `world/tallGrass.ts`, `combat/BattleSession.ts`, `rpg/progression.ts` (`repeatable`) |
| F11 istirahat | Layar meredup → panel HP/MP naik bertahap ±1,2 s → chime → terang. Dipakai rest Bab I, Bab II, lentera Benteng. Frame duduk = R5 | `scenes/WorldScene.ts` (animatedRest), `scenes/HudScene.ts` (showRestMeter) |
| F12 Mournfang | Lapangan kosong → gempa + debu → "Eh… gempa? …Tanahnya kenapa?" (DRAFT_IMPL) → retakan → naik dari tanah (crop bertahap) → mendarat + bayangan → idle bernapas | `scenes/WorldScene.ts`, `dialogue/r3Lines.ts` |

QA R3a: unit `revision01-r3a.test.ts` 10/10; browser `r3-qa.mjs` 11/11 (follower, encounter, istirahat, Mournfang), 0 error konsol.

### R3b Graf dunia + Jalan Barat — `DONE`
| Item | Hasil | File |
|---|---|---|
| F3 Jalan Barat | Peta baru 60×30 tile (area `west_road`) antara Aveloria (timur) dan Liora (barat): jalan tanah berkelok, 4 zona rumput tinggi, cabang selatan buntu + peti (2 Potion, sekali), cabang utara ke **Tebing Angin** (dataran batu untuk naga R3e), papan arah. Tanah dilukis prosedural (grid 4 px + interpolasi, ±0,3 s sekali per sesi), hutan batas 5+3 baris kanopi | `world/westRoad.ts`, `story/westRoadStory.ts` |
| F2 dua arah | Pindah area dengan **berjalan melewati tepi peta** (tanpa tombol "Ke X"): Aveloria (ujung jalan selatan) ⇄ Jalan Barat ⇄ Liora (jalan selatan desa); Liora (utara) → Hutan Lama; Hutan Lama (tepi barat) → Liora. Papan lama tetap bisa dipakai | `world/aveloria.ts`, `world/chapter2Maps.ts`, `story/Chapter2Story.ts` |
| F10 laporan | Teleport "Kembali melapor" dihapus; pemain berjalan pulang Hutan Lama → Liora → Jalan Barat → Aveloria. Objektif diperbarui | `story/Chapter2Story.ts`, `world/Chapter2View.ts` |
| Bug ditemukan & diperbaiki | Pemicu yang memindahkan area dijalankan di tengah `update()`, lalu baris `setPosition` di frame yang sama menimpa area baru dengan peta lama → loop restart tanpa akhir. `update()` kini berhenti begitu scene mulai pergi | `scenes/WorldScene.ts` |
| Save | Area `west_road` aditif (schema tetap 2), sah hanya Bab II sesudah surat pengantar Velthia | `data/ids.ts`, `systems/GameState.ts` |
| Preset F9 | `c2_west_road` | `systems/DevMode.ts` |

**Ditunda (dicatat jujur):** backtrack Bab I (Aveloria → Tepi Hutan → Hutan Awal) belum dibuat — transisi Bab I lewat layar pergantian bab dan geografi kanonnya terkunci; nilainya kecil karena tidak ada aktivitas di sana sesudah Bab I.
QA R3b: unit `revision01-r3b.test.ts` 6/6; browser `r3-qa.mjs` 16/16 (termasuk jalan kaki Aveloria → Jalan Barat → Liora → Jalan Barat → Aveloria), 0 error konsol.

### R3e Naga Sayap Senja + Terbang — `DONE`
| Item | Hasil | File |
|---|---|---|
| Event naga (K11) | Tebing Angin (ujung utara Jalan Barat): angin + bayangan melintas → naga muda mendarat dengan pecahan retakan waktu tertancap di sayap → pecahan dicabut (kilat ungu, hormati Reduced Flashes) → jinak, dinamai **Sayap Senja**. Jalur *berkenalan* (K11 mengizinkan "berkenalan/melawan"), tanpa tipe monster battle baru. Bisa sejak kunjungan pertama ke Jalan Barat (Bab II) agar Terbang berguna untuk perjalanan pulang. Narasi memakai "kau" karena nama Yaric belum terungkap saat itu. Sesudahnya naga tidur di tebing | `story/westRoadStory.ts`, `dialogue/r3Lines.ts`, `scenes/WorldScene.ts` (dragonEvent) |
| Terbang | Menu Jeda → **Terbang (Sayap Senja)** → Aveloria (gerbang selatan) / Tebing Angin / Liora / Hutan Lama (sesuai progres). Naga menukik menjemput party → pindah area → naga melintas pergi saat tiba. Nonaktif di Bab III–IV, di dalam rumah, dan saat battle (petunjuk alasan tampil) | `world/flight.ts`, `scenes/PauseScene.ts`, `scenes/WorldScene.ts` |
| Art | Naga duduk 96×80 & terbang 128×72 dirasterisasi prosedural (outline 1 px, sorot/bayangan tepi) — **DRAFT, diganti art tangan di R5** | `world/dragonArt.ts` |

### R3c Interior — `DONE`
| Item | Hasil | File |
|---|---|---|
| F8/K9 | Overlay interior (dunia di-pause; keluar lewat keset → kembali di depan pintu; save tidak berubah). **Liora: 4 rumah (semua rumah yang ada)**, termasuk Rumah Zira (teko hangat & dua cangkir — benih adegan teh G3 di R4). **Aveloria: Rumah Pembuat Roti, Rumah Penenun, Penginapan Lentera, Arsip Kerajaan** + istana (ruang audiensi yang sudah ada). Dua pintu Aveloria menghadap utara karena sisi selatannya tembok kota. Lantai/dinding prosedural per gaya (kayu/plester/batu), jendela + berkas cahaya, perabot atlas kota + kasur/tungku/permadani buatan kode, warga dengan 2 baris bergilir + benda yang bisa diperiksa (DRAFT_IMPL). Pintu nonaktif di Aveloria krisis (Bab III) | `world/interiors.ts`, `scenes/InteriorScene.ts`, `world/aveloria.ts`, `world/chapter2Maps.ts` |
| Bug ditemukan & diperbaiki | Kotak dialog & prompt E tertutup ruangan (urutan render) → HUD dibawa ke atas saat interior dibuka | `scenes/InteriorScene.ts` |

### R3d NPC hidup — `DONE (dasar)`
| Item | Hasil | File |
|---|---|---|
| F7 | Rutinitas warga generik: jalan bolak-balik di rute pendek dengan langkah naik-turun, jeda di tiap titik, berhenti bila pemain dekat (tidak mendorong), diam saat adegan & malam lonceng; collision dan kotak bicara ikut bergerak. Aveloria: pengangkut peti, penyapu (menyapu saat jeda), penjaga berpatroli. Liora: penjaga desa berpatroli | `world/residentRoutine.ts`, `world/AveloriaView.ts`, `world/Chapter2View.ts` |

**Ditunda ke R5 (dicatat jujur):**
- **F9 perluasan Liora (±60×45, ladang, sungai, 6–8 rumah):** tanah Liora adalah PNG hasil generator `gen-town-art.mjs`; perluasan butuh menulis ulang generator + tata letak, lebih tepat dikerjakan bersama art pass warga/Liora (B4) di R5. Saat ini semua rumah Liora yang ada (4) bisa dimasuki.
- **Frame duduk istirahat & frame lari asli** (F11/A2 art), **animasi jalan warga** (warga masih grafik kode statis yang digeser) — art R5.
- **Backtrack Bab I** (Aveloria → Tepi Hutan → Hutan Awal) — lihat catatan R3b.
- **Event bandit (F6)** — butuh entitas baru (K5), R5.

**Catatan regresi:** suite e2e lama per-phase (phase4–phase10) mengunci perilaku yang sengaja diubah R3 (mis. Mournfang sudah berdiri di peta, papan "Ke Liora" langsung ke Liora, teleport laporan Bab II). Suite revisi (`r1`, `r2b-gate1/2`, `r2c`, `r2d`, `r2-reminder`, `r3`) adalah acuan aktif; re-baseline suite lama dijadwalkan di R6.

### Sisa kecil R3 (ditemukan saat membaca ulang analisis sebelum commit) — dikerjakan di Sesi 9, lihat bagian berikut (F9 dev mode di build publik tetap terbuka → R6)
- A2: partikel debu saat lari.
- F3: pos istirahat di Jalan Barat.
- F4: item penolak encounter (`warding_item`) dan simulasi kurva EXP dengan encounter liar.
- F7: variasi aktivitas warga (nyangkul, menimba, ngobrol berpasangan, anak berlarian) — baru jalan/berpatroli/menyapu.
- Gate R3 "playthrough Bab I–III tanpa teleport": belum ada playthrough utuh dari awal sampai akhir; QA baru per fitur.
- Regresi browser Bab IV & Ending sesudah R2/R3 belum dijalankan (unit test lulus).
- Mode Developer (F9) masih aktif di build publik.


## R3 sisa (Sesi 9, 3 Des 2026, Claude Code) — `DONE` (di-commit & push atas instruksi GD 3 Des, review visual GD masih terbuka)

Instruksi GD: kerjakan sisa R3 (A2 debu lari, F3 pos istirahat, F4 `warding_item` + simulasi EXP, F7 variasi warga, D6 prop foreshadowing Veyrath), lalu playthrough Bab I–III otomatis dan regresi Bab IV/Ending. F9 & art baru tetap R5. Tidak commit/push.

### Kode (langkah 1–5) — `DONE`, `verify` hijau (akhir sesi: 77 file / 1672 tes, build OK, privacy PASS)
| Item | Hasil | File |
|---|---|---|
| A2 debu lari | Kepulan 2–3 blok piksel tiap ±18 px saat lari, warna menurut permukaan (tanah/rumput/batu), maks 36 partikel hidup. Pemain, follower generik, Torvan (Hutan Lama), Velthia (Benteng). Snap/teleport tidak memancarkan | `world/runDust.ts` (baru), `scenes/WorldScene.ts`, `world/{PartyFollowers,Chapter2View,FortressView}.ts` |
| F3 pos istirahat | Pelataran tanah di utara jalan Jalan Barat (600,446), di luar zona rumput: api unggun berkedip + bara (grafik kode), bangku kayu tumbang & tunggul (atlas hutan), alas tidur (atlas Hutan Lama). **Beristirahat** = istirahat beranimasi yang sudah ada (bisa diulang, semua anggota). **Bungkusan pengelana** = 1 Dupa Penolak sekali (flag `r3.west_rest_pack`) | `world/westRoad.ts`, `world/westRestArt.ts` (baru), `story/westRoadStory.ts`, `rpg/party.ts` (`restOnWestRoad`) |
| F4 `warding_item` | **Dupa Penolak** (DRAF: 120 langkah, beli 15/jual 7). Dipakai dari Tas untuk seluruh party; menahan encounter liar, tidak memengaruhi battle cerita. Sisa langkah berkurang hanya saat berjalan di zona rumput yang aktif, toast saat habis. Disimpan opsional `world.wardSteps` (1..999, schema tetap 2; save lama sah). Dijual Derria (stok awal 3; save lama dengan stok tersimpan ikut mendapat 3 sekali) + 1 di pos istirahat | `rpg/warding.ts` (baru), `rpg/{definitions,inventory,actions,derrria}.ts`, `systems/GameState.ts`, `scenes/RpgMenuScene.ts`, `scenes/WorldScene.ts` |
| F4 simulasi EXP | Lihat tabel di bawah. Hasil: tanpa pembatas, jalur realistis membawa party ke ±L6 di akhir Bab II dan L9 sebelum Varlgrim. **Plafon EXP liar per tahap** (EXP liar tidak pernah mendorong melewati plafon; hadiah naskah tetap boleh): Bab I 48, Bab II sebelum Veyrath 93, sesudah Veyrath 234 | `world/wildEncounters.ts` (`WILD_EXP_CEILING`, `wildReward(id, {exp,flags,chapter})`), `combat/BattleSession.ts` |
| F7 aktivitas warga | Aveloria (5): tukang kebun nyangkul di petak istana, penimba di sumur plaza, dua warga ngobrol berpasangan (gelembung "…" bergiliran), anak berlari. Liora (6): pekerja ladang nyangkul, penimba sumur, pasangan ngobrol, dua anak berkejaran. Pose grafik kode baru di `residentArt.ts` (cangkul naik/turun/istirahat, tarik tali/ember, gestur, anak skala 0,72). Diam saat adegan/malam lonceng/pemain mendekat. Bisa diajak bicara (DRAFT_IMPL). Disembunyikan & nonaktif di Aveloria krisis (Bab III) dan Bab IV | `world/residentActivities.ts`, `world/ActivityResident.ts` (baru), `world/{residentArt,AveloriaView,Chapter2View,aveloria,chapter2Maps,aveloriaC4,AveloriaC4View}.ts`, `story/{AveloriaStory,Chapter2Story}.ts` |
| D6 foreshadowing Veyrath | Hutan Lama, sebelum boss: **makam penjaga** di tikungan Torvan (penanda patah diperkecil + pedang berkarat + bunga liar), **catatan sumpah #1** di jalur penebang, **#2** di jalur jaga lama (sebelum pemicu Veyrath, dengan goresan penebang "Jangan dekati zirah di ujung jalan"). Bila Torvan sudah bergabung, makam memicu legenda "penjaga yang nggak pernah pulang" (benih baris Torvan di intro Veyrath). Teks DRAFT_IMPL, tidak menyinggung Varlgrim | `world/chapter2Maps.ts` (`OATH_PROPS`), `data/maps/forest2.map.mjs` (solid), `world/Chapter2View.ts`, `dialogue/r3Lines.ts`, `story/Chapter2Story.ts` |

**Simulasi EXP (level Yaric; `tests/unit/revision01-r3-sisa.test.ts`)**

| Skenario | pra-Mournfang | pra-Veyrath | akhir Bab II (EXP) | pra-Chronolith | akhir Bab III | pra-Varlgrim | pasca |
|---|---|---|---|---|---|---|---|
| Tanpa encounter liar (jalur wajib) | 2 | 3 | 4 (183) | 4 | 6 | 7 | 9 |
| Realistis (±13 liar Bab I–II + semua opsional, benteng minimum) | 2 | 3 | 4 (234) | 5 | 7 | 8 | 9 |
| Grinding 20× tiap segmen + semua opsional + benteng penuh | 2 | 3 | 4 (234) | 5 | 7 | 9 | 10 |

Simulasi battle (harness R2, 200 seed): Veyrath dengan plafon (139 EXP, L3) percobaan pertama 87% = sama dengan jalur lama; **sebelum plafon diturunkan**, Veyrath L4 = 95,5% (di atas target R2 75–90%), karena itu plafon pra-Veyrath 93. Chronolith dengan plafon (284 EXP, L5) 98,5% = sama dengan jalur lama semua-opsional (251 EXP, L5). **Catatan untuk R6:** Chronolith pada L5 sudah ±98% percobaan pertama sejak Phase 8 (bukan akibat encounter liar). Pra-Varlgrim L9 hanya pada grinding + benteng penuh; PROGRESSION_LEVEL10 mencatat Varlgrim diverifikasi di L9. Laporan: `.dev-cache/r2-balance-overlevel.json`.

**Penyesuaian tes (bukan perubahan perilaku):** `tests/unit/helpers/fakeScene.ts` ditambah `setScale/clear/fillTriangle/fillRoundedRect` (mock scene untuk view krisis/Bab IV yang kini membuat warga beraktivitas); solid makam/catatan dimasukkan ke salinan geometri `forest2.map.mjs` (dikunci `forestart.test.ts`). Tes baru: `revision01-r3-sisa.test.ts` (18), kasus "kelewat level" di `r2-balance.test.ts` (2).

### Perbaikan dari playthrough & review screenshot (Sesi 9)
| Temuan | Jenis | Perbaikan |
|---|---|---|
| Handoff Bab III → IV melempar `GameState: data tidak valid` bila pemain pernah melawan **patroli opsional Hutan Lama** (atau `duo_tutorial`): `world.lastChapter2EncounterSec` terbawa ke Bab IV, padahal validasi save hanya mengizinkannya di Bab II–III → game macet di layar akhir Bab III | **Bug sungguhan** (sejak Phase 8, bukan akibat R3) | `rpg/party.ts` `enterChapter4` membuang penanda itu; tes regresi di `revision01-r3-sisa.test.ts` |
| Pemicu `forest2_west_exit` (pulang Hutan Lama → Liora) hanya 10 px; kaki baru bisa berdiri di x≥104 → zona sentuh 2 px | Bug rawan (pemain yang menahan ← tetap lolos, tapi sangat sempit) | Lebar 10 → 20 px (`world/chapter2Maps.ts`); titik muncul x=152 tetap di luar pemicu |
| Ujung bangku kayu menutupi api unggun di pos istirahat | Visual | Kayu digeser 46 px ke kiri (`world/westRoad.ts`) |

### QA (langkah 6–7) — `DONE`
**Playthrough otomatis Bab I–III** (`tests/e2e/r3-playthrough-qa.mjs`, port 4211; autopilot BFS di grid pijakan + panah/Shift, battle diselesaikan hook `battleWin`, **tanpa preset dan tanpa teleport QA**). Laporan: `.dev-cache/test-artifacts/r3-playthrough/report.json`, screenshot per tonggak di folder yang sama.
- Hasil run akhir sebelum perbaikan handoff: **53/53 langkah cerita lolos** dari layar judul sampai `chapter.3_complete` (±9 menit waktu nyata). Dua FAIL meta: "softlock" di layar akhir Bab III dan pageerror `data tidak valid` → keduanya bug handoff di atas (sudah diperbaiki). **Playthrough ulang sesudah perbaikan (build akhir): 55/55 PASS** — 53/53 langkah, 0 softlock, 0 error konsol, handoff Bab IV berjalan (±8,7 menit).
- **Softlock:** tidak ada selain bug handoff di atas. Semua perpindahan area dilakukan dengan berjalan (Aveloria → Jalan Barat → Liora → Hutan Lama → kembali → Aveloria → Kuil).
- **Teleport (lompatan posisi >80 px tanpa ganti area):** 3 kandidat, semuanya wajar: `city_bells` (pergantian Bab I → II, pemain dipindah ke arsip), `cliff_enter` (cutscene penjinakan naga menggeser pemain ±89 px), satu `walk` di Aveloria 83 px (pintu interior/kamera); run akhir: satu `walk` 51 px di Hutan Bab I tepat setelah pemicu jalur semak (`story.c1_loop`) — kemungkinan jeda sampling autopilot saat pemicu, perlu dilihat sekilas saat review GD. Tidak ada teleport laporan Bab II.
- **Rate encounter liar:** 1–2 encounter di rumput hutan Bab I (±24–26 langkah rumput per encounter = wajar). **Nol encounter di Jalan Barat dan Hutan Lama** karena autopilot (seperti pemain yang terburu-buru) berjalan di jalan tanah, sedangkan rumput tinggi ada di luar jalan. Ini sesuai desain R3a (rumput = opsional), tetapi berarti pemain yang tidak menjelajah tidak bertemu monster liar sama sekali di Bab II → **untuk keputusan GD/R6:** tambah petak rumput yang memotong jalan atau biarkan opsional. Simulasi EXP sudah menghitung kedua kasus.
- Autopilot: kegagalan awal semuanya masalah skrip, bukan game (grid di-cache sebelum gerbang terbuka; salinan peti di balik titik wrap lorong berulang; pemicu tepi 2 px; pemicu yang sudah diinjak saat dunia sibuk) — sudah ditangani di skrip.

**QA fitur R3 sisa** (`tests/e2e/r3-sisa-qa.mjs`, port 4212, 1920×1080): **22/22 PASS** (debu jalan vs lari, debu memudar, debu Jalan Barat; pos istirahat & bungkusan sekali; istirahat beranimasi; Dupa Penolak 120 langkah, tanpa encounter, berkurang hanya di rumput; 5 warga Aveloria & 6 Liora beraktivitas, pose berganti, anak berlari, bisa diajak bicara; makam + legenda Torvan, catatan #1/#2; tanpa error konsol). Screenshot diperiksa manual: `.dev-cache/test-artifacts/r3-sisa/`.

**Suite browser aktif** (dari root, sesudah build): r1-qa 8/8, r2b-gate1-qa 17/17, r2b-gate2-qa 49/49, r2c-qa 45/45, r2d-qa 8/8, r2-reminder-qa 23/23, r3-qa 22/22 → **172/172 PASS**, tanpa error konsol. Log: `.dev-cache/test-artifacts/suites/`.

**Regresi Bab IV & Ending** (suite lama; dijalankan dari `web/` dengan `E2E_URL` ke `vite preview` port 5173):
| Suite | Hasil | Klasifikasi |
|---|---|---|
| phase9 (Modern Interlude, Epilog, kredit) | 90/90 PASS | — |
| phase10 (revisi cast, ending pacing) | 52/52 PASS | — |
| ending-preview | 9/9 PASS (harus memakai **dev server**: `?preview=ending` sengaja hanya aktif di dev; di build produksi tes timeout) | Catatan cara jalan, bukan bug |
| phase8 (Bab IV) | 101 PASS / 10 FAIL apa adanya | **Tes usang:** (1) `finishBattle` hanya menekan Enter sekali, padahal layar hasil R2b punya beberapa langkah (EXP/naik level/jurus baru) → 9 skenario berikutnya ikut gagal berantai; (2) cek `skills.length`/"membelanjakan poin jurus" — sistem poin jurus dihapus (K8); (3) cek garis tanah boss 1920 — panggung battle diganti di R2c. (4) cek "boss berdiri di garis tanah": rumus `footY` di debug memakai ukuran sel (termasuk padding), sedangkan sejak R2c sprite diletakkan menurut kaki terukur — screenshot `p8_varlgrim_intro.png` menunjukkan Varlgrim & Yaric menapak di garis yang sama. **Verifikasi alur (salinan sementara, sudah dihapus):** dengan `finishBattle` menekan Enter sampai dunia + tanpa cek poin jurus → 136 PASS (Gerbang Luar, puzzle segel, uji Perlindungan, koridor, checkpoint hijau); strategi battle lama phase8 kalah 3× melawan Varlgrim (stat Varlgrim dinaikkan di R2a; harness unit `smartC4` yang sudah diselaraskan tetap menang) → **perlu playtest manusia Varlgrim di R6**. Dengan Varlgrim diselesaikan `battleWin` → 148 PASS: Heart of Time dua pengunci, ingatan Aveloria C4-05, pengungkapan Torvan, C4-07 verbatim, kembali ke Aveloria pascaruntuh semuanya hijau. **Tidak ada bug sungguhan Bab IV/Ending yang ditemukan.** |

Re-baseline penuh suite phase4–phase10 tetap dijadwalkan di R6.

**Sisa terbuka / catatan untuk GD:** encounter liar Bab II opsional sepenuhnya (lihat di atas); Chronolith L5 ±98% percobaan pertama (sejak Phase 8, untuk R6); F9 Mode Developer masih aktif di build publik (R6); F9 perluasan Liora & art baru tetap R5.

---

## Phase R4 — Narasi & Dialog (Sesi 10, 3 Des 2026) — `IN_PROGRESS`

**R4a · Naskah draft (dokumen saja, belum ada kode diubah).** File: `docs/production/revision01/R4_NASKAH_DRAFT.md`.
- Cakupan: G1 (nada Yaric), G2 (C1-08 Velthia ±45 baris), G3 (Zira + teh di rumah), G4/K12 (batu nama + bisikan samar), G5/K13 (label `???` semua cast + ejaan Derria, audit titik perkenalan), G6 sisa (baris yang menyebut tujuan terang-terangan), G7 (api unggun Torvan di pos Jalan Barat + C2-09 diperluas), G8 (pass editorial Bab I–III), D6 lore Veyrath (intro digabung kanon C2-07 + penutup "boleh pulang"), lore naga.
- Bab IV & Ending tidak disentuh (R6).
- **Gate:** persetujuan GD atas naskah → baru R4b (implementasi: data dialog + `DIALOGUE_EVENTS.json`, flag `known.Cxx` + derivasi save lama, adegan teh interior Zira, api unggun, tes kesetaraan dialog diperbarui, playthrough otomatis).

**Keputusan GD atas R4a (3 Des 2026):** (1) naskah disetujui seluruhnya; (2) api unggun yang terlewat karena Terbang diputar di gerbang selatan Aveloria (usulan Claude); (3) Velthia minta dipanggil "Velthia" di akhir C2-09: oke; (4) bunga misterius di makam: oke.

**R4b · Implementasi — `DONE`.** Di-commit & push ke origin/main atas instruksi GD (`53a974d`, 3 Des 2026).

| Item | Hasil | File |
|---|---|---|
| Data dialog | Naskah R4 masuk `DIALOGUE_EVENTS.json` root + salinan `aveloria/chapter2/chapter3.lines.json` (format file dipertahankan byte-per-byte untuk baris lama). 299 → 412 baris: 185 tetap, 114 diubah, 113 baru; Bab IV/Ending/toko identik. ID adegan tetap berurutan L001… | `DIALOGUE_EVENTS.json`, `dialogue/*.lines.json` |
| G5/K13 label `???` | Baris bertanda `reveals` membuka label saat tampil (flag `known.C0x`, C01 = `identity.name_known`). Save lama: diturunkan dari flag progres (rantai Nambo→Talric→Azie→Velthia→Zira→Torvan). Derria: sapaan pertama selalu memperkenalkan diri. Oathguard `???` sampai disebut Velthia. Nama tampil "Derria"/"Kios Derria"; ID internal `derrria` (save `world.shops`) sengaja tidak diubah | `story/known.ts` (baru), `dialogue/reveals.ts` (baru), `dialogue/speaker.ts`, `ui/components/DialogueBox.ts`, `dialogue/types.ts`, `rpg/derrria.ts` |
| G1/G8 nada | Bab I–III sesuai naskah (Nambo, Hollowling, Mournfang, gerbang, arsip, Bab II, tabel Bab III) | `chapter1.ts`, `firstHollowling.ts`, `mournfang.ts`, `chapter3.ts`, `r3Lines.ts` |
| G2 Velthia | C1-08 = 51 baris kanon + narasi jendela/ketuk meja/penutup + pilihan flavor | `dialogue/aveloria.ts` |
| G3 Zira | Salam di halaman (L001–013) → masuk Rumah Zira (InteriorScene mode `zira_tea`: Zira duduk di meja) → teh (L014–044, +3 baris naga bila Sayap Senja jinak) → flag `story.c2_zira` + toast Jurnal + autosave; dunia menyegarkan tujuan & pintu utara saat keluar | `chapter2.ts` (`c2ZiraTea`), `scenes/InteriorScene.ts`, `story/Chapter2Story.ts`, `scenes/WorldScene.ts` |
| G4/K12 batu nama | Dua baris GD verbatim; label "Yaric" terbuka di baris kedua; bisikan samar = teks redup miring + `SFX_ECHO_MEMORY` pelan | `chapter2.ts`, `DialogueBox.ts` |
| G6 sisa | Dua baris ulang Velthia tidak lagi menyebut tujuan | `Chapter2Story.ts` |
| G7 | Api unggun di pos Jalan Barat (pita pemicu melintang jalan, sekali, flag `r4.c2_campfire`); cadangan di gerbang selatan Aveloria bila terlewat karena Terbang (keputusan GD); C2-09 diperluas 51 baris | `dialogue/r4Lines.ts` (baru), `world/westRoad.ts`, `story/westRoadStory.ts`, `Chapter2Story.ts` |
| D6 Veyrath | Intro = kanon C2-07 L001–006 diselingi 3 ucapan zirah (skrip `C2-07-INTRO`); penutup "Kamu boleh pulang"; seikat bunga di makam (grafik kode) + dialog bunga misterius sekali (`r4.grave_flowers`) | `chapter2.ts`, `r2dLines.ts` (alias), `r3Lines.ts`, `world/Chapter2View.ts` |
| Lore naga | Narasi pecahan "jam yang jatuh tapi masih berdetak"; Zira (kondisional); Torvan sekali saat pertama Terbang (`r4.torvan_flight`) | `r3Lines.ts`, `r4Lines.ts`, `WorldScene.ts` |
| "Kok bisa?" | 3 varian bergilir | `r2bLines.ts`, `ui/components/NewMoveModal.ts` |
| QA hook | `window.__tfbt.interior()`; autopilot berjalan keluar rumah lewat keset, cek flag api unggun & `known.*`, screenshot momen R4 | `src/main.ts`, `tests/e2e/r3-playthrough-qa.mjs`, `tests/e2e/r2d-qa.mjs` |

**Verifikasi:** `npm --prefix web run verify` exit 0 — tsc 0 error, **78 file / 1693 test** (baru: `revision01-r4.test.ts` 18 tes; tes lama yang mengunci naskah lama diperbarui: aveloria, chapter2, dialogue-data, sprint1, revision01-r2b, revision01-r2d), build OK, privacy PASS 340 file. Playthrough otomatis Bab I–III tanpa preset `r3-playthrough-qa.mjs` **57/57 PASS** (588 s, 0 softlock; teh Zira `scene:zira_tea → flag:story.c2_zira`; 2 kandidat teleport = spawn awal Bab II & event naga, sudah ada sebelum R4).

Run kedua playthrough (dengan screenshot momen R4) **57/57 PASS** (593 s); label tercatat persis sesuai naskah (mis. `C1-08-L001 ???` → `C1-08-L006 Velthia`, `C2-04-X007 ???` → `C2-04-X008 Yaric`, `C2-04-X003 Suara`). `r2d-qa.mjs` **8/8 PASS** (intro Veyrath gabungan). Screenshot review GD: `.dev-cache/test-artifacts/r3-playthrough/r4_*.png` (24 file).

**Sisa/catatan untuk review:** (1) Narasi C1-08 "berdiri di dekat jendela, belum menoleh" belum dipentaskan — sprite Velthia tetap di meja menghadap pemain (bisa disesuaikan saat R5/R6 atau narasinya diganti). (2) Zira di dalam rumah memakai sprite eksplorasi berdiri (bukan pose duduk). **Catatan:** penyesuaian kecil naskah — baris Zira "satu di pojok itu" → "dua-duanya di halaman" (ukiran memang di halaman). Baris DRAFT Bab III yang diubah tetap bertanda sumber `DRAFT_IMPL` di kode (teks sudah R4).


---

## Phase R5 — Art Spesifik & Main Menu (Sesi 11, 3 Des 2026, Claude Code) — `IN_PROGRESS`

Instruksi GD: "lanjut R5." Rencana dan sub-phase: `docs/production/revision01/R5_ART_PLAN.md` (R5a → R5b → R5c → R5d). Sesi ini mengerjakan **R5a** lalu berhenti untuk review GD (art wajib direview manusia; pelajaran pilot Nambo).

**Baseline sebelum perubahan:** `.dev-cache/test-artifacts/r5-baseline/` (Title 1920/1366, gerbang Aveloria, alun-alun & kios Derria, Liora, battle Chronolith dengan Velthia) lewat skrip baru `web/tests/e2e/r5-qa.mjs`.

**Temuan audit awal:**
- B7: sprite battle Velthia masih versi **Phase 7** (`C02_BATTLE_V1`, lukisan tampak samping yang dipose ulang lalu di-*area-average*), tidak pernah diganti di Phase 10. Turnaround Phase 10 Velthia ada (`assets/phase10/sources/C02_turnaround.png`) dengan resolusi asli ±52 px tinggi; Yaric battle ±94 px → sprite baru = pose di grid asli lalu Scale2x.
- B5: lapangan selatan gerbang = rumput rata dengan bercak besar, jalan persegi, pohon berpiksel 2×.
- B9: Title = siluet crop referensi + busur + teks lime → kesan "tempelan".
- B2: atlas Derria Phase 10 penuh piksel derau tunggal di blus/wajah ("burik").

### Hasil R5a — `DONE (MENUNGGU REVIEW GD)`, belum di-commit

| Item | Hasil | File |
|---|---|---|
| **B9/K10 Main Menu** | Satu komposisi pixel art: senja di atas Aveloria dilihat dari bukit. Semua lapisan dilukis di resolusi art yang sama (tinggi ±256–270 px, skala bulat: 1080p = 4×, 768p = 3×). Yaric & Velthia berdiri membelakangi pemain (atlas eksplorasi Phase 10, animasi idle belakang). Awan & kabut melayang pelan, bintang & jendela kota berkedip, kunang-kunang (diam bila Reduced Flashes). Judul paper + "BEYOND TIME" emas (bukan lime besar). Menu dipindah ke bingkai emas kusam UI battle di lembah kanan, kursor panah. Siluet crop referensi, busur, dan glow tidak dipakai lagi. Logika menu tidak berubah | `scenes/titleArt.ts` (baru), `scenes/TitleScene.ts` |
| **B5 luar gerbang** | Pohon/semak Aveloria (`ave_oak`, `ave_tree_round`, `ave_tree_tall`, `ave_bush`) dilukis ulang dengan pelukis pohon Hutan 1 (piksel 1:1, gugusan daun berlapis), menggantikan mahkota blok 4–5 px. Rumput dasar Aveloria = GroundKit + palet Hutan 1 (bahasa Tepi Hutan: nada berbintik halus + rumpun helai); jalan selatan tanah berkelok dengan pinggiran tak rata + jejak roda putus-putus. Tata letak & tabrakan tidak berubah | `scripts/town-art/ave-props.mjs`, `scripts/town-art/ave-ground.mjs` |
| **B7 Velthia battle** | `C02_BATTLE_V2`: 13 pose disusun di grid asli dari frame samping Phase 10 → Scale2x (tanpa warna baru, tanpa blur) → outline luar 1 px. Tinggi ±92 px (Yaric ±94). Ukuran sel, urutan frame, pivot, durasi, event sama dengan V1 → kode battle tidak berubah (manifest key tetap, file → V2). Tangan di pinggul diganti lengan menggantung rapi (di x2 tangan asli terbaca seperti lubang) | `scripts/battle-art/build_c02_r5.py` (baru), `data/assetManifest.ts` |
| **B2 Derria** | **Tidak diubah, perlu konfirmasi GD.** Audit: atlas Phase 10 bersih dan konsisten dengan cast lain (rasio piksel terisolasi 31% vs Yaric 41%, potret juga konsisten). Versi sebelum Phase 10 adalah placeholder kotak polos, kemungkinan itulah yang dikeluhkan. Perbandingan: `docs/production/revision01/r5/C09_DERRIA_COMPARE.png` | — |
| Allowlist | Skrip persetujuan eksplisit R5 (bukan enumerasi direktori), teks di-hash dalam LF | `scripts/approve-r5-assets.mjs` (baru), `public-assets.allowlist.json` |

**Verifikasi:** `npm --prefix web run verify` exit 0 — tsc 0 error, **79 file / 1703 tes** (baru: `revision01-r5.test.ts` 10 tes: skala bulat & geometri judul, alpha keras/deterministik, TitleScene bebas siluet/busur/lime, kontrak atlas Velthia V2 + manifest + palet sumber Phase 10, pohon Aveloria memakai ramp daun Hutan 1 — dicek membedakan: atlas lama 0%, baru >90%), build OK, privacy PASS 342 file. Browser `node web/tests/e2e/r5-qa.mjs` (baru) 3/3 PASS, 0 error konsol. Screenshot: `.dev-cache/test-artifacts/r5/` (sesudah) dan `r5-baseline/` (sebelum). **Lembar review GD:** `docs/production/revision01/r5/R5A_REVIEW_SHEET.png`.

**Catatan jujur:** (1) Velthia V2 = sprite eksplorasi ×2 plus pose; detailnya masih di bawah Yaric battle (gambar asli ±94 px), tapi tajam dan sejiwa dengan Phase 10. Detail lebih tinggi butuh redraw (di luar K1 opsi a). (2) Seleksi menu di Title tetap lime (gaya UI battle yang sudah disetujui) agar seluruh UI konsisten. (3) Hint "F9 Mode Developer" masih tampil di Title (gating build publik = R6). (4) Tes metrik "blok seragam" sempat ditulis lalu dibuang karena tidak membedakan atlas lama vs baru; diganti cek palet. (5) Suite e2e lama yang memotret Title (phase*, sprint1) akan berbeda visual; re-baseline tetap R6.

**Pertanyaan untuk GD sebelum R5b:** (a) Main Menu, gerbang, Velthia: setuju arahnya? (b) Derria: apakah keluhan "burik" masih berlaku untuk versi sekarang (lihat lembar perbandingan)? Kalau ya, bagian mana?

### Keputusan GD atas R5a (3 Des 2026)
(a) Main Menu & gerbang Aveloria: **oke**. Velthia battle V2: **ditolak** ("masih jelek banget, terasa blur; pikselnya harus seperti Yaric"). (b) Derria: **aman 100%, tidak diubah**. Instruksi: eksekusi R5b, lalu commit & push.

### Hasil R5b (Sesi 12, 3–4 Des 2026, Claude Code) — `DONE (MENUNGGU REVIEW GD)`, di-commit & push atas instruksi GD (`60c5d7c`)

| Item | Hasil | File |
|---|---|---|
| **B7 ulang — Velthia battle V3** | Kepadatan piksel asli 1:1 seperti Yaric (V2 = sprite eksplorasi ×2 → blok 2×2 terbaca blur). Badan dari panel depan papan kostum resmi Phase 10: dipisah dari latar (GrabCut, seed tetap), diklasifikasi ke material, diturunkan per blok ke grid asli, diwarnai ulang dengan ramp palet tertutup + outline tinta Yaric. Kepala digambar tangan piksel demi piksel (proporsi kepala besar seperti Yaric). 13 pose (lengan cast/heal/shield/summon digambar di grid asli, KO rotasi 90°). Tinggi 88 px (Yaric ±94). Kontrak sel/pivot/event sama → kode battle tidak berubah; V2 dihapus | `scripts/battle-art/build_c02_r5b.py` (baru), `public/assets/battle/C02_BATTLE_V3.*`, `data/assetManifest.ts` |
| **B4 warga Bab I–II beratlas** | Atlas `town_residents` (392 frame 32×48) dari pelukis warga krisis Bab III (kait opsional `arm:false`/`extra`; atlas krisis byte-identik). 20 varian: warga Aveloria (porter, penjual, penyapu, penjaga, Pengingat Jurus bertudung + tongkat), aktivitas (tukang kebun, penimba, pengobrol, anak), Liora (petani, penimba, pengobrol, 2 anak, penjaga, penjemur), interior (pembuat roti, penenun, pemilik penginapan, petani, anak). Jalan 4 frame × 4 arah (RoutineWalker kini punya `heading`), frame aktivitas nyangkul/menimba/ngobrol/menyapu/memilah/menjemur. Anak digambar asli (bukan skala 0,72). `drawResident` dihapus | `scripts/town-art/resident-sprites.mjs` (baru), `scripts/town-art/crisis-citizens.mjs`, `scripts/gen-town-art.mjs` (target `residents`), `world/residentSprites.ts` (baru), `world/{ActivityResident,AveloriaView,Chapter2View,FortressView,residentRoutine,residentArt}.ts`, `scenes/InteriorScene.ts`, `data/environmentAssets.ts` |
| **A2 frame lari follower** | Velthia & Torvan: 4 frame lari per arah (condong 1 px + fase melayang), `sprint` di JSON atlas → PartyFollowers, Torvan Hutan Lama, Velthia Benteng otomatis memakai (lewat `resolveAnims`) | `scripts/r5b_explore_extras.py` (baru), `public/assets/characters/final/C0{2,3}_explore.*` |
| **Frame duduk istirahat** | Yaric, Velthia, Torvan, Zira: 2 frame duduk (napas). Istirahat beranimasi (Jalan Barat, Hutan Lama, Benteng, sebelum Mournfang) mendudukkan Yaric + follower selama layar redup, lalu berdiri lagi. Panel HP/MP istirahat dipindah ke atas agar party yang duduk terlihat | `world/CharacterAnims.ts` (`registerSitAnim`), `world/PartyFollowers.ts` (`sit`), `scenes/WorldScene.ts`, `scenes/HudScene.ts`, `public/assets/characters/final/C0{1,7}_explore.*` |
| **Zira duduk** | Adegan teh: Zira memakai frame duduk di kursinya (catatan R4 #2 terjawab) | `scenes/InteriorScene.ts` |
| QA hook | `window.__tfbt.qa.westRestParty()` (hanya `?qa=1`): Yaric+Torvan Bab II di pos istirahat Jalan Barat | `src/main.ts` |
| Pipeline | `assets:phase10` kini juga menjalankan `r5b_explore_extras.py` + `gen-town-art.mjs residents` agar baris R5b tidak hilang saat atlas dibangun ulang | `package.json` |

**Verifikasi:** `npm --prefix web run verify` exit 0 — tsc 0 error, **80 file / 1717 tes** (baru `revision01-r5b.test.ts` 14 tes; `revision01-r5.test.ts` → V3 + cek "bukan sprite ×2"; `phase10-art`/`yaric-sprites` menghitung baris R5b secara eksplisit), build OK, privacy PASS 344 file. Browser: `node web/tests/e2e/r5-qa.mjs` **10/10 PASS** (warga berganti pose, berjalan di rute, follower ikut, Yaric+follower duduk saat istirahat lalu berdiri, Zira duduk, tanpa error konsol); regresi `r3-sisa-qa` 22/22, `r2-reminder-qa` 23/23, `r3-qa` 22/22. Screenshot: `.dev-cache/test-artifacts/r5/` (`battle_velthia_1920`, `r5b_*`). **Lembar review GD:** `docs/production/revision01/r5/R5B_REVIEW_SHEET.png`, `r5/C02_BATTLE_V3_REVIEW.png`.

**Catatan jujur:** (1) Velthia V3 tetap bukan gambar seniman; badan turunan dari papan kostum (detail lipatan/list emas asli), kepala digambar tangan di kode, perlu mata GD. Lengan pose cukup kaku (garis 3 px). (2) Frame duduk menghadap depan saja; dari kaki/rok yang dipadatkan, terbaca seperti bersila/jongkok. Yaric di adegan teh masih berdiri. (3) Frame lari = turunan frame jalan (condong + melayang), bukan pose lari baru. (4) Di Bab III Jalan Barat tidak ditangani cerita (pos istirahat tidak bereaksi); ini sesuai alur normal karena Jalan Barat tidak dikunjungi di Bab III, tapi perlu dicatat untuk R6 bila GD ingin area itu tetap bisa dikunjungi. (5) Warga krisis Bab III & Bab IV tetap atlas `town_crisis` (tidak diubah). (6) Kenaikan tinggi atlas eksplorasi = baris tambahan; grid asli byte-identik.

**Berikutnya:** R5c (H2 pakaian Derria mengubah tampilan, K5 varian elit/kroco/bandit + event F6), menunggu review GD atas R5b.

## 4 Desember 2026: pemasangan skill pixel art (bukan phase revisi)

- Terpasang lokal di `.claude/skills/` (di-gitignore): `pixelfx` @ 5294518 (render `fire/torch` berhasil; bagian "publish ke Patch" di SKILL.md dihapus). `spritecast` sempat disalin lalu **dihapus** atas instruksi GD.
- `claude-code-game-studios` TIDAK dipasang: menunggu keputusan GD.
- File diubah: `CLAUDE.md` (aturan skill), `.gitignore`, `.vercelignore`, file ini. Belum di-commit.

> Catatan: setup pixelfx di atas sudah di-commit terpisah (`d36ba0b`, 4 Des), belum di-push.

---

## Phase R5c — Pakaian Derria, Musuh Baru, Event Bandit (Sesi 13, 4 Des 2026, Claude Code) — `DONE`, di-commit & push atas instruksi GD (`6dd375c`)

**Keputusan GD (4 Des):** review R5b **OK semua** (Velthia V3, warga, lari & duduk). Pakaian (H2) **hanya untuk Yaric**. Usulan Claude yang belum dijawab dan dipakai sebagai default (bisa diubah GD): kroco baru = kumbang lumut + rubah bayang; event bandit di Jalan Barat Bab II.

**Rencana (disetujui GD "lanjut"):** (1) lembar contoh art (swatch 3 pakaian Yaric di eksplorasi/battle/potret, 1 bandit, 1 elit) → **checkpoint review GD**; (2) draft dialog event bandit → **checkpoint review GD**; (3) implementasi H2 + K5 + F6 + simulasi 200 seed (target menang percobaan pertama 75–90%); (4) verify + QA browser; (5) catat. VFX lewat skill pixelfx. Tidak commit sebelum diperintah.

### Langkah 1 — lembar contoh art: `DONE — MENUNGGU REVIEW GD`
Lembar: `docs/production/revision01/r5/R5C_SAMPLE_SHEET.png` (semua DRAFT / NEEDS_REVIEW, belum masuk game).
- **Pakaian Yaric (H2):** recolor berbasis hue hanya pada mantel (mask rentang merah + komponen terhubung besar, agar kulit/rambut/tali pedang tidak ikut) di atlas eksplorasi, battle v3.3, dan potret. Merah bawaan / Jaket Pasar biru tua / Rompi Penjaga zaitun. Atlas battle bukan palet tertutup (±15 rb warna), jadi swap = pemetaan hue dengan kecerahan dipertahankan. Sisa beberapa piksel merah di tepi sprite eksplorasi akan dirapikan saat produksi.
- **Bandit (K5):** rig Yaric ditolak (greatsword menempel di kaki di semua frame + jadi klon Yaric). Dilukis kode di kepadatan 1:1 (`web/scripts/battle-art/bandit_painter.py`, poligon + bayangan volume otomatis + outline tinta Yaric), menghadap kanan, ±84 px. Dua varian: Golok dan Pisau. 3 putaran perbaikan; masih sedikit lebih kaku/datar dibanding Yaric.
- **Elit (K5):** Hollowling Senja = recolor tubuh plum → karat bara (mata/gigi tetap). Aura elit = efek baru skill pixelfx `status/elite-aura` (loop 2 s, 24 frame, 12 fps; lidah api di tepi oval badan, cincin bara putus di lantai, percik naik), lolos `tools/check.mjs`. Sumber efek ada di `.claude/skills/pixelfx/` (di-gitignore): saat produksi, salinan efek + sheet hasil render akan dimasukkan ke repo dengan kredit MIT.

**Keputusan GD atas lembar contoh (4 Des):** pakaian **oke**; bandit **lanjut dipoles**; aura **dipertebal**; minta dicek ulang yang ngaco.

**Revisi lembar contoh v2 (4 Des):**
- Bandit dipoles (`bandit_painter.py`): jubah menutup bahu belakang + lipatan & lubang, badan meruncing, jahitan rompi, sabuk silang + sarung pisau, kepalan tangan, tambalan lutut, ujung masker berkibar, kuda-kuda lebih lebar, pisau lengkung.
- Aura dipertebal (pixelfx `status/elite-aura`): 36 lidah api 2–3 px lebih panjang, cincin bara lebih padat, 28 bara naik, glow lebih kuat, kanvas 128×128 (badan 80×84). Lolos `check.mjs`.
- **Cek ulang menemukan:** (1) **bug produksi yang dicegah:** mask pakaian bila dijalankan pada satu atlas penuh me-recolor **0 piksel** (ambang komponen dihitung terhadap total atlas). Wajib per sel; lembar v2 kini dibuat dari atlas penuh per sel = sama dengan produksi. Audit per sel: piksel merah yang tidak ikut hanya rambut/sabuk/sepatu (cokelat kemerahan asli), mantel utuh di semua frame. (2) Label "duduk & lari" di lembar v1 sebenarnya baris lari → diganti baris duduk. (3) Garis kecil di atas sel duduk = sisa tempelan di lembar review, bukan atlas (dicek: sel R5b kosong benar-benar kosong, tanpa piksel nyasar).

### Langkah 2 — draft dialog & data: `DONE — MENUNGGU REVIEW GD`
`docs/production/revision01/R5C_DRAFT.md`: event "Gerobak Kain di Jalan Barat" (Bab II pulang, Yaric+Torvan, opsional sekali; 2 battle: Bandit Golok+Pisau lalu Kepala Bandit), hadiah, Derria sesudahnya membuka Rompi Penjaga; data bandit M07–M09, elit (Hollowling Senja, Briaroot Duri, Wisplet Pucat), kroco M10 Kumbang Lumut & M11 Rubah Bayang, data 3 pakaian.

- 4 Des (setup, bukan R5c): skill `pixel-art` @ 2ace363 dipasang lokal di `.claude/skills/pixel-art/`; aturan ditambahkan di `CLAUDE.md`. Belum di-commit.

**Keputusan GD (4 Des, review v2):** bandit v2 **ditolak** → gambar ulang dari nol dengan skill `pixel-art` (tanpa concept/image generator), 3 arah desain Bandit Golok di sebelah Yaric, siluet harus berbeda; aura **revisi** (lidah api tipis & terpisah dari badan, harus menempel siluet, cincin terpotong); boleh implementasi bagian yang sudah dioke (pakaian). Poin 2–4 (dialog, nama, hadiah/kroco) masih template kosong → **belum diimplementasikan**, ditanyakan ulang. Art bandit/Kepala Bandit/kroco tidak masuk game sebelum disetujui. Tidak commit.

### Langkah 3a — Bandit Golok 3 arah (skill pixel-art): `DONE — MENUNGGU PILIHAN GD`
- Kartu gaya dari Yaric battle (bukan Eastward): 41 warna, speckle 0,50, cluster 1,5, gelap 0,43, outline tinta 96%, kepala ±20% tinggi. Bandit v2 kepalanya 31% → sumber keluhan proporsi.
- Jalur Construct: badan/cahaya oleh kode, wajah/tangan/bulu/lipatan digambar tangan per jendela ≤16×16, lalu langkah painterly (`paint.py`) agar tekstur sebahasa Yaric (hasil A: speckle 0,29, cluster 1,6, 41 warna). **A "Si Badak"** (kekar, plontos berikat kain, bahu berbulu, golok tegak di bahu), **B "Si Tudung"** (tinggi kurus membungkuk, tudung runcing, wajah dalam bayangan, mata kuning berkilat, mantel sobek, golok terjuntai), **C "Si Caping"** (caping lebar, kain leher nila, rompi, kuda-kuda rendah, golok dua tangan). Siluet hitam ketiganya berbeda.
- 3 ronde per desain. Temuan yang diperbaiki di tengah jalan: sorot golok A menembus wajah; golok tersembunyi di belakang kepala; wajah B terbaca kulit gelap (bukan bayangan); **langkah painterly membuang warna aksen kecil (mata, sorot)** → aksen dilindungi.
- Sumber disalin ke repo: `web/scripts/battle-art/bandit_r5c/` (README cara render). Bandit v2 (`bandit_painter.py`) dihapus.

### Langkah 3b — Aura elit v3 (pixelfx): `DONE — MENUNGGU REVIEW GD`
- `status/elite-aura` kini menerima opsi `mask` = siluet sprite battle monster: rim bara tepat di luar tepi luar siluet (flood fill dari luar, celah antar cakar tidak menyala; lebih terang di atas), lidah api dari piksel tepi atas & samping siluet, bara naik dari tepi, cincin bara selebar pangkal badan dengan kanvas 128×136 (tidak terpotong). `check.mjs` lolos tanpa peringatan. Salinan sumber: `web/scripts/vfx/pixelfx/elite-aura.js`. Belum masuk game (data elit belum disetujui).

### Langkah 3c — H2 pakaian Yaric: `DONE` (di game, belum di-commit)
| Item | Hasil | File |
|---|---|---|
| Data | `travel_coat` = **Mantel Pengembara** (merah, bawaan; ID tetap), **Jaket Pasar Aveloria** `market_jacket` (DEF+2 MDEF+2, 45/18), **Rompi Penjaga** `warden_vest` (DEF+3 SPD+1, 70/28), khusus kelas pedang (Yaric). Harga DRAF (poin 4 belum dijawab GD) | `rpg/definitions.ts` |
| Toko | Derria menjual Jaket sejak Bab I, Rompi mulai Bab II (**sementara**, sampai event bandit disetujui dan menggantinya dengan flag event). Save lama otomatis mendapat stok item baru | `rpg/derrria.ts` |
| Art | Palette swap mantel per sel (`scripts/r5c_outfits.py`): atlas eksplorasi final (termasuk baris lari/duduk R5b), atlas battle v3.3, 8 potret HD → kunci `__market` / `__warden`. Ground Slam tidak diubah (hanya bongkahan batu). Batas mask diperketat (hue > 0,951, L > 0,12) setelah tes menemukan 2 piksel tinta gelap ikut berubah | `scripts/r5c_outfits.py`, 20 file aset baru |
| Runtime | `rpg/outfits.ts` (pakaian aktif disinkronkan GameState saat load/apply/clear). Dunia (cek per frame → ganti tekstur saat keluar menu Perlengkapan), interior, battle, potret dialog, menu Status, modal jurus baru memakai kunci varian. Title/Ending tetap bawaan | `rpg/outfits.ts` (baru), `systems/GameState.ts`, `scenes/{World,Interior,Battle,Boot,RpgMenu}Scene.ts`, `dialogue/types.ts`, `ui/components/NewMoveModal.ts` |
| QA hook | `window.__tfbt.qa.equipYaric(id)` (hanya `?qa=1`) | `src/main.ts` |

**Verifikasi:** `npm --prefix web run verify` exit 0 — tsc 0 error, **81 file / 1743 tes** (baru `revision01-r5c.test.ts` 26 tes: data, sinkron pakaian, kunci potret, stok Derria, tiap varian hanya mengubah piksel mantel merah dengan alpha identik, meta atlas sama; tes lama yang mengunci stok Derria & kunci frame duduk diperbarui), build OK, privacy PASS 366 file. Browser `R5_ONLY=outfit node web/tests/e2e/r5-qa.mjs` **6/6 PASS** (tekstur dunia berganti ke Jaket lalu Rompi, menu Status, battle liar dengan Rompi; tanpa error konsol). Screenshot dicek: mantel biru di dunia & potret, hijau di battle.

**Lembar review:** `docs/production/revision01/r5/R5C_REVIEW_SHEET_V3.png`.

**Belum beres / jujur:** (1) Bandit: tiga arah masih draf; detail (lipatan, tangan) di bawah kerapatan Yaric, B bagian rahang terbaca seperti topeng kemerahan, C wajahnya kecil di bawah caping. (2) Rompi Penjaga sementara dijual mulai Bab II (bukan hadiah event). (3) Dialog event, nama NPC, hadiah, data elit & kroco belum diimplementasikan (menunggu jawaban GD poin 2–4). (4) Bayangan mantel tergelap (L < 0,12, hampir hitam) sengaja tidak di-recolor; di screenshot tidak terlihat merah.

**Keputusan GD (4 Des, review v3):** Bandit Golok = **arah A "Si Badak"**; aura elit v3 **oke**; "lanjut aja" → dibaca sebagai persetujuan usulan `R5C_DRAFT.md` (dialog event, NPC tanpa nama, hadiah & harga pakaian, kroco Kumbang Lumut & Rubah Bayang) — GD boleh mengoreksi.

### Langkah 4 — art Bandit Pisau, Kepala Bandit, Kumbang Lumut, Rubah Bayang: `DONE`
Sebahasa dengan Bandit Golok A (kepadatan & tekstur Yaric), siluet berbeda. Ditunjukkan ke GD dulu; event/dialog/data menyusul setelah art disetujui (art tidak boleh masuk game sebelum disetujui).
- Hasil (lembar `docs/production/revision01/r5/R5C_REVIEW_SHEET_V4.png`, sumber `web/scripts/battle-art/bandit_r5c/`; modul B/C dihapus dari repo):
  - **Bandit Pisau (M08):** ramping, kuda-kuda menerjang rendah, rambut gelap berekor kuda, masker merah geng di wajah bawah (mata & alis terlihat), tunik dengan tali silang, pisau genggam terbalik + pisau kedua. 3 ronde (masker semula menutup seluruh wajah; rambut ungu terbaca telinga kelinci).
  - **Kepala Bandit (M09):** paling besar, mantel panjang bertambal + kerah bulu, rambut tersisir & berewok, bekas luka di mata, selempang merah, siku keluar berkacak pinggang (terbaca di siluet), golok besar menjuntai. 3 ronde (semula kepala terbaca plontos mirip A; siku tidak keluar siluet).
  - **Kumbang Lumut (M10):** cangkang kubah gelap, lumut menutup punggung kiri-atas, retakan bara, tanduk, rahang capit, 6 kaki beruas tipis. 3 ronde.
  - **Rubah Bayang (M11):** badan ramping, kaki bersendi, ekor lebat meruncing ke ujung pucat lalu terurai jadi asap ungu, potongan glitch, mata pucat. 4 ronde (semula balok & ekor tabung). **Jujur:** masih lebih kaku dari Hollowling/Briaroot yang painterly.
  - Siluet ketiga bandit berbeda (badak / penerjang rendah / kacak pinggang bermantel); kain merah = tanda geng.
- **Gate:** menunggu persetujuan GD atas art ini → baru event, dialog, data elit & kroco, atlas pose battle, dan simulasi masuk game.

**Keputusan GD (4 Des, review v4):** "masih jelek, tapi lanjut dulu aja"; **Bandit Pisau disetujui**, **Rubah Bayang disukai**. Kepala Bandit & Kumbang Lumut lanjut sebagai draft (boleh direvisi nanti). Semua art tetap NEEDS_REVIEW.

### Langkah 5 — implementasi K5 + F6 (event bandit, musuh baru, elit, simulasi): `DONE`

#### Hasil langkah 5 — `DONE`, di-commit & push atas instruksi GD (4 Des)
| Item | Hasil | File |
|---|---|---|
| **Atlas musuh baru** | M07 Bandit Golok, M08 Bandit Pisau, M09 Kepala Bandit, M10 Kumbang Lumut, M11 Rubah Bayang: 10 pose battle diturunkan dari idle (napas, ancang-ancang, menerjang, kena, tumbang; kumbang terbalik, rubah rebah) | `scripts/battle-art/build_r5c_enemies.py` (baru), `scripts/battle-art/bandit_r5c/src/*` |
| **Elit** | M01E Hollowling Senja, M02E Briaroot Duri (semula jadi merah total → diperbaiki jadi hijau tua + duri merah), M03E Wisplet Pucat: recolor atlas dasar + aura pixelfx per siluet, mengikuti sprite tiap frame & hilang saat tumbang | `build_r5c_enemies.py`, `public/assets/vfx/r5c/`, `data/r5cAssets.ts` (baru), `scenes/BattleScene.ts` |
| **Data & jurus** | Stat/nama/hadiah di `combat/r5cEnemies.ts`; 13 jurus baru (Gertak, Tebas Golok, Pisau Beracun, Ayunan Lebar, Tegak Kuda-kuda, Seruduk, Cangkang Lumut, Gigitan, Langkah Bayang, Cakar Senja, Duri Berbisa, Kabut Pucat, Nyala Ulang) memakai status K6; Kepala Bandit berpola tetap tertelegraf (Gertak → serang → Ayunan Lebar → serang, Tegak Kuda-kuda sekali di HP ≤ 50%); teks niat semua jurus baru | `combat/r5cEnemies.ts` (baru), `combat/BattleEngine.ts`, `combat/BattleSession.ts`, `combat/BattleAtlas.ts`, `combat/presentation.ts`, `combat/stageMap.ts`, `combat/encounters.ts` |
| **Encounter liar** | Kumbang/Rubah di rumput Jalan Barat (Bab II) & Hutan Lama; elit ±8–10% Bab II ke atas (Hutan Awal, Jalan Barat, Hutan Lama); tidak ada di Bab I; EXP tetap kena plafon EXP liar R3 | `world/wildEncounters.ts` |
| **Event bandit (F6)** | Naskah `R5C_DRAFT.md` §1 apa adanya. Gerobak + pedagang + 2 bandit di utara jalan timur Jalan Barat (di luar zona rumput), teriakan sekali, Bicara → dialog → battle 1 → (kembali) dialog Kepala Bandit → pulih penuh → battle 2 → penutup + hadiah pedagang (40 emas, 2 Potion, 1 Dupa; ledger sekali) → Derria berterima kasih sekali & Rompi Penjaga terbuka. Aktif hanya Bab II pulang (Torvan + fragmen) sebelum Bab II ditutup | `dialogue/r5cLines.ts` (baru), `story/{westRoadStory,Chapter2Story,AveloriaStory,Chapter1Story}.ts`, `world/{banditEvent,westRoad}.ts`, `scenes/WorldScene.ts`, `rpg/{derrria,rewardLedger}.ts`, `scripts/town-art/resident-sprites.mjs` |
| QA hook | `qa.banditEvent()`, `qa.battleR5c(enc)` (hanya `?qa=1`) | `src/main.ts` |

**Bug sungguhan yang ditemukan & diperbaiki saat implementasi:** (1) battle selain yang terdaftar jatuh ke cabang bawaan yang **memindahkan pemain ke Hutan 1** → cabang khusus bandit (kembali ke Jalan Barat); (2) **crash battle** bila musuh berpola memilih debuff saat semua anggota party sudah terkena status itu (daftar sasaran kosong) → jatuh ke seluruh party; (3) pemulihan sebelum Kepala Bandit memakai fungsi yang hanya sah sebelum Veyrath (`Chapter II rest out of sequence`, ketahuan QA browser) → `restOnWestRoad`.

**Simulasi (200 seed; `tests/unit/revision01-r5c-battle.test.ts`, laporan `.dev-cache/r5c-balance.json`):**
| Kasus | Pemain wajar menang | Percobaan pertama | Ronde |
|---|---|---|---|
| Jalan Barat solo: Kumbang Lumut / Rubah Bayang | 100% / 100% | 100% / 100% | 3,0 / 2,6 |
| Jalan Barat solo: Hollowling Senja (elit) / Wisplet Pucat (elit) | 99,5% / 99,5% | 92% / 100% | 6,3 / 6,3 |
| Hutan Lama: Kumbang+Briaroot / Rubah+Wisplet / Briaroot Duri (elit) | 100% | 100% | 4,0 / 3,6 / 3,3 |
| Event battle 1 (183 & 234 EXP) | 100% | 100% | 3,1 |
| Event Kepala Bandit (183 & 234 EXP) | 97% | **87,5%** (target 75–90%) | 10,1 |
183 vs 234 EXP memberi hasil identik karena keduanya L4.

**Verifikasi:** `npm --prefix web run verify` exit 0 — tsc 0 error, **82 file / 1760 tes** (baru: `revision01-r5c-battle.test.ts` 15 tes, alur event di `revision01-r5c.test.ts`; tes lama diperbarui: stok Derria R3/R5c), build OK, privacy PASS 385 file. Browser `node web/tests/e2e/r5-qa.mjs` **28/28 PASS** (event bandit penuh 8/8 tanpa error konsol, 6 battle musuh baru/elit tampil); regresi `r2c-qa` 45/45, `r2b-gate2-qa` 49/49, `r3-qa` 22/22, `r3-sisa-qa` 22/22.

**Belum beres / jujur:** (1) Art bandit/kroco masih draf (GD: "masih jelek"); pose battle = turunan idle (geser/condong), bukan animasi gambar terpisah, jadi serangan terasa "meluncur". (2) Kroco baru & elit di Hutan Lama/Bab II terlalu mudah (percobaan pertama 100%); hanya Hollowling Senja yang terasa elit (92%). Dibiarkan aman karena opsional; bisa dinaikkan di R6. (3) Kepala Bandit cukup panjang (±10 ronde). (4) Derria terima kasih diuji di unit, belum di browser. (5) Ukuran Kumbang/Rubah di battle lebih kecil dari Hollowling (sengaja "sebesar anjing").

**Berikutnya:** R5d (F9 perluasan Liora + art naga Sayap Senja). Catatan R6: naikkan tantangan elit/kroco R5c bila GD ingin; pose battle bandit/kroco masih turunan idle.

---

## R5d — Perluasan Liora (F9) + art naga Sayap Senja (4 Des 2026): `DONE — di-commit & push atas instruksi GD, menunggu review GD`

Commit: `aaf3670` (origin/main).

Instruksi GD (4 Des): "Lanjut R5d, R5 harus selesai semua, gunakan skills, bentuk naga harus bagus banget." Skill **pixel-art** dipanggil sebelum mulai (aturan CLAUDE.md). Jalur concept/image generator **tidak** dipakai (butuh persetujuan GD).

### 1. Naga Sayap Senja (K11) — art baru, di game
| Item | Hasil | File |
|---|---|---|
| Duduk | 3/4 menghadap kiri, 128×104, kaki y=100: leher S, dua tanduk krem melengkung ke belakang, sirip pipi, mata emas, duri tengkuk, sayap setengah terlipat tegak dengan jari sayap + selaput jingga senja berlekuk, sayap jauh di belakang, pelat perut amber bersegmen, ekor melingkar ke depan berujung sirip. **2 frame napas** (dada & sayap naik 1 px), bukan tween | `scripts/world-art/dragon_r5d/sit.py`, `common.py` |
| Terbang | Samping menghadap kanan, 160×120, **3 frame kepakan** (atas, tengah, bawah; badan naik-turun 2 px), sayap bersiku + jari mengipas + selaput sampai pinggul | `scripts/world-art/dragon_r5d/fly.py` |
| Pecahan | 12×16, jalur Grid (sprite-text) | `build_frames.py` (SHARD) |
| Proses | Construct (kit skill) → langkah painterly `paint.py` (tekstur sebahasa Yaric) → sprite-text `src/*.txt`. 1:1, alpha keras. 5 ronde: v1 leher lurus/kepala kecil/sayap layar datar → v2 leher S, sayap berlekuk, duri → v3 bentuk bayangan tangan & kontur kaki → terbang v1 sayap kaku seperti buku → v2 siku + selaput ke pinggul → v3 frame atas tidak lagi kotak | — |
| Runtime | Spritesheet dimuat BootScene; `placeDragon` memakai animasi napas; saat mendarat naga turun dengan frame terbang (dibalik) lalu duduk; fly-by memakai kepakan **tanpa flip** (art menghadap kanan; dulu pickup terbang ke kanan sambil menghadap kiri). Collision tubuh & posisi pecahan disesuaikan ukuran baru; Yaric berjalan ke sayap (pecahan) bukan ke dada | `world/dragonArt.ts` (ditulis ulang, kode raster R3e dihapus), `scenes/{Boot,World}Scene.ts` |

### 2. Liora diperluas (F9) — 30×22 → **60×45 tile (1920×1440)**
Desa inti lama **tidak digeser** (koordinat cerita, Zira, ukiran, pintu, warga, save lama tetap). Perluasan:
- **Timur:** jalan timur-barat diteruskan, **sungai kecil berkelok** (utara→selatan, riak, bibir tanah/batu, alang-alang) dengan **jembatan kayu** (lantai papan dibaking, susur utara/selatan sprite berdepth), kebun apel, **kuil kecil dua ukiran** (batu ukir sungai & tiga bintang, altar), lorong tepi timur, **3 rumah baru bisa dimasuki** (Rumah Pencari Ikan, Rumah Peternak, Rumah Tabib Desa → Liora total **7 rumah**, K9), **kandang** (pagar, palung, jerami, 3 domba merumput + 4 ayam mematuk, frame berganti per ekor).
- **Selatan:** jalan desa diteruskan ke tepi selatan baru (pintu keluar ke Jalan Barat pindah ke y≈1334; tiba dari Jalan Barat/Terbang di (480,1312)), **ladang gandum + ladang bibit** dengan orang-orangan sawah, kebun sayur, jerami, gerobak, jemuran, **kolam kecil**, rumpun pohon, petak bunga.
- **Warga baru (F7):** petani gandum (nyangkul), penimba sungai, sepasang warga mengobrol dekat kandang, anak mencari katak keliling kolam. Interaksi flavor: kuil, kandang, orang-orangan sawah. Semua baris **DRAFT_IMPL**.
- **Art:** ayam/domba/orang-orangan sawah = skill pixel-art jalur Grid (`scripts/town-art/lio-r5d/*.txt`); pagar tegak (ronde 2: v1 terbaca rantai), susur jembatan, alang-alang, kuil = kit proyek (`lio-r5d.mjs`); 3 rumah = varian warna rumah lama (bukan gambar baru). Sungai/jembatan/ladang/kolam dibaking (`lio-ground.mjs` digeneralisasi).
- **Geometri bersama** visual + tabrakan: `src/game/data/maps/liora.r5d.mjs` (sungai kecuali jembatan, kolam, ladang, rumah).

| File diubah | |
|---|---|
| Baru | `data/maps/liora.r5d.{mjs,d.mts}`, `scripts/town-art/lio-r5d.mjs` + `lio-r5d/*.txt`, `scripts/world-art/dragon_r5d/*`, `public/assets/world/dragon/*`, `tests/e2e/r5d-qa.mjs` |
| Ubah | `data/maps/town.layout.mjs` (cincin pohon lama diganti), `scripts/town-art/{lio-ground,lio-all}.mjs`, `world/{chapter2Maps,Chapter2View,interiors,residentActivities,residentSprites,footsteps,westRoad,dragonArt}.ts`, `story/Chapter2Story.ts`, `scenes/{Boot,World}Scene.ts`, `public-assets.allowlist.json`, aset `town/liora_*` |
| Tes diperbarui (perubahan disengaja) | `townReach` (struktur R5d masuk geometri dasar; +8 titik wajib terjangkau: titik tiba baru, warga baru, seberang jembatan, kuil, kandang), `revision01-r3c` (Liora 4→7 rumah), `revision01-r3-sisa` (pasangan obrolan boleh >1), e2e `r3-sisa-qa` (warga Liora 6→11) |

### Verifikasi
- `npm --prefix web run verify` exit 0: tsc 0 error, **82 file / 1760 tes**, build OK, privacy PASS 388 file.
- Browser: `node web/tests/e2e/r5d-qa.mjs` **10/10** (menyeberang jembatan, sungai menghalangi di luar jembatan, 3 rumah baru dimasuki, kuil tertarget, keluar selatan baru → Jalan Barat → kembali tiba di ujung selatan, 0 error konsol); `r3-qa` **22/22** (termasuk naga mendarat/jinak/Terbang ke Liora); `r3-sisa-qa` **22/22**; `r5-qa` **28/28**; playthrough Bab I–III `r3-playthrough-qa` **57/57** (run pertama 42/43 gagal di audiensi C3 Aveloria Bab III = flaky waktu pemicu; tidak menyentuh kode itu; run ulang lulus).
- Screenshot dicek: `.dev-cache/test-artifacts/r5d/` (jembatan, kandang, ladang, kolam, kuil, interior), `r3/dragon_{arrive,tamed}.png`.
- Lembar review GD: `r5/R5D_DRAGON_SHEET.png` (naga di sebelah Yaric untuk skala), `r5/R5D_LIORA_MAP.png` (peta penuh ½×).

### Belum beres / jujur
1. Naga: pose duduk paling kuat; frame terbang hanya tampil ±1 detik saat fly-by, kaki terlipatnya masih kotak dan frame "bawah" selaputnya agak rata. Tidak ada animasi kepala/ekor terpisah.
2. Rumah baru = varian warna rumah lama (siluet sama dengan NE/SE/SW).
3. "Kuil dua ukiran" dibuat sebagai prop baru; dua ukiran cerita (`carving_a/b`) tetap di bangku Zira (tidak dipindah agar alur cerita aman).
4. Hewan hanya berganti frame di tempat (tidak berkeliaran).
5. Baris NPC/flavor baru DRAFT_IMPL, belum naskah GD.

**R5 (R5a–R5d) selesai seluruhnya dari sisi implementasi; semua art tetap NEEDS_REVIEW.** Berikutnya: R6 (polish Bab IV, Ending, QA menyeluruh) setelah review GD.

---

## R6 — Polish Bab IV, Ending & QA Menyeluruh (mulai 4 Des 2026): `DONE — U1–U3 disetujui & diimplementasikan; di-commit & push atas instruksi GD (14faf62, 4 Des)`

**Keputusan GD (4 Des):** naga Sayap Senja & perluasan Liora R5d **disetujui**. Instruksi: "eksekusi R6 keseluruhan".

Rencana kerja:
1. Audit Bab IV & Ending (kode + browser via preset F9, screenshot) → daftar masalah.
2. Perbaikan non-naskah: bug, visual/UI, pacing teknis, fade NPC (F13), standar R2–R5 yang belum sampai Bab IV.
3. Simulasi difficulty + penyetelan: Varlgrim (strategi lama phase8 kalah 3×), Chronolith (±98% percobaan pertama, target 75–90%), elit/kroco R5c (terlalu mudah).
4. Re-baseline e2e `phase8` (tes usang sejak R2b/K8/R2c) + playthrough otomatis penuh Title → Ending.
5. Perubahan dialog Bab IV/Ending: **draf dokumen dulu** (aturan R4), tidak langsung masuk kode.

### Hasil R6 (4 Des 2026, Claude Code)

| Item | Hasil | File |
|---|---|---|
| **Simulasi difficulty Bab IV, state asli** | Simulasi baru memakai GameState sungguhan (BattleSession, 3 jurus aktif, Gema Takdir, perlengkapan peti Benteng, RNG ber-seed, 200 seed wajar + 200 percobaan pertama 30% aksi acak). Simulasi lama `varlgrim-balance` memakai party fiktif (Velthia 5 jurus, Yaric hanya Ground Slam, tanpa Gema), jadi angkanya tidak lagi mewakili game. | `tests/unit/revision01-r6-balance.test.ts` (baru), laporan `.dev-cache/r6-balance.json` |
| **Varlgrim disetel** | Sebelum: wajar 100%, **percobaan pertama 55,5%**, 23,7 ronde (di bawah target 75–90%). Grid HP×ATK (100 seed): HP 1240 → **1120** (ATK/MAG tetap) memberi **±81%** percobaan pertama, ±20,6 ronde. Kontrak meteor/Perlindungan tidak berubah (pemain terkuat tanpa Perlindungan tetap kalah di meteor pertama). | `combat/varlgrim.ts` |
| Tes `varlgrim-balance` (party fiktif) | Dua asersi dilonggarkan dengan alasan tercatat: L7 tanpa perlengkapan "selalu kalah" → "menang tipis / sering kalah" (L7 tidak terjangkau jalur normal, minimum L8); L8 ≤ L9 (bukan <) | `tests/unit/varlgrim-balance.test.ts` |
| **Chronolith: sengaja tidak diubah** | Jalur minimum (L4) 90% percobaan pertama (sesuai target). L5 (battle opsional diambil) ±100%. Grid HP 410–490 × ATK 39–45: setiap setelan yang menurunkan L5 ke ≤90% menjatuhkan jalur minimum ke 15–60% ("tebing" L4→L5). Pemain yang mengambil battle opsional memang pantas lebih mudah. | — |
| Musuh Benteng lain | Riftborn/Gravorn/pos jaga/uji Perlindungan/koridor: wajar 100%, percobaan pertama 98–100%, 5–8 ronde (Gravorn 8 = batu besar semi-boss) | — |
| Elit/kroco R5c | Tidak dinaikkan (catatan R5c: "bila GD ingin"; belum ada permintaan) | — |
| **Follower menumpuk dengan Yaric** (temuan audit screenshot Benteng: Velthia menempel di Arsip/Heart/Gema) | Saat pemain berbalik arah, titik jejak 22 px jatuh di tubuh pemain → follower berjalan "masuk". Fungsi murni `keepGap`: sasaran < 14 px dari pemain didorong ke tepi lingkar 14 px di sisi follower. Dipakai di semua follower: generik (`PartyFollowers`), Torvan Hutan Lama, Velthia Benteng. | `world/followTrail.ts`, `world/{PartyFollowers,Chapter2View,FortressView}.ts`, `tests/unit/revision01-r6.test.ts` (baru) |
| **Re-baseline e2e `phase8`** | `finishBattle` menekan Enter sampai dunia kembali (struk MENANG R2b berlangkah); cek "poin jurus" → cek maks 3 jurus aktif (K8); cek garis tanah memakai `groundY` (kaki terukur R2c; `debugState` battle kini melaporkannya); strategi battle memakai Gema Takdir + Pecah Zirah/Tebas Kembar (selaras simulasi R6). | `tests/e2e/phase8.mjs`, `scenes/BattleScene.ts` (debug saja) |
| **Playthrough penuh otomatis** | Skrip baru: Title → Mulai Baru → Bab I–III (identik R3) → Bab IV berjalan sungguhan (kurir, 6 battle, lentera, barak, segel, Arsip/Perlindungan, uji, jangkar, pintasan, checkpoint, Varlgrim, dua pengunci, Ruang Gema, Gerbang Luar) → Aveloria pascaruntuh → Ending sampai `game.complete`. `START=c4` untuk mulai dari akhir Bab III asli. `settle` menunggu transisi terbuka sebelum screenshot. | `tests/e2e/r6-full-playthrough-qa.mjs` (baru) |
| Tes flaky timeout | Audit per-piksel Velthia V3 memanggil `expect` per piksel (timeout 5 s saat CPU sibuk) → hitung dulu, satu assert. `testTimeout` vitest 5 s → 20 s (7 timeout palsu saat e2e berjalan bersamaan). | `tests/unit/revision01-r5.test.ts`, `vite.config.ts` |
| **Naskah** | Audit: pacing dialog Bab IV/Ending sudah berlapis (bukan adegan 4 baris); ejaan Derria benar di layar; "???" tidak relevan di Bab IV. Tiga usulan kecil opsional (pulang naik naga, Derria & kain pedagang, catatan Zira) → **draf menunggu GD**, belum masuk kode. | `docs/production/revision01/R6_NASKAH_DRAFT.md` (baru) |

**Audit visual (screenshot playthrough, `.dev-cache/test-artifacts/r6-playthrough/`):** Benteng, 6 battle Bab IV, Heart/menara runtuh, Ruang Gema, Aveloria pascaruntuh, dan 16 beat Ending tampil utuh tanpa layar kosong atau teks keluar bingkai. Lembar Ending: `.dev-cache/test-artifacts/r6_ending_sheet.png`. Balok ungu di screenshot Aula Lonceng = animasi transisi temporal yang belum selesai membuka (skrip kini menunggu transisi terbuka). Dua "calon teleport" di Benteng = pemain dikembalikan ke titik aman battle saat layar gelap (disengaja).

### Verifikasi
- `npm --prefix web run verify` exit 0: tsc 0 error, **84 file / 1771 tes** (baru: `revision01-r6-balance` 8, `revision01-r6` 3), build OK, privacy PASS 388 file.
- **Playthrough penuh otomatis Title → Ending** `node web/tests/e2e/r6-full-playthrough-qa.mjs`: **87/87 PASS**, 84/84 langkah cerita, 0 softlock, 0 error konsol/pageerror, ±17 menit, 16 beat Ending publik sampai `game.complete`. 19 "calon teleport" dipilah: perpindahan bab (Bab II mulai), adegan naga, adegan nama Yaric, audiensi Bab III, kembali dari battle Benteng, dan artefak sampling ±40–60 px saat lari (pola sama dengan baseline R3; tidak ada teleport baru). Run cepat `START=c4`: 33/33.
- **e2e `phase8` (Bab IV) re-baseline: 166/166 PASS** (1366 & 1920): Benteng penuh, 6 battle lewat UI, Varlgrim 3 fase + meteor + Perlindungan **menang di percobaan pertama** (metrik kekalahan semua 0), Heart, C4-07 verbatim, save/load, retry meteor & penuh, aksesibilitas goyang/kilat, battle berurutan, tanpa BGM.

### Belum beres / jujur
1. Varlgrim: angka simulasi, belum playtest manusia (phase8 memainkan Varlgrim lewat UI dengan strategi skrip dan menang di percobaan pertama di kedua resolusi).
2. Follower yang didorong `keepGap` tidak memakai collision (sama seperti sebelumnya, follower tidak bertabrakan), jadi di sudut sempit bisa menempel dinding sampai 14 px.
3. Dialog Bab IV tetap bernada berat/formal; pass gaya bahasa tidak dikerjakan tanpa keputusan GD.
4. Baris U1–U3 berstatus `source: 'R6'` (naskah disetujui GD); belum ada review visual manusia untuk sinematik naga pulang.
5. Ending privat (foto/pesan) tidak diuji (tidak ada data nyata; build publik melewati beat `memories`/`message` sesuai desain).

### Keputusan GD (4 Des): "setuju semua U1–U3, lalu commit dan push" → diimplementasikan
| Usulan | Implementasi | File |
|---|---|---|
| **U1** pulang naik Sayap Senja | Bila `r3.dragon_tamed`: Gerbang Luar → C4-07-GATE → 4 baris naga (persis draf) → Velthia naik (`dragon_board`) → sinematik jemput `dragonFlyBy(true)` → tiba di Aveloria dengan fly-by. Tanpa naga: perilaku lama | `dialogue/r6Lines.ts` (baru), `story/c4/fortress.ts`, `scenes/WorldScene.ts`, `world/FortressView.ts` |
| **U2** Derria & kain pedagang | Baris tambahan bila `r5c.bandit_done` | `dialogue/r6Lines.ts`, `story/c4/aveloriaC4.ts` |
| **U3** catatan Zira | Disisipkan di papan daftar sesudah baris pengamatan ke-3 (dua jalur: menutup bab & sesudahnya) | `dialogue/r6Lines.ts`, `story/c4/aveloriaC4.ts` |
| Tipe & QA | `source` dialog + `'R6'`; hook QA `chapter4(stage, battle, { dragon, bandit })`; playthrough mencatat ID baris dialog + cek U1–U3 | `dialogue/types.ts`, `src/main.ts`, `tests/e2e/r6-full-playthrough-qa.mjs` |
| Tes | `revision01-r6.test.ts` +4 tes U1–U3; `aveloria-c4-story` mengharapkan skrip papan R6 (perubahan disengaja) | `tests/unit/*` |

**Verifikasi akhir:** `verify` exit 0 — tsc 0 error, **84 file / 1775 tes**, build OK, privacy PASS 388 file. Browser `START=c4` (naga + bandit) **36/36 PASS**: R6-U1-01..04 diputar lalu terbang pulang, R6-U2-01, R6-U3-01, 0 softlock, 0 error konsol.

---

## Pasca-R6 — Analisis feedback GD (4 Des 2026, belum ada perubahan kode)

Feedback GD: ending "hilang"/error lewat Mode Developer; adegan jalan modern (tepi sungai) jelek, karakter & animasi jalan harus proper; nilai keseluruhan 7/10; world belum siap (pixel jelek, terasa tempelan); NPC tidak konsisten/kurang serius; Varlgrim battle blur & jelek; Velthia battle terlihat gendut, tidak sesuai dialog/potret; tiap battle perlu animasi serang bervariasi dan tidak terlalu cepat (musuh & party).

Temuan teknis (diuji headless, dev server lokal):
1. **Bug ending via F9 terkonfirmasi.** Preset `jump:ending` (`systems/DevMode.ts`) menjalankan state `era → complete` tanpa softlock, tetapi **render beku di satu bingkai tebing gelap** sepanjang semua beat (adegan sungai, pusaka, arsip tidak pernah tampil). Lompat dari dalam World memicu `TypeError: Cannot read properties of null (reading 'drawImage')` (Frame.updateUVs: tekstur canvas sudah dihancurkan). Playthrough normal (`r6-full-playthrough-qa`, `r6_ending_sheet.png`) tampil benar, jadi masalahnya ada di jalur Mode Developer → EndingScene (penghentian scene/tekstur di `DevMenuScene.ts:195`).
2. Adegan `walk` modern: dua siluet hitam polos, tanpa animasi jalan berarti (`ending/EndingArt.ts`).
3. Varlgrim battle `B04_BATTLE_V1` (176 px tinggi) diturunkan dari lukisan turnaround (`C04_TURNAROUND_SIDE.png`), bukan digambar 1:1, sehingga terlihat blur.
4. Velthia battle `C02_BATTLE_V3` diambil dari panel **depan** papan kostum lalu dipakai sebagai pose samping, jadi siluet gaun melebar dan tampak gendut.
5. Permintaan GD melampaui K1 ("tanpa redraw cast penuh"): Varlgrim, NPC, dan karakter modern butuh gambar ulang. Perlu keputusan GD untuk merevisi K1.

Usulan: 4 phase tambahan (R7–R10), dengan detail di jawaban sesi ini. Menunggu keputusan GD.

### Keputusan GD (4 Des 2026): "setuju, K1 dicabut"
- **K1 dicabut.** Redraw cast dan NPC kini diizinkan. Yaric tetap jadi patokan ukuran, outline, dan palet. Semua aset baru tetap NEEDS_REVIEW dan dicatat di `ASSET_INDEX.md`. Larangan menjalankan `web/scripts/author-nambo-pilot.py` tetap berlaku (pilot lama ditolak).
- **Phase revisi tambahan disetujui: 4 phase (R7–R10), R10 boleh dipecah R10a/R10b → total 4–5 sesi kerja.** Urutan:

| Phase | Isi | Status |
|---|---|---|
| **R7 Ending** | Perbaiki bug ending lewat Mode Developer (render beku + `drawImage` null); adegan jalan modern tepi sungai digambar ulang dengan dua karakter modern proper + animasi jalan 4–6 frame; rapikan adegan tebing & epilog | SELESAI (5 Des), di-commit & push (358c9e3) |
| **R8 Battle art & animasi** | Varlgrim battle digambar ulang 1:1 tanpa blur; Velthia battle dari pose samping, ramping sesuai potret/dialog; animasi serang ancang-ancang → kena → kembali untuk semua aktor; tiap musuh beberapa variasi serangan; tempo battle diperlambat | SELESAI (R8a–R8c, 5 Des), di-commit & push |
| **R9 NPC & pendukung** | Standar NPC tunggal (tinggi, outline, palet, jalan) lalu redraw semua warga Aveloria/Liora, pedagang, penjaga | SELESAI (5 Des), di-commit & push |
| **R10 World art pass** | Tileset hutan, Aveloria, Liora, Jalan Barat, interior, benteng disatukan bahasa visualnya + QA playthrough penuh (boleh R10a/R10b) | R10a SELESAI (5 Des, di-commit & push); R10b berikutnya |

---

## R7 — Ending (5 Des 2026): `SELESAI — di-commit & push atas instruksi GD (358c9e3, 5 Des), menunggu review GD`

Deliverable: (1) bug ending lewat Mode Developer, (2) adegan jalan modern dengan dua karakter proper + animasi jalan, (3) rapikan adegan tebing & epilog. Gate: verify hijau, ending via F9 menampilkan semua beat, screenshot diperiksa sendiri.

| Item | Hasil | File |
|---|---|---|
| **Bug ending F9 (akar masalah)** | Lompat preset hanya menghentikan daftar scene tetap; **Title** (ter-pause oleh overlay F9) tidak ikut dihentikan dan tetap dirender. EndingScene berada **di bawah** Title dalam urutan scene, jadi Ending berjalan sampai `complete` tetapi layar beku menampilkan Title yang meredup (tampak seperti "tebing gelap"). World/Battle kebetulan di atas Title sehingga tidak terlihat. Perbaikan: hentikan **semua** scene kecuali DevMenu/Transition/Boot. Error `drawImage null` lama tidak muncul lagi di 4 jalur uji. | `scenes/DevMenuScene.ts` |
| **Karakter modern** | Yudis & Saffa digambar dengan skill **pixel-art** (Construct; kepala/wajah blok tangan): sel 32×48 seperti Yaric, samping menghadap kanan, **6 frame jalan** (kontak → passing, badan naik 1 px → kontak cermin, lengan berayun, kuncir Saffa telat 1 frame) + idle + kedip. Yudis: poni, overshirt zaitun, kaos krem, jins, sneaker. Saffa: kuncir rendah, kardigan, rok teal, tas selempang. Fiktif, tanpa foto/kemiripan orang nyata. Saffa berjalan sedikit di belakang Yudis; kecepatan jalan diturunkan 0,075→0,038 px/ms agar kaki tidak meluncur. | `scripts/ending-art/modern_r7/*`, `public/assets/ending/modern_walk.png`, `ending/{artAssets,EndingArt}.ts`, `scenes/EndingScene.ts` |
| **Epilog awan** | Poligon putih/blob diganti formasi awan berarsir (4 tone dari awan lukisan tebing, tanpa outline): `cloud-path` = jalan setapak berkelok di langit kanan (versi pertama naik dari kastil dan terbaca seperti asap, sudah dipindah), `cloud-heart` = cincin + diagonal terputus (celah diperkecil agar tidak terbaca wajah), `silhouettes` = sprite Yudis & Saffa berwarna mauve + rim light di atas gugus awan berdasar rata, saling berhadapan. | `ending/EndingArt.ts` (`cloudForm`) |
| **To Be Continued** | Tidak lagi layar hitam: tebing yang sama meredup ke malam dengan pasangan duduk, teks tetap di kiri bawah. | `ending/EndingArt.ts` |
| **Privasi** | `modern_walk.png` dipin eksplisit (allowlist +1 entri, hash lain tidak berubah). Build publik 389 file PASS. | `scripts/approve-r5-assets.mjs`, `public-assets.allowlist.json` |

### Verifikasi
- `npm --prefix web run verify`: tsc 0 error, **85 file / 1779 tes** (baru `revision01-r7` 4), build OK, privacy PASS 389 file.
- **QA baru `node web/tests/e2e/r7-ending-qa.mjs`: 12/12 PASS**. F9 → Ending dari Title, dari World (Benteng), dari Battle Varlgrim, dan dari dalam Ending sendiri: semua sampai `complete`, **18/18 beat bergambar unik** (sebelum perbaikan: 1 gambar untuk 18 beat), 0 error konsol. `FROM=title` untuk run cepat. Screenshot: `.dev-cache/test-artifacts/r7/`.
- Regresi ending lama: phase10 **52/52**, phase9 **90/90**, ending-preview **9/9** (dev server).
- Review visual (lembar `.dev-cache/test-artifacts/r7/sheet_after.png`, `sheet_clouds2.png`, `modern_walk_preview_6x.png`).

### Belum beres / jujur
1. Art karakter modern **DRAFT / NEEDS_REVIEW**; 16–19 warna per frame (target skill 16). Gaya lebih bersih daripada Yaric (yang bertekstur lukisan); disengaja agar menyatu dengan latar modern, keputusan akhir di GD.
2. Wajah/pakaian Yudis & Saffa adalah tebakan umum yang fiktif; bila GD ingin ciri tertentu (warna rambut, pakaian), tinggal ubah `modern.py`.
3. Pose duduk tebing (Phase 10) dan latar lukisan tidak digambar ulang; hanya overlay awan dan beat To Be Continued yang dirapikan.
4. Di-commit & push 358c9e3 atas instruksi GD. Berikutnya: R8 battle art & animasi.

---

## R8 — Battle art & animasi (5 Des 2026): `SELESAI — di-commit & push atas instruksi GD, menunggu review GD`

Dipecah agar bisa diuji/direview per bagian:
- **R8a (sistem, kode)**: tempo diperlambat + profil gerak per aktor/jurus (ancang-ancang → kena → kembali), variasi gerak tiap musuh. **SELESAI**
- **R8b**: Velthia battle digambar ulang dari pose samping, ramping (skill pixel-art). **SELESAI**
- **R8c**: Varlgrim battle digambar ulang 1:1 tanpa blur (skill pixel-art). **SELESAI**

### R8a — profil gerak & tempo: `SELESAI`
| Item | Hasil | File |
|---|---|---|
| **Profil gerak** | Modul murni `motionFor(aktor, jurus)`: `lunge`, `dash` (cepat + bayangan sisa), `leap` (lompat melengkung 46 px, bayangan mengecil), `charge` (mundur + gemetar lalu serbu), `double` (dua tebasan, dampak di tebasan kedua), `cast` (maju selangkah lalu merapal), `shout`, `brace`, `stomp` (naik lalu hentak, goyang kecil bila Screen Shake aktif), `blink` (memudar-muncul). Antisipasi: condong ke belakang, gemetar, naik 3 px; **hanya translasi**, tanpa squash (skala non-bulat merusak baris piksel). Serangan dasar dibedakan per aktor (Hollowling lompat, Bandit Pisau/Rubah dash, Kepala Bandit/Chronolith serbu, dst.). | `combat/motion.ts` (baru) |
| **Jurus musuh yang dulu diam** | Jurus fisik kroco/R5c (`tebas_golok`, `gigitan`, `seruduk`, `cakar_senja`, `ayunan_lebar`, `pisau_beracun`, `tarikan_bayang`, `hantam_sumpah`) dulu jatuh ke cabang "non-serangan" (ganti pose di tempat); kini menerjang/lompat/serbu. Debuff/buff memakai gerak di tempat (rapal, teriak, bertahan, hentak, memudar). | `scenes/BattleScene.ts` (`animate`→`animateBody`, `windupMove`, `returnHome`, `castStep`, `inPlaceMove`, `settleHome`) |
| **Tempo** | Fase antisipasi/windup/reaksi/pemulihan/serah giliran ×1,25, eksekusi ×1,125; hitstop & konfirmasi tetap (pukulan tetap tegas). Meteor & Perlindungan tidak diubah (tersinkron VFX). Satu aksi musuh kini ±2–3,5 s. | `combat/motion.ts` (`tempoTimeline`), `BattleScene.act` |
| **Bug ditemukan & diperbaiki** | (1) `applyConditions` menimpa `y` semua aktor tiap frame → lompatan/naik/hentak tidak tampil; kini aktor yang bergerak (`inMotion`) dilewati. (2) Aura elit R5c mengikuti siluet pose idle → saat pose serang terlihat salah tempat; kini memudar halus di luar frame idle. | `scenes/BattleScene.ts` |
| **QA** | `motions` + `homes` di `debugState`. | `tests/e2e/r8a-motion-qa.mjs` (baru), `tests/unit/revision01-r8a.test.ts` (baru) |

**Verifikasi R8a:** `verify` 86 file / 1787 tes hijau, privacy PASS. **`r8a-motion-qa` 21/21**: 6 encounter (Hollowling Senja, Rubah Bayang, Kumbang+Briaroot, penyergapan bandit, Kepala Bandit, Wisplet Pucat), musuh benar-benar berpindah di layar (terjang ±250–330 px, lompat 45 px), 3–5 jenis gerak per encounter, semua aktor kembali tepat ke tempat (selain merunduk SPD↓ 2 px yang disengaja R2c), 0 error. Regresi: r2c 45/45, r2b-gate1 17/17, r2b-gate2 0 FAIL, r2d 8/8, r5 28/28. Screenshot: `.dev-cache/test-artifacts/r8a/`.

**Jujur:** Briaroot (tumbuhan) kini juga menyerbu saat serangan dasar (sebelumnya pun menerjang); bila GD ingin ia tetap berakar, ganti profil `M02` di `ATTACK_BY_ACTOR`. Tempo 1,25× adalah tebakan; mudah diubah di `TEMPO`.

### R8b — Velthia battle: `SELESAI`
| Item | Hasil | File |
|---|---|---|
| **Gambar ulang** | 13 pose dari **tampak samping** (V3 diambil dari panel depan → gaun melebar, "gendut"). Ramping, tinggi 88 px (Yaric 94), rambut cokelat-merah bergelombang bervolume, anting emas, kerah tinggi, bahu terbuka, capelet + jubah plum mengalir bertepi emas, bros, gaun A-line dengan panel krem & lipatan. Pose: idle a/b (napas, rambut bergoyang), antisipasi (tangan ke dada + cahaya), cast (lengan lurus), heal (dua tangan menengadah), shield (telapak menahan), summon (dua lengan ke atas), followthrough, recovery, hit_recoil (terdorong, mata terpejam), hit_recover, death_start (berlutut membungkuk, tangan ke lantai), defeated (rebah). | `scripts/battle-art/velthia_r8b/{velthia,build_frames}.py`, `public/assets/battle/C02_BATTLE_R8.*` |
| **Integrasi** | Key manifest `C02_BATTLE_V1` tetap; file ditukar ke R8 (indeks event cast tetap 3). Allowlist +2 entri. | `data/assetManifest.ts`, `scripts/approve-r5-assets.mjs` |
| **QA** | Unit `revision01-r8b` 4 tes (kontrak, alpha keras, tinggi 86–96 px, kaki tepat di pivot, 13 pose unik); `revision01-r5` disesuaikan (manifest kini R8). Browser `r8b-velthia-qa.mjs` **10/10** (1920 & 1366): Velthia di panggung Chronolith, menapak di garis lajurnya, giliran Velthia → pose cast tertangkap saat dimainkan, 0 error. Screenshot `.dev-cache/test-artifacts/r8b/`. | `tests/unit/revision01-r8b.test.ts`, `tests/e2e/r8b-velthia-qa.mjs` |

**Jujur:** iterasi 3 kali (v1 seperti tiang & wajah kosong → v2 rambut/jubah/rok → v3 wajah blok tangan + hidung dikecilkan). Tekstur lebih halus daripada Yaric (Yaric 41 warna bertekstur kuat); art tetap DRAFT. Kaki semula 1 px di bawah pivot, diperbaiki.

### R8c — Varlgrim battle: `SELESAI`
| Item | Hasil | File |
|---|---|---|
| **Gambar ulang 1:1** | 13 pose (V1 = turunan lukisan turnaround, blur & kaku; mati/KO hampir sama). Tinggi ±124 px (bos), mantel bertudung tebal bertepi perunggu, rambut panjang + janggut, tali dada bergesper, mantel panjang bersabuk, sepatu bot. Tongkat jadi prop terpisah: batang 5–6,5 px, kait **spiral** (±1,3 putaran), pita merah selalu menjuntai ke bawah. Pose: idle a/b, antisipasi (tongkat ditarik ke belakang), attack (ayunan mendatar), followthrough, recovery, hit_recoil/recover, death_start (berlutut satu kaki bertumpu tongkat), defeated (rebah + tongkat tergeletak), plant, raise, cast (tangan terulur, tongkat di tangan belakang). | `scripts/battle-art/varlgrim_r8c/{varlgrim,build_frames}.py`, `public/assets/battle/B04_BATTLE_R8.*` |
| **Integrasi** | Key manifest `B04_BATTLE_V1` tetap, sel/pivot/event sama dengan V1 (jarak berhenti Varlgrim di battle tidak perlu diubah). Allowlist +2. Tes Phase 8 disesuaikan (publicPath B04 → R8; file V1 tetap diuji). | `data/assetManifest.ts`, `tests/unit/battle-art-phase8.test.ts` |
| **QA** | Unit R8c 3 tes (kontrak sama V1, kunci khusus, alpha keras, 13 pose unik, tinggi 110–140 px, kaki di pivot, tidak terpotong). Browser `r8c-varlgrim-qa.mjs` **6/6** (1920 & 1366): Varlgrim menapak di garis tanahnya, antisipasi/plant/attack tertangkap saat dimainkan, 0 error. | `tests/unit/revision01-r8b.test.ts`, `tests/e2e/r8c-varlgrim-qa.mjs` |

**Iterasi jujur:** v1 tongkat terlalu tipis, kait seperti cincin lolipop, pita melayang lepas saat diayun, puncak tongkat terpotong pada `raise`, kait menutupi wajah → v2/v3 diperbaiki. Siluet tudung di atas kepala terbaca agak runcing (sesuai turnaround yang bertudung); wajah kecil seperti Yaric. Art tetap DRAFT.

### Verifikasi R8 keseluruhan
- `verify`: **87 file / 1794 tes** hijau, privacy PASS 393 file.
- Browser: r8a 21/21, r8b 10/10, r8c 6/6; regresi r2c 45/45, r2b-gate1 17/17, r2b-gate2 0 FAIL, r2d 8/8, r5 28/28. **phase8 (Bab IV + Varlgrim 3 fase lewat UI, build R8): 166/166 lulus.**
- Commit: c02035d (5 Des).

---

## R9 — NPC & pendukung (5 Des 2026): `SELESAI — di-commit & push atas instruksi GD, menunggu review GD`

| Item | Hasil | File |
|---|---|---|
| **Standar NPC tunggal** | Diukur dari cast bernama: sel 32×48, kaki baris 46, dewasa 42–46 px, anak 30–36 px, kepala chibi ±35%, outline #1c1315, cahaya kiri-atas, 3 tone/material, 3 arah, idle 2 (kaki diam) + jalan 4 + aktivitas; siluet profesi wajib terbaca. | `docs/production/revision01/R9_NPC_STANDARD.md` (baru) |
| **Warga Bab I–II** | 23 varian / 446 frame digambar ulang dengan skill pixel-art (dulu: satu templat tubuh balok, kepala kotak, lengan tongkat). Penjaga helm+tombak, pengintai, bijak bertudung+janggut+tongkat, pedagang/penjual/roti/penginapan bercelemek, kuli + peti, penyapu, petani/tukang kebun bercangkul, penimba sumur, penjemur, anak-anak, warga Liora, bandit (ikat kepala/masker). Nama frame & ukuran atlas sama → runtime tidak berubah. | `scripts/town-art/residents_r9/{townsfolk,build_atlas}.py`, `public/assets/environment/town/town_residents_atlas.*` |
| **Warga krisis Bab III** | 9 varian / 162 sel `cit_*` diganti di tempat (karung di bahu, sapu, bangsawan berjubah bertepi emas); prop krisis tidak disentuh. | `scripts/town-art/residents_r9/{patch_crisis,apply}.py`, `town_crisis_atlas.png` |
| **Pengaman pipeline** | `gen-town-art.mjs residents` berhenti dengan pesan (generator R5b menimpa art baru; `--legacy-r5b` bila sengaja); target `crisis` memberi peringatan; `assets:phase10` kini memanggil `apply.py` (lewati dengan peringatan bila kit skill tidak ada di mesin). | `scripts/gen-town-art.mjs`, `package.json` |
| **QA** | Hook diagnostik `__tfbt.residents()`. Unit `revision01-r9` 3 tes (generator R9, 446 frame kontrak, tinggi dewasa/anak, kaki baris 46, outline standar); tes aset lama `aveloria-crisis-assets` & `revision01-r5b` lolos tanpa diubah (tepi sel kosong, idle kaki diam, anak ≤36 px). Browser `r9-residents-qa.mjs` **8/8** (dev server): Aveloria 10 warga & Liora 13 warga dirender + beranimasi, frame sesuai kontrak, Bab III krisis termuat, 0 error. | `src/main.ts`, `tests/unit/revision01-r9.test.ts`, `tests/e2e/r9-residents-qa.mjs` |

**Verifikasi:** `verify` **88 file / 1797 tes** hijau, privacy PASS 393 file. Screenshot `.dev-cache/test-artifacts/r9/`.

**Jujur:** iterasi 2 kali (v1 terlalu lebar/gemuk & datar → dipersempit + detail kerah/kancing/lipatan; tampak belakang helm memperlihatkan kulit → ditutup rambut). Warga masih lebih bersih/datar daripada cast bernama (cast bertekstur lukisan; warga sengaja tanpa derau agar tidak "mendidih" saat berjalan). Cast bernama tidak digambar ulang (patokan standar; Derria tidak diubah). Atlas `characters/C0x` dan NPC interior bernama tidak disentuh. Berikutnya R10 (world art pass).

---

## R10 — World art pass (mulai 5 Des 2026): `R10a SELESAI (di-commit & push); R10b SELESAI — di-commit & push atas instruksi GD (bc24905), menunggu review GD`

### Audit visual (sebelum mengubah apa pun)
Skrip `web/tests/e2e/r10-audit.mjs` (dev server; F9 ke 9 area, screenshot spawn + 3 titik pijak tersebar). Lembar: `.dev-cache/test-artifacts/r10-audit/sheet_A.png`, `sheet_B.png`. Sumber kesan "tempelan":
1. **Jalan Barat** (terparah): tanah dilukis runtime dengan noise + dither Bayer → berderau & buram; area luar padang diisi 3 warna hutan gelap → **blok hitam persegi** di bawah barisan pohon; jalan = pita cokelat rata tanpa tepi; padang kosong.
2. **Liora**: ramp rumput limau kekuningan, berbeda dari hijau kebiruan Hutan 1 / Jalan Barat / Aveloria yang bersambung langsung.
3. Tepi Hutan: tanah lapang berbentuk gumpalan = arena Mournfang (bekas pertarungan, disengaja) → tidak diubah.
4. Hutan 1, Aveloria, Hutan Lama (suasana teal sengaja berbeda), Kuil, Benteng: konsisten di dalam areanya.

### R10a — tanah luar ruang disatukan
| Item | Hasil | File |
|---|---|---|
| **Jalan Barat dipanggang** | Generator baru dengan `GroundKit` + palet Hutan 1: rumput terposterisasi bergumpal menurut cahaya (padang terang → gradasi lembut ke lantai hutan teduh, tanpa tepi keras), jalan bertepi bergelombang dengan jejak roda/kerikil/kubangan, pelataran api terinjak, dataran batu Tebing Angin + muka tebing, jumput rumput, bunga bergerombol, serasah, bayangan semua pohon/prop. Pelukis runtime lama dihapus. | `scripts/gen-west-road-art.mjs` (baru), `public/assets/environment/west_road/ground.png` (baru), `world/westRoad.ts`, `data/environmentAssets.ts` |
| **Geometri dipisah** | Konstanta, jalur, area pijak, prop Jalan Barat dipindah ke modul bersama (pola Liora R5d) supaya generator Node memakainya; `westRoad.ts` mengekspor ulang (pemakai lain tidak berubah). | `data/maps/westRoad.map.{mjs,d.mts}` (baru) |
| **Liora** | Ramp `grass`/`leaf` dipindah ke keluarga hijau hutan; tanah & atlas dipanggang ulang (generator deterministik, dicek sebelum perubahan). | `scripts/town-art/lio-sprites.mjs`, `liora_ground.png`, `liora_atlas.*` |
| **Allowlist** | +4 path (west_road ground, liora ground/atlas). | `scripts/approve-r5-assets.mjs` |

**Verifikasi R10a:** `verify` **89 file / 1802 tes**, privacy PASS 394 file; unit baru `revision01-r10` 5 tes (ukuran, palet tertutup ≤64 warna dengan ramp Hutan 1, piksel sangat gelap <1% & tanpa `#0d1a11`, tanpa pola dither, Liora tanpa hijau limau lama); browser `r3-qa` **22/22** (Jalan Barat, perpindahan area dua arah, naga), `r9-residents-qa` 8/8. Screenshot sebelum/sesudah: `.dev-cache/test-artifacts/r10a-west/compare*.png`, `r10a-liora/compare.png`.

**Berikutnya R10b:** interior (Liora 7 rumah, Aveloria 4 bangunan + istana) dan benteng disatukan, lalu **QA playthrough penuh** Title → Ending (`r6-full-playthrough-qa.mjs`) + regresi semua suite aktif.

### R10b — interior & benteng disatukan (5 Des 2026): `SELESAI — di-commit & push (bc24905), menunggu review GD`
Audit dulu (`web/tests/e2e/r10b-audit.mjs`, dev server; 11 interior dimasuki lewat pintu + 8 titik benteng; screenshot `.dev-cache/test-artifacts/r10b-audit/` sebelum, `r10b-after/` sesudah):
- **Interior** (terparah): lantai/dinding dilukis kanvas runtime dengan noise per piksel, kasur/tungku/karpet/keset = kotak `Graphics` polos, berkas cahaya gradasi halus, ruangan tanpa bingkai dinding, 7 rumah Liora memakai tata letak `home()` yang sama persis.
- **Benteng**: lantai sudah dipanggang & konsisten; tutup dinding = pita lavender rata `#6d7189` berkisi + bibir `#9296ac` (terbaca seperti UI).

| Item | Hasil | File |
|---|---|---|
| **Latar ruangan dipanggang** | 3 gaya (kayu Liora, plester setengah-kayu Aveloria, batu arsip), 416×288, ≤27 warna: papan/ubin berselang bertone rata, dinding per gaya + lis bawah, gorden, tutup dinding samping & depan, celah pintu + keset + ambang, berkas cahaya jendela bertangga keras. Pelukis kanvas runtime + `procBed/procHearth`/karpet `Graphics` dihapus. | `scripts/interior-art/r10b/build.py` (baru), `public/assets/environment/interior/room_*.png` |
| **Atlas perabot (skill pixel-art, Construct)** | 19 frame: kasur ×3 warna (bantal ganda, lipatan, tambalan), tungku batu + cerek + **api 3 frame beranimasi**, karpet ×3, oven roti kubah, alat tenun, lemari ×2, pot tanaman, meja bundar + bangku, rak ramuan, rak jaring. Outline/ramp kayu = atlas kota. Jalur concept tidak dipakai. | `scripts/interior-art/r10b/{props,preview_props}.py`, `interior/interior_props.{png,json}` |
| **Tata letak per rumah** | 11 ruangan kini berbeda: pembuat roti (oven), penenun (alat tenun; gaya dipindah ke plester agar sebahasa Aveloria), penginapan (meja panjang digeser agar tidak menimpa tungku), arsip (karpet + kursi Azie), Zira (meja teh bundar, kursi adegan teh R4 tetap di 160/256), petani, penjaga, keluarga penebang (2 kasur), pencari ikan (rak jaring), peternak, tabib (rak ramuan). Perabot tinggi diletakkan di antara jendela. Area pijak mengikuti gambar (`ROOM_WALK`: tutup samping 16 px, dinding depan y 278 + celah pintu). | `world/interiors.ts`, `scenes/InteriorScene.ts`, `data/environmentAssets.ts` |
| **Baris periksa baru (DRAFT_IMPL)** | oven (Pembuat Roti), alat tenun (Penenun), jerami benih (Petani), kayu bakar (Penebang), rak jaring (Pencari Ikan). Baris lama tidak diubah. | `world/interiors.ts` |
| **Tutup dinding benteng** | Batu penutup slate berselang dengan bevel kiri-atas, bibir 2 px tone 4 (bukan putih kebiruan). Share `#6d7189` 5,5% → 1,5%. Atlas prop benteng byte-identik. | `scripts/gen-fortress-art.mjs`, `fortress/ground.png` |
| **Allowlist** | +6 path (3 latar, atlas png/json, fortress ground). | `scripts/approve-r5-assets.mjs` |
| **Tes** | Unit baru `revision01-r10b` 7 tes (terdaftar di Boot, ukuran/alfa/palet ≤40 & lantai rata >85% tetangga sama, alfa keras + pivot, semua perabot punya frame atlas, 7 rumah Liora tidak kembar, perabot tinggi tidak menutup jendela, tutup benteng). `revision01-r3c` memakai `ROOM_WALK` (perabot periksa & NPC tetap terjangkau). | `tests/unit/revision01-r10b.test.ts`, `revision01-r3c.test.ts` |

**Verifikasi R10b:** `verify` **90 file / 1809 tes** hijau, privacy PASS 399 file. Browser: audit 11/11 interior dimasuki tanpa frame hilang, 0 error; `r5d-qa` **10/10**, `r3-qa` **22/22**, `phase8` (Bab IV + Varlgrim 3 fase, build R10b) **166/166**; **playthrough penuh Title → Ending `r6-full-playthrough-qa` 89/89** (84/84 langkah termasuk adegan teh Zira di interior baru, 0 softlock, 0 error konsol, ±17 menit).

**R10 selesai → Revisi lanjutan R7–R10 selesai.** Commit: bc24905 (5 Des, atas instruksi GD).

**Jujur:** perabot masih lebih bersih/datar daripada cast bernama (sengaja sebahasa atlas kota yang flat); ruang tengah-bawah beberapa rumah masih agak lapang; kursi/meja Aveloria memakai atlas kota lama. Tidak ada review GD atas art ini.


---

## R11 (usulan nama) — Art battle elegan: Velthia, Varlgrim, bandit (5 Des 2026, Claude Code): `CHECKPOINT DESAIN IDLE — menunggu review GD, BELUM MASUK GAME, belum di-commit`

**Instruksi GD:** fokus desain piksel battle bandit, Varlgrim, Velthia — belum setara Yaric/Nambo, harus terasa piksel bagus & elegan. Skill `pixel-art` dipanggil (jalur Construct; Codex image gen tidak terpasang → jalur concept tidak dipakai).

**Diagnosis (lembar banding vs Yaric):** Velthia R8 = tiang profil samping, wajah kosong, jubah slab; Varlgrim R8 = gumpalan cokelat satu nilai, **tudung karung menutupi wajah padahal turnaround C04 berambut panjang + janggut tanpa tudung**; bandit R5c = badan balok, wajah keruh, derau bintik berlebih.

**Pendekatan baru (pipeline `web/scripts/battle-art/elegan_r11/`):**
- `curves.py` siluet kurva Catmull-Rom (bukan poligon bersudut); `fabric.py` pelukis lipatan kain (pita cos dari titik gantung, ujung bergelombang, cahaya kiri-atas, ramp palet tertutup), `hem_trim` tepi emas mengikuti hem, `hair_paint` helai bergelombang + uban, `texture` tekstur gugus 1×2 (rendah untuk Velthia, sedang untuk bandit); `banditkit.py` bayangan otot silinder + `reapply` detail setelah pelukis; `render.py`.
- Kepala, wajah, tangan, kepalan digambar **per piksel** sebagai blok teks.

| Karakter | Desain idle baru | File |
|---|---|---|
| **Velthia (C02)** | 3/4 menghadap kiri seperti Yaric; siluet segitiga (mantel plum mengalir ke kanan-belakang, hem bergelombang bertepi emas), rambut auburn bergelombang bervolume, wajah dewasa (mata, alis, bibir), anting emas, kerah tinggi emas, bahu terbuka, capelet berujung V bertepi emas, sabuk bros, panel krem bergaris emas, tangan bertaut. 23 warna, tinggi 94. | `elegan_r11/velthia.py` |
| **Varlgrim (B04)** | Sesuai turnaround: rambut panjang bergelombang cokelat beruban (tanpa tudung), wajah tegas (alis tebal, mata cekung, hidung besar), kumis + janggut beruban, capelet hangat bertepi perunggu + gesper, mantel arang berkancing dengan belahan & tepi perunggu, sabuk, kepalan menggenggam tongkat, kait spiral menghadap musuh + pita merah, serat kayu berpilin. Nilai per material dipisah (tidak lumpur). 35 warna, ±126 px. | `elegan_r11/varlgrim.py` |
| **M07 Bandit Golok** | Si Badak dipertahankan; kepala per piksel (ikat kepala, alis, rahang kotak, cambang, luka), lengan kekar bervolume, syal merah geng berkibar (memecah siluet kotak), bandolier berpaku kuningan, kantong, tambalan lutut, kuda-kuda lebih lebar, palet kulit lebih gelap. | `elegan_r11/bandit_golok.py` |
| **M08 Bandit Pisau** | Penerjang rendah; mata tajam bersorot + alis miring, masker merah, ekor kuda berkibar, tudung abu-hijau (nilai dingin, beda dari M07), torso ramping, selempang, dua pisau terbalik. | `elegan_r11/bandit_pisau.py` |
| **M09 Kepala Bandit** | Mantel bangsawan curian merah tua bertepi & berkancing kuningan pudar, kerah bulu bergumpal, berewok, luka melintang mata, anting emas, rambut diikat, berkacak pinggang, pedang lengkung berpelindung kuningan. | `elegan_r11/bandit_kepala.py` |

**Bukti:** lembar review `docs/production/revision01/r11/R11_REVIEW_SHEET.png` (atas baru, bawah lama, Yaric di kiri), pratinjau panggung 3× `r11/R11_BATTLE_MOCK.png`. Sprite text + PNG 1× (`grid.py render` lolos: tepi keras, palet tertutup; piksel tunggal = mata/sorot/tekstur) di `elegan_r11/src/{C02,B04,M07,M08,M09}_idle.*`. Cara render: lihat `elegan_r11/README.md`.

**Belum dikerjakan (setelah GD setuju desain):** 13 pose per karakter (napas, ancang-ancang, serang/cast, kena, tumbang, dst.) dari fungsi pose yang sama, atlas runtime dengan key manifest lama (`C02_BATTLE_V1`, `B04_BATTLE_V1`, `M07–M09_BATTLE_R5C`), pivot (Velthia & Varlgrim saat ini 1 px di bawah pivot → digeser saat atlas dibuat), tes unit/e2e, `ASSET_INDEX.md`, allowlist.

**Jujur:** Velthia lebih bersih/halus daripada Yaric (tekstur sengaja rendah; versi bertekstur tinggi terlihat berbintik); wajah Varlgrim agak terang dibanding tubuh gelapnya; torso M08 masih agak kotak; lengan berkacak pinggang M09 terbaca lemah. Tidak ada fresh-eyes subagent (tidak diminta); kritik dilakukan sendiri lewat lembar banding.

### R11b — Velthia mengikuti potret dialog (5 Des 2026): `CHECKPOINT — menunggu review GD, belum masuk game, belum di-commit`
**Keputusan GD:** desain idle R11 lain ditahan; "benerin Velthia dulu" — wajahnya harus seperti potret dialog (`portraits_hd/C02_*`) dalam bentuk piksel.

**Selisih R11 vs potret yang diperbaiki:** rambut ikal spiral → bob pendek acak bervolume (belahan kiri, poni menyapu diagonal, helai mencuat); wajah imut/profil → wajah dewasa frontal-3/4, mata setengah terpejam beriris amber, alis melengkung, bibir mawar dengan sudut senyum, dagu runcing; kulit pucat → hangat; anting titik → anting gantung emas bertingkat; kerah emas polos → kerah mandarin plum bertepi emas dengan bukaan leher; capelet V simetris → capelet tersampir di **bahu jauh** (potret dicerminkan karena battle menghadap kiri) dengan bros bundar, bahu dekat terbuka, garis leher V bertepi emas; rambut mahoni lebih hangat.

**Cara:** kepala potret dicerminkan & diturunkan ke 28×24 sebagai panduan siluet/letak (konversi langsung membuang mata — garis potret lebih tipis dari 1 piksel), lalu digambar ulang per piksel (`elegan_r11/velthia_head3.py`; percobaan `velthia_head.py`/`velthia_head2.py` disimpan sebagai riwayat); volume rambut = perpanjangan siluet per baris yang menyatu (bukan piksel melayang). Badan atas: `BODY_ROWS` di `velthia.py`.

**Bukti:** `docs/production/revision01/r11/R11B_VELTHIA_POTRET.png` (atas: Yaric | baru | R8; bawah: kepala 8× vs potret dicerminkan). Sprite text `elegan_r11/src/C02_idle.txt` diperbarui.

**Jujur:** di 22 px tinggi kepala, fitur potret (garis kelopak, sorot iris) hanya bisa didekati; wajah masih lebih polos dari potret. Badan bawah (mantel, panel krem) belum disentuh di R11b.

### R11c — Velthia battle dari paket sprite GD + animasi multi-frame (6 Des 2026): `SELESAI — di-commit & push atas instruksi GD, menunggu review GD`
**Instruksi GD:** pakai sprite Velthia buatan GD (`web/public/assets/sprite/velthia`), masukkan ke battle dengan animasi, lalu commit & push.

| Item | Hasil | File |
|---|---|---|
| **Paket sumber** | 52 file (sheet asli + frame `_8X` per animasi + README) dipindah apa adanya ke folder sumber non-publik — di `web/public` akan ikut build publik & menggagalkan penjaga allowlist | `assets/characters/C02_Velthia/r11c_gd_pack/` |
| **Pengolahan** | `_8X` diturunkan 1:8 (tanpa kehilangan) → grid tetap 1,82 px sumber/piksel (tinggi ±95 dgn tinta, Yaric 94; jangkar kaki per grup → tanpa getar) → latar hitam via flood fill dari tepi (garis gelap internal tetap) → palet bersama 64 warna → komponen badan terbesar → tinta 1 px → kaki di pivot (58,108). 32 frame dipakai. | `web/scripts/battle-art/velthia_r11c/{extract,build_atlas}.py`, `public/assets/battle/C02_BATTLE_R11.{png,json}` |
| **Frame tidak dipakai** | cast 4–5, attack 4–5, skill 1–5: efek sihir menempel di tangan, pendar redupnya tak terpisahkan dari bayangan rambut/kain (percobaan pembuangan warna & geometris meninggalkan lubang). Efek battle tetap dari sistem VFX game. | — |
| **Animasi** | `sequences` di JSON atlas: napas idle 4 frame (240 ms/frame), siap (ready 1–2), rapal (cast 1–3), heal, summon, shield, special & serang (attack 1–3, dampak di frame 3), followthrough, pemulihan (cast 6–7), kena (hit 2–3 → 4), tumbang (KO 1–4 → 5), **menang** (victory 1–5, baru: diputar saat battle dimenangkan) | `combat/BattleAtlas.ts` (`expandFrames`, `idleLoop`), `scenes/BattleScene.ts` (`play`, napas idle, pose menang) |
| **Kompatibilitas** | Kunci manifest `C02_BATTLE_V1` & semua kunci pose lama tetap; atlas tanpa `sequences` berperilaku persis seperti dulu (dampak/onFrame tetap sekali per kunci). R8 & V3 tetap di repo. | `data/assetManifest.ts`, `scripts/approve-r5-assets.mjs` (+2 path) |
| **Tes** | Unit baru `revision01-r11c` 5 tes; `revision01-r5`/`r8b` disesuaikan (manifest kini R11); e2e `r8b-velthia-qa` membaca indeks pose dari atlas aktif (dulu dikunci '3'). | `tests/unit/revision01-r11c.test.ts`, `tests/e2e/r8b-velthia-qa.mjs` |

**Verifikasi:** `verify` **91 file / 1814 tes** hijau, build OK, privacy PASS 401 file. Browser: `r8b-velthia-qa` **10/10** (1920 & 1366: menapak di lajur, giliran Velthia → pose serang tertangkap, 0 error), regresi `r8a-motion-qa` **21/21**. Screenshot: `.dev-cache/test-artifacts/r8b/`.

**Jujur:** paket = gambar generator (README-nya sendiri menyebut referensi), jadi hasil konversi mewarisi kelembutan/derau sumber; animasi skill memakai pose rapal/dorong tangan karena frame skill aslinya tertutup lingkaran sihir. Desain idle R11 lain (Varlgrim/bandit, `elegan_r11/`) ikut di-commit sebagai draf, belum masuk game.

### R11d — Varlgrim + bandit dari paket sprite GD, outline tipis, efek battle skill pixelfx (6 Des 2026): `SELESAI — di-commit & push atas instruksi GD, menunggu review GD`
**Instruksi GD:** masukkan sprite Varlgrim (`assets/characters/C04_Varlgrim/valgrimpix`) dan bandit (`assets/characters/BANDITS`) ke battle beranimasi; outline item Velthia/Varlgrim/bandit jangan terlalu tebal; efek pakai skill (pixelfx), halus; tanpa bug; langsung commit & push.

| Item | Hasil | File |
|---|---|---|
| **Pengolah generik paket** | Strip `_4X/_2X` = potongan persis sheet → diturunkan 1:k; figur dipotong ulang lewat celah kolom (README paket: potongan sama-lebar hanya perkiraan); latar = bukan inti terang (+1 px garis luar; garis figur lebih gelap dari latar sheet); grid tetap; jangkar pusat torso per frame; pose lebar digeser masuk sel; palet bersama 64; kaki di pivot | `web/scripts/battle-art/gdpack/{gdpack,packs,build_r11d,probe}.py` |
| **Outline tipis menyatu** | Tinta hanya di tepi yang belum gelap, warna = tetangga ×0,42 (dulu cincin hitam penuh di luar garis gelap sumber → efektif 2 px pekat). Velthia dibangun ulang dengan cara yang sama | `gdpack.soft_outline`, `velthia_r11c/extract.py`, `C02_BATTLE_R11` |
| **Varlgrim** | 19 frame (idle 4, summon 1–3, meteor-cast 1–2, impact 1, nova 1, hit 3, defeat 5), skala 1,2 (±125 px), sel 208×176 lama, sekuens: napas, antisipasi, serang (dorong tongkat), cast, plant, raise, special, kena, tumbang | `public/assets/battle/B04_BATTLE_R11.*`, `data/assetManifest.ts` |
| **Bandit** | M07 Bandit Golok = brute berkapak, M08 Bandit Pisau = duelist belati ganda, M09 Kepala Bandit = pemanah; 18/18/17 frame, skala 1,18 (±88 px), sel 144×96 (jejak senjata di frame serang), key texture `<id>_BATTLE_R5C` tetap | `public/assets/battle/M07..M09_BATTLE_R11.*`, `data/r5cAssets.ts` |
| **Kepala Bandit pemanah** | attack & Ayunan Lebar ditembakkan di tempat (panah ke tiap sasaran, dampak sinkron dengan kedatangan panah); telegraf "mengangkat golok besarnya" → "menarik beberapa anak panah… hujan panah"; log serangan dasar "tembakan panah" (Velthia: "bolt sihir") | `combat/motion.ts`, `combat/BattleEngine.ts`, `scenes/BattleScene.ts` |
| **Efek skill pixelfx** | 11 sheet (pendar transparan, 15–30 fps): Velthia bolt mawar terbang + letupan, heal (lingkar cahaya lantai), perisai cahaya (×2), bunga penyembuh; Varlgrim ledakan api pada pukulan/serangan/meteor + cincin api di lantai party saat meteor jatuh; brute kilatan ember besar, duelist dua percikan baja, archer panah terbang + percikan. Pemutar sendiri `PixelFx` (kamera panggung depth 10, flip, skala bulat, proyektil tanpa rotasi, dibersihkan saat battle ditutup), terpisah dari atlas Vfx lama | `scripts/vfx/pixelfx_r11d.mjs`, `public/assets/vfx/pfx/*`, `vfx/{PixelFx,pixelFxTiming,pixelFxSheets}.ts`, `scenes/{BootScene,BattleScene}.ts` |
| **Tes** | Unit baru `revision01-r11d` 16 tes (wiring, alpha keras, sekuens, kaki di pivot, tidak terpotong tepi sel, tinggi, napas 4 frame, archer tidak menerjang, registry pixelfx); `r8a`/`phase8`/`r8b` disesuaikan (Varlgrim kini R11, M09 penyerang jarak jauh seperti Wisplet). Tes baru langsung menangkap pose rebah/tebasan yang terpotong tepi sel → diperbaiki. | `tests/unit/revision01-r11d.test.ts`, `tests/e2e/r11d-fx-shots.mjs` |

**Verifikasi:** `verify` **92 file / 1830 tes** hijau, build OK, privacy PASS 431 file. Browser: **`phase8` 166/166** (Bab IV + Varlgrim 3 fase, meteor, Perlindungan lewat UI), `r8a-motion-qa` **21/21** (termasuk penyergapan bandit & Kepala Bandit), `r5-qa` **28/28** (event bandit penuh), `r8b-velthia-qa` **10/10**, `r8c-varlgrim-qa` **6/6**, `r11d-fx-shots` 112 screenshot 0 error (efek tampil: `.dev-cache/test-artifacts/r11d/`).

**Bug sendiri yang tertangkap & diperbaiki:** komentar `//` di tengah baris `motion.ts` sempat mengomentari profil `tegak_kuda`/`seruduk` (tes R8a gagal → dipindah); jangkar horizontal per-animasi membuat sebagian frame keluar sel (semua dijangkar ulang per figur); pose rebah Varlgrim lebih lebar dari sel (skala 1,1 → 1,2 + geser masuk).

**Jujur:** nama musuh tidak diubah (Bandit Golok kini berkapak); paket generator → konversi mewarisi kelembutan sumber; frame berefek menempel tidak dipakai (efeknya diganti pixelfx); efek temporal Varlgrim lama (segel, ikatan waktu, distorsi) tetap memakai Vfx lama.

### R11d fix — latar/outline hitam di sprite paket GD + ukuran Velthia (6 Des 2026): `SELESAI — di-commit & push atas instruksi GD`
**Keluhan GD (screenshot battle Varlgrim):** ada bercak hitam di Varlgrim (kaki, celah tongkat-badan, jubah), outline hitam tebal; Velthia kebesaran dibanding Yaric.

| Penyebab | Perbaikan | File |
|---|---|---|
| Latar: tepi 1 px di sekitar inti terang diambil apa pun warnanya + `fill_holes` penuh → celah latar hitam yang terjepit (tongkat/lengan/jubah) ikut jadi sprite | Tepi hanya diambil bila lebih gelap dari latar (garis asli); lubang diisi hanya bila ≤ 3–6 px → celah transparan | `gdpack.bg_mask`, `gdpack.largest` |
| Bandit: kain gelap hampir seterang latar → terbuang oleh ambang terang | Mode `local`: acuan latar = interpolasi tepi atas–bawah strip (banner emas di baris atas diabaikan per kolom), kantong latar terjepit dibuang dengan toleransi ketat | `gdpack.bg_mask_local`, `packs.py` |
| Garis luar sumber hitam pekat di tepi siluet | Tepi siluet yang hitam diwarnai dari warna badan terang di sekitarnya ×0,55 (2 lapis), lalu outline tipis berwarna | `gdpack.tint_dark_edges` |
| Batang hitam padat menempel di tebasan kapak (sambungan sheet) & kerikil lepas | Gumpalan hampir hitam ramping/padat yang kelilingnya terbuka dibuang; komponen lepas < 5% badan dibuang | `gdpack.drop_dark_bars` |
| Velthia: kantong hitam terjepit + skala ±93 px di lajur belakang terlihat lebih besar dari Yaric | Kantong hitam ≥ 10 px = latar, lubang besar tidak diisi, tepi gelap diwarnai; skala 1,82 → 2,06 (±83 px) | `velthia_r11c/extract.py` |

**Porsi piksel hampir hitam (frame idle):** Varlgrim 34% → **8,7%**, bandit 25–27% → **14–19%** (berpakaian gelap), Velthia 14,5% → **5,6%** (Yaric 10,9%). Dijaga tes baru di `revision01-r11d`.

**Verifikasi:** `verify` **92 file / 1831 tes** hijau, privacy PASS; browser `r8b-velthia` 10/10, `r8c-varlgrim` 6/6, `r5-qa` 28/28, `r8a-motion` 19/20 lalu ulang 10/10 (gagal pertama = Wisplet elit kebetulan acak memakai 1 jenis jurus; musuh itu tidak disentuh).

### R11e — Varlgrim & bandit jernih (1:1), shortcut F9 battle bandit, tempo animasi, efek lebih megah (6 Des 2026): `SELESAI — di-commit & push atas instruksi GD`
**Keluhan GD:** Varlgrim masih buram, tepi belum jernih, bolong-bolong; bandit juga. Minta shortcut battle bandit di F9; animasi Varlgrim/bandit jangan kelambatan, serangan jangan kecepetan; efek harus megah dan terlihat.

| Item | Hasil | File |
|---|---|---|
| **Bolong** | Penyebab: ambang terang memakan jubah/kain gelap yang nilainya mirip latar sheet. Varlgrim kini memakai masker latar lokal (jarak warna ke latar bergradasi + kantong terjepit), seperti bandit → siluet utuh, celah kait tongkat tetap transparan | `gdpack.bg_mask_local`, `packs.py` |
| **Buram** | Penyebab: diperkecil non-bulat (1,2 / 1,18) → piksel tercampur. Kini **skala asli 1:1 tanpa resampling**, palet 40: Varlgrim ±150 px (sel 256×176, pivot 112,171), bandit ±102–106 px (sel 176×112, pivot 66,110). Pose impact Varlgrim (menempel meteor) tidak dipakai; raise = summon 3 | `build_r11d.py`, `data/assetManifest.ts`, `data/r5cAssets.ts` |
| **Sisa hitam** | Pendar/latar terjebak hampir hitam yang kelilingnya terbuka dibuang apa pun bentuknya (kait tongkat, sela tangan-tongkat, sisi dalam tebasan); tepi siluet hitam diwarnai; outline tipis berwarna | `gdpack.drop_dark_bars` |
| **Titik bidik efek** | `center()` kini = pivot kaki + separuh tinggi opak idle (dulu pusat kotak sel → bergeser saat sel melebar) | `scenes/BattleScene.ts` |
| **Shortcut F9** | `Lompat: Bab II · Battle Bandit (Golok + Pisau)` dan `Lompat: Bab II · Battle Kepala Bandit (Pemanah)` (party Yaric+Torvan, kembali ke Jalan Barat) | `systems/DevMode.ts` |
| **Tempo** | Napas idle Varlgrim 200 ms/frame, bandit 180 ms/frame (lebih gesit); sub-frame sekuens animasi minimal 95 ms (serangan tidak kecepetan) | `combat/BattleAtlas.ts`, `scenes/BattleScene.ts`, `build_r11d.py` |
| **Efek megah** | Baru: `axe_cleave` (pixelfx melee/heavy-cleave: kilau → hantaman lantai + retakan menyala + debu; dimulai saat brute mendekat agar hantaman t=0,335 s jatuh bersama damage), `dagger_flurry` (rentetan belati duelist). Ledakan api Varlgrim & letupan sihir Velthia diperbesar 2× (skala bulat) | `scripts/vfx/pixelfx_r11d.mjs`, `public/assets/vfx/pfx/{axe_cleave,dagger_flurry}.*` |
| **QA baru** | `r11e-dev-bandit-qa.mjs`: F9 → kedua preset ada, battle mulai dengan musuh benar, efek pixelfx tercatat (`debugState().pfx`), 0 error | `tests/e2e/r11e-dev-bandit-qa.mjs` |

**Verifikasi:** `verify` **92 file / 1831 tes** hijau, privacy PASS 435 file; browser `r11e-dev-bandit` **7/7**, `r8c-varlgrim` 6/6, `r8b-velthia` 10/10, `r5-qa` 28/28, `r8a-motion` 20/20, **`phase8` 166/166** (Bab IV + Varlgrim 3 fase lewat UI).

### R11e fix 2 — Varlgrim rusak di perangkat GD + shortcut bandit tidak terlihat (6 Des 2026): `SELESAI — di-commit & push`
**Keluhan GD (screenshot):** Varlgrim tampil terpotong/bergeser di battle; shortcut bandit tidak ada di F9.

| Penyebab | Perbaikan | File |
|---|---|---|
| Atlas `B04_BATTLE_R11` satu baris **4608 px** (18 × 256) > batas tekstur **4096 px** banyak GPU/browser (perangkat GD) → tekstur rusak. Browser tes headless punya batas lebih besar sehingga QA lolos — kelalaian: batas ini tidak dicek. Dikonfirmasi dari atlas yang terpasang di situs (4608×176). Cache bukan penyebab (Vercel `max-age=0, must-revalidate`, tanpa service worker) | Atlas dibungkus per baris (maks 4096 px): Varlgrim kini **4096×352** (16 kolom × 2 baris); Phaser mengiris spritesheet baris demi baris jadi indeks frame tetap; manifest memakai `gridAtlasSize`; tes baru: **semua PNG publik ≤ 4096 px** | `gdpack.atlas`, `data/assetManifest.ts`, `tests/unit/revision01-r11d.test.ts` |
| Preset bandit ada, tetapi di urutan bawah (setelah Boss Veyrath) → tidak terlihat tanpa scroll | Dipindah ke **paling atas** daftar lompat: `Lompat: BATTLE Bandit (Golok + Pisau)`, `Lompat: BATTLE Kepala Bandit (Pemanah) + Golok` | `systems/DevMode.ts` |

**Verifikasi:** `verify` **92 file / 1832 tes** hijau, privacy PASS; browser `r8c-varlgrim` 6/6, `r11e-dev-bandit` 7/7 (F9 → kedua preset, battle mulai, efek tercatat), screenshot menu F9 & battle Varlgrim dicek visual, **`phase8` 166/166**.

### R11f — Varlgrim & bandit setinggi Yaric, jernih, tekstur utuh (6 Des 2026): `SELESAI — di-commit & push`
**Keluhan GD:** bandit & Varlgrim masih kebesaran (harus seukuran Yaric, kejernihan setara Yaric); tekstur "ada yang hilang".

| Penyebab | Perbaikan | File |
|---|---|---|
| R11e memakai skala asli 1:1 (±150 / ±105 px) demi tajam | Diperkecil ke tinggi Yaric dengan **warna dominan per sel** (palet dulu, indeks terbanyak di sel sumber; tanpa warna campuran → tidak buram) + despeckle piksel tunggal. Bandit ±93 px (P 1,11–1,15), Varlgrim ±106 px dengan kait tongkat / badan ±96 px (P 1,45). Sel: Varlgrim 192×128 (pivot 84,124), bandit 152×100 (pivot 56,97); jarak berhenti serangan Varlgrim 124 → 96 | `gdpack.downscale/build`, `build_r11d.py`, `packs.py`, `data/assetManifest.ts`, `data/r5cAssets.ts`, `scenes/BattleScene.ts` |
| Tekstur bolong: aturan "kantong latar terjepit" ikut membuang kain/celana/bulu gelap yang nilainya mirip latar; aturan "pendar hitam" memakan tepi gelap asli | Kantong hanya dibuang bila **seragam seperti latar** (rata-rata jarak < 3, ≥ 20 px); aturan pendar dihapus; tepi hitam tersisa diangkat ke gelap hangat (tes: tepi hampir hitam ≤ 6%) | `gdpack.bg_mask_local`, `gdpack.drop_dark_bars`, `gdpack.tint_dark_edges` |

**Verifikasi:** `verify` **92 file / 1832 tes** hijau, privacy PASS; browser `r8c-varlgrim` 6/6, `r11e-dev-bandit` 7/7, `r5-qa` 28/28, `r8a-motion` 20/20, `r8b-velthia` 10/10, screenshot battle bandit (F9) & Varlgrim di samping Yaric dicek visual (0 error), **`phase8` 166/166**.
