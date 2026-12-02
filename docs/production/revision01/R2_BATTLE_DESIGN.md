# R2 — Dokumen Desain Overhaul Battle (DRAFT untuk Persetujuan)

**Tanggal:** 2 Desember 2026 · **Status:** `DISETUJUI GAME DIRECTOR (2 Des 2026)`. Keputusan final ada di §0.1 dan **menimpa usulan di bagian lain bila berbeda**.

## 0.1 Keputusan final Game Director

| Poin | Keputusan |
|---|---|
| P1 | Daftar dan nama jurus disetujui |
| P2 | Jurus yang dilupakan hilang permanen; ada NPC **Pengingat Jurus** |
| P3 | Bonus pasif dilebur ke pertumbuhan level |
| P4 | **Gauge Gema Takdir reset setiap battle** (beda dari usulan). Pengisian disetel supaya gauge tetap bisa penuh di tengah battle boss |
| P5 | **Sihir juga bisa meleset dan kritis** (beda dari usulan). Rumus kena/kritis berlaku untuk fisik dan sihir. Pengecualian tetap: penyembuhan/buff/item, serangan boss yang sudah ditelegraf, Meteor, Perlindungan, Gema Takdir |
| P6 | Boss kebal Stun |
| P7 | Strip urutan giliran disetujui |
| P8 | Nama Gema Takdir Velthia: **Titah Fajar** |
**Dasar:** keputusan K6, K7, K8 dan item C2, C3, C5, C6, D1–D4, D6, D7 di `REVISION01_ANALYSIS.md`.

Semua angka di bawah adalah **angka awal**. Setelah dikodekan, angkanya disetel ulang lewat simulasi otomatis (§9) sampai target difficulty tercapai. Nama jurus dan dialog berstatus DRAFT, dan naskah finalnya tetap dipoles di R4.

---

## 0. Yang perlu kamu putuskan (ringkas)

Baca seluruh dokumen, lalu jawab poin ini. Cukup "setuju" atau tulis perubahannya.

| # | Pertanyaan | Usulan saya |
|---|---|---|
| P1 | Daftar jurus per karakter (§4) dan namanya | Seperti tabel |
| P2 | Jurus yang dilupakan **hilang permanen** (ala Pokémon), atau **disimpan** dan bisa ditukar di menu luar battle? | **Hilang permanen**, sesuai K8. Ada satu NPC "Pengingat Jurus" di Aveloria untuk mengingat ulang (opsional, bisa dibuang) |
| P3 | Pasif dari poin jurus dihapus. Bonus statnya **dilebur ke pertumbuhan level** atau **hilang begitu saja**? | **Dilebur**, supaya karakter tidak tiba-tiba melemah |
| P4 | Gauge Gema Takdir **tersimpan antar-battle** (ala FF7) atau **reset tiap battle**? | **Tersimpan** |
| P5 | Sihir (Torvan, Velthia) **tidak pernah meleset** dan tidak bisa kritis? | Ya. Hanya serangan fisik yang bisa meleset atau kritis |
| P6 | Boss **kebal Stun**? | Ya. Debuff lain tetap kena, tapi durasinya lebih pendek |
| P7 | Ada **strip urutan giliran** kecil di atas layar battle? | Ya, karena SPD↓ sekarang mengubah urutan |
| P8 | Nama Gema Takdir Velthia: **"Titah Fajar"**? | Draft, bisa diganti |

---

## 1. Isi R2 (cakupan)

| Bagian | Isi | Bab |
|---|---|---|
| Mekanik | Kena/meleset, kritis, 10 status, AI dan jurus monster, jurus per level (maks 3), Gema Takdir, hapus poin jurus | §2–§7 |
| Tampilan | UI battle berbingkai 3 jendela, layar "Jurus Baru", latar battle berlapis per area | §8 |
| Rasa | VFX diperlambat dan disinkronkan, hitstop, getar, kilat; idle "sekarat" dan idle per status | §8.4 |
| Cerita | Intro sinematik Veyrath (D6) dan dialog sebelum Oathguard (D7). Draft baris ada di §10; naskah final di R4 | §10 |

**Tidak termasuk R2:** random encounter dan monster baru (R3/R5), art karakter (R5), polish penuh Bab IV (R6). Mekanik baru tetap berlaku di Bab IV, dan Varlgrim ikut disimulasikan ulang supaya tetap adil.

---

