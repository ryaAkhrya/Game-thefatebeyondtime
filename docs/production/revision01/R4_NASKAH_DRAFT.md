# R4 — Naskah Draft Bab I–III (untuk persetujuan Game Director)

**Tanggal:** 3 Desember 2026 · **Status:** `DISETUJUI GD (3 Des 2026) — diimplementasikan di R4b`

> **Keputusan GD:** naskah disetujui seluruhnya; §8.2 api unggun cadangan di gerbang selatan Aveloria; §8.3 "Velthia saja" oke; §8.4 bunga makam oke.
> **Penyesuaian saat implementasi (tanpa mengubah maksud):** baris Zira "Satu di pojok itu, satu di halaman" → "Dua-duanya di halaman, di samping bingkaiku", karena kedua ukiran memang berada di halaman, bukan di dalam rumah.
**Cakupan:** G1, G2, G3, G4/K12, G5/K13, G6 (sisa), G7, G8, D6 lore Veyrath, lore naga. Bab IV & Ending tidak disentuh (masuk R6).
**Pegangan:** canon `CERITA_APPROVED_REVISI_02.docx` (plot tidak berubah), RULES §7.3 (suara tiap karakter), keputusan K12/K13.

## Cara membaca

- Tiap adegan ditulis **utuh dalam versi barunya**. Tanda di ujung baris:
  - `(baru)` = baris baru · `(ubah)` = baris lama yang ditulis ulang · tanpa tanda = baris lama dipertahankan.
- `???` = label nama yang tampil di kotak dialog sebelum tokoh itu dikenal. `[narasi]` = teks tanpa pembicara. `[pikiran]` = monolog batin Yaric.
- `→ known.Cxx` = titik baris ini membuka label nama tokoh.
- Kalau ingin mengoreksi: cukup sebut ID adegan + kutip barisnya, misalnya "C1-08: baris koki diganti".

## 0. Pedoman suara (dipakai untuk seluruh pass)

| Tokoh | Arah | Kata ganti |
|---|---|---|
| **Yaric** | Bingung, canggung, jujur. Bercanda kalau gugup. Sering bertanya balik. **Tidak pernah sok keren atau dingin.** | `aku` · `kamu` (ke Velthia sesudah akrab tetap `kamu`) |
| **Velthia** | Tegas di depan umum. Kering dan usil saat berdua. Menanggung beban istana tanpa mengeluh panjang. | `aku` · `kau` |
| **Torvan** | Bocah, mengelak, komentar lucu, sesekali tahu terlalu banyak (benih "pencipta dunia"). Tidak berfilsafat. | `aku` · `kamu` |
| **Talric** | Ringkas, keamanan dulu. Hormat harus diperoleh. | `aku` · `kau` |
| **Azie** | Data, catatan, tanggung jawab. Ragu kalau bukti kurang. | `aku` · `kau` |
| **Zira** | Tua, sabar, punya versi cerita sendiri. Tidak menjawab semua sekaligus. | `aku` · `kau` / "anak muda" |
| **Nambo** | Pengembara praktis dan membumi. Tidak terdengar seperti tutorial. | `aku` · `kamu` |
| **Derria** | Pedagang dengan selera. Usil soal harga, bukan badut. | `aku` · `kau` |

Bahasa: natural dan santai (`nggak`, `kayaknya`, `bikin`) untuk Yaric, Torvan, Nambo. Tokoh istana tetap baku ringan. Tidak ada kalimat "puitis kosong".

---

## 1. Audit label `???` (G5 / K13)

Aturan: semua tokoh bernama tampil `???` sampai namanya diucapkan di layar. Peran tanpa nama ("Penjaga", "Warga", "Bangsawan") tetap memakai label peran. Save lama otomatis mendapat semua `known.*` yang sudah terlewati (diturunkan dari flag progres).

| Tokoh | Label `???` di | Nama terbuka di | Baris pemicu |
|---|---|---|---|
| Nambo (C08) | C1-02 awal | C1-02 | "Aku Nambo." (baru) |
| Talric (C06) | C1-06 awal | C1-06 | "Aku Talric, kapten penjaga gerbang." (baru) |
| Azie (C05) | C1-07 baris 1 | C1-07 | Talric menyebut "Azie", lalu Azie memperkenalkan diri (baru) |
| Velthia (C02) | C1-08 awal | C1-08 | "Velthia. Ya, ratunya." (baru) |
| Derria (C09) | sapaan pertama di pasar | sapaan pertama | "Selamat datang di lapak Derria." (ubah) |
| Zira (C07) | C2-03 awal | C2-03 | "Zira. Semua orang di desa ini memanggilku begitu…" (baru) |
| Yaric (C01) | sampai batu nama | C2-04 | Klaim nama K12 (sudah berjalan lewat `identity.name_known`) |
| Torvan (C03) | C2-05 L002–L009 | C2-05 L010 | "Torvan. Kamu?" (sudah ada, kini label `???` sebelumnya) |
| Veyrath | — | plakat nama intro | Plakat "VEYRATH · Penjaga yang Tak Pulang" tampil sebelum ia bicara |
| Oathguard | baris pertama | baris kedua | Velthia: "Arsip menyebut mereka Oathguard." (ubah) |
| Sayap Senja | sampai dinamai | R3-DR-09 | sudah berjalan |

Ejaan dibakukan: **Derria** (di kode masih ada `DERRRIA_GREETING`; diganti saat implementasi).

---

## 2. BAB I

### C1-01 · Bangun di hutan — *tetap*
Tiga baris pikiran ("Hah...?", "Ini di mana?", "Aku... tadi sedang apa?") dan baris periksa sudah sesuai nada. Tidak diubah.

