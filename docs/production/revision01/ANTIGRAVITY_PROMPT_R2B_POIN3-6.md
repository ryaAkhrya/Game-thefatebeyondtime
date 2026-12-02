# PROMPT UNTUK ANTIGRAVITY — Revisi 01 · Phase R2b Poin 3–6 (UI Battle lanjutan)

> Salin seluruh isi file ini (mulai dari "PERAN KAMU") ke Antigravity. Jangan dipotong.
> Disusun 2 Desember 2026, setelah commit `edf7957` (R2b Gate 1 disetujui untuk lanjut).

---

## PERAN KAMU

Kamu developer game di repo **"The Fate Beyond Time"** (JRPG web, Phaser 4.2.1 + TypeScript + Vite, folder `web/`).
Atasanmu adalah **Game Director (GD)**. GD menilai hasil dari **screenshot**, bukan dari klaim di chat.

Tugasmu sekarang **hanya R2b Poin 3, 4, 5, 6** (UI battle lanjutan). Poin 1+2 (UI 3 jendela + strip urutan giliran + polesan latar) **sudah selesai dan sudah di-commit** (`edf7957`). Jangan dibongkar.

**Gaya komunikasi ke GD:** bahasa Indonesia santai ("gua/lu" boleh), singkat dan jujur. Sebelum mengeksekusi apa pun, bilang dulu apa yang mau dikerjakan.

---

## PELAJARAN DARI KESALAHAN SEBELUMNYA (BACA DULU, INI SERIUS)

1. **Kasus sprite Nambo (K1):** agen sebelumnya membuat sprite pilot yang GD nilai "busuk/penyok", lalu versi kedua "obesitas". Dua-duanya dibuang. Penyebabnya: hasil visual dilaporkan "bagus" tanpa dicek sendiri, dan GD baru melihatnya setelah semuanya jadi.
   - **Aturan:** setiap hasil visual **wajib kamu lihat sendiri lewat screenshot** sebelum dilaporkan. Cek juga versi zoom-nya (crop diperbesar) untuk menilai kualitas piksel.
   - Kalau jelek, perbaiki dulu. Jangan pernah bilang "sudah bagus" tanpa bukti gambar.
2. **Jangan klaim selesai tanpa bukti.** Setiap "DONE" di PROGRESS.md harus disertai hasil perintah verifikasi (angka test, exit code) dan path screenshot.
3. **Jangan menjalankan `web/scripts/author-nambo-pilot.py`.** Skrip ini menimpa atlas Nambo Phase 10 yang sudah dipulihkan.
4. **Jangan "sekalian merapikan" hal di luar cakupan.** Setiap perubahan di luar Poin 3–6 harus disebut eksplisit di laporan, beserta alasannya. Contoh yang boleh: bug yang memblokir screenshot.

---

## WAJIB DIBACA DULU (BERURUTAN)

1. `CLAUDE.md` di root repo: aturan proyek dan handoff terbaru. Aturan di file itu berlaku juga untukmu.
2. `docs/production/revision01/PROGRESS.md`. Baca terutama bagian **"Rekap: Yang Sudah Dibenerin"** dan **"Phase R2b — UI Battle"**.
3. `docs/production/revision01/R2_BATTLE_DESIGN.md` (SUDAH DISETUJUI GD):
   - **§0.1 = keputusan final**, menimpa bagian lain bila berbeda. Contoh: P4 = gauge Gema **reset tiap battle**, bukan tersimpan; P5 = sihir juga bisa meleset/kritis.
   - Bagian yang relevan: **§3 (tampilan status)**, **§4.1 (momen "kok bisa?")**, **§5 (cut-in Gema)**, **§8.1, §8.2**, **§11**.