## 2. Kena, Meleset, Kritis (D1)

Fondasi RNG ber-seed sudah ada sejak R1. R2 tinggal memakainya.

**Peluang kena (serangan fisik saja):**

```
kena% = clamp( 95 + (SPD penyerang − SPD target) × 2 , 75 , 99 )
        − 20 bila penyerang terkena Akurasi↓ (batas bawah 55)
```

Contoh: Yaric L1 (SPD 10) menyerang Hollowling (SPD 7): **99%**. Hollowling menyerang Yaric: **89%**. Yaric yang terkena Akurasi↓ menyerang Wisplet (SPD 11): **73%**.

**Kritis:** peluang dasar **6%**, damage **×1.5**. Muncul popup **"KRITIS!"**, kamera bergetar kecil, dan ada SFX khusus. Bertahan (Defend) tetap memotong separuh.

**Meleset:** popup **"MELESET"** dan target melakukan animasi menghindar kecil.

**Pengecualian, selalu kena dan tanpa kritis:**
- sihir (Torvan, Velthia, Wisplet, Riftborn), jika P5 disetujui;
- penyembuhan, buff, dan item;
- serangan berat boss yang sudah ditelegraf (hantaman Chronolith, tongkat Varlgrim, Crush Gravorn, Surge Riftborn), supaya peringatan tetap adil;
- **Meteor dan Perlindungan**, sesuai kontrak lama (tanpa RNG);
- Gema Takdir.

**Kabur:** tetap 75%. Sejak R1, peluang ini benar-benar acak.

---

## 3. Sepuluh Status (K6, D2)

| Status | Efek | Durasi | Catatan |
|---|---|---|---|
| **Racun** | −8% HP maks tiap akhir giliran pemilik | 3 giliran | Sudah ada, sekarang benar-benar bisa terjadi. Mekar Rimba menghapusnya |
| **Stun** | Lewati 1 aksi | 1 | Tidak bisa kena Stun dua giliran berturut-turut. Boss kebal (P6) |
| **SPD↓** | SPD ×0.7 | 3 | Memengaruhi peluang kena **dan urutan giliran**. Urutan dihitung ulang tiap ronde (sekarang hanya sekali di awal) |
| **ATK↓** | ATK ×0.75 | 3 | |
| **DEF↓** | DEF ×0.75 | 3 | |
| **Akurasi↓** | −20% peluang kena | 3 | Hanya berpengaruh pada serangan fisik |
| **ATK↑** | ATK ×1.25 | 3 | Sudah ada di kode tapi belum pernah dipakai |
| **DEF↑** | DEF ×1.25 | 1–3 | Sudah ada (Bukan Aku!, Ikrar Baja) |
| **Regen** | Pulih HP tiap akhir giliran | 3 | Sudah ada (Mekar Rimba) |
| **Shield** | Menyerap sejumlah damage | 3 | Sudah ada (Selubung Kecil) |

**Aturan umum:**
- Status yang sama tidak menumpuk; dipasang ulang hanya memperbarui durasi.
- ↑ dan ↓ untuk stat yang sama saling meniadakan.
- Pada boss, debuff hanya berlaku **2 giliran**.
- Status internal (`concord`, `chrono_guard`, `aegis`) tetap seperti sekarang dan tidak dihitung dalam 10 status.

**Tampilan:** ikon piksel 7×7 di kartu party dan di atas kepala musuh. Ada angka sisa giliran kecil saat menu target terbuka.

---

## 4. Jurus per Level, Maksimal 3 Aktif (K8, D5)

### 4.1 Aturan

- Setiap karakter punya **maksimal 3 jurus aktif**.
- Saat naik level dan mendapat jurus ke-4, muncul layar **"Jurus Baru"**. Pemain memilih jurus mana yang **dilupakan**, atau menolak jurus baru.
- **Serang, Bertahan, Item, Kabur, Gema Takdir, dan Perlindungan tidak memakai slot.**
- **Poin jurus dihapus.** Menu "Jurus" di menu jeda berubah menjadi daftar 3 jurus aktif beserta deskripsinya.
- Pasif lama (Hantaman Berat, Kuda-kuda Kukuh, Cahaya Lembut, dan lainnya) dihapus. Bonus statnya **dilebur ke pertumbuhan level** (P3). Contoh: Yaric di L10 tetap punya ATK, DEF, dan HP yang sama dengan Yaric yang dulu membuka semua pasif.
- **Momen "kok bisa?" (D5):** saat Yaric dapat jurus baru, ada cutscene mini. Badannya bersinar sebentar, muncul gelembung "?!", lalu satu baris bingung. Contoh: *"Eh? Tanganku… gerak sendiri? Aku nggak pernah belajar ini… kayaknya."* Ini selaras dengan canon "tubuhnya masih ingat cara memakai pedang".

