# R5c — Draft Event Bandit, Data Musuh Baru & Pakaian (untuk persetujuan GD)

**Tanggal:** 4 Desember 2026 · **Status:** DRAFT, belum diimplementasikan. Kalau ada koreksi, sebut ID baris (mis. "R5C-B07 diganti") atau nomor tabel.

Pedoman suara mengikuti `R4_NASKAH_DRAFT.md` §0 (Yaric canggung-jujur, Torvan bocah mengelak). Tidak menyinggung Varlgrim/Bab IV. Semua angka stat DRAF dan akan disimulasikan (target menang percobaan pertama 75–90% pada level jalur realistis).

---

## 1. Event bandit (F6) — "Gerobak Kain di Jalan Barat"

**Kapan:** Bab II, perjalanan pulang (sesudah Torvan bergabung dan fragmen didapat, flag `C2.fragments`), party Yaric + Torvan. Event **opsional, sekali jalan** (flag `r5c.bandit_done`).
**Di mana:** Jalan Barat, tepi jalan dekat padang rumput tengah (sekitar x 1080–1200, y 330–420). Sebuah gerobak kain terguling, dua bandit berdiri di dekatnya. Bisa dilewati tanpa diajak bicara.
**Pemicu:** saat party mendekat (±120 px) muncul teriakan (toast + gelembung "!" di atas pedagang). Event baru mulai kalau pemain menekan **Bicara** ke pedagang atau bandit.
**Kalau Terbang langsung ke Aveloria:** event tetap ada di Jalan Barat selama Bab II belum selesai (pemain bisa kembali berjalan).

### 1a. Pemicu dekat (sekali)
- **R5C-T01** [toast] "Tolong! Siapa pun!"

### 1b. Adegan pembuka (Bicara)
- **R5C-B01** [narasi] Gerobak terguling di pinggir jalan. Gulungan kain berwarna tercecer di rumput. Seorang pedagang meringkuk di balik roda.
- **R5C-B02** **Bandit Golok:** Wah, wah. Ada yang mau ikut belanja.
- **R5C-B03** **Bandit Pisau:** Diskon besar hari ini. Semuanya gratis… buat kami.
- **R5C-B04** **Yaric:** Itu bukan diskon. Itu namanya ngerampok.
- **R5C-B05** **Bandit Golok:** Pinter. Mau dapat hadiah? Tas kalian. Taruh di tanah.
- **R5C-B06** **Torvan:** Tasku isinya batu sama roti setengah. Kamu yakin?
- **R5C-B07** **Bandit Pisau:** …Bocah itu ngeledek kita?
- **R5C-B08** **Torvan:** Nggak. Aku jujur. Itu beda.
- **R5C-B09** **Yaric:** Kami nggak mau ribut. Lepasin bapaknya, terus pergi.
- **R5C-B10** **Bandit Golok:** Kalau nggak?
- **R5C-B11** **Yaric:** …Aku belum mikir sampai situ.
- **R5C-B12** **Torvan:** Kalau nggak, kita ribut. Gampang.
- → **Battle 1:** Bandit Golok + Bandit Pisau.

### 1c. Sesudah battle 1
- **R5C-B13** [narasi] Bandit Pisau terduduk, memegangi lengannya. Bandit Golok mundur ke arah semak.
- **R5C-B14** **Bandit Golok:** Bos! BOS! Ada yang ngelawan!
- **R5C-B15** [narasi] Semak tersibak. Seorang lelaki tinggi bermantel tambalan melangkah keluar, menyeret golok besar di tanah.
- **R5C-B16** **???** (Kepala Bandit): Dua orang dewasa kalah sama… anak kecil dan pemuda kurus.
- **R5C-B17** **Torvan:** Aku nggak kecil. Aku hemat tempat.
- **R5C-B18** **Kepala Bandit:** Jalan ini punya kami sejak lonceng kota mulai ngawur. Penjaga nggak pernah lewat sini lagi.
- **R5C-B19** **Yaric:** Jadi karena nggak ada yang jaga, kalian ambil semua?
- **R5C-B20** **Kepala Bandit:** Karena nggak ada yang jaga, harus ada yang ngatur. Kebetulan aku.
- **R5C-B21** **Yaric:** …Itu alasan paling jelek yang pernah kudengar. Dan ingatanku cuma beberapa hari.
- **R5C-B22** **Kepala Bandit:** Banyak omong. Ayo.
- → **Battle 2:** Kepala Bandit (mini-boss) + 1 Bandit Golok.

### 1d. Penutup
- **R5C-B23** [narasi] Golok besar itu jatuh berdentang. Para bandit kabur ke arah hutan tanpa menoleh.
- **R5C-B24** **Pedagang Kain:** Ya ampun… terima kasih, terima kasih. Kukira kain-kain ini bakal jadi alas tidur mereka.
- **R5C-B25** **Yaric:** Bapak nggak apa-apa?
- **R5C-B26** **Pedagang Kain:** Lututku gemetar, tapi masih utuh. Kain ini pesanan Derria di Aveloria. Dia bakal ngomel kalau telat. Lebih ngomel lagi kalau hilang.
- **R5C-B27** **Torvan:** Derria ngomelnya lama?
- **R5C-B28** **Pedagang Kain:** Lama dan pakai hitungan harga. Nih, ambil. Bukan bayaran, cuma terima kasih.
- [hadiah] 40 keping emas, 2 Potion, 1 Dupa Penolak. Toast: *"Mendapat 40 emas, 2 Potion, 1 Dupa Penolak."*
- **R5C-B29** **Pedagang Kain:** Bilang ke Derria, bahan rompi hijaunya selamat. Dia pasti ngerti.
- **R5C-B30** [narasi] Pedagang itu menegakkan gerobaknya dan berangkat ke timur, jauh lebih cepat dari seharusnya untuk orang yang lututnya gemetar.