### C1-02 · Bertemu Nambo — *ubah ringan + perkenalan*
- **???:** Hei! Kamu dari arah sana? (ubah)
- **[Yaric]:** Kayaknya. …Iya. Mungkin. (ubah)
- **???:** Mungkin?
- **[Yaric]:** Aku baru bangun. Di tanah. Dan aku nggak ingat gimana bisa sampai di sini. (ubah)
- **???:** Ada yang sakit?
- **[Yaric]:** Kepala. Tapi bukan benjol. Rasanya kayak lemari yang isinya diambil semua. (ubah)
- **???:** Wah. Namamu siapa?
- **[Yaric]:** Itu… juga termasuk isi lemarinya. (ubah)
- **???:** Harimu lagi berat, ya.
- **[Yaric]:** Kamu selalu nenangin orang kayak gitu?
- **???:** Biasanya berhasil. Aku Nambo. Pengembara. Biasanya aku yang paling tahu jalan. (ubah) → `known.C08`
- *[pilihan: "Ada kota dekat sini?" / "Kamu bisa tunjukin jalan?"]* (ubah ringan)
- **Nambo:** Ikuti jalan ini terus sampai gerbang batu. Itu Aveloria. Ada tabib, ada penjaga, dan banyak orang yang lebih pintar dariku. (ubah)
- **[Yaric]:** Kamu nggak ikut?
- **Nambo:** Aku lagi nyari jalan yang tadi kulewati. Tapi kok pohon yang sama muncul dua kali, ya?
- **[Yaric]:** …Jangan-jangan kamu yang nyasar. (ubah)
- **Nambo:** Bisa jadi. Tapi aku cukup yakin tadi pohonnya yang pindah.
- **Nambo:** Oh, satu lagi. Kalau ketemu makhluk hitam berasap, jangan diajak ngobrol. Aku udah coba. (baru)
- **[Yaric]:** Terus? (baru)
- **Nambo:** Aku masih di sini, kan? Berarti larinya berhasil. (baru)

> *Catatan:* label Yaric masih `???` di layar (nama belum diketahui). Ulang-bicara Nambo memakai dua baris "pohon pindah" seperti sekarang.

### C1-03 · Papan & peti — *tetap*

### C1-04 · Hollowling pertama — *ubah*
- **[Yaric]:** Eh— apa itu?! Itu… hidup? (ubah)
- *(menang)* **[Yaric]:** Aku… bisa bertarung? (ubah)
- **[Yaric]:** Tanganku gerak duluan sebelum aku sempat mikir. Itu kabar baik, kan? …Kan? (ubah)

### C1-05 · Mournfang — *ubah*
- *(gempa, R3-MF-01)* **[Yaric]:** Eh— gempa? Tanahnya… kok kayak napas? (ubah)
- **[Yaric]:** Aku nggak mau berantem sama kamu. Serius. Kita bisa sama-sama pergi, oke? (ubah)
- *(Mournfang menggeram)* **[Yaric]:** …Oke. Aku udah nyoba. (ubah)
- *(menang)* **[Yaric]:** Dia kelihatan… kesakitan. Bukan marah. (ubah)
- **[Yaric]:** Hutan ini kenapa, sih? (ubah)

### C1-06 · Gerbang Aveloria, Talric — *ubah + perkenalan*
- **???:** Berhenti. Tangan jauh dari pedang. (ubah)
- **[Yaric]:** Eh— iya, iya. Ini. Jauh. Lihat? Jauh banget. (ubah)
- **???:** Dari mana kau datang?
- **[Yaric]:** Dari hutan sebelah barat. Ada pengembara yang nunjukin jalan. (ubah)
- **???:** Namanya?
- **[Yaric]:** Nambo. Orangnya baik. Agak nyasar, tapi baik. (ubah)
- **???:** Dan namamu?
- **[Yaric]:** …Itu pertanyaan yang susah. (ubah)
- **???:** Itu pertanyaan paling gampang di gerbang ini. (ubah)
- **[Yaric]:** Aku tahu. Masalahnya aku juga nggak tahu jawabannya. Serius, aku bukan lagi ngelawak. (ubah — contoh G1 dari analisis)
- **???:** Beberapa orang pulang dari hutan dengan ingatan bolong. Kau bukan yang pertama. (ubah)
- **[Yaric]:** Ada yang sembuh?
- **???:** Aku bukan tabib. Aku Talric, kapten penjaga gerbang. Tugasku memastikan orang tanpa nama tidak berkeliaran sendirian. (ubah) → `known.C06`
- **[Yaric]:** Jadi… aku ditangkap? (baru)
- **Talric:** Diantar. Bedanya, kau masih boleh jalan sendiri. Ikut. Ada orang yang menyimpan semua laporan semacam ini. (ubah)

### C1-07 · Arsip, Azie — *ubah + perkenalan*
- **???:** Kalau ini laporan ketiga hari ini, tulisanku mulai lebih buruk daripada isinya. (ubah ringan)
- **Talric:** Azie. Orang dari hutan. Tidak ingat siapa dirinya. (ubah) → `known.C05`
- **Azie:** Lagi? (tetap)
- **Azie:** Maaf. Azie, penasihat istana. Aku yang mencatat hal-hal yang tidak masuk akal di kota ini. Belakangan, pekerjaanku banyak. (baru)
- **[Yaric]:** Salam kenal. Aku… ya, belum ada namanya. Maaf. (baru)
- **Azie:** Tidak apa. Kolom nama boleh kosong. Kolom kejadian yang tidak boleh. (baru)
- **Azie:** Ada warga yang yakin semua ini berhubungan dengan cerita lama. Mereka menyebutnya The Fate.
- **[Yaric]:** The Fate? Itu nama penyakit? …Tolong bilang bukan penyakit. (ubah)
- **Azie:** Menurut sebagian orang, kutukan. Menurut yang lain, makhluk. Tidak ada dua laporan yang sepakat. (ubah ringan)
- **[Yaric]:** Hebat. Jadi kita bahkan nggak tahu apa yang harus ditakuti. (ubah ringan)
- **Azie:** Kita tahu ada yang berubah. Untuk memulai, itu cukup. (ubah ringan)
- **Talric:** Ratu meminta diberi tahu kalau ada orang lain yang kehilangan ingatan.
- **[Yaric]:** Ratu? Aku langsung ketemu ratu? Dengan baju begini? (baru)
- **Azie:** Bajumu bukan bagian terburuk dari laporanmu. Kita laporkan yang kita tahu. Bukan sisanya. (ubah)

### C1-08 · Audiensi Velthia — *diperluas (G2), ±45 baris*
Alur canon R02:19: dimulai kikuk → saling mengusik → Yaric membuat Velthia tertawa saat ia kesal oleh urusan istana → Velthia menemuinya karena ingin mendengar jawabannya sendiri.

