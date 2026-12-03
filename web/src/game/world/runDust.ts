import type Phaser from 'phaser';
import { surfaceAt, type Surface } from './footsteps';

/**
 * R3 sisa (A2): partikel debu kecil saat lari. Kode murni untuk penjadwalan (`DustEmitter`) + pemijah Phaser kecil.
 * Debu = 2–3 blok piksel 2×2 yang naik sedikit ke belakang langkah lalu memudar (±280 ms). Tidak ada aset baru.
 * Warna mengikuti permukaan (tanah/rumput/batu). Jumlah partikel hidup dibatasi per scene agar tidak menumpuk.
 */
export const DUST_EVERY_PX = 18;
export const DUST_MAX_LIVE = 36;
const DUST_COLORS: Readonly<Record<Surface, readonly number[]>> = {
  dirt: [0xa58a64, 0x8a7152, 0xc2a77e],
  grass: [0x8f9a6a, 0x76825a, 0xb0ad84],
  stone: [0xa8a49a, 0x8e8a82, 0xc4c0b6],
};

/** Penghitung jarak: `update` mengembalikan true tiap DUST_EVERY_PX px gerak saat lari (berhenti/berjalan = reset). */
export class DustEmitter {
  private dist = 0;
  private lastX: number | null = null;
  private lastY = 0;
  update(x: number, y: number, running: boolean): boolean {
    const moved = this.lastX === null ? 0 : Math.hypot(x - this.lastX, y - this.lastY);
    this.lastX = x; this.lastY = y;
    if (!running || moved <= 0 || moved > 40) { this.dist = running ? this.dist : DUST_EVERY_PX * 0.6; return false; }
    this.dist += moved;
    if (this.dist < DUST_EVERY_PX) return false;
    this.dist -= DUST_EVERY_PX;
    return true;
  }
}

const live = new WeakMap<Phaser.Scene, { n: number; total: number }>();
/** QA: partikel debu yang sedang hidup & total yang pernah dipijahkan di scene ini. */
export const dustStats = (scene: Phaser.Scene): { live: number; total: number } => ({ live: live.get(scene)?.n ?? 0, total: live.get(scene)?.total ?? 0 });

/** Panggil di create(): scene Phaser dipakai ulang saat restart dan tween lama dibuang tanpa onComplete, jadi hitungan hidup harus direset. */
export function resetDust(scene: Phaser.Scene): void { live.set(scene, { n: 0, total: 0 }); }

/** Pijahkan satu kepulan debu di kaki (x,y), terdorong berlawanan arah hadap. */
export function puffDust(scene: Phaser.Scene, area: string, x: number, y: number, facing: 'up' | 'down' | 'left' | 'right'): void {
  let counter = live.get(scene);
  if (!counter) { counter = { n: 0, total: 0 }; live.set(scene, counter); }
  const colors = DUST_COLORS[surfaceAt(area, x, y)];
  const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[facing];
  const count = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < count && counter.n < DUST_MAX_LIVE; i++) {
    const c = counter;
    c.n++; c.total++;
    const ox = (Math.random() - 0.5) * 8 + back[0]! * 3, oy = (Math.random() - 0.5) * 3 + back[1]! * 2;
    const size = Math.random() < 0.35 ? 3 : 2;
    const p = scene.add.rectangle(Math.round(x + ox), Math.round(y - 1 + oy), size, size, colors[i % colors.length]!, 0.8).setDepth(y - 2);
    scene.tweens.add({
      targets: p, x: p.x + back[0]! * (5 + Math.random() * 5) + (Math.random() - 0.5) * 4, y: p.y - 3 - Math.random() * 4 + back[1]! * 3,
      alpha: 0, duration: 240 + Math.random() * 90, ease: 'Quad.easeOut',
      onComplete: () => { p.destroy(); c.n = Math.max(0, c.n - 1); },
    });
  }
}

/** Gabungan pemancar + pemijah untuk satu karakter. */
export class RunDust {
  private readonly emitter = new DustEmitter();
  constructor(private readonly scene: Phaser.Scene, private readonly area: string) {}
  update(x: number, y: number, running: boolean, facing: 'up' | 'down' | 'left' | 'right'): void {
    if (this.emitter.update(x, y, running)) puffDust(this.scene, this.area, x, y, facing);
  }
}