4. Kode yang akan kamu sentuh. Baca dulu sebelum mengubah:
   - `web/src/ui/components/BattlePanel.ts`: panel UI battle 3 jendela, kartu party, daftar target, struk MENANG (`result()`).
   - `web/src/game/scenes/BattleScene.ts`: `popup()` dan `popupFor()` (±baris 433–455), alur menang (±baris 805–830: `commitVictory`, `lastReceipt`, `panel.result`), `toUi()` (konversi koordinat panggung → UI), `debugState()`.
   - `web/src/ui/components/frame.ts` (`battleFrame`, `bar`), `web/src/ui/components/MenuList.ts` (mode `cursor: 'arrow'`, `dimmed`, `trackFocus`), `web/src/ui/kit/ui.ts` (`Ui`, `TYPE`, `ui.text/rect/gradient/motif/u/s/dw/dh`).
   - `web/src/game/config/palette.ts` (`COLORS`): **pakai hanya warna dari sini**. Kalau perlu warna baru, tambahkan di file ini dengan komentar.
   - `web/src/game/rpg/actions.ts`: `resolvePendingMove(data, characterId, forget | null)`.
   - `web/src/game/rpg/progression.ts`: `RewardReceipt` dengan `learned?` dan `pending?: Record<charId, moveId[]>`.
   - `web/src/game/rpg/moves.ts`: `PLAYER_MOVES`, **satu-satunya sumber data jurus pemain** (nama, MP, deskripsi). Jangan menulis ulang nama/deskripsi jurus di tempat lain.
   - `web/src/game/scenes/RpgMenuScene.ts` (±baris 105–190): contoh pemakaian `resolvePendingMove` + `services.gameState.apply(result)`. **Tiru pola ini.**
   - `web/src/game/combat/BattleEngine.ts`: `GEMA`, `BattleActor.statuses: {id, turns}[]`, `defending`, `counter`, `turnQueuePreview`.
   - `web/src/game/story/identity.ts`: `isNameKnown`, `UNKNOWN_LABEL = '???'`, `UNKNOWN_SELF = 'Kau'`.
   - `web/tests/e2e/r2b-gate1-qa.mjs` + `web/tests/e2e/battle-helpers.mjs`: pola QA browser yang harus kamu tiru.

---

## ATURAN KERAS (TIDAK BOLEH DILANGGAR)

| # | Aturan |
|---|---|
| 1 | **Mesin battle tidak boleh diubah perilakunya.** `combat/BattleEngine.ts`, `BattleSession.ts`, `encounters.ts`, `varlgrim.ts`, `rpg/*` hanya boleh disentuh untuk **mengekspos data ke UI** (getter/field read-only baru). Angka balance, rumus, urutan giliran, dan RNG **tidak boleh berubah**. Simulasi `tests/unit/r2-balance.test.ts` harus tetap hijau dengan angka yang sama |
| 2 | **Linimasa aksi (`combat/presentation.ts`) dan tempo battle tidak boleh diperlambat.** Popup dan ikon tidak boleh menahan giliran. Pengecualian: cut-in Gema ±0.8 detik (Poin 6), dan layar Jurus Baru yang menunggu input pemain |
| 3 | **Nama "Yaric" TIDAK BOLEH tampil** di UI mana pun sebelum flag `identity.name_known`. Pakai `isNameKnown(flags)` dan label `???` (judul/kartu) atau `Kau` (kalimat). Berlaku juga untuk layar Jurus Baru, cut-in Gema, dan popup |
| 4 | **Perlindungan Velthia** tetap mekanik terpisah dan tetap muncul di menu utama saat Meteor tergantung. Gema Takdir tidak boleh memberi `aegis` |
| 5 | **Tidak ada art karakter baru, tidak ada redraw sprite/potret.** Cut-in memakai potret yang SUDAH ADA (lihat Poin 6). Ikon status digambar dari kode (bitmap 7×7), bukan gambar unduhan |
| 6 | **Tidak boleh menambah BGM.** SFX hanya boleh memakai ulang SFX yang ada di `web/public/assets/audio/sfx/` (lihat `uiSfx` dan `audio.playSfx`) |
| 7 | **Di luar cakupan, jangan dikerjakan:** R2c (latar per area, VFX/hitstop, idle per kondisi), R2d (intro Veyrath, dialog Oathguard), NPC Pengingat Jurus, perubahan balance, art karakter, Main Menu |
| 8 | **Jangan commit/push** sebelum GD bilang. Jangan deploy |
| 9 | **Instalasi/cache tetap di drive D:.** Di PowerShell selalu jalankan `. .\web\scripts\dev-env.ps1` dulu, baru `npm`. Jangan ubah konfigurasi npm global/PATH |
| 10 | **Test unit memakai RNG tetap 0.5** lewat `web/tests/unit/setup.ts`. Jangan ubah perilaku itu |
| 11 | **Jebakan kode:** jangan menyisipkan komentar `//` di tengah baris kode/test karena sisa barisnya ikut termatikan. Pakai `/* */` atau taruh komentar di akhir baris. Heredoc panjang di Bash sering gagal; tulis skrip ke file dulu, baru jalankan |
| 12 | Ruang desain UI = **960×540** (`Ui`); objek UI ber-**depth ≥ 20** (dirender kamera UI). Objek panggung depth < 20 (kamera panggung, kena shake). Jangan dicampur |
| 13 | Semua teks UI berbahasa Indonesia, konsisten dengan label yang sudah ada (`Serang`, `Jurus`, `Bertahan`, `Item`, `Kabur`, `Gema Takdir`) |

