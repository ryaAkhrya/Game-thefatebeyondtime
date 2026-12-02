# Laporan Analisis Revisi 01: "FATE REVISE.pdf"

**Tanggal:** 1 Desember 2026 · **Sumber:** catatan 18 halaman dari Game Director, hasil playtest `fatebeyondtime.vercel.app` sampai Bab III (Kuil Jejak) · **Status:** ANALISIS. Revisi belum dikerjakan.

> **Setelah laporan ini disetujui:** salin isinya ke `docs/production/revision01/REVISION01_ANALYSIS.md`. **Tidak ada kode atau aset yang diubah** sebelum keputusan di §4 kita bahas.

---

## 0. Ringkasan

**Target:** "Game sudah layak dimainkan sampai BAB III KUIL." Nilai sekarang 5/10.

Ada 40-an keluhan. Setelah kodenya dibaca, semuanya mengerucut ke **enam akar masalah**:

| # | Akar masalah | Bukti di kode | Dampak |
|---|---|---|---|
| 1 | **Gaya pixel art tidak seragam.** Yaric dipoles tangan. NPC C02–C09 hasil *imagegen* yang di-*downscale* ke 32×48. Warga Bab I/II digambar kode dengan Phaser Graphics. Satu pohon di gerbang memakai kepadatan piksel berbeda. | `scripts/phase10/import_sprites.py`, `world/residentArt.ts`, `ASSET_INDEX.md` | Nambo, Derrria, Velthia dan warga terlihat "burik"; dunia terkesan belum jadi |
| 2 | **Battle masih kerangka.** Engine diberi RNG tetap 0.5, jadi tidak ada crit atau miss. Monster kroco cuma punya satu serangan. Latar hanya 3 persegi plus satu pohon yang diulang. UI berupa teks polos. VFX terlalu cepat. | `BattleEngine.ts:258`, `BattleSession.ts:71`, `BattleScene.ts:215-234`, `vfxSpecs.ts` | Battle repetitif dan tidak terasa polish |
| 3 | **Dunia bentuknya koridor linear.** Pindah area = teleport, tidak bisa balik, tidak ada random encounter, tidak ada interior, NPC Bab I/II diam semua. Liora cuma 30×22 tile. | `WorldScene.ts:371-383`, `chapter2Maps.ts:31`, `AveloriaView.ts` | "Developer males", "desa mati", "terbatas" |
| 4 | **Pacing cerita terlalu cepat.** Adegan penting cuma 4–15 baris. Boss tidak diperkenalkan. Kembali ke Aveloria dengan teleport. | `chapter2.lines.json`, `story/c3/temple.ts:99`, `Chapter2Story.ts:114` | Perkembangan karakter tidak terasa |
| 5 | **Animasi dan feedback kurang.** Lari = animasi jalan yang dipercepat. Langkah batu bunyinya seperti kaca. Istirahat, kemenangan dan naik level tidak ada animasinya. NPC hilang tanpa transisi. | `CharacterAnims.ts:34-44`, `scripts/sfx/catalog.mjs:113-135`, `BattlePanel.ts:236-268` | Terasa kaku |
| 6 | **Nada dialog dan info yang terlalu terang.** Yaric terdengar "sok keren". Nama NPC sudah muncul sebelum ia memperkenalkan diri. Petunjuk tujuan diucapkan langsung. | `aveloria.lines.json:114`, `identity.ts:33-36`, `Chapter2Story.ts:72` | Terdengar cringe; jurnal jadi tidak berguna |

Ada juga **8 bug yang tidak kamu sebut** tapi ketemu waktu analisis (§2). Dua yang paling serius: tombol "Ke Judul" di layar menang **membuang hasil kemenangan**, dan efek racun Briaroot **tidak pernah terjadi**.

---

## 1. Analisis per keluhan

Ukuran kerja: **S** kecil (≤ ½ hari) · **M** sedang · **L** besar · **XL** sangat besar atau butuh banyak art.

### A. Eksplorasi dan kontrol

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| A1 | Prompt "E Periksa" seharusnya cukup "E" (1) | `HudScene.ts:108-139` menggambar kotak "E" ditambah label dari `verb` objek | Tampilkan kotak **E** saja, sedikit melayang dan berdenyut di atas objek. Label dihapus dari HUD. | S |
| A2 | Lari seperti jalan yang dipercepat; harus fluid (1, 18) | Yaric punya `sprint` 6 frame, tapi frame-nya prosedural (geser piksel), bukan siklus lari asli. C02–C09 **tidak punya sprint** dan memakai ulang animasi jalan ×1.7 (`CharacterAnims.ts:34-44`). Kecepatan langsung lompat dari 88 ke 145 px/s tanpa transisi. | (1) Siklus lari baru 6–8 frame dengan badan condong ke depan, langkah lebih panjang, lengan mengayun, jubah berkibar, dan naik-turun badan. Dibuat untuk Yaric dan semua follower. (2) Akselerasi dan deselerasi ±150 ms. (3) Partikel debu kecil di langkah lari. | M (kode) + L (art) |
| A3 | SFX langkah terlalu seragam; di kota seperti jalan di atas pecahan kaca (1, 7) | Resep `SFX_STEP_STONE` berisi bunyi berdenting inharmonik 900–1700 Hz yang nadanya acak tiap langkah, ditambah klik noise 2.5–9 kHz. Thump bass-nya pelan. Permukaan ditentukan **per area**, bukan per tile, jadi rumput di Aveloria bunyinya batu. Tidak ada variasi pitch atau volume saat main. | Resep ulang: thump rendah-menengah lebih dominan, gesekan noise ber-filter, **tanpa dentingan**. Permukaan dideteksi **per tile** (rumput, tanah, batu, kayu). Variasi saat main: pitch ±6%, volume ±15%, kaki kiri/kanan bergantian, langkah lari lebih berat. | S–M |

