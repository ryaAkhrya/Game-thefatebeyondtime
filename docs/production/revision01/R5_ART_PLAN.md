# R5 — Art Spesifik & Main Menu: Rencana Kerja

**Tanggal:** 3 Desember 2026 · **Dasar:** `REVISION01_ANALYSIS.md` (B2, B4, B5, B7, B9/K10, A2, H2, K5) + keputusan K1 ulang (opsi a: semua cast tetap Phase 10, tanpa redraw cast penuh) + sisa yang ditunda ke R5 di `PROGRESS.md` (F9 perluasan Liora, frame duduk, animasi jalan warga, event bandit F6, art naga).

## Prinsip
- **Tidak ada redraw cast.** Sumber yang dipakai hanya aset yang sudah ada: turnaround Phase 10 (`assets/phase10/sources/`), atlas Phase 10, generator lingkungan (`scripts/gen-*-art.mjs`, `scripts/town-art/`).
- **Satu kepadatan piksel** (1 piksel art = 1 piksel dunia) untuk aset baru; pembesaran hanya dengan algoritma pixel art (Scale2x), tidak pernah bilinear.
- Semua aset baru `NEEDS_REVIEW` dan dicatat jujur di `ASSET_INDEX.md`. Source asli tidak diubah.
- Tiap sub-phase berakhir dengan lembar review untuk GD.

## Sub-phase

| Sub | Isi | Gate |
|---|---|---|
| **R5a** | **B9/K10** Main Menu jadi satu komposisi piksel (latar senja Aveloria dari bukit, Yaric & Velthia dari belakang memakai sprite eksplorasi Phase 10, judul tanpa lime, menu berbingkai UI kit) · **B5** lapangan luar gerbang Aveloria (rumput bertekstur bahasa tile hutan, jalan berpinggiran, pohon 1:1) · **B7** Velthia battle dibangun ulang dari turnaround Phase 10 (pose di grid asli → Scale2x → outline 1 px) · **B2** Derria: pass bersih-bersih "burik" (piksel derau tunggal, wajah) di atlas Phase 10 | Lembar review sebelum/sesudah; **berhenti untuk review GD** (pelajaran pilot Nambo) |
| **R5b** | **B4** warga Bab I–II pindah dari grafik kode ke atlas 32×48 (perluasan generator warga Bab III) dengan frame aktivitas (nyangkul, menimba, menyapu, angkut, ngobrol, anak, Pengingat Jurus) + animasi jalan asli · **A2** frame lari follower (Torvan, Velthia) · frame duduk istirahat (Yaric + follower) & Zira duduk | Review GD |
| **R5c** | **H2** pakaian Derria mengubah tampilan (palette swap jubah/baju di sprite eksplorasi, battle, potret) · **K5** varian elit (warna + moveset) + kroco baru + bandit manusia & event bandit (F6), simulasi difficulty | Review GD + simulasi |
| **R5d** | **F9** perluasan Liora (ladang, sungai + jembatan, rumah tambahan yang bisa dimasuki) · art naga Sayap Senja | **DONE 4 Des** — menunggu review GD (PROGRESS.md §R5d) |

Urutan bisa diubah GD. Bab IV & Ending tetap R6.