---

## ATURAN PELAPORAN (WAJIB)

- **Sebelum** tiap langkah: tulis 1–3 baris di `docs/production/revision01/PROGRESS.md` (bagian "Phase R2b") tentang apa yang akan dikerjakan, lalu beri tahu GD di chat.
- **Sesudah** tiap langkah: perbarui entri itu dengan hasil, file yang diubah, hasil verify, dan path screenshot.
- Tandai status jujur: `DONE`, `PARTIAL (alasan)`, atau `BLOCKED (alasan)`.

---

## CAKUPAN DETAIL

### POIN 3 — Ikon status 7×7

**Tujuan:** ganti chip teks status (`Racun 3`, `Lambat 2`, dst.) dengan **ikon piksel 7×7**. Ikon tampil di tiga tempat:
- di **kartu party** (jendela kanan);
- di **atas kepala musuh** (panggung);
- di **daftar musuh** di jendela tengah.

**Status yang wajib punya ikon (13):**

| id (engine) | Label (tooltip/deskripsi) | Jenis | Saran bentuk 7×7 | Warna utama |
|---|---|---|---|---|
| `poison` | Racun | debuff | tetes/gelembung | hijau-ungu (tambahkan `poison` di palette bila perlu) |
| `stun` | Pingsan | debuff | bintang berputar | `warn` |
| `spd_down` | Lambat | debuff | panah ke bawah + garis gerak | `mp` (dingin) |
| `atk_down` | Serang− | debuff | pedang + panah turun | `danger` |
| `def_down` | Tahan− | debuff | perisai retak | `danger` |
| `acc_down` | Silau | debuff | mata tertutup/silang | `danger` |
| `atk_up` | Serang+ | buff | pedang + panah naik | `bitterLime` |
| `def_up` | Tahan+ | buff | perisai | `bitterLime` |
| `regen` | Pulih | buff | daun/tanda tambah | `jade` |
| `shield` | Selubung | buff | gelembung perisai | `mp` |
| `concord` | Selaras | internal | dua garis bertemu (motif identitas) | `goldBright` |
| `chrono_guard` | Tertutup | internal (boss) | jam pasir/kunci | `plumMist` |
| `aegis` | Perlindungan | internal | perisai bersayap/cahaya | `goldBright` |

Opsional tapi disarankan: ikon juga untuk `defending` (Bertahan) dan `counter` (Tangkis), karena keduanya sekarang juga tampil sebagai teks chip.