### B. Art dan konsistensi visual

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| B1 | Nambo pixelated, kualitasnya buruk, harus sama persis seperti Yaric (1) | Sprite C08 dibuat di Phase 10: *turnaround* imagegen ber-resolusi tinggi → *nearest-neighbor* ke 28×46 → palet 32 warna. Hasilnya detail "remuk". Frame jalan dibuat dengan menggeser potongan piksel. | **Gambar ulang di resolusi asli** dengan rig tubuh Yaric sebagai template (proporsi, garis kaki, outline, ramp shading yang sama). Kostum, rambut dan wajah dicat ulang per karakter. Lihat keputusan K1. | XL (untuk semua cast) |
| B2 | Derrria "jelek banget, burik" (8) | Sama seperti B1 (C09) | Sama seperti B1 | ⊂ B1 |
| B3 | Velthia (ratu) dan karakter lain di ruang istana jelek (9) | C02, C05, C06 sama seperti B1. Canon: **Velthia memang sang ratu** (R02 baris 11). | Sama seperti B1. Canon tetap: berwibawa tanpa mahkota raksasa. | ⊂ B1 |
| B4 | Warga belum dipoles, gaya art beda (7, 18) | Warga Bab I/II digambar **dengan kode** (`residentArt.ts:6-56`), ±20×42 dengan bentuk vektor. Warga krisis Bab III sudah memakai atlas 32×48. | Ganti semua `drawResident()` dengan atlas warga yang sama standarnya dengan B1. Minimal 6–8 tipe warga, masing-masing punya frame aktivitas (lihat F7). | L |
| B5 | Art tidak konsisten di luar gerbang Aveloria; seperti game belum jadi (6) | Lapangan di depan gerbang: rumput gumpalan datar, dan pohon memakai skala piksel lebih besar dari hutan. Kepadatan piksel campur aduk. | Satukan kepadatan piksel (1 piksel art = 1 piksel dunia di semua aset). Lapangan gerbang di-generate ulang dengan bahasa tile hutan (rumput bertekstur, semak, jalan setapak berpinggiran). | M–L |
| B6 | Torvan tidak terlihat di kota; tampilan pengikut aneh (16) | Follower Torvan **hanya ada di forest_2** (`Chapter2View.ts:60-70`). Di Aveloria dan Liora ia tidak digambar. Follower memakai "lag yang dihaluskan" sehingga meluncur, tidak melangkah, dan larinya cuma animasi jalan ×1.7. | **Sistem follower global**: aktif di semua area setelah karakter bergabung, mengikuti jejak langkah ala Pokémon/EarthBound (bukan meluncur), memakai siklus lari sendiri, dan menghadap arah dengan benar. | M |
| B7 | Velthia blur di battle (17) | **Bukan bug render.** `build_c02.py` membuat sprite dengan transformasi bilinear dari lukisan 1017 px lalu *box-average* turun ke 10%. Phase 7 sudah mencatat masalah ini. | Gambar ulang sprite battle C02 sebagai pixel art asli | L |
| B8 | Karakter "melayang" di battle dan dunia (17, 18) | `yForFoot` (`BattleScene.ts:187-191`) menaruh **tepi bawah frame** di garis tanah, bukan kakinya. Celahnya Velthia 3 px, Oathguard 4 px, Wisplet 13 px, Riftborn 15 px (hover-nya terhitung dua kali), lalu dikali zoom 4×. Bayangan berukuran tetap dan tidak ikut bergerak saat menyerang. Mournfang di peta tidak punya bayangan. | Hitung baris piksel kaki dari atlas (baris opak terbawah) dan pakai sebagai pivot. Bayangan per aktor, lebarnya mengikuti sprite, ikut bergerak. Perbaiki hover ganda Riftborn. Tambahkan bayangan untuk sprite besar di peta. | S–M |
| B9 | Main menu masih alay (18) | `TitleScene.ts`: langit malam, siluet berwarna dari crop referensi, "BEYOND TIME" warna lime terang, busur yang "bernapas" | Arah usulan: key art pixel yang tenang (misalnya Aveloria saat senja dilihat dari tebing), tipografi lebih kalem tanpa lime mencolok, menu kecil di tengah bawah, partikel halus. **Perlu klarifikasi apa yang terasa alay** (K10). | M |