### 4.2 Yaric (pedang besar). Level di jalur cerita: Bab I L1→3, Bab II L4, Bab III L5–6, Bab IV L7–8

| Level | Jurus | MP | Efek | Kapan didapat |
|---|---|---|---|---|
| 1 | **Ground Slam** | 4 | Fisik ×1.65. Memotong sapuan Mournfang (seperti sekarang) | Awal |
| 3 | **Tebas Kembar** | 5 | Dua tebasan ×0.8. Tiap tebasan cek kena/kritis sendiri | Sesudah Mournfang |
| 5 | **Tangkis Balik** | 4 | Bertahan sampai giliran berikutnya. Tiap serangan fisik yang masuk dibalas ×0.8 | Bab III (Kuil) |
| 7 | **Pecah Zirah** | 6 | Fisik ×1.2 + **DEF↓** 3 giliran. Jawaban fisik untuk Gravorn dan Oathguard | Bab IV (Benteng): **pilihan lupakan pertama Yaric** |

### 4.3 Torvan (penyihir ranting). Hanya bermain di Bab II, L1→3

| Level | Jurus | MP | Efek | Catatan |
|---|---|---|---|---|
| 1 | **Ranting Nakal** | 3 | Sihir tunggal; ampuh pada musuh berpelindung | Sudah ada |
| 1 | **Bukan Aku!** | 2 | DEF↑ satu sekutu sampai ia selesai bertindak | Sudah ada |
| 1 | **Tunas Bandel** | 4 | Pulihkan 24 HP satu sekutu | Dulu butuh poin; sekarang langsung terbuka |
| 2 | **Getah Lengket** | 3 | Sihir ×0.6 + **SPD↓** pada satu musuh | Didapat sesudah tutorial duo, **sebelum Veyrath**. Ini jadi tutorial alami "lupakan jurus" |

### 4.4 Velthia (ratu, sihir tangan). Bergabung di Bab III (setara level Yaric, ±L4–5)

Sekarang kelima perintahnya terbuka otomatis. Dengan batas 3, ia bergabung membawa tiga jurus dan sisanya dipelajari di Bab IV.

| Level | Jurus | MP | Efek | Catatan |
|---|---|---|---|---|
| 1 | **Denyut Telapak** | 2 | Sihir satu musuh | Sudah ada |
| 1 | **Sentuhan Pulih** | 4 | Pulihkan HP satu sekutu | Sudah ada |
| 2 | **Selubung Kecil** | 5 | Shield satu sekutu | Sudah ada |
| 6 | **Mekar Rimba** | 7 | Regen seluruh sekutu + hapus Racun | Dulu L3; dipindah ke Bab IV awal |
| 8 | **Selaras Langkah** | 6 | Serangan Yaric berikutnya ×1.5 + pulihkan 4 MP Yaric | Dulu L4; dipindah ke sebelum Varlgrim |

**Perlindungan** tetap dibuka oleh cerita Bab IV, tidak memakai slot, dan tidak berubah.

> **Risiko yang saya catat:** Chronolith (Bab III) sekarang dihadapi Velthia dengan 3 jurus, bukan 5. Simulasi §9 akan menyetel ulang Chronolith supaya tetap di target.

---

## 5. Gema Takdir: Limit Break (K7, D4)

**Gauge 0–100 per karakter.** Saat penuh, perintah **Gema Takdir** menyala di menu. Pemakaiannya diawali cut-in singkat ±0.8 detik (potret + garis cahaya + nama jurus).

**Cara mengisi:**

| Peristiwa | Tambahan |
|---|---|
| Menerima damage | (damage ÷ HP maks) × 60. Kehilangan HP penuh = +60 |
| Seranganmu kena | +5 (kritis +10) |
| Memakai jurus support atau penyembuhan | +4 |
| Sekutu tumbang | +20 untuk yang masih berdiri |

Damage Meteor **tidak** mengisi gauge. Targetnya, gauge penuh kira-kira **sekali per boss** atau sekali tiap 2–3 battle biasa. Gauge **tersimpan antar-battle** (P4) dan reset hanya saat dipakai.