**Spesifikasi teknis:**
- Buat file baru `web/src/ui/components/statusIcons.ts`.
  - Tiap ikon = **mask 7×7** (array 7 string, mis. `'..##...'`) + warna isi + outline gelap 1 piksel (`COLORS.night`).
  - Render ke `CanvasTexture`. Tiap piksel mask = blok persegi berukuran bulat: `px = Math.max(2, Math.round(ui.s * 1.5))` piksel perangkat, supaya tajam di 1920×1080 **dan** 1366×768.
  - Tekstur di-cache per (id, px). Hapus saat scene shutdown; ikuti pola `battleFrame` yang menghapus tekstur saat objek di-destroy.
- **Kartu party (jendela kanan):** baris ikon di samping nama (posisi chip teks lama: `cardX + 86`, lihat `refresh()`). Maks 5 ikon. Kalau lebih, tampilkan `+N`.
- **Atas kepala musuh:** pakai `toUi()` dari bounds sprite musuh (atas kepala − sedikit jarak). Ikon digambar di **kamera UI (depth ≥ 20)** supaya tidak ikut shake. Harus ikut diperbarui tiap `refresh` dan disembunyikan saat musuh KO. Tidak boleh menutupi lencana telegraf "SAPUAN!/HANTAMAN!" di tengah atas.
- **Daftar musuh di jendela tengah:** ganti chip teks dengan ikon.
- **Sisa giliran:** angka kecil (TYPE.tiny, bold, outline gelap) di pojok kanan-bawah ikon. **Wajib tampil saat mode target terbuka** (`chooseTarget`), baik di ikon atas kepala maupun di daftar target. Di luar mode target boleh disembunyikan agar bersih. `aegis` tidak memakai angka (tidak berkurang per giliran).
- **Kotak deskripsi** (`say()`) saat memilih target tetap menyebut status dengan kata, mis. `Target Hollowling: HP 80/112 · Lambat 2, Racun 3.` Ini untuk aksesibilitas, karena warna/ikon tidak boleh jadi satu-satunya pembeda.
- `layoutIssues()` harus tetap 0 di semua screenshot.

### POIN 4 — Popup angka lompat-jatuh

**Kondisi sekarang:** `BattleScene.popup()` hanya naik + memudar; kritis ditulis `KRITIS! -42` dalam satu teks.

**Yang diminta:**
- Animasi **lompat-jatuh**:
  1. naik ±20 unit desain dalam ±160 ms (ease out);
  2. jatuh memantul kecil ke ±6 unit di atas titik awal dalam ±220 ms (bounce/ease in);
  3. diam ±350 ms;
  4. pudar ±250 ms.

  Total ≤ 1000 ms dan **tidak menahan linimasa** (tidak di-`await`).
- **KRITIS:** label kecil **"KRITIS!"** warna `COLORS.goldBright` di atas angka. Angka sedikit lebih besar, dengan "punch" skala singkat 1.25→1.0. Kalau `reduced_flashes` aktif, tanpa punch skala.
- **MELESET:** teks "MELESET" abu-abu (`COLORS.disabled`), lebih kecil, sedikit bergoyang horizontal. Tanpa angka.
- **Debuff/buff:** nama status (pakai label tabel Poin 3) + **ikon status kecil** di sebelah kiri teks. Debuff `COLORS.danger`, buff `COLORS.bitterLime`.
- **Heal/MP/Pulih/Selubung/Perlindungan/Meteor/Serap:** tetap ada, tapi ikut animasi baru.
- Semua teks popup diberi **outline/bayangan gelap** (`COLORS.night`) agar terbaca di atas latar hutan yang kini ramai.
- **Tumpukan:** popup ganda pada target yang sama (mis. Tebas Kembar = 2 hit) tidak boleh saling tindih. Pertahankan dan rapikan mekanisme `slot` yang ada (geser vertikal + jeda kecil ±90 ms antar slot).
- Popup tetap di depth 30 (UI).

### POIN 5 — Layar "Jurus Baru" pasca-battle (+ momen "kok bisa?")

**Kapan muncul:** setelah struk **MENANG**, saat pemain menekan Enter dan `receipt.pending` berisi minimal satu entri. Kalau kosong, alurnya tetap seperti sekarang (langsung kembali ke peta).

