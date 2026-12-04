/**
 * Langkah kaki berbasis JARAK gerak nyata (bukan timer): tidak ada suara saat diam/terhalang dinding, lari berirama lebih
 * cepat karena kecepatan dan stride lebih pendek. Murni (tanpa Phaser) agar dapat diuji unit.
 */
export type Surface = 'grass' | 'dirt' | 'stone';

export const WALK_STRIDE = 26; // px per langkah
export const SPRINT_STRIDE = 22;

export function surfaceFor(area: string): Surface {
  switch (area) {
    case 'aveloria': case 'temple': case 'fortress': return 'stone';
    case 'forest_edge': case 'cliff': case 'west_road': return 'dirt';
    default: return 'grass'; // forest_1, forest_2, liora
  }
}

/** A3: deteksi permukaan per koordinat tile (bukan hanya per area), sehingga rumput/jalan tanah/batu berbunyi sesuai pijakan. */
export function surfaceAt(area: string, x: number, y: number): Surface {
  if (area === 'temple' || area === 'fortress') return 'stone';
  if (area === 'aveloria') {
    // Gerbang selatan & taman pinggir kota = rumput/tanah; jalan utama, plaza & istana = batu.
    if (y > 1200 && (x < 608 || x > 672)) return 'grass';
    if (y >= 660 && (x < 224 || x > 1056)) return 'grass';
    return 'stone';
  }
  if (area === 'liora') {
    // Jalan setapak utama utara-selatan dan jalur tengah ke bangku Zira = tanah; halaman/ladang = rumput.
    if ((x >= 432 && x <= 528) || (y >= 290 && y <= 376 && x >= 320 && x <= 640)) return 'dirt';
    // R5d (F9): jalan timur-barat diteruskan ke tepi timur (jembatan papan berbunyi seperti tanah keras) + lorong tepi timur
    if ((y >= 290 && y <= 376 && x <= 1776) || (x >= 1416 && x <= 1480 && y >= 360 && y <= 1040)) return 'dirt';
    return 'grass';
  }
  if (area === 'forest_1') {
    // Jalan utama timur-barat & jalan setapak utara ke Hollowling = tanah; semak/padang = rumput.
    if (y >= 360 && y <= 460) return 'dirt';
    if (x >= 784 && x <= 880 && y <= 400) return 'dirt';
    return 'grass';
  }
  if (area === 'forest_edge') {
    return y >= 352 && y <= 452 ? 'dirt' : 'grass';
  }
  if (area === 'forest_2') {
    if ((y >= 520 && y <= 600) || (x >= 680 && x <= 810 && y >= 320) || (y >= 260 && y <= 360 && x >= 760)) return 'dirt';
    return 'grass';
  }
  return surfaceFor(area);
}

export const STEP_SFX: Readonly<Record<Surface, string>> = { grass: 'SFX_STEP_GRASS', dirt: 'SFX_STEP_DIRT', stone: 'SFX_STEP_STONE' };

export class FootstepTracker {
  private dist = 0;
  private moving = false;
  /** @returns true bila satu langkah harus dibunyikan pada pembaruan ini. */
  update(moved: number, sprinting: boolean): boolean {
    if (!(moved > 0)) { this.moving = false; this.dist = 0; return false; }
    const stride = sprinting ? SPRINT_STRIDE : WALK_STRIDE;
    if (!this.moving) { this.moving = true; this.dist = stride * 0.55; } // langkah pertama segera setelah mulai bergerak
    this.dist += moved;
    if (this.dist >= stride) { this.dist -= stride; return true; }
    return false;
  }
  reset(): void { this.dist = 0; this.moving = false; }
}