| Karakter | Gema Takdir | Efek |
|---|---|---|
| Yaric | **Tebasan Tanpa Nama** | Fisik ×3.0 satu musuh, pasti kena, pasti kritis. Namanya cocok bahkan sebelum ia tahu namanya sendiri |
| Torvan | **Keajaiban Kecil** | Pulihkan 40% HP seluruh sekutu, hapus semua debuff, Regen 3 giliran. Konsep ini sudah ada di data lama |
| Velthia | **Titah Fajar** *(draft, P8)* | Sihir ×1.6 ke **semua musuh** + ATK↑ seluruh sekutu 3 giliran |

**Batas penting:** Gema Takdir **tidak bisa menahan Meteor** dan tidak memberi status `aegis`. Perlindungan tetap satu-satunya jawaban, sesuai K7.

---

## 6. Monster: Jurus dan AI (D3)

### 6.1 Aturan AI kroco

- **Pilih jurus berbobot acak**, dengan aturan sederhana:
  - tidak memasang debuff pada target yang sudah terkena debuff yang sama;
  - tidak memakai buff diri dua kali berturut-turut;
  - jurus khas paling banyak sekali tiap 2 giliran.
- **Pilih target acak** di antara party yang hidup, dengan **25% peluang** mengincar yang HP-nya paling rendah. Ini memperbaiki bug "musuh selalu menyerang Yaric".
- **Battle Hollowling pertama (tutorial Bab I)** sengaja dibuat ringan: hanya Cakar, ditambah sekali Jerit Hampa supaya pemain melihat status pertamanya.

### 6.2 Kroco

| Monster | Jurus (bobot) | Catatan |
|---|---|---|
| **Hollowling** (M01) | Cakar: fisik ×1.0 (50) · **Jerit Hampa**: SPD↓ (25) · **Tarikan Bayang**: fisik ×0.7, serap 50% damage jadi HP (25) | |
| **Briaroot** (M02) | Duri: fisik ×1.0 (40) · **Spora**: Racun (25) · **Akar Jerat**: SPD↓ (20) · **Kulit Kayu**: DEF↑ diri (15) | Racun sekarang lewat jurus khusus, bukan 25% tempelan pada serangan biasa |
| **Wisplet** (M03) | **Kilat Wisp**: sihir ×1.0 (50) · **Silau**: Akurasi↓ (30) · **Desis Dingin**: ATK↓ (20) | **Bug diperbaiki:** sekarang benar-benar penyerang sihir (MAG 12), bukan fisik |
| **Oathguard** (M05) | Tebas: fisik ×1.0 (45) · **Ikrar Baja**: DEF↑ diri 2 giliran (25) · **Hantam Sumpah**: fisik ×0.9 + Stun 35% (30) | Pola tetap sekarang diganti bobot |
| **Gravorn** (M04, Bab IV) | Pola lama tetap (Heave → Brace → **Crush** ditelegraf) + **Getar Lantai**: SPD↓ seluruh party, sekali per battle | Perubahan minimal; polish penuh di R6 |
| **Riftborn** (M06, Bab IV) | Pola lama tetap (Lash → Gather → **Surge**) + **Silau Retak**: Akurasi↓ | Riftborn Penguji (uji Perlindungan) **tidak diubah** |

### 6.3 Boss

Pola telegraf yang sudah ada **dipertahankan**, karena di situlah keadilan boss. Tambahannya hanya satu jurus status per boss, ditambah VFX berlapis (§8.4).

| Boss | Tambahan |
|---|---|
| **Mournfang** (Bab I) | **Lolongan** di HP ≤50%, sekali: ATK↓ Yaric 2 giliran. Pola windup → sweep → recover tetap |
| **Veyrath** (Bab II) | **Sumpah Penjaga**: DEF↑ diri 2 giliran, disisipkan ke pola. Intro sinematik (§10) |
| **Chronolith** (Bab III) | **Putar Waktu** (rewind) kini juga memberi SPD↓ pada satu sekutu. Ini cocok dengan tema waktu, dan sekarang SPD benar-benar mengubah urutan |
| **Varlgrim** (Bab IV) | Tidak ada jurus baru. Hanya disimulasikan ulang terhadap kena/kritis/status. Meteor tetap tanpa RNG |

---