**Catatan data penting:**
- `commitVictory()` sudah dipanggil di awal kemenangan. Jurus pending **sudah tersimpan** di `rpg.characters[id].pendingMoves`.
- Kalau pemain menutup tab di tengah layar ini, jurus tetap menunggu dan bisa diselesaikan di menu Jurus (RpgMenuScene). Jangan merusak perilaku itu.
- Jurus yang langsung aktif (slot < 3) sudah masuk lewat `receipt.learned`. Layar ini hanya untuk `pending` (slot penuh).
- Proses antrean per karakter, per jurus, berurutan (urutan party: C01, lalu partner).
- Terapkan pilihan dengan pola RpgMenuScene: `services.gameState.apply(resolvePendingMove(services.gameState.snapshot()!, charId, forgetId | null))`.

**Tata letak (sesuai §8.2), dalam `battleFrame` aktif di tengah layar:**
```
  <Nama> mempelajari  ✦ <Nama Jurus Baru> ✦
  Tapi jurusnya sudah 3. Lupakan satu?
  ▶ <Jurus aktif 1>   <MP>
    <Jurus aktif 2>   <MP>
    <Jurus aktif 3>   <MP>
    Jangan pelajari
  [kotak deskripsi: deskripsi jurus yang sedang disorot; untuk jurus baru tampilkan juga MP + deskripsinya]
```
- `<Nama>` = `???` untuk C01 bila nama belum diketahui. Partner pakai `Torvan` / `Velthia`.
- Nama, MP, dan deskripsi jurus **hanya dari `PLAYER_MOVES`**.
- Pakai `MenuList` dengan `cursor: 'arrow'`, gaya yang sama dengan panel battle.
- **Konfirmasi sebelum melupakan:** `Lupakan <Jurus>? Jurus yang dilupakan bisa diingat lagi lewat Pengingat Jurus.` → `Ya` / `Tidak`. Pilihan "Jangan pelajari" juga dikonfirmasi.
- Setelah tiap pilihan, tampilkan pesan hasil (`result.message`) ±1 detik, beri SFX konfirmasi yang sudah ada, lalu lanjut ke jurus berikutnya atau kembali ke peta.
- `Esc` di layar ini **tidak** boleh melewati pilihan tanpa keputusan. `Esc` hanya kembali dari konfirmasi ke daftar.

**Momen "kok bisa?" (§4.1), hanya untuk C01, sebelum daftar pilihan muncul:**
1. Sprite C01 di panggung **bersinar** ±600 ms. Contoh caranya: pulsa tint putih/lime, atau salinan sprite dengan blend ADD yang memudar. Tanpa gambar baru.
2. Gelembung **"?!"** muncul di atas kepala C01 (UI depth ≥ 20, bingkai kecil `battleFrame` compact atau teks display + outline) ±700 ms.
3. Satu baris bingung di kotak deskripsi/kotak dialog kecil:
   > *"Eh? Tanganku… gerak sendiri? Aku nggak pernah belajar ini… kayaknya."*
4. Tunggu Enter (atau otomatis ±1.8 detik), lalu layar Jurus Baru muncul.

- **Simpan baris di file data**, bukan hardcode di scene. Misalnya `web/src/game/dialogue/r2bLines.ts` dengan `source: 'DRAFT_IMPL'` dan komentar `// DRAFT_IMPL (R2b, §4.1) — naskah final di R4`, mengikuti pola `dialogue/chapter2.ts`.
- Baris ini **tidak boleh menyebut "Yaric"**.
- Kalau ada >1 jurus pending untuk C01 dalam satu kemenangan, momen "kok bisa?" cukup **sekali** per kemenangan.
- Hormati `reduced_flashes`: sinar jadi tint lembut, tanpa kedip cepat.

**Debug/QA hook (dev-only):** tambahkan cara memaksa layar ini di QA, mis. `window.__tfbt.qa.newMoveScreen()`, atau preset state lewat `qa.*` yang sudah ada + "Menang Instan" dari F9. Hook QA harus mengikuti pola yang ada di `web/src/main.ts` (hanya aktif dengan `?qa=1`/dev) dan **tidak boleh** masuk perilaku build publik.