**Bagian 1 — kikuk**
- [narasi] Seorang perempuan berdiri di dekat jendela, membaca surat dengan dahi berkerut. Ia belum menoleh. (baru)
- **???:** "Lumbung timur meminta tambahan penjaga. Lumbung barat meminta penjaga timur dikurangi." Mereka sadar dua surat ini datang di hari yang sama? (baru)
- [narasi] Ia mengetuk meja tiga kali, lalu meletakkan surat itu di tumpukan sebelah kiri. (baru — benih C2-09)
- [pikiran] Dia ngomong sama surat? (baru)
- **???:** Penjaga bilang kau muncul dari hutan tanpa ingatan.
- **[Yaric]:** Eh— iya. Itu aku. Halo. Aku harus berlutut? Membungkuk? Aku nggak ingat aturannya. Aku nggak ingat apa-apa, sebenarnya. (baru)
- **???:** Berdiri saja. Kalau kau berlutut, aku harus menunggu kau bangun lagi, dan hari ini sudah cukup panjang. (baru)
- **[Yaric]:** …Kamu ratunya, ya? (baru)
- **???:** Velthia. Ya, ratunya. Dan kau? (baru) → `known.C02`
- **[Yaric]:** Nah, itu dia. Bagian itu masih kosong. (baru)
- **Velthia:** Masalahmu ternyata menyulitkan hampir setiap pertanyaan.
- **[Yaric]:** Aku bisa mulai jawab asal-asalan, kalau itu membantu. (ubah ringan)
- **Velthia:** Jangan. Istana sudah punya cukup banyak orang yang melakukan itu.

**Bagian 2 — saling mengusik**
- **Velthia:** Kalau penjaga juga bilang kau membuat masalah? (ubah, dari L002–L003)
- **[Yaric]:** Itu belum terbukti. …Belum. (ubah)
- **Velthia:** Jadi ada kemungkinan?
- **[Yaric]:** Lumayan besar, kayaknya. Aku baru kenal diriku sendiri dua jam. (ubah)
- **Velthia:** Kau punya tempat tinggal?
- **[Yaric]:** Kalau punya, aku nggak ingat letaknya. Mungkin aku tinggal di pohon. (ubah)
- **Velthia:** Kapten Talric akan senang mendengarnya. (baru)
- [jeda]
- **Velthia:** Kau sering menatap orang selama itu? (baru — kalibrasi RULES §7.4)
- **[Yaric]:** Eh? Maaf. Aku lagi berusaha ingat sesuatu. (baru)
- **Velthia:** Dan wajahku membantu? (baru)
- **[Yaric]:** Sedikit. Kayaknya. (baru)
- **Velthia:** Jawaban yang meyakinkan. (baru)
- **Velthia:** Satu lagi. Kau sering memegang gagang pedang setiap kali mencari jawaban? (ubah, dari L010–L012)
- **[Yaric]:** Hah? …Oh. Nggak tahu. Tanganku kayaknya punya kebiasaan sendiri. Kamu sering merhatiin orang baru sedetail itu? (ubah)
- **Velthia:** Hanya yang jawabannya mencurigakan.
- *[pilihan: "Aku tersinggung." / "Berarti aku istimewa?"]*
- **Velthia:** Kau pandai menghindari pertanyaan. Sayangnya, aku masih punya beberapa.

**Bagian 3 — beban istana & tawa**
- **[Yaric]:** Boleh aku yang nanya satu? (baru)
- **Velthia:** Satu. (baru)
- **[Yaric]:** Surat tadi. Yang bikin dahimu berkerut. Itu soal apa? (baru)
- **Velthia:** …Kau memperhatikan juga, rupanya. (baru)
- **Velthia:** Lumbung. Dua bangsawan, dua lumbung, dua permintaan yang saling meniadakan. Dan keduanya ditutup dengan "demi rakyat". (baru)
- **[Yaric]:** Terus rakyatnya bilang apa? (baru)
- **Velthia:** Rakyat tidak menulis surat. Mereka antre roti dan bertanya kenapa lonceng berbunyi di jam yang salah. (baru)
- **Velthia:** Semua orang di istana punya pendapat tentang apa yang dibutuhkan kota. Tapi yang naik ke menara lonceng tiap pagi, yang tahu kapan jarumnya macet, cuma satu orang tua dengan lutut sakit. (baru)
- **[Yaric]:** Jadi kamu lebih percaya tukang lonceng daripada bangsawan? (baru)
- **Velthia:** Tukang lonceng tidak pernah mengirimiku surat tiga halaman. (baru)
- **[Yaric]:** Mungkin dia mau. Cuma susah nulis sambil manjat. (baru)
- **Velthia:** …Pfft. (baru — ekspresi tertawa)
- **Velthia:** Maaf. Itu tidak sopan. Aku sedang kesal pada lumbung, bukan padamu. (baru)
- **[Yaric]:** Nggak apa-apa. Aku lebih suka diketawain daripada ditahan. (baru)
- **Velthia:** Jangan senang dulu. Pilihan kedua masih ada di meja. (baru)
- **[Yaric]:** …Oke. Dicatat. (baru)

**Bagian 4 — keputusan**
- **Velthia:** Kenapa kau datang ke Aveloria, kalau tidak ingat apa-apa? (baru)
- **[Yaric]:** Karena ada orang yang bilang di sini ada tabib, penjaga, dan orang-orang yang lebih pintar dari dia. Dan karena ke arah lain isinya pohon semua. (baru)
- **Velthia:** Alasan yang jujur. Jarang ada yang datang ke istana dengan alasan sejujur itu. (baru)
- **Velthia:** Untuk sementara, tinggal di kota. Azie akan memeriksa apa yang bisa ditemukan soal hutan dan orang-orang yang lupa. (ubah ringan)
- **[Yaric]:** Kamu… beneran percaya sama orang asing kayak aku? (ubah)
- **Velthia:** Aku baru memberimu tempat bermalam. Jangan melebih-lebihkan.
- **Velthia:** Aku menemuimu bukan karena percaya. Aku ingin mendengar jawabanmu sendiri, sebelum orang lain menjawabkannya untukmu. (baru — canon R02:19)
- **[Yaric]:** Terus? Jawabanku gimana? (baru)
- **Velthia:** Berantakan. Tapi milikmu sendiri. Itu sudah lebih baik dari kebanyakan surat di mejaku. (baru)
- [narasi] Velthia kembali ke jendela. Kali ini, dahinya tidak berkerut. (baru)

### C1-09 · Lonceng dua kali — *ubah ringan*
- [pikiran] Udah malam, ya. (ubah dari "Sudah larut.")
- *(dentang kedua)* [pikiran] Eh? Lagi? (ubah dari "Apa?")
- **Velthia:** Tadi juga begitu. Rasanya… aku sudah pernah mendengar yang kedua ini.
- **[Yaric]:** Aku juga. Tapi nggak tahu kapan. Aneh banget. (ubah ringan)
- Baris Azie, Talric, Velthia lainnya tetap.