## 7. Dampak ke Save dan Data Lama

- **Save lama tetap bisa dimuat.** Saat dimuat, poin jurus dan pasif dikonversi otomatis menjadi:
  - 3 jurus aktif default sesuai level;
  - stat dengan pasif yang dilebur;
  - gauge Gema Takdir = 0.

  Kemungkinan perlu naik ke **schema 3** dengan migrasi otomatis. Ini dites dengan save dari tiap bab.
- Field baru (jurus aktif, jurus dikenal, gauge) bersifat aditif. Kunci penyimpanan `tfbt.save.v1.*` tetap sama.
- Tombol F9 dan preset Mode Developer ikut diperbarui supaya tiap preset punya jurus yang masuk akal untuk levelnya.

---

## 8. Tampilan

### 8.1 UI battle 3 jendela (C3)

Acuan **struktur** dari FF klasik. Palet dan ornamennya milik kita: ungu tua, bingkai emas kusam, aksen jade sesuai Title.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [Yaric▸][Hollowling][Velthia][Briaroot]   ← strip urutan giliran (P7)     │
│                                                                          │
│        (latar battle berlapis)            Hollowling  ☠SPD↓2             │
│     Yaric      Velthia                    Briaroot                       │
│                                                                          │
├────────────────┬────────────────────────┬────────────────────────────────┤
│ ▶ Serang       │ ▶ Ground Slam    4 MP  │ Yaric    HP 132/144  MP 14/20  │
│   Jurus        │   Tebas Kembar   5 MP  │ ████████████░░  ▓▓▓▓▓▓▓░ Gema │
│   Gema Takdir✦ │   Tangkis Balik  4 MP  │ Velthia  HP  88/102  MP 30/42  │
│   Bertahan     │   ────────────         │ ███████████░░░  ▓▓▓░░░░░ Gema │
│   Item         │   Kembali              │ [ikon status kecil per orang]  │
│   Kabur        │ (atau: daftar target)  │                                │
└────────────────┴────────────────────────┴────────────────────────────────┘
```

Detail tampilan:
- Bingkai 9-slice, kursor panah yang berkedip, dan baris terpilih yang menyala.
- Saat memilih target, nama musuh muncul di jendela tengah dan kursor menunjuk sprite.
- Kotak deskripsi jurus muncul satu baris di atas panel.
- Angka damage beranimasi lompat-jatuh. "KRITIS!" berwarna emas, "MELESET" abu-abu.

**Gate:** saya kirim screenshot UI ini untuk kamu setujui **sebelum** lanjut ke latar dan VFX.

### 8.2 Layar "Jurus Baru"

Muncul sesudah struk "MENANG", sebelum kembali ke peta:

```
  Yaric mempelajari  ✦ Pecah Zirah ✦
  Tapi jurusnya sudah 3. Lupakan satu?
  ▶ Ground Slam   ·  Tebas Kembar  ·  Tangkis Balik  ·  Jangan pelajari
  [deskripsi jurus yang sedang disorot]
