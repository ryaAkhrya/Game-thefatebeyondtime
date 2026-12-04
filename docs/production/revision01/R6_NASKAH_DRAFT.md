# R6 — Draf Usulan Naskah Bab IV & Ending

**Status:** DISETUJUI GD (4 Des 2026: "setuju semua U1–U3") dan sudah diimplementasikan (`web/src/game/dialogue/r6Lines.ts`).
**Tanggal:** 4 Desember 2026

## Kesimpulan audit
Pacing dialog Bab IV dan Ending **tidak perlu dirombak**. Di Bab I–III sebelum R4, adegan penting hanya 4–15 baris. Adegan Bab IV
sudah berlapis: pembuka naratif, baris kanon, respons tokoh, lalu penutup (C4-01 sampai C4-07; Pengakuan Varlgrim 17 baris,
Torvan 21 baris). Ending (E-01/E-02, M-01..M-03) sudah diperpanjang di Phase 10 dan berjalan utuh di playthrough otomatis R6.
Label "???" tidak relevan lagi, karena semua tokoh sudah dikenal sebelum Bab IV. Ejaan "Derria" sudah benar di layar.

Yang tersisa hanya tiga sambungan kecil ke fitur R3–R5 yang belum disinggung Bab IV. **Semuanya opsional.** GD boleh memilih
"setuju semua", "setuju sebagian (sebut nomornya)", atau "tidak perlu".

---

### U1. Pulang dari Benteng menumpang naga Sayap Senja (K11)
**Sekarang:** di Gerbang Luar, sesudah C4-07-GATE, layar memudar lalu pemain langsung tiba di Aveloria. Secara teknis ini
"teleport cerita" (keluhan pacing G-x di playtest: "kembali ke Aveloria dengan teleport").
**Usul:** sisipkan 4 baris sesudah C4-07-GATE, lalu pakai sinematik terbang yang sudah ada (fly-by naga R5d) sebagai transisi.

| # | Penutur | Baris |
|---|---|---|
| 1 | Narasi | Dari balik awan, bayangan bersayap jingga berputar sekali di atas Gerbang Luar, lalu mendarat di batu hitam. |
| 2 | Yaric | Dia nungguin kita dari tadi? |
| 3 | Velthia | Sepertinya ia juga ingin tahu apakah kotanya masih berdiri. |
| 4 | Yaric | Kalau begitu jangan bikin dia nunggu lagi. |

Jika naga belum dijinakkan (event Bab II opsional dilewati), baris di atas dilewati dan perilakunya tetap seperti sekarang.

### U2. Derria menyinggung kain dari pedagang yang diselamatkan (event bandit R5c)
**Sekarang:** dua baris Derria di tempat penampungan tidak tahu soal event bandit Jalan Barat.
**Usul:** satu baris tambahan, hanya bila flag event bandit selesai:
> **Derria:** Kain dari pedagang yang kalian tolong itu? Sekarang jadi selimut buat anak-anak di tenda sana. Jangan bilang aku lembek.

### U3. Zira/Liora disebut sekali di daftar warga
**Sekarang:** papan daftar warga (C4_AVE_ROSTER_CLOSE) hanya berisi warga Aveloria.
**Usul:** satu baris narasi:
> **Narasi:** Di pojok papan, dengan tulisan lain, ada catatan pendek: "Bila perlu tempat bermalam, Liora punya tujuh atap dan teh hangat. — Z."

---

## Yang sengaja TIDAK diusulkan
- Mengubah baris kanon C4-01..C4-07 atau E-01/E-02 (verbatim dari naskah kerja / canon).
- Menambah adegan baru dengan Torvan sesudah ia pergi (canon: tanpa efek dewa, tanpa hadiah perpisahan).
- Mengubah gaya bahasa Bab IV menjadi santai. Nada Bab IV memang lebih berat. Jika GD ingin, ini bisa jadi pass tersendiri.