Skenario realistis yang bisa dipakai:
- **Torvan:** level 1→2 mendapat **Getah Lengket** dengan 3 jurus aktif. Ini kasus "lupakan" pertama yang dirancang (§4.3).
- **Yaric:** level 6→7 mendapat **Pecah Zirah** dengan 3 jurus aktif (§4.2).

### POIN 6 — Cut-in Gema Takdir (±0.8 detik)

**Kapan:** saat perintah `gema_takdir` dieksekusi (aksi pemain), **sebelum** animasi aksinya. Durasi total 750–850 ms, lalu aksi berjalan seperti biasa.

**Isi cut-in (semua di kamera UI, depth ≥ 20, di atas panggung, di bawah panel battle):**
1. Pita diagonal gelap (ungu tua → hitam) menyapu masuk dari kiri dalam ±120 ms.
2. **Potret karakter** dari tekstur yang SUDAH DIMUAT di BootScene:

   | Karakter | Kunci tekstur |
   |---|---|
   | C01 | `C01_DETERMINED` |
   | C03 | `C03_DETERMINED` |
   | C02 | `C02_STERN` |

   - Potret masuk dari kiri sedikit (slide 30–40 unit) lalu diam.
   - Cek kunci tekstur dengan `textures.exists`. Kalau tidak ada, cut-in tetap jalan tanpa potret (jangan crash).
   - Potret di-crop/mask ke pita dan **tidak di-skala non-bulat sampai blur**. Bandingkan screenshot zoom; kalau blur, pakai skala yang menjaga ketajaman.
3. **Garis cahaya:** 2–3 garis tipis `goldBright`/`bitterLime` melesat horizontal (speed lines) ±300 ms.
4. **Nama jurus Gema** besar (font display, `goldBright`, outline gelap). Nama diambil dari tabel `GEMA_UI` di `BattlePanel.ts`: *Tebasan Tanpa Nama*, *Keajaiban Kecil*, *Titah Fajar*. Jangan diduplikasi; ekspor dari satu tempat.
5. Keluar: semua memudar/menyapu keluar ±150 ms.
6. SFX: pakai ulang SFX yang sudah ada (mis. SFX kritis/aktivasi yang terdaftar di `SFX_DESIGN_AND_MANIFEST.md`). **Tidak boleh membuat file audio baru.**

**Aturan tambahan:**
- **Identitas:** saat nama belum diketahui, cut-in C01 **tidak menampilkan nama karakter**, hanya nama jurus. Jangan tambahkan label "Yaric".
- `reduced_flashes` aktif → tanpa kilat putih/kedip, gerak lebih sederhana, durasi tetap ±0.8 detik.
- Cut-in harus aman saat jendela di-resize di tengah animasi (`onDisplayChanged` → `relayout`) dan saat scene dijeda (Pause).
- Catat di `debugState()` (mis. `cutinLog: string[]`) supaya QA bisa memverifikasi bahwa cut-in benar-benar diputar.
- Untuk QA, butuh cara mengisi gauge Gema penuh. Gunakan/ tambahkan hook QA dev-only (mis. `qa.battleGema(id, 100)`) dengan pola yang sama seperti `qa.battleHp`. **Jangan mengubah aturan pengisian Gema di engine.**

---

## VERIFIKASI (WAJIB SETIAP SELESAI SATU POIN, DAN DI AKHIR)

Jalankan dari root repo, di PowerShell:

```powershell
. .\web\scripts\dev-env.ps1
npm --prefix web run verify          # tsc + semua unit test + build + audit privasi -> HARUS exit 0
node web/tests/e2e/r1-qa.mjs         # regresi R1 -> 8/8 PASS, 0 error konsol
node web/tests/e2e/r2b-gate1-qa.mjs  # regresi Gate 1 -> 17/17 PASS, 0 error konsol
```