### Pasar · Derria — *ubah + perkenalan*
- **???:** Selamat datang di lapak Derria. Kain untuk yang kedinginan, botol untuk yang kebanyakan luka. Kau kelihatan butuh dua-duanya. (ubah) → `known.C09`
- *(sapaan berikutnya)* **Derria:** Harga di sini sudah termasuk senyum. Tawar boleh, menang jarang. (baru)

---

## 3. BAB II

### C2-01 · Azie, dua catatan — *ubah ringan*
- **[Yaric]:** Kabar baik atau kabar buruk? …Kabar baik dulu, deh. (ubah L002)
- **[Yaric]:** Jadi aku harus nyari orang yang nyimpan kertas yang belum rusak. Kedengarannya gampang. Pasti nggak gampang. (ubah L008)
- Baris lain tetap.

### C2-02 · Velthia, surat pengantar — *ubah ringan*
- **[Yaric]:** Kok kedengarannya kamu udah yakin aku bakal nyasar? (ubah L002)
- **[Yaric]:** Tetap aja. Makasih. (ubah L009)
- **[Yaric]:** Aku usahakan dua-duanya nggak ketuker. (ubah L011)
- **Velthia:** Satu lagi. Liora punya roti madu. Kalau ada yang menawarkan, terima. Itu perintah. (baru, penutup)
- **Ulang-bicara (G6):** ~~"Surat pengantarmu sudah siap. Penjaga Liora akan mengenali stempelnya."~~ → **Velthia:** Liora tidak akan pindah mendekat, seberapa lama pun kau berdiri di sini. (ubah)
- **Ulang-bicara sebelum ke Azie (G6):** ~~"Azie masih memeriksa dua catatan. Temui dia dulu."~~ → **Velthia:** Azie mencarimu tadi. Wajahnya seperti orang yang baru menemukan sesuatu. (ubah)

### C2-03 · Zira — *ditulis ulang (G3): salam → teguran halus → teh → basa-basi → baru The Fate*
**Bagian luar (halaman, dekat ukiran)**
- **???:** Kalau mau melihat ukiran itu, tanganmu jauhkan dulu dari sisi yang rapuh.
- **[Yaric]:** Eh— aku belum nyentuh, kok. Sumpah. (ubah)
- **???:** Kau sedang mempertimbangkan.
- **[Yaric]:** …Oke, sedikit. Maaf. Selamat siang, Nek— eh, Bu— maaf, aku nggak tahu harus manggil apa. (baru)
- **???:** Zira. Semua orang di desa ini memanggilku begitu, termasuk yang lebih tua dariku. Dan itu sudah tidak banyak. (baru) → `known.C07`
- **[Yaric]:** Zira. Aku dari Aveloria. Ratu yang nulis surat ini. Aku lagi nyari cerita tentang The— (baru)
- **Zira:** Anak muda. (baru)
- **[Yaric]:** Ya? (baru)
- **Zira:** Kau datang jauh-jauh, berdiri di halamanku dengan debu jalan di sepatumu, lalu langsung menanyakan cerita tertua di desa ini. Sambil berdiri. (baru)
- **[Yaric]:** …Kalau diulang begitu, kedengarannya nggak sopan, ya. (baru)
- **Zira:** Memang tidak. Cerita lama tidak diceritakan sambil berdiri. Masuklah. Tekonya sudah hangat. (baru)
- **[Yaric]:** Udah hangat? Kamu tahu aku bakal datang? (baru)
- **Zira:** Tekoku selalu hangat. Yang datang saja yang berganti-ganti. (baru)

**Bagian dalam (interior Rumah Zira, dua cangkir di dekat tungku)**
- **Zira:** Duduk. Cangkir yang retak itu punyaku, jangan diambil. (baru)
- [pikiran] Dua cangkir. Dia beneran selalu siap tamu. (baru)
- **[Yaric]:** Makasih. …Wangi. Ini daun apa? (baru)
- **Zira:** Daun dari pagar belakang. Kata anak tetangga rasanya seperti tanah basah. Dia benar, tapi aku tetap meminumnya. (baru)
- **[Yaric]:** Rasanya… kayak tanah basah. Yang enak. Tanah basah yang enak. (baru)
- **Zira:** Kau berbohong dengan sangat buruk. Bagus. Orang yang pandai berbohong biasanya tidak tahan teh ini. (baru)
- **[Yaric]:** Desanya tenang, ya. Beda sama Aveloria. Di sana loncengnya bunyi dua kali. (baru)
- **Zira:** Di sini tidak ada lonceng. Kami punya ladang, dan ladang lebih jujur. Tahun ini panen lambat sekali. Orang tua bilang waktu di hutan sedang tersendat. (baru)
- **[Yaric]:** Tersendat? (baru)
- **Zira:** Benih yang ditanam bersamaan, tumbuhnya tidak bersamaan. Yang satu sudah berbuah, yang di sebelahnya masih kecambah. Seperti ada yang lupa memberi tahu mereka hari apa. (baru)
- **[Yaric]:** Itu mirip orang-orang di Aveloria. Dan mirip aku. (baru)
- **Zira:** Kau juga tersendat? (baru)
- **[Yaric]:** Aku bangun di hutan, nggak ingat apa-apa. Jadi… iya. Kayaknya aku kecambah. (baru)
- **Zira:** Kecambah yang sudah bisa memegang pedang. Lumayan. (baru)
- *(hanya jika Sayap Senja sudah jinak)* **Zira:** Kau lewat Tebing Angin? Ada bau sisik di bajumu. Dulu naga senja sering terlihat di sana sebelum hujan. Sudah lama tidak ada yang melihatnya. (baru)
- *(lanjutan kondisi yang sama)* **[Yaric]:** Aku… ketemu satu. Sayapnya ketusuk pecahan aneh. (baru)
- *(lanjutan kondisi yang sama)* **Zira:** Kalau begitu angin sudah berubah lagi. Baik atau buruk, nanti kita lihat. (baru)
- **Zira:** Nah. Sekarang kau boleh bertanya. (baru)
- **[Yaric]:** Cerita tentang The Fate. Orang kota bilang itu kutukan. (ubah dari L004)
- **Zira:** Di sini ceritanya tidak selalu sama dengan yang dibacakan orang kota.
- **[Yaric]:** Jadi yang benar yang mana? (ubah ringan)
- **Zira:** Kalau aku tahu, aku tidak akan menyimpan dua ukiran.
- **[Yaric]:** Dua ukiran? (ubah dari "Yang satu?")
- **Zira:** Dua-duanya di halaman, di samping bingkaiku. Yang satu mengingat bencana. Yang lain mengingat dua orang yang terus berusaha pulang. (ubah ringan — disesuaikan saat implementasi)
- **[Yaric]:** Dua orang?
- **Zira:** Bukan berarti sepasang kekasih, kalau itu yang langsung kau pikir.
- **[Yaric]:** Aku belum mikir apa-apa! (ubah ringan)
- **Zira:** Wajahmu tidak setuju.
- **Zira:** Orang kota menyebut The Fate seperti nama penyakit. Kakekku menyebutnya seperti nama dua orang yang selalu menemukan jalan pulang, sejauh apa pun mereka terpisah. (baru — canon R02:21)
- **[Yaric]:** Terus kenapa orang kota takut? (baru)
- **Zira:** Karena cerita yang terpotong selalu terdengar lebih menyeramkan. Dan seseorang sudah memotong cukup banyak. (baru)
- **Zira:** Hutan di utara desa masih punya sisa penanda lama. Kalau ada jawaban, mungkin bukan di mulutku. (ubah ringan)
- **[Yaric]:** Kamu nggak ikut?
- **Zira:** Punggungku sudah cukup berperang dengan kursi ini.
- **Zira:** Habiskan tehmu dulu. Hutan juga tidak suka tamu yang tergesa-gesa. (baru)
- *Ulang-bicara:* **Zira:** Tehnya masih ada kalau kau butuh alasan untuk duduk. Ukiranku tidak akan ke mana-mana. (ubah)