### 1e. Derria sesudah event (sekali, saat pertama membuka kios)
- **R5C-D01** **Derria:** Kainku sampai utuh, dan kurirnya cerita ada dua penolong. Satu pemuda bingung, satu bocah yang bilang tasnya isi batu.
- **R5C-D02** **Derria:** Sebagai terima kasih, Rompi Penjaga kujual ke kalian. Harga teman. Teman yang tetap bayar, ya.
- [efek] Stok Derria: + **Rompi Penjaga** (lihat §3).

### 1f. Teks petunjuk battle (intent musuh, ringkas)
- Kepala Bandit "Ayunan Lebar": *"Kepala Bandit mengangkat golok besarnya. Ayunan berikutnya mengenai seluruh barisan."*
- Kepala Bandit "Gertak": *"Kepala Bandit membentak. Serangan sasarannya melemah (ATK↓)."*
- Bandit Pisau "Pisau Beracun": *"Ujung pisaunya basah dan kehijauan. Hati-hati racun."*

---

## 2. Data musuh baru (K5)

### 2a. Bandit (manusia)
| ID | Nama | Peran | Jurus (selain serang biasa) | Catatan |
|---|---|---|---|---|
| M07 | Bandit Golok | penyerang | **Gertak**: ATK↓ 2 ronde ke 1 sasaran | art contoh sudah direview |
| M08 | Bandit Pisau | pengganggu | **Pisau Beracun**: serangan ringan + Racun 3 ronde | art contoh sudah direview |
| M09 | Kepala Bandit | mini-boss event | pola tertelegraf: **Gertak** → **Ayunan Lebar** (semua sekutu) → serang; di bawah 50% HP: **Tegak Kuda-kuda** (DEF↑ 2 ronde) | art baru dari pelukis bandit (lebih besar, mantel tambalan, golok besar) |

Bandit **hanya muncul di event ini** (bukan encounter acak), jadi tidak bisa digiling.

### 2b. Varian elit (warna + moveset beda, aura senja)
Muncul di zona rumput yang sama dengan versi biasanya, peluang ±8% per encounter, **Bab II ke atas**. Ditandai aura `status/elite-aura`, nama berakhiran kata warna, dan EXP/emas ×1,6 (tetap kena plafon EXP liar R3).

| Varian | Asal | Warna | Moveset baru |
|---|---|---|---|
| Hollowling Senja | M01 | karat bara | **Cakar Senja**: serangan + SPD↓ |
| Briaroot Duri | M02 | hijau tua + duri merah | **Duri Berbisa**: Racun; **Kulit Kayu**: DEF↑ diri |
| Wisplet Pucat | M03 | putih kebiruan pucat | **Kabut Pucat**: Akurasi↓ semua sekutu; **Nyala Ulang**: Regen diri |

### 2c. Kroco baru (2)
Ditempatkan di zona rumput Jalan Barat dan Hutan Lama (Bab II–III), dicampur ke tabel encounter yang sudah ada (bobot kecil, tidak menggantikan M01–M03).

| ID | Nama | Gambaran | Jurus |
|---|---|---|---|
| M10 | Kumbang Lumut | kumbang sebesar anjing dengan punggung berlumut dan retakan bercahaya senja | **Cangkang Lumut**: DEF↑ diri; serangan seruduk |
| M11 | Rubah Bayang | rubah kurus yang ekornya berpendar seperti asap; tubuh sedikit "berkedip" (retak waktu) | **Langkah Bayang**: menghindar 1 serangan berikutnya; **Gigitan**: serangan + SPD↓ kecil |

Art M10/M11 dilukis kode di kepadatan piksel yang sama dengan monster lain. Art akan ditunjukkan dulu sebelum masuk game.

---

## 3. Pakaian Yaric (H2) — data

| Pakaian | Warna mantel | DEF | Bonus | Harga beli / jual | Didapat |
|---|---|---|---|---|---|
| **Mantel Pengembara** (pengganti nama "Baju Jalan") | merah (bawaan) | +2 | — | 20 / 8 | dipakai sejak awal |
| **Jaket Pasar Aveloria** | biru tua | +2 | MDEF +2 | 45 / 18 | dijual Derria sejak Bab I |
| **Rompi Penjaga** | hijau zaitun | +3 | SPD +1 | 70 / 28 | dijual Derria **sesudah event bandit** |

- Ganti pakaian (menu Tas/Perlengkapan) langsung mengubah tampilan Yaric di eksplorasi, battle (termasuk Ground Slam) dan potret dialog.
- Zirah Penjaga Bab IV tetap memakai tampilan bawaan (Bab IV = R6).
- Save lama: Yaric yang memakai "Baju Jalan" otomatis terbaca sebagai Mantel Pengembara (ID internal `travel_coat` tidak berubah).

---

## 4. Pertanyaan untuk GD
1. Dialog event (§1): oke, atau ada baris yang diganti?
2. Pedagang Kain tanpa nama: oke, atau mau diberi nama?
3. Kepala Bandit tanpa nama (label `???` lalu "Kepala Bandit"): oke?
4. Hadiah dan harga pakaian (§3): oke?
5. Kroco baru Kumbang Lumut & Rubah Bayang (§2c): oke?