- Angka saat ini: **68 file test / 1593 test lulus**. Kalau kamu menambah test, angkanya naik. Kalau ada test lama yang gagal, **perbaiki kodenya**, jangan melemahkan test. Pengecualian: test yang memang mengunci tampilan lama (mis. teks chip status). Itu boleh diperbarui, tapi sebutkan di laporan test mana dan kenapa.
- Tambahkan **test unit** untuk logika non-visual baru di `web/tests/unit/revision01-r2.test.ts` atau file baru `revision01-r2b.test.ts`:
  - tabel ikon mencakup ke-13 status;
  - urutan antrean layar Jurus Baru;
  - "Jangan pelajari" vs lupakan memanggil `resolvePendingMove` dengan argumen yang benar;
  - label C01 = `???` saat nama belum diketahui;
  - nama Gema hanya dari satu sumber.
- Buat skrip QA browser baru **`web/tests/e2e/r2b-gate2-qa.mjs`** (tiru `r2b-gate1-qa.mjs`: Edge headless, port sendiri, `deviceScaleFactor: 1`, setting `reduced_flashes: true` agar screenshot deterministik). Jalankan di **1920×1080 dan 1366×768**. Ambil screenshot ke `.dev-cache/test-artifacts/r2b-gate2/`.

**Screenshot wajib (per resolusi):**

| File | Isi yang harus terlihat |
|---|---|
| `status_icons_{w}.png` | Ikon status di kartu party **dan** di atas kepala musuh. Minimal 1 debuff + 1 buff aktif (paksa lewat hook QA bila perlu) |
| `status_target_{w}.png` | Mode target terbuka, angka sisa giliran tampil di ikon |
| `popup_crit_{w}.png` | Popup "KRITIS!" emas + angka tertangkap di tengah animasi |
| `popup_miss_{w}.png` | Popup "MELESET" abu-abu |
| `popup_status_{w}.png` | Popup nama status + ikon (debuff atau buff) |
| `newmove_yaric_kokbisa_{w}.png` | Momen "kok bisa?" (sinar + "?!" + baris bingung) |
| `newmove_screen_{w}.png` | Layar Jurus Baru dengan daftar 3 jurus + "Jangan pelajari" + deskripsi |
| `newmove_confirm_{w}.png` | Konfirmasi lupakan |
| `newmove_anon_{w}.png` | Layar Jurus Baru C01 **sebelum** nama diketahui → harus `???`, tidak ada "Yaric" (cek juga lewat `sceneTexts`) |
| `gema_cutin_{c}_{w}.png` | Cut-in Gema tertangkap di tengah (±400 ms), minimal untuk C01 dan satu partner |

- Skrip QA harus juga memeriksa secara otomatis:
  - `layoutIssues()` = 0;
  - 0 error konsol/pageerror;
  - tidak ada teks "Yaric" saat flag nama belum ada;
  - setelah memilih lupa/tolak, `state().rpg.characters[id].moves` dan `pendingMoves` berubah sesuai pilihan;
  - `cutinLog` berisi nama Gema yang dipakai;
  - durasi cut-in 700–900 ms.
- Buat **lembar gabungan** `.dev-cache/test-artifacts/r2b-gate2/_REVIEW_SHEET_gate2.png` (semua screenshot, berlabel) untuk GD.
- **Lihat sendiri setiap screenshot**, termasuk crop yang diperbesar (≥2×) untuk ikon 7×7, potret cut-in, dan teks popup. Kalau ada yang buram, terpotong, tumpang-tindih, menutupi wajah karakter, atau warnanya keluar dari palet, **perbaiki dulu sebelum lapor**.

---

## URUTAN KERJA YANG DISARANKAN

1. Baca semua file wajib. Tulis rencana singkat di PROGRESS.md + chat.
2. **Poin 3** (ikon status) → verify → screenshot cek sendiri.
3. **Poin 4** (popup) → verify → screenshot cek sendiri.
4. **Poin 6** (cut-in Gema) → verify → screenshot cek sendiri.
5. **Poin 5** (Jurus Baru + "kok bisa?") → verify → screenshot cek sendiri.
6. Skrip `r2b-gate2-qa.mjs` lengkap + lembar gabungan.
7. Jalankan **semua** verifikasi sekali lagi dari awal.
8. Perbarui PROGRESS.md (format di bawah), lalu lapor ke GD dan **BERHENTI**. Tunggu persetujuan. Jangan commit.

