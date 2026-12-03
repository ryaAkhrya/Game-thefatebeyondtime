import type Phaser from 'phaser';
import type { EncounterZone } from './wildEncounters';

/**
 * R3 (F4): rumput tinggi penanda zona encounter. Rumpun piksel kecil (tekstur kanvas 9×11, dibuat sekali) disebar rapat
 * dengan jitter ber-seed; depth = y sehingga kaki pemain tenggelam di rumput. Rumpun di dekat pemain bergoyang saat ia melangkah.
 */
const KEY = 'r3-tall-grass';
const PAL = { dark: '#1f3a25', mid: '#2f5a34', light: '#4c8048', tip: '#7aa85a' } as const;

function ensureTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(KEY)) return;
  const t = scene.textures.createCanvas(KEY, 9, 11)!;
  const c = t.getContext();
  const px = (x: number, y: number, col: string): void => { c.fillStyle = col; c.fillRect(x, y, 1, 1); };
  // tiga helai melengkung + pangkal gelap
  for (const [x0, h, lean] of [[2, 9, -1], [4, 11, 0], [6, 8, 1]] as const) {
    for (let i = 0; i < h; i++) {
      const y = 10 - i, x = x0 + (i > h * 0.6 ? lean : 0);
      px(x, y, i < 2 ? PAL.dark : i > h - 2 ? PAL.tip : i > h * 0.5 ? PAL.light : PAL.mid);
    }
  }
  px(1, 10, PAL.dark); px(7, 10, PAL.dark); px(3, 10, PAL.dark); px(5, 10, PAL.dark);
  t.refresh();
}

function hash(i: number, j: number, s: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export class TallGrass {
  private readonly tufts: Phaser.GameObjects.Image[] = [];
  private lastSway = 0;
  constructor(private readonly scene: Phaser.Scene, zones: readonly EncounterZone[]) {
    if (!zones.length) return;
    ensureTexture(scene);
    zones.forEach((z, zi) => {
      for (let y = z.y + 6; y <= z.y + z.h; y += 7) for (let x = z.x + 4; x <= z.x + z.w - 4; x += 8) {
        const r = hash(x, y, zi + 31);
        // tepi organik: kerapatan menipis mendekati batas zona (+ sedikit noise), bukan balok persegi
        const edge = Math.min(x - z.x, z.x + z.w - x, (y - z.y) * 2, (z.y + z.h - y) * 2) / 22;
        if (r < 0.08 || hash(x >> 3, y >> 3, zi + 77) > 0.35 + edge) continue;
        const tx = Math.round(x + (hash(x, y, 7) - 0.5) * 6), ty = Math.round(y + (hash(x, y, 9) - 0.5) * 4);
        const img = scene.add.image(tx, ty, KEY).setOrigin(0.5, 1).setDepth(ty).setFlipX(r > 0.5);
        if (r > 0.85) img.setTint(0xd8e8c0);
        this.tufts.push(img);
      }
    });
  }
  get count(): number { return this.tufts.length; }
  /** Goyangkan rumpun di sekitar kaki pemain (dipanggil saat pemain bergerak di zona). */
  sway(x: number, y: number, now: number): void {
    if (now - this.lastSway < 110) return;
    this.lastSway = now;
    for (const t of this.tufts) {
      if (Math.abs(t.x - x) > 14 || Math.abs(t.y - y) > 10 || this.scene.tweens.isTweening(t)) continue;
      this.scene.tweens.add({ targets: t, angle: { from: x < t.x ? 9 : -9, to: 0 }, duration: 280, ease: 'Back.easeOut' });
    }
  }
}