### C2-04 · Bayangan & batu nama — *ditulis ulang (G4/K12)*
- [pikiran] Eh, tunggu. Bayangan itu… barusan gerak? (ubah L001)
- *(batu penanda)* [pikiran] Lambangnya sama kayak ukiran Zira. Tapi goresannya lebih baru. Ada yang ke sini belum lama. (ubah X001)
- [narasi] Di bawah lumut, ujung jarinya menemukan huruf-huruf yang terpahat dalam. (ubah X002)
- [pikiran] Ada tulisannya… "Ya… ric." (baru)
- **[Yaric]:** Yaric..? Nama yang bagus, kuambil saja sebagai identitasku. (baru — **baris GD, verbatim**)
- **Yaric:** Mulai sekarang, namaku Yaric, haha. (baru — **baris GD, verbatim**) → `identity.name_known`
- [narasi] Angin berhenti sejenak. Dari arah batu, sesuatu berbisik sangat pelan, hampir seperti suaranya sendiri. (baru)
- **Suara** *(teks redup/miring, SFX gaib pelan)*: …Yaric. (ubah — K12 bisikan samar)
- [pikiran] …Barusan ada yang ngomong? Ah, pasti angin. Pasti. (baru — menggantikan "Itu namaku… rasanya benar.")

> *Catatan canon:* ironi dramatis tetap utuh. Yaric mengira ia "memungut" nama, padahal canon menyatakan itu memang namanya di kehidupan ini. Tidak menyebut Yudis atau reinkarnasi.

### C2-05 · Torvan — *label `???` + benih "pencipta"*
- **Yaric:** Hei. Kamu sendirian di sini? (ubah ringan)
- **???:** Sekarang nggak.
- **Yaric:** Maksudku, di hutan ini.
- **???:** Aku tahu maksudmu.
- **Yaric:** Kamu nyasar? (ubah ringan)
- **???:** Yang nyasar biasanya lewat batu ini tiga kali.
- **Yaric:** Aku baru sekali.
- **???:** Oh, bagus. Masih ada waktu.
- **Yaric:** Namamu siapa?
- **???:** Torvan. Kamu? → `known.C03`
- **Yaric:** Yaric. …Kayaknya. Maksudku, iya. Yaric. Panjang ceritanya. (ubah)
- **Torvan:** Hmm. Cocok.
- **Yaric:** Kamu pernah dengar nama itu? (ubah ringan)
- **Torvan:** Belum. Aku cuma bilang cocok.
- **Torvan:** Batu penanda itu lebih tua dari desa di bawah. Tukang pahatnya kidal, makanya garisnya miring ke kanan. (baru — canon R02:21)
- **Yaric:** Kok kamu tahu? (baru)
- **Torvan:** Kelihatan dari garisnya. Kalau kamu lihat cukup lama. …Atau kalau kamu nebak dengan percaya diri. (baru)
- **Torvan:** Kalau mau ke reruntuhan, lewat sana.
- **Yaric:** Kamu dari sana?
- **Torvan:** Belum hari ini.
- *[pilihan tetap]*
- **Torvan:** Aku bisa bantu. Tapi kalau ada bekal, aku minta bagian yang nggak pedas.
- **Yaric:** Kamu nawar kayak pedagang. (ubah ringan)
- **Torvan:** Pedagang yang pintar selalu makan dulu.

### C2-06 · Tutorial duo — *ubah ringan*
- **Yaric:** Kamu bisa sihir?! (ubah L002)
- **Yaric:** …Tadi beneran berhasil. (ubah L004)
- **Yaric:** Ya iyalah aku kaget! (ubah L006)

### Hutan Lama · makam & catatan sumpah (D6) — *ubah ringan*
- Makam, catatan #1, catatan #2: teks tetap (sudah tidak menyinggung Varlgrim).
- Legenda Torvan di makam: "Nenek bilang ini makam penjaga hutan…" tetap.
- **Baru — makam sesudah Veyrath kalah** (sekali, bila Torvan di party):
  - [narasi] Di depan pedang berkarat kini ada seikat bunga liar yang masih segar.
  - **Torvan:** Kuburannya masih kosong. Tapi kayaknya sekarang dia udah bisa pulang.
  - **Yaric:** Kamu yang naruh bunganya?
  - **Torvan:** Bukan. …Tadi belum ada, ya?