### C. Presentasi battle

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| C1 | Karakter terlalu nge-zoom (2) | `DisplayScale.ts:47` `battleZoom = max(2, round(h/250))` memberi 4× di 1080p. Panggungnya cuma 480×270 piksel art. | Zoom diturunkan satu tingkat (3× di 1080p). Posisi dan formasi ditata ulang sehingga ada ruang untuk latar dan banyak musuh. Tetap pakai zoom bulat. | S |
| C2 | Latar terlalu polos (2) | `drawForest()` cuma 3 persegi datar ditambah satu prop `tree_a` ×6. Hutan 1, Hutan 2 dan kuil memakai latar yang sama. | Latar battle berlapis per area: langit/kanopi, pohon jauh, pohon tengah, tanah bertekstur dengan jalan setapak, rumput dan akar di depan, sinar cahaya dan partikel (daun, debu, kunang). Varian: Hutan Awal, Tepi Hutan, Jalan Liora, Hutan Lama, reruntuhan, interior Kuil. | L |
| C3 | UI battle jelek, terlalu polos (2) | `BattlePanel.ts`: teks di atas pita gelap, tanpa bingkai | UI berbingkai dengan tiga jendela (Perintah │ Sub-daftar atau target │ Status party berisi angka HP/MP, bar, dan gauge Ultimate). Bingkai 9-slice dengan isian gradien, kursor tangan/panah, efek kedip saat dipilih. Daftar nama musuh di panel. FF dipakai sebagai acuan **struktur**; palet dan ornamennya milik kita (ungu tua, emas kusam, aksen jade sesuai Title). | M–L |
| C4 | Hollowling sudah mati tapi masih idle (15) | **Bug terkonfirmasi.** Loop idle (`BattleScene.ts:783-790`) tidak mengecek HP. Hanya B01–B03 yang memudar. Bayangan musuh cuma satu. | Musuh yang mati melebur atau memudar lalu dikeluarkan dari panggung, idle berhenti, bayangan ikut hilang, dan kursor target melewatinya. Party yang KO memakai pose jatuh. | S |
| C5 | Monster sekarat atau kena status harus punya idle lain (6) | Idle hanya 2 frame bergantian. Tidak ada varian. | HP < 30%: napas lebih lambat dan terengah, kadang terhuyung, tint merah berkedip. Racun: tint hijau dan gelembung. Stun: bintang berputar dan badan miring. SPD turun: badan merunduk. Sebagian besar bisa dibuat dengan tween dan overlay VFX; frame "hurt idle" opsional menyusul. | M |
| C6 | Efek battle kecepetan; VFX boss jelek dan sedikit (15, 17) | Frame VFX 40–90 ms dan **tidak terikat** linimasa aksi. Serangan dasar musuh cuma 1 efek. | Durasi VFX ×1.6–2 dan disinkronkan dengan linimasa. Tambah *hitstop* 60–90 ms, kilatan layar, frame benturan, dan *afterimage*. Boss mendapat 3–5 lapis efek per jurus (charge, tembakan, benturan, sisa). | M–L |
| C7 | Opsi "Kembali ke perintah" di menu jurus ketutup (17) | **Bug terkonfirmasi.** `makeMenu` (`BattlePanel.ts:296`) tidak meneruskan `maxRows`; hanya 5 baris yang muat. Velthia punya 5 jurus + Kembali = 6 baris. | Pakai scroll yang sudah ada di `MenuList` (`maxRows`), ditambah panah ▲▼. Masalah ini juga hilang dengan redesign C3. | S |

### D. Mekanik battle

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| D1 | Harus ada crit damage dan serangan meleset (3) | Engine tidak punya crit, akurasi atau evasion. RNG = `() => 0.5`. | **RNG ber-seed per battle** (deterministik untuk test, acak saat main). Peluang kena = clamp(95 + (SPD penyerang − SPD target) × k, 70, 99)%. Crit dasar 6% dengan damage ×1.5, popup **"KRITIS!"**, SFX dan getaran kecil. Popup **"MELESET"** dengan target menghindar. | M |
| D2 | Status seperti Growl yang menurunkan speed sehingga gampang meleset (3) | Status yang ada: racun (tidak pernah aktif), stun, def_up, shield, regen dan lainnya. `atk_up` tidak pernah dipakai. Urutan giliran dihitung **sekali** di awal battle. | Tambah debuff: **SPD↓** (memengaruhi peluang kena dan urutan giliran), **ATK↓**, **DEF↓**, **Akurasi↓**. Urutan giliran dihitung ulang tiap ronde. Racun benar-benar aktif. Status ditampilkan sebagai ikon kecil di kartu party dan di atas musuh. Ini menyentuh keputusan lama D07, lihat K6. | M |
| D3 | Monster terlalu repetitif; harus punya kekuatan spesial lebih banyak dari kita, tapi difficulty tetap normal (3) | M01–M03 punya **1 jurus**, Oathguard 2. Semua musuh biasa selalu menyerang Yaric (`target()` memilih anggota hidup pertama). | Tiap kroco punya 3–4 jurus (serangan, jurus khas, debuff, kadang buff diri). AI berbobot dengan aturan sederhana (tidak memberi debuff ganda, pilih target secara acak berbobot). Contoh draft: Hollowling: Cakar, *Jerit Hampa* (SPD↓), *Tarikan Bayang* (serap HP kecil). Briaroot: Duri, *Spora* (racun), *Akar Jerat* (SPD↓). Wisplet: *Kilat Wisp* (magic), *Silau* (Akurasi↓), *Kedip* (evasion↑). Oathguard: Tebas, *Ikrar Baja* (DEF↑), *Hantam Sumpah* (stun). Difficulty dijaga dengan **simulasi headless** (lihat §6). | L |
| D4 | Battle bersama teman harus punya Ultimate seperti Limit Break FF7 (15) | Satu-satunya Ultimate adalah **Perlindungan Velthia**, khusus Bab IV dan dibuka lewat flag cerita. Tidak ada gauge umum. Aturan: hanya Perlindungan yang bisa menahan meteor. | **Gauge Ultimate** per karakter yang terisi saat menerima dan memberi damage. Saat penuh, muncul perintah "Ultimate" dengan cut-in singkat. Yaric: jurus baru (misalnya *Tebasan Tanpa Nama*). Torvan: *Keajaiban Kecil* (konsepnya sudah ada di `definitions.ts:99`). Velthia: Ultimate sendiri **di luar** Perlindungan agar keunikan Perlindungan terhadap meteor tidak berkurang. Lihat K7. | L |
| D5 | Tiap naik level dapat jurus baru, dengan animasi bingung "kok bisa" (16) | Yaric **cuma punya 1 jurus aktif (Ground Slam) seumur game**. Poin jurus hanya untuk pasif. Tidak ada animasi naik level. | Tabel jurus per level untuk Yaric, Torvan dan Velthia (Lv 2–10). Setelah layar hasil: cutscene mini (Yaric bersinar, gelembung "?!", baris seperti *"Eh? Tanganku… bergerak sendiri?"*). Ini **cocok dengan canon**: "tubuhnya masih tahu cara menggunakan pedang meski kepalanya kosong" (R02:39). Sistem poin jurus dipertahankan untuk pasif, atau dilebur (K8). | L (desain + VFX) |
| D6 | Boss jangan asal muncul; kenalkan asal-usulnya. Transisi ke boss terlalu cepat (15) | Veyrath: 4 baris Yaric+Torvan dan **tidak ada lore** (canon cuma "catatan penjaga"). | Foreshadowing berlapis di Hutan Lama: makam penjaga, potongan catatan sumpah, Torvan bercerita legenda "ksatria yang masih berjaga". Lalu intro sinematik: kamera bergeser, jeda, Veyrath bangkit perlahan, name plate. Lore dijaga agar tidak membocorkan Varlgrim. | M |
| D7 | Sebelum lawan Oathguard harus ada dialog dulu (17) | Hanya toast "Sosok berzirah…" (`temple.ts:99`) | Dialog singkat 4–8 baris: Oathguard menggumamkan sumpah penjaga kuil (draft), lalu Velthia dan Yaric menanggapi | S |