---

## FORMAT ENTRI PROGRESS.md (tambahkan di bawah bagian "Phase R2b — UI Battle")

```markdown
- **Sesi N (tanggal, Antigravity) — R2b Poin 3–6 (`DONE — MENUNGGU APPROVAL GD` / `PARTIAL` / `BLOCKED`):**
  - Poin 3 ikon status: <ringkas hasil> · status: <DONE/PARTIAL>
  - Poin 4 popup: <ringkas hasil> · status
  - Poin 5 Jurus Baru + "kok bisa?" (baris DRAFT_IMPL di <file>): <ringkas hasil> · status
  - Poin 6 cut-in Gema: <ringkas hasil, durasi terukur> · status
  - Perubahan di luar cakupan (kalau ada) + alasannya: ...
  - File diubah/ditambah: <daftar lengkap path>
  - Verifikasi: verify exit <0> (tsc <n> error, <x> file / <y> test, build, privacy <PASS n file>); r1-qa <8/8>; r2b-gate1-qa <17/17>; r2b-gate2-qa <a/b>; error konsol <0>
  - Screenshot: `.dev-cache/test-artifacts/r2b-gate2/` + `_REVIEW_SHEET_gate2.png`
  - Sisa masalah / hal yang perlu keputusan GD: ...
  - Belum di-commit.
```

Perbarui juga baris **"Phase aktif"** di atas file, dan bagian **"Rekap: Yang Sudah Dibenerin"** (tambah tabel "R2b Poin 3–6" berbahasa sehari-hari, seperti tabel yang sudah ada).

---

## FORMAT LAPORAN AKHIR KE GD (di chat, bahasa santai)

1. Satu kalimat: apa yang selesai.
2. Path lembar gabungan screenshot + folder screenshot.
3. Daftar singkat per poin (3–6): apa yang terlihat di layar.
4. Hasil verifikasi (angka nyata, bukan "semua aman").
5. Sisa masalah/kompromi yang kamu buat, dengan jujur.
6. Pertanyaan: "Approve? Kalau oke, mau di-commit?" lalu **berhenti**.

---

## DEFINISI SELESAI (SEMUA HARUS BENAR)

- [ ] 13 status punya ikon 7×7 tajam di kartu party, atas kepala musuh, dan daftar musuh. Angka sisa giliran tampil saat mode target.
- [ ] Popup lompat-jatuh; "KRITIS!" emas; "MELESET" abu-abu; debuff/buff = nama status + ikon; tidak menahan giliran; tidak saling tindih.
- [ ] Layar Jurus Baru muncul setelah MENANG bila ada `pending`. Lupakan/tolak benar-benar mengubah save via `resolvePendingMove`. Ada konfirmasi. `Esc` tidak bisa melewati keputusan.
- [ ] Momen "kok bisa?" untuk C01 (sinar + "?!" + 1 baris DRAFT_IMPL di file data), sekali per kemenangan.
- [ ] Cut-in Gema 0.7–0.9 detik dengan potret yang sudah ada + garis cahaya + nama jurus. Tercatat di `debugState`.
- [ ] Tidak ada "Yaric" sebelum `identity.name_known` di semua layar baru.
- [ ] Mesin battle, balance, dan linimasa tidak berubah. `r2-balance.test.ts` hijau dengan angka sama.
- [ ] `verify` exit 0; r1-qa 8/8; r2b-gate1-qa 17/17; r2b-gate2-qa semua PASS; 0 error konsol; `layoutIssues` 0.
- [ ] Screenshot 1920×1080 + 1366×768 lengkap + lembar gabungan. Semuanya sudah kamu lihat sendiri.
- [ ] PROGRESS.md diperbarui sesuai format. **Belum di-commit.**