### C2-07 · Veyrath — *intro R2d digabung dengan kanon C2-07, lore D6*
**Intro (sesudah zirah bangkit; plakat "VEYRATH · Penjaga yang Tak Pulang" tampil lebih dulu)**
- **Torvan:** Itu… penjaga yang di makam tadi. Yang katanya nggak pernah pulang. (ubah R2D-V-01)
- **Veyrath:** …Jalan ini… masih dalam penjagaan. (ubah ringan)
- **Yaric:** Kami cuma lewat! Serius, cuma lewat. Nggak bawa apa-apa. Nggak ngapa-ngapain.
- **Veyrath:** Yang lewat… harus diperiksa. Sampai yang terakhir… selamat. (ubah — gema catatan sumpah #1)
- **Yaric:** Mungkin kita bisa lewat tanpa berantem? (kanon L001, ubah ringan)
- **Torvan:** Bisa. Kalau dia mau minggir. (kanon L002)
- **Veyrath:** …Angkat… senjatamu. (baru)
- **Yaric:** Kayaknya nggak mau. (kanon L003, ubah ringan)
- **Torvan:** Aku udah nebak. (kanon L004, ubah ringan)
- *Kalah lalu kembali:* **Veyrath:** …Pemeriksaan… belum selesai. (ubah)

**Sesudah menang**
- [narasi] Zirah itu berlutut. Pedangnya tertancap ke tanah, persis seperti pedang di makam. (baru)
- **Veyrath:** …Yang terakhir… sudah lewat? (baru)
- **Yaric:** Iya. Kami yang terakhir. Jalannya aman. Kamu boleh pulang. (baru)
- **Veyrath:** …Pulang. (baru)
- [narasi] Zirah itu runtuh pelan, tinggal logam kosong dan karat. (baru)
- **Yaric:** Kayak dia jaga sesuatu yang dia sendiri udah lupa. (kanon L005, ubah)
- **Torvan:** Orang kadang begitu.
- **Yaric:** Kamu nyebut dia orang? (ubah ringan)
- **Torvan:** Pernah, mungkin.

> *Lore Veyrath (dijaga):* ksatria yang bersumpah menjaga jalan lama menuju reruntuhan "sampai yang terakhir lewat dengan selamat". Ia tumbang di posnya, dan zirahnya terus berjaga. Pecahan waktu yang bocor di hutan membuat zirah itu bangkit lagi. **Tidak ada hubungan langsung dengan Varlgrim** dan tidak membocorkan segel.

### C2-08 · Catatan penjaga & fragmen — *ubah ringan*
- **Yaric:** Yah. Kepotong semua. (ubah L001)
- **Yaric:** Kamu ngerti tulisannya? (ubah L003)
- **Yaric:** Tadi… aku lihat seseorang. (ubah L005)
- **Yaric:** Ratu. Velthia. Atau orang yang mirip banget sama dia. (ubah L007)
- Narasi catatan (Varlgrim, segel, baris dicoret) tetap, sesuai canon R02:22.

### Perjalanan pulang · Api unggun di pos Jalan Barat (G7) — *adegan baru, ±30 baris*
Pemicu: pertama kali party (Yaric + Torvan) membawa fragmen melewati pos istirahat Jalan Barat. **Jika pemain langsung Terbang ke Aveloria**, adegan yang sama diputar di gerbang selatan Aveloria sebelum masuk kota, dengan narasi pembuka diganti: *"Sebelum gerbang, Torvan duduk di batu pinggir jalan dan menolak berdiri."*

- [narasi] Bara di pos istirahat masih hangat. Torvan sudah duduk sebelum Yaric sempat bertanya mau berhenti atau tidak.
- **Torvan:** Istirahat. Kakiku protes dari tadi.
- **Yaric:** Kamu yang jalan paling depan terus.
- **Torvan:** Makanya kakiku yang paling capek. Logis.
- **Yaric:** …Torvan. Boleh nanya?
- **Torvan:** Boleh. Belum tentu kujawab.
- **Yaric:** Kamu tinggal di mana? Orang tuamu nggak nyariin?
- **Torvan:** Aku tinggal di banyak tempat. Mereka nggak nyariin. Mereka tahu aku pasti pulang.
- **Yaric:** Itu bukan jawaban.
- **Torvan:** Itu jawaban. Cuma bukan yang kamu mau.
- **Yaric:** …Oke. Kamu menang.
- **Torvan:** Sekarang giliranku. Nama "Yaric" itu. Kamu dapat dari mana?
- **Yaric:** Dari… batu.
- **Torvan:** Batu.
- **Yaric:** Ada tulisannya di batu penanda. Aku baca, terus… ya, kuambil. Habis aku nggak punya yang lain.
- **Torvan:** Kebanyakan orang dapat nama dari orang tuanya. Kamu nemu sendiri, terus milih sendiri.
- **Torvan:** Menurutku itu lebih susah. Dan sedikit lebih keren.
- **Yaric:** Kamu nggak ketawa?
- **Torvan:** Aku ketawa dalam hati. Sopan.
- **Yaric:** …Kadang aku takut. Kalau ingatanku balik, terus ternyata aku orang yang nyebelin. Atau jahat.
- **Torvan:** Terus kamu mau apa?
- **Yaric:** Nggak tahu. Kabur, mungkin.
- **Torvan:** Yang ngajak ngobrol zirah sebelum berantem, yang bagi rotinya dua pertiga buat aku, itu juga kamu, lho. Bukan cuma yang dulu.
  - *(varian bila Sayap Senja sudah jinak)* **Torvan:** Yang nyabut duri dari sayap naga, yang ngajak ngobrol zirah sebelum berantem, yang bagi rotinya dua pertiga buat aku, itu juga kamu, lho. Bukan cuma yang dulu.
- **Yaric:** Aku bagi dua pertiga?
- **Torvan:** Aku yang motong. Tapi kamu nggak protes. Itu dihitung.
- **Yaric:** Kamu tuh, ya.
- [narasi] Torvan menatap bara.
- **Torvan:** Api di pos ini dari dulu nyala di tempat yang sama. Orang datang, pergi, ganti-ganti. Apinya tetap.
- **Yaric:** "Dari dulu"? Kamu ngomong kayak kakek-kakek.
- **Torvan:** Nenekku yang bilang. …Ayo jalan. Ratu nggak suka nunggu, kan?
- **Yaric:** Kok kamu tahu?
- **Torvan:** Kelihatan dari surat yang kamu pegangin terus dari tadi.

### C2-09 · Kembali ke Velthia — *diperluas (G7, canon R02:22)*
**Bagian 1 — laporan** (kanon, ubah ringan untuk Yaric)
- **Azie:** Ini bagian dari catatan yang sama. Lihat goresannya.
- **Velthia:** Jadi cerita Liora memang lebih tua.
- **Yaric:** Lebih tua. Belum tentu lebih benar. (tetap — konsisten dengan pesan Azie)
- **Azie:** Setidaknya kau mendengarkan pesanku.
- **Velthia:** Lenganmu?
- **Yaric:** Cuma kegores. (ubah ringan)
- **Velthia:** Orang yang bilang begitu biasanya belum melihat lukanya sendiri.
- **Yaric:** Kamu juga meriksa semua orang yang pulang dari hutan? (ubah ringan)
- **Velthia:** Yang pulang membawa masalah, ya.
- **Torvan:** Berarti dia sering diperiksa.
- **Yaric:** Torvan.
- **Velthia:** Anak itu tampaknya cepat mengenalmu.
- **Torvan:** Nggak sulit.
- **Velthia:** Azie, cari sumber lambang ini. Kalau berkaitan dengan kuil lama, kita tidak bisa menunggu laporan berikutnya.
- **Azie:** Aku akan periksa malam ini.

**Bagian 2 — hal-hal kecil** (semua baru)
- [narasi] Azie pergi membawa catatan. Torvan sudah menghilang ke arah dapur istana sebelum ada yang sempat melarang.
- **Velthia:** Duduk. Lukamu tetap akan dibalut, mau kau suka atau tidak.
- **Yaric:** Kamu sendiri yang mau balut?
- **Velthia:** Tabib sedang di sisi timur. Aku bisa mengikat simpul. Jangan banyak bergerak.
- **Yaric:** Aduh— pelan-pelan—
- **Velthia:** Kau baru melawan penjaga berzirah dan sekarang mengeluh soal kain.
- **Yaric:** Penjaga berzirahnya nggak ngiket sekenceng ini.
- **Velthia:** Diam.
- [jeda]
- **Yaric:** Di Liora ada roti madu. Torvan habisin tiga.
- **Velthia:** Dan kau? Kau menjalankan perintahku?
- **Yaric:** Satu. Sisanya kukasih ke dia. Aku nggak suka yang terlalu manis.
- **Velthia:** Kau tidak suka manis? Itu mencurigakan.
- **Yaric:** Lebih mencurigakan dari orang yang muncul dari hutan tanpa nama?
- **Velthia:** Sedikit lebih.
- **Yaric:** Kamu sendiri? Ada yang nggak kamu suka?
- **Velthia:** Sup ikan sungai. Koki istana memasaknya setiap purnama, karena dulu ayahku menyukainya. Sudah tiga tahun aku tidak berani bilang.
- **Yaric:** Ratu takut sama koki?
- **Velthia:** Ratu menghormati tradisi. …Dan kokinya memegang pisau besar.
- **Velthia:** Kau punya kebiasaan yang menyebalkan, tahu.
- **Yaric:** Cuma satu?
- **Velthia:** Kau menjawab pertanyaan dengan pertanyaan.
- **Yaric:** Masa?
- **Velthia:** Itu barusan.
- **Yaric:** …Oke, yang barusan itu iya. Kamu juga punya.
- **Velthia:** Aku?
- **Yaric:** Kamu ngetuk meja tiga kali sebelum bilang "tidak". Waktu pertama kita ketemu, ke surat lumbung itu.
- **Velthia:** …Tidak ada yang pernah bilang itu padaku.
- **Yaric:** Mungkin semua orang takut sama kamu. Kayak kamu takut sama koki.
- [jeda]
- **Velthia:** Di istana, orang menilaiku sebelum aku selesai bicara. Terlalu muda, terlalu keras, terlalu lunak, tergantung siapa yang bertanya. Kadang aku belum menjelaskan apa-apa, dan mereka sudah punya kesimpulan.
- **Yaric:** Aku ngerti rasanya. Separuh kota lihat aku kayak lihat awan mendung. Aku belum sempat ngomong apa-apa, mereka udah mutusin aku pertanda buruk.
- **Velthia:** Lalu apa yang ingin kau jelaskan, kalau mereka mau mendengar?
- **Yaric:** Nggak tahu. Belum ada isinya. Tapi aku pengin dapat kesempatan buat ngisi sendiri.
- **Velthia:** Itu permintaan yang adil.
- **Velthia:** Simpulnya sudah. Jangan dibuka sampai besok.
- **Yaric:** Siap, Yang Mulia.
- **Velthia:** Velthia. Kalau tidak ada bangsawan di sekitar, Velthia saja.
- **Yaric:** Velthia. …Makasih.
- [narasi] Dari arah dapur terdengar suara Torvan menawar roti dengan koki istana. Untuk pertama kalinya hari itu, Velthia tertawa tanpa menutup mulutnya.

---

## 4. BAB III — pass nada (G1/G8)

Struktur dan isi Bab III sudah sesuai canon (krisis, tuntutan Azie, evakuasi, kuil, perbedaan pendapat, janji). Pass di sini **hanya baris Yaric yang terlalu dingin atau baku** plus label Oathguard. Baris tokoh lain tetap.

| ID | Lama | Baru |
|---|---|---|
| C3-01-L005 | Aku bisa membawa salinannya. | Aku bisa bawa salinannya. Maksudku, kalau boleh. Nggak bakal kusobek, janji. |
| C3-01-L010 | Aku nggak akan menghalangimu. | Aku nggak bakal ngalangin. …Emang bisa? |
| C3-01-REFUSE | Aku nggak akan lari. Kalau ada yang bisa kubantu, bilang saja. | Aku nggak bakal kabur. Kalau ada yang bisa kubantu, angkat-angkat, jaga pintu, apa aja, bilang. |
| C3-01-TALRIC | Bagian mana yang harus kuangkat? | Yang mana? Depan atau belakang? …Belakang. Oke. |
| C3-01-DECISION | Aku nggak bilang apa-apa. | Aku nggak ngomong apa-apa, lho. |
| C3-02-TORVAN | Torvan. Velthia ikut aku ke kuil. Kau tetap di sini bersama warga. | Torvan. Velthia ikut ke kuil. Kamu… di sini aja, ya? Bantu warga. |
| C3-02-DEPART | Jalur timur sampai pos tua, kan? Siapa yang memegang peta? | Jalur timur sampai pos tua, kan? Yang pegang peta siapa? Jangan aku. |
| C3-03-ENTRANCE | Nggak ada tuas, nggak ada gagang. Pintunya cuma... tertutup. | (tetap) |
| C3-03-L005 | Sudah belajar. | Aku belajar dari pengalaman. Pengalaman dua minggu. |
| C3-03-L009 | Aku baru sadar: aku iri pada orang yang tahu apa yang hilang. | Aku baru sadar… aku iri sama orang yang tahu apa yang hilang dari mereka. |
| C3-03-L014 | Kau selalu menemukan cara membuat pekerjaan tambah banyak. | Kamu tuh selalu nemu cara bikin kerjaanku nambah. |
| C3-04-INTRO | Jadi kita membuktikan sesuatu kepada sebuah pintu? | Jadi kita harus ngebuktiin sesuatu ke… pintu? |
| C3-04-SOLVED-A | Batu ini ikut berpikir. | Batunya… mikir? Batunya mikir. |
| C3-04-HINT-C | Tidak bergerak. | Nggak gerak. |
| C3-05-L003 | Aku berharap ada jawaban yang lebih baik. | Aku berharap ada pilihan yang lebih enak. |
| C3-05-OUTRO | Aku sudah lelah dianggap penyebabnya. Kalau tulisan ini benar, bukan kita. | Aku capek dianggap penyebabnya. Kalau tulisan ini benar, bukan kita. Bukan aku. |
| C3-06-L005 | Kita akan tahu ketika bertemu dengannya. | Kita bakal tahu kalau ketemu orangnya. …Semoga dia mau ngobrol dulu. |
| C3-07-L005 | Kebiasaan bagus. Bukan sesuatu yang aneh. | Itu kebiasaan bagus, kan? Bukan hal aneh. |
| C3-07-END | Bagaimana kau tahu jalannya? Tidak ada yang lewat sini bertahun-tahun. | Kok kamu tahu jalannya? Katanya nggak ada yang lewat sini bertahun-tahun. |
| C3-07-END | Kita kabari Aveloria dulu. Setelah itu Benteng Kala. | Kita kabarin Aveloria dulu. Habis itu… Benteng Kala. |

**Oathguard (R2D-O)** — label dan satu baris:
- **???:** …Sumpah… belum… dilepas.
- **Velthia:** Arsip menyebut mereka Oathguard. Penjaga kuil. Mereka masih memegang sumpahnya, padahal yang memberi sumpah sudah lama tiada. (ubah) → label "Oathguard"
- Sisanya tetap.

---

## 5. Baris sistem & momen kecil

**"Kok bisa?" (belajar jurus baru, Yaric)** — tiga varian bergilir, bukan satu baris diulang:
1. Eh? Tanganku gerak sendiri… Aku nggak pernah belajar ini. Kayaknya.
2. Tunggu, tunggu. Sejak kapan aku bisa begini?!
3. Badanku ingat sesuatu yang kepalaku nggak. Curang.

**Pengingat Jurus, ambien interior, warga beraktivitas:** sudah dibaca. Nadanya sudah natural. **Tidak diubah** kecuali kata "kau" ke Yaric tetap dipakai NPC (konsisten).

---

## 6. Lore naga (Sayap Senja)

Dijaga sesuai canon: Hollow muncul dari pecahan waktu yang bocor akibat segel. **Pecahan di sayap naga adalah pecahan yang sama**, jadi naga itu kesakitan, bukan jahat. Ini sejalan dengan Mournfang ("kesakitan, bukan marah").

- **Tebing Angin, narasi jinak (R3-DR-07, ubah):** Pecahan itu dingin dan berdenyut di tanganmu, seperti jam yang jatuh tapi masih berdetak. Lalu ia retak dan memudar seperti debu cahaya.
- **Zira** (bila naga sudah jinak): lihat C2-03. Naga senja dulu sering terlihat sebelum hujan; sudah lama hilang.
- **Torvan, sekali saat pertama Terbang bersama Torvan di party (baru):**
  - **Torvan:** Naga senja dulu banyak di tebing itu. Mereka suka angin sore. …Kata buku.
  - **Yaric:** Kamu bisa baca?
  - **Torvan:** Tersinggung.
- Baris naga lain (R3-DR-01…13) tetap. Label Yaric di adegan naga mengikuti aturan `???` bila nama belum diketahui.

---

## 7. Rencana implementasi R4b (setelah naskah disetujui)

1. **Data dialog:** perbarui `DIALOGUE_EVENTS.json` (root) dan `aveloria/chapter2/chapter3.lines.json` secara identik. ID lama dipertahankan untuk baris "ubah"; baris baru memakai ID bernomor 100+ (mis. `C1-08-L101`) agar urutan kanon lama tetap terbaca. Baris TS (`chapter1.ts`, `chapter2.ts`, `chapter3.ts`, `r2dLines.ts`, `r3Lines.ts`, `r2bLines.ts`, `mournfang.ts`, `firstHollowling.ts`, `Chapter2Story.ts`) diganti teks yang sama, sumber ditandai `R4_APPROVED`.
2. **Label `???`:** flag `known.C02…C09` ditambah secara aditif, `speakerLabel()` memeriksa flag, save lama diturunkan dari flag progres (pola yang sama dengan `identity.name_known`). Save tetap `save_v2` schema 2.
3. **Adegan baru:** teh Zira (transisi luar → interior Rumah Zira → kembali), api unggun pos Jalan Barat + fallback gerbang selatan, penutup Veyrath, makam berbunga, dialog Terbang Torvan.
4. **Teks bisikan K12:** gaya teks redup/miring + SFX gaib pelan yang sudah ada.
5. **Tes:** tes kesetaraan dialog (`dialogue-data`, `chapter2`, `chapter3-dialogue`, `aveloria`) diperbarui ke jumlah baris baru; tes baru untuk label `???` per titik perkenalan dan derivasi save lama; playthrough otomatis Bab I–III (`r3-playthrough-qa.mjs`) diulang; `npm --prefix web run verify` hijau.
6. **Ekspresi potret:** setiap ekspresi baru (mis. Velthia tertawa) dicek terhadap set potret yang ada; yang tidak ada memakai ekspresi terdekat yang tersedia, tanpa aset baru.

## 8. Yang perlu GD putuskan

1. **Setujui / revisi** naskah per adegan (boleh "setuju semua kecuali …").
2. **Fallback api unggun saat Terbang** (§3): diputar di gerbang selatan Aveloria — oke, atau Terbang dikunci sampai adegan ini selesai?
3. **Velthia minta dipanggil "Velthia"** di akhir C2-09 — oke, atau terlalu cepat untuk Bab II?
4. **Bunga misterius di makam** (benih Torvan pencipta) — oke, atau terlalu terang?