```

### 8.3 Latar battle berlapis (C2)

Satu latar per area. Lapisannya: langit/kanopi, pohon jauh, pohon tengah, tanah bertekstur dengan jalan setapak, rumput/akar di depan, dan partikel (daun, debu, kunang-kunang).

| Latar | Dipakai untuk |
|---|---|
| Hutan Awal | Hollowling Bab I |
| Tepi Hutan | Mournfang |
| Hutan Lama | Tutorial duo, patroli, Veyrath |
| Kuil Jejak (interior batu) | Oathguard, campuran, Chronolith |
| Benteng Penjaga | Semua battle Bab IV kecuali Varlgrim |
| Puncak Benteng | Varlgrim (latar meteor yang sekarang dipertahankan dan dirapikan) |

Latar dibuat dengan generator kode yang sama dengan peta hutan dan kota sekarang, supaya gaya pikselnya sama. Bercermin dari kasus Nambo, **tiap latar saya tunjukkan dulu sebagai screenshot**. Yang tidak kamu sukai tidak dipakai.

### 8.4 Rasa pukulan dan idle (C5, C6)

- **VFX** diperlambat ×1.6–2 dan disinkronkan ke linimasa aksi. Sekarang frame VFX jalan sendiri dan terlalu cepat.
- **Hitstop:** layar membeku 60–90 ms saat kena, 120 ms saat kritis. Getar kamera kecil, kilat putih 1 frame pada kritis, dan afterimage saat Yaric menerjang.
- **Boss:** 3–5 lapis efek per jurus (kumpul tenaga, lepas, benturan, sisa debu/retakan).
- **Idle per kondisi:**

| Kondisi | Idle |
|---|---|
| HP <30% | Napas lebih lambat, sesekali terhuyung, kedip merah |
| Racun | Tint hijau + gelembung |
| Stun | Bintang berputar + badan miring |
| SPD↓ | Merunduk + tint biru |
| Party KO | Pose jatuh |

Semuanya memakai tween dan overlay. **Tidak ada gambar ulang sprite.**

---

## 9. Target Difficulty dan Simulasi

Setiap encounter disimulasikan **1000×** dengan "pemain wajar" otomatis:
- menyerang bila aman;
- menyembuhkan di bawah 40% HP;
- bertahan saat ada telegraf;
- memakai Gema Takdir saat penuh.

Simulasi memakai level dan jurus sesuai jalur cerita minimum.

| Jenis | Target menang | Rata-rata ronde |
|---|---|---|
| Kroco | ≥ 97% | 3–6 |
| Boss (percobaan pertama) | 75–90% | Tidak ditarget |
| Varlgrim + Meteor | Tetap lulus semua tes keadilan meteor yang sekarang | |

Statistik dan HP musuh disetel sampai semua target hijau. Hasilnya ditulis di laporan R2.

---

## 10. Intro Boss (D6, D7). Draft baris, final di R4

Status nama mengikuti aturan R4: label **"???"** sebelum nama diperkenalkan. Di R2 label lama masih dipakai, dan sistem "???" baru masuk di R4.

### 10.1 Veyrath (Hutan Lama, Bab II). Pementasan

1. Kabut menebal, BGM berhenti (karena belum ada BGM, hanya ambience yang mengecil).
2. Kamera bergeser pelan ke zirah tua yang tertancap di tanah.
3. Jeda. Zirah berderit, Veyrath bangkit perlahan.
4. Name plate muncul: **VEYRATH: Penjaga yang Tak Pulang** *(draft)*.
5. Dialog, lalu transisi battle boss.

> **Torvan:** Itu… ksatria yang ada di dongeng nenek. Yang katanya masih jaga hutan, padahal perangnya udah lama selesai.
> **Veyrath:** …Hutan ini… masih dalam penjagaan.
> **Yaric:** Kami cuma lewat! Serius, cuma lewat. Nggak ngapa-ngapain.
> **Veyrath:** Yang lewat… meninggalkan jejak. Jejak… harus diuji.
> **Torvan:** Dia nggak dengerin, ya?
> **Yaric:** Kayaknya nggak.

Lore Veyrath (makam penjaga, potongan catatan sumpah yang disebar di Hutan Lama) dikerjakan di R3 (prop) dan R4 (teks). Lore ini tidak menyinggung Varlgrim.

### 10.2 Oathguard (Kuil Jejak, Bab III). Ganti toast "Sosok berzirah…"

> **Oathguard:** …Sumpah… belum… dilepas.
> **Velthia:** Penjaga kuil. Dia masih memegang sumpahnya, padahal yang memberinya sumpah sudah lama tiada.
> **Yaric:** Jadi… kita nggak bisa ngobrol baik-baik dulu?
> **Oathguard:** Siapa pun yang melangkah ke jejak ini… diuji.
> **Yaric:** …Oke. Nggak bisa.
> **Velthia:** Jangan ditertawakan. Sumpah seperti itu berat sekali dipikul.

---

## 11. Urutan Kerja R2 dan Titik Review Kamu

| Langkah | Isi | Kamu review |
|---|---|---|
| **R2a** | Mesin: kena/kritis, 10 status, AI dan jurus monster, jurus per level + hapus poin + migrasi save, Gema Takdir, simulasi | Ringkasan hasil simulasi |
| **R2b** | UI battle 3 jendela + strip giliran + layar Jurus Baru + cut-in Gema Takdir | **Screenshot UI, wajib disetujui dulu** |
| **R2c** | Latar battle per area, VFX/hitstop, idle per kondisi | **Screenshot tiap latar** |
| **R2d** | Intro Veyrath + dialog Oathguard | Main langsung pakai F9 |

Setiap langkah dicatat di `PROGRESS.md`. Build dan semua test wajib hijau sebelum lanjut ke langkah berikutnya.