### E. Layar kemenangan dan reward

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| E1 | Hapus "Ke Judul" dan "Lanjutkan". EXP naik pelan-pelan, lalu emas, baru struk (4) | Panel teks langsung muncul (`BattlePanel.ts:236-268`). **Bug:** "Ke Judul" membuang kemenangan karena `commitVictory()` hanya dipanggil dari "Lanjutkan". | Urutan baru: musuh hilang → banner "MENANG" → bar EXP tiap anggota terisi dengan angka berjalan dan *tick* SFX → emas terhitung → item drop satu per satu → fanfare **Naik Level** dengan kenaikan stat → jurus baru (D5) → kartu ringkasan → tekan tombol apa saja untuk lanjut. Kemenangan **di-commit di awal**. Anggota party kedua juga ditampilkan. | M |

### F. Struktur dunia

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| F1 | Banner nama area di kanan bawah setiap masuk area (4) | Tidak ada. Nama area hanya tampil di menu Jeda. | Banner kanan bawah: nama area (Cinzel) plus subjudul kecil, muncul memudar ±2.5 detik, sekali tiap masuk area | S |
| F2 | Area yang sudah dimasuki bisa didatangi lagi (4) | Hutan 1 → Tepi Hutan → Aveloria hanya satu arah. Bolak-balik hanya ada di Bab II. | **Graf dunia dua arah**: Hutan Awal ⇄ Tepi Hutan ⇄ Aveloria ⇄ *Jalan Barat (baru)* ⇄ Liora ⇄ Hutan Lama ⇄ Reruntuhan. Transisi lewat tepi peta atau pintu, tanpa tombol "Ke X". Batas antar bab (misalnya Bab III terkunci) dijelaskan dengan dialog atau penghalang yang masuk akal. | L |
| F3 | Aveloria ke Liora terlalu tiba-tiba ("Ke Liora" = teleport). Harus jalan dulu dan ketemu monster (11) | `changeArea` langsung pindah map | Peta baru **Jalan Barat/Padang Liora** (±60×30 tile): jalan bercabang, rumput tinggi, satu-dua jalan buntu dengan peti, pos istirahat | L |
| F4 | Rumput yang memicu random battle setiap beberapa langkah acak (11, 14) | **Tidak ada sistem random encounter.** Padahal desain awal (D07, GDD:116, `BATTLE_SYSTEM.md` §10) memang merencanakannya, lalu ditunda di Phase 2. | Tile "rumput tinggi" dan zona encounter. Ambang langkah acak (±12–28 langkah di zona), cooldown setelah battle, tidak aktif saat cutscene atau di kota. Tabel encounter berbobot per area. Kabur diizinkan. Item penolak (`warding_item`) sudah ada di desain. Rumput bergoyang saat diinjak. | M |
| F5 | Jenis monster kroco diperbanyak (11) | Hanya 6 jenis M di seluruh game. **Konflik aturan:** "18 entitas unik: 9 C, 6 M, 3 boss" (CLAUDE.md #4). | Pilihan ada di K5 | M–XL |
| F6 | Kawasan hutan dijadikan tempat battle: bandit atau monster acak (14) | Hutan Lama cuma punya 2 battle scripted dan 1 patroli opsional sekali jalan | Zona encounter di Hutan Awal, Jalan Barat dan Hutan Lama. Event bandit opsional sebagai side-quest kecil (bandit = musuh manusia, ini juga entitas baru, lihat K5). | M |
| F7 | Desa terasa mati; NPC harus beraktivitas seperti jalan dan nyangkul. Berlaku di seluruh game (11, 12) | NPC Bab I/II hanya idle. **Sistem aktivitas sudah ada** di `AveloriaCrisisView.ts:413-474` (rute jalan, menyapu, mengangkut, memberi jalan ke pemain), tapi hanya dipakai di Bab III. | Jadikan sistem tersebut modul umum dan pakai di Aveloria dan Liora Bab I–III. Campuran NPC: ada yang idle, berjalan, nyangkul, menyapu, menimba air, mengobrol berpasangan, anak berlarian. Butuh frame aktivitas di atlas warga (B4). | L |
| F8 | Setiap rumah bisa dimasuki (12) | Tidak ada sistem interior. Bangunan hanya persegi solid. | Sistem interior generik: pintu → fade → peta interior kecil yang dibangun dari kit tile (lantai, dinding, perabot) → NPC dan dialog flavor. Liora: semua rumah (termasuk rumah Zira, F11). Aveloria: rumah-rumah di distrik warga (jumlahnya perlu disepakati, K9). | L–XL |
| F9 | Liora terlalu sempit (13) | 30×22 tile, area jalan 768×552 | Perluas ke ±60×45: ladang, sungai kecil dengan jembatan, kebun, kandang, tempat jemur, kuil dua ukiran, 6–8 rumah yang bisa dimasuki | L |
| F10 | "Kembali melapor" seperti teleport; tidak boleh tanpa kendaraan (16) | `Chapter2Story.ts:114` langsung memindahkan ke depan Velthia | Hapus. Pemain berjalan pulang lewat Hutan Lama → Liora → Jalan Barat → Aveloria. Bisa diisi obrolan perjalanan bersama Torvan (lihat G7). Fast travel baru ada **kalau** cerita memberi kendaraan (K11). | S (setelah F2/F3) |
| F11 | Istirahat harus ada animasi duduk, HP/MP naik pelan-pelan dengan SFX (5) | `{type:'rest'}` langsung mengisi penuh, ditambah toast | Yaric berjalan ke titik istirahat → animasi duduk → layar meredup sebentar → angka HP/MP naik bertahap dengan kilau dan chime lembut → bangun. Butuh frame duduk eksplorasi Yaric (dan follower). | M |
| F12 | Mournfang jangan melayang dan jangan langsung ada. Lapangan kosong → gempa → muncul dari tanah → idle. Yaric berkomentar bingung (5) | Mournfang ditaruh sebagai frame statis dari atlas battle tanpa bayangan (`WorldScene.ts:154-157`). Sudah ada sejak peta dimuat. | Lapangan kosong → trigger → getar kamera, SFX gemuruh, debu → Yaric: *"Eh… gempa? …Tanahnya kenapa?"* → retakan → Mournfang naik dari tanah (*mask reveal* plus debris) → mendarat → idle berulang dengan bayangan → dialog intro yang sudah ada | M |
| F13 | Setiap karakter yang mau hilang dari layar harus lewat transisi gelap (9) | Talric **teleport instan** setelah dialog gerbang (`AveloriaView.ts:56-58`). Tidak ada fade kecuali Torvan di benteng. | Aksi cerita baru `fadeCut` (layar gelap ±300 ms → pindahkan NPC → terang). Audit semua kasus NPC pindah atau hilang di Bab I–III. Alternatif untuk momen tertentu: NPC berjalan keluar layar. | S–M |

### G. Narasi dan dialog

Catatan canon: R02 baris 75 menyatakan **naskah dialog per scene belum dikunci**, jadi dialog boleh ditulis ulang selama plot dan sebab-akibat tetap. Dialog baru ditandai `DRAFT_IMPL` sampai kamu setujui. Teknis: master ada di `DIALOGUE_EVENTS.json` beserta salinan `*.lines.json` dan test kesetaraannya, jadi keduanya selalu diubah bersamaan.

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| G1 | Yaric jangan sok keren atau savage; dia harus kebingungan (7) | Contoh: "Jawaban yang ada." (C1-06-L010). Banyak baris Yaric pendek dan dingin. | **Pass nada untuk semua baris Yaric di Bab I–III:** bingung, canggung, jujur, sesekali bercanda karena gugup. Contoh: "Jawaban yang ada." → *"Eh… aku juga nggak tahu. Serius, aku bukan lagi ngelawak."* | M |
| G2 | Velthia: ngobrol dulu, basa-basi panjang, cerita soal kerajaan. Ambil hati lewat perkembangan karakter (9) | C1-08 berisi 17 baris plus 1 pilihan | Perluas ke ±40–50 baris: kecanggungan pembuka, Velthia bercerita soal beban istana, lonceng dan rakyat, saling mengusik, Yaric tanpa sengaja membuatnya tertawa. **Didukung canon** (R02:41: "dimulai kikuk… saling mengusik… membuat Velthia tertawa"). | M |
| G3 | Zira: jangan langsung bahas The Fate. Yaric harus sopan; Zira mengajak minum teh di rumahnya dulu (12) | C2-03: Yaric langsung "Mencari cerita tentang The Fate." | Urutan baru: salam → Yaric bertanya dengan canggung → Zira menegur halus ("anak muda, cerita lama tidak diceritakan sambil berdiri") → ajakan minum teh → interior rumah Zira (F8) → basa-basi soal desa dan panen → baru cerita The Fate dan dua ukiran. Isi canon tetap. | M |
| G4 | Batu bertuliskan "Yaric". Klaim namanya diganti: *"Yaric..? Nama yang bagus, kuambil saja sebagai identitasku." / "Mulai sekarang, namaku Yaric, haha"* (13) | Sekarang: suara gaib "...Yaric." lalu pikiran *"(Itu namaku… rasanya benar.)"* (`chapter2.ts:35-41`, DRAFT_IMPL) | Pakai baris dari kamu. **Cocok dengan tema canon** "identitas tidak cuma datang dari ingatan" (R02:33). Ada ironi dramatisnya juga, karena canon menyatakan Yaric memang nama aslinya di kehidupan itu. Pertanyaan: apakah efek "suara gaib" tetap dipakai (K12)? | S |
| G5 | Karakter yang belum menyebut nama harus tampil "????" (14) | Hanya Yaric yang bisa anonim (`identity.ts:33-36`). Torvan sudah berlabel "Torvan" sebelum memperkenalkan diri, begitu juga Talric, Nambo, Zira, Azie dan Derrria. | Sistem umum `known.<id>`: label "???" sampai namanya diucapkan atau diperkenalkan. Audit siapa dikenalkan di mana. Nambo dan Derrria butuh baris perkenalan baru. Velthia memakai label "Ratu" sampai namanya disebut (K13). Flag ditambahkan secara aditif; save lama mendapat semua flag yang sudah terlewati. | M |
| G6 | Petunjuk jangan diucapkan terang-terangan; cukup "Jurnal sudah tercatat" (10) | Contoh "Surat pengantarmu sudah siap. Penjaga Liora akan…" ternyata baris Velthia yang tampil sebagai SYSTEM tanpa nama atau portrait. Tidak ada toast jurnal. | Toast **"Jurnal diperbarui"** dengan ikon buku dan SFX halaman. Audit semua baris yang menyebut tujuan secara eksplisit, lalu pindahkan isinya ke Jurnal. Baris Velthia dikembalikan ke speaker yang benar dengan isi yang tidak menggurui. | S–M |
| G7 | Akhir Bab II terlalu cepat, terasa sekelebat; perkembangan karakter tidak terasa (16) | C2-08 dan C2-09 pendek, ditambah teleport | Perjalanan pulang (F10) dengan obrolan Torvan dan Yaric di perjalanan atau di api unggun. C2-09 diperluas sesuai canon R02:47: obrolan hal kecil dengan Velthia (makanan yang tidak disukai, kebiasaan yang menyebalkan, rasanya dinilai sebelum sempat menjelaskan diri). | M |
| G8 | Dialog cringe secara umum (9) | Banyak baris sangat pendek dan "puitis" | Pass editorial Bab I–III untuk semua karakter, mengikuti suara tiap karakter (RULES §7.3), dengan bahasa natural dan santai (Phase 10 sudah membolehkan "nggak") | ⊂ G1/G2 |

### H. UI menu dan equipment

| # | Keluhan (hal.) | Kondisi sekarang / penyebab | Usulan | Ukuran |
|---|---|---|---|---|
| H1 | Simpan dan Muat dipisah (10) | Satu entri "Simpan / Muat" → `SaveLoadScene` | Dua entri, **Simpan** dan **Muat**. `SaveLoadScene` menerima parameter mode, dengan judul dan aksi yang berbeda | S |
| H2 | Derrria jual baju, tapi setelah dipakai tidak ada perubahan (8) | Yaric **sudah memakai** "Baju Jalan" sejak awal, jadi barang yang dijual identik. Equipment tidak pernah memengaruhi sprite. | Toko menjual pakaian yang berbeda, dan pakaian mengubah tampilan **lewat palette-swap** (warna jubah, baju dan celana) di sprite eksplorasi, sprite battle dan portrait. Tidak perlu menggambar ulang semua frame. Contoh: *Mantel Pengembara* (merah, default), *Jaket Pasar Aveloria* (biru tua/krem), *Rompi Penjaga* (hijau zaitun). | M |

---

## 2. Temuan tambahan (tidak kamu sebut, ketemu saat analisis)

1. **"Ke Judul" di layar menang membuang EXP, emas dan flag battle** (`BattleScene.ts:130`). Hilang dengan E1.
2. **RNG tetap 0.5:** racun Briaroot 25% tidak pernah terjadi dan Kabur selalu berhasil (`BattleEngine.ts:258,457,491`).
3. **Musuh biasa selalu menyerang Yaric** (`target()` `:286-293`).
4. **Level up dan jurus baru anggota party kedua tidak pernah ditampilkan** di layar hasil.
5. **Riftborn melayang 15 px** karena hover terhitung dua kali (`BattleAtlas.ts:82-85` + `BattleScene.ts:190`).
6. **Baris Velthia tampil sebagai SYSTEM** tanpa nama atau portrait (`Chapter2Story.ts:9-11,72`).
7. **Velthia dan Talric berlabel nama** padahal belum diperkenalkan; "Velthia" tidak pernah diucapkan di Bab I–II.
8. **Wisplet** di desain adalah penyerang magic, tapi di engine memakai serangan fisik ATK 10.

---

## 3. Konflik dengan aturan atau canon yang ada

| Aturan sekarang | Bentrok dengan permintaan | Catatan |
|---|---|---|
| CLAUDE.md #4: "18 entitas unik (6 M)" | F5/F6: kroco lebih banyak jenisnya, bandit | Perlu kamu putuskan (K5) |
| RULES.md:323: sketsa tangan pasangan adalah input final, konsep wajah/kostum AI tidak boleh final | B1–B7: gambar ulang sprite | Phase 10 sudah memakai imagegen atas izinmu. Perlu ditegaskan jalur art berikutnya (K1) |
| D07 / `BATTLE_SYSTEM.md`: status cuma Racun, Stun, ATK↑, DEF↑; hasil deterministik diutamakan | D1/D2: crit, miss, SPD↓ dan lainnya | RNG ber-seed tetap bisa diuji deterministik. Daftar status perlu diperluas (K6) |
| `ULTIMATE_SHIELD_MECHANIC.md`: hanya Perlindungan yang selamat dari meteor | D4: Ultimate untuk semua | Bisa berdampingan selama Ultimate lain tidak menahan meteor (K7) |
| Kontrak meteor: telegraph, **tanpa RNG** | D1: miss/crit global | Perlindungan dan aksi kontra meteor dikecualikan dari RNG (selalu kena) |
| `GAME_SYSTEMS.md`: game pendek, tanpa grinding | F4: random encounter | Rate rendah, Kabur bisa, kurva EXP disetel ulang, ada item penolak |
| Save `save_v2` schema 2 | Area baru, flag `known.*`, outfit | Penambahan dibuat aditif. Validasi `AreaId` di save perlu dicek; kalau ditolak, perlu migrasi ke schema 3 |
| Fokus revisi: Bab I–III | Sistem global (battle, follower, encounter) juga mengenai Bab IV dan Ending | Bab IV wajib diuji regresi, termasuk keseimbangan Varlgrim |

---

## 4. Keputusan yang perlu kita obrolin

- **K1. Jalur art untuk gambar ulang NPC dan battle.** Rekomendasi saya: *pixel pass* di resolusi asli berbasis rig tubuh Yaric (seperti `author-yaric-sprites.py`), dimulai dari **pilot 1 karakter (Nambo)** untuk kamu review sebelum lanjut ke yang lain. Alternatif: kamu atau pasangan memberi sketsa, imagegen ulang, atau artist eksternal.
- **K2. Urutan kerja** (lihat §5): fondasi dulu atau art dulu?
- **K3. Cakupan Bab IV dan Ending:** cukup regresi atau ikut dipoles?
- **K4. Target durasi Bab I–III** setelah revisi (sekarang perkiraan ±45–60 menit)? Ini menentukan jumlah encounter, luas peta dan interior.
- **K5. Monster baru:** (a) izinkan 4–6 kroco baru untuk Bab I–III dan bandit, sehingga aturan 18 entitas direvisi; (b) tetap 6 M, ditambah varian elit atau warna dan moveset berbeda; (c) campuran.
- **K6. Daftar status final:** Racun, Stun, SPD↓, ATK↓, DEF↓, Akurasi↓, ATK↑, DEF↑, ditambah regen dan shield yang sudah ada. Terlalu banyak?
- **K7. Ultimate:** gauge untuk semua dengan Perlindungan tetap terpisah (rekomendasi), atau Perlindungan dijadikan Ultimate Velthia?
- **K8. Jurus per level:** benar-benar **setiap level** (9 jurus per karakter, berat) atau setiap 2 level ditambah pasif di level ganjil (rekomendasi)? Sistem poin jurus dipertahankan?
- **K9. Interior:** semua rumah Liora plus berapa rumah di Aveloria? Rekomendasi: Liora semua (6–8), Aveloria 4–5 dan istana.
- **K10. Main menu:** bagian mana yang terasa alay (warna lime, siluet, busur, font)? Ada referensi?
- **K11. Fast travel:** sama sekali tidak ada di Bab I–III, atau kereta kuda dibuka setelah Bab II?
- **K12. Klaim nama:** efek "suara gaib" dihapus total, atau tetap ada sebagai gema samar setelah Yaric bilang "haha"?
- **K13. Label Velthia** sebelum namanya disebut: "???" atau "Ratu"? (Rekomendasi: "Ratu".) Lalu ejaan **Derrria** (3 r, sesuai dokumen) atau **Derria**?

---

## Keputusan Game Director

*Dicatat berdasarkan arahan Game Director (2 Desember 2026). Revisi **belum dieksekusi**.*

- **Target umum:** Game dibuat lebih matang secara keseluruhan dan dunianya terasa lebih "hidup".
- **Aturan eksekusi & pelaporan wajib:** Setiap kali AI mengeksekusi pekerjaan, AI wajib memberi tahu apa yang sedang/akan dieksekusi dan mencatat progresnya di lokasi catatan tetap (`docs/production/revision01/PROGRESS.md` serta laporan tahap) agar Game Director dan sesi AI berikutnya selalu tahu posisi proyek.

| Poin | Keputusan |
|---|---|
| **K1 (Jalur art)** | Pixel pass di resolusi asli berbasis rig Yaric. Buat **1 contoh pilot dulu (Nambo)**; lanjut ke karakter lain hanya setelah pilot di-approve. |
| **K2 (Urutan kerja)** | Setuju dengan urutan bertahap (Fondasi + pilot Nambo → Battle → Dunia → Narasi → Art pass penuh → Polish Bab IV/Ending & QA). |
| **K3 (Bab IV & Ending)** | **Ikut dipoles sekalian** (bukan cuma regresi) agar keseluruhan game matang dan bebas bug. |
| **K4 (Durasi Bab I–III)** | Bisa sampai **±2 jam** jika eksplorasi. |
| **K5 (Monster baru)** | **C (Campuran):** tambah sedikit kroco baru + bandit manusia (aturan lama 18 entitas / 6 M direvisi), ditambah varian warna/elit dengan moveset berbeda. |
| **K6 (Daftar status)** | 10 status (`Racun`, `Stun`, `SPD↓`, `ATK↓`, `DEF↓`, `Akurasi↓`, `ATK↑`, `DEF↑`, `Regen`, `Shield`) sudah pas. |
| **K7 (Limit Break)** | Tiap karakter punya Limit Break masing-masing; **Perlindungan Velthia** tetap terpisah (khusus momen meteor Bab IV). Nama mekanik di game (usulan): **Gema Takdir** (bisa disesuaikan jika perlu). |
| **K8 (Jurus & level)** | Dapat jurus baru tiap **2–3 level** ala Pokémon dengan **batas maksimal 3 jurus aktif** per karakter (jika penuh saat dapat jurus baru, harus menghapus/mengganti salah satu jurus lama). **Sistem poin jurus dihapus.** |
| **K9 (Interior rumah)** | Semua rumah Liora bisa dimasuki (6–8 rumah). Aveloria cukup **4–5 rumah warga + istana**; rumah yang tidak bisa dimasuki diberi interaksi/sign (misalnya *"Hmm, pemiliknya lagi nggak ada."*). |
| **K10 (Main menu)** | Menu sekarang terasa seperti "tempelan" sehingga terkesan alay. Perlu didesain ulang agar menyatu sebagai satu komposisi utuh. |
| **K11 (Fast travel)** | Tidak ada teleport instan tanpa alasan. Fast travel balik ke kota dibuka setelah pemain **berkenalan/melawan naga lalu menjinakkannya**, sehingga naga tersebut memiliki skill terbang untuk fast travel (ala Pokémon). |
| **K12 (Klaim nama Yaric)** | Memakai dialog pilihan Game Director, dengan efek **"suara gaib" tetap ada sebagai bisikan samar** setelah Yaric tertawa. |
| **K13 (Label & ejaan)** | Label nama Velthia sebelum memperkenalkan diri memakai **"???"** (bukan "Ratu"). Ejaan nama penjual baju dibakukan menjadi **Derria** (2 huruf `r`). |

---

## 5. Tahapan Disetujui: 6 Phase (satu tahap per sesi, masing-masing dengan gate QA)

| Tahap | Isi | Gate |
|---|---|---|
| **R1 Fondasi, Mode Developer, & Pilot Nambo** | **Mode Developer** (lompat chapter/area + God Mode untuk QA), A1, A3, B8, C1, C4, C7, E1 (commit di awal plus animasi), F1, F13, G6, H1, RNG ber-seed (fondasi D1), **pilot sprite Nambo** (K1) | Build plus unit test hijau, Mode Developer berfungsi, screenshot sebelum/sesudah, kamu menilai pilot Nambo |
| **R2 Overhaul battle** | C2, C3, C5, C6, D1–D4, **Gema Takdir** (K7), **maks 3 jurus aktif + hapus poin jurus ala Pokémon** (K8), D7, intro Veyrath (D6) | Simulasi difficulty (§6), Bab IV meteor tetap adil, review visual |
| **R3 Dunia, Peta & Naga Fast Travel** | F2, F3, F4, F6, F7, F8 (Liora semua; Aveloria 4–5 + istana + sign K9), F9, F10, F11, F12, B6 (follower), A2 (kode), **event naga jinak untuk fast travel** (K11) | Playthrough Bab I–III tanpa teleport, encounter rate wajar, save lama tetap bisa dimuat |
| **R4 Narasi & Dialog** | G1–G5 (label `"???"` termasuk Velthia, ejaan **Derria**, K13), G7, G8, K12 (klaim nama + bisikan samar), D6 lore, lore naga. **Naskah diserahkan sebagai dokumen dulu untuk kamu setujui**, baru dimasukkan ke game. | Persetujuanmu atas naskah, test kesetaraan dialog hijau |
| **R5 Art pass penuh & Main Menu** | B1–B5, B7, **B9 (redesign Main Menu menyatu, K10)**, A2 (frame lari), H2 (palette outfit), kroco baru + varian elit (K5=C) | Review manusia per karakter, aset dicatat jujur di `ASSET_INDEX.md` |
| **R6 Polish Bab IV, Ending & QA Menyeluruh** | Polish visual/UI/dialog/pacing Bab IV & Ending (K3), simulasi difficulty, playthrough penuh Title → Ending tanpa bug | Build, unit test, dan playthrough penuh bebas bug |

Catatan: R4 (menulis naskah) bisa dikerjakan paralel sebagai dokumen. R5 sangat bergantung pada persetujuan pilot Nambo (K1). Progres tiap phase dicatat di `docs/production/revision01/PROGRESS.md`.

---

## 6. Rencana verifikasi (untuk tiap tahap nanti)

- Jalankan `. .\web\scripts\dev-env.ps1`, lalu `npm --prefix web run build` dan `npm --prefix web test`. Test yang ada (kesetaraan dialog, save) wajib tetap hijau.
- Test baru:
  - RNG ber-seed (crit dan miss deterministik dengan seed tetap)
  - perhitungan ulang urutan giliran setelah SPD↓
  - musuh mati dikeluarkan dari panggung
  - victory di-commit sebelum animasi
  - graf area dua arah
  - ambang dan cooldown encounter
  - migrasi save untuk area baru dan flag `known.*`
- **Simulasi difficulty headless:** jalankan `BattleEngine` ×1000 per encounter di level yang diharapkan. Target "normal": win rate kroco ≥ 97%, boss 75–90% di percobaan pertama, rata-rata 3–6 ronde untuk kroco.
- Playthrough manual di `http://127.0.0.1:5173/` (desktop 1366×768 dan 1920×1080). Screenshot sebelum/sesudah tiap poin dilampirkan di laporan tahap.
- Regresi Bab IV (Varlgrim dan meteor) dan Ending setelah R2 dan R3.
- Semua art tetap **NEEDS_REVIEW** sampai kamu setujui. Tidak ada BGM yang dibuat (aturan tetap).
