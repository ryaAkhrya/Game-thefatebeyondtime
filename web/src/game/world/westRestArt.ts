import type Phaser from 'phaser';
import { WEST_REST, WEST_REST_PACK } from './westRoad';

/**
 * R3 sisa (F3): visual pos istirahat Jalan Barat. Lingkar batu + nyala api berkedip digambar dengan kode (piksel asli, tanpa
 * aset baru); alas tidur memakai frame `bedroll` dari atlas Hutan Lama yang sudah ada. DRAFT — art tangan menyusul di R5.
 */
export interface WestRestArt { pack: Phaser.GameObjects.Graphics; destroy(): void }

export function drawWestRest(scene: Phaser.Scene): WestRestArt {
  const { x, y } = WEST_REST;
  const objs: Phaser.GameObjects.GameObject[] = [];
  // tanah gosong + lingkar batu
  const ring = scene.add.graphics().setPosition(x, y).setDepth(y - 6);
  ring.fillStyle(0x2a2420, 0.55); ring.fillEllipse(0, -2, 34, 12);
  const stones: [number, number][] = [[-13, -3], [-9, -7], [-2, -8], [5, -8], [11, -6], [14, -2], [10, 2], [2, 3], [-6, 3], [-12, 1]];
  for (const [sx, sy] of stones) { ring.fillStyle(0x3b3a36); ring.fillRect(sx - 2, sy - 2, 5, 4); ring.fillStyle(0x7d7b72); ring.fillRect(sx - 1, sy - 2, 3, 1); }
  // kayu bakar bersilang
  ring.fillStyle(0x4a3424); ring.fillRect(-8, -4, 16, 3); ring.fillRect(-3, -7, 3, 9);
  ring.fillStyle(0x6e4e34); ring.fillRect(-8, -4, 16, 1);
  objs.push(ring);
  // nyala: dua bentuk bergantian + bara melayang
  const flame = scene.add.graphics().setPosition(x, y - 4).setDepth(y + 1);
  const drawFlame = (k: number): void => {
    flame.clear();
    const h = 11 + k;
    flame.fillStyle(0xb8441e); flame.fillTriangle(-6, 0, 6, 0, (k % 2 ? 1 : -1), -h);
    flame.fillStyle(0xe9862b); flame.fillTriangle(-4, 0, 4, 0, (k % 2 ? -1 : 1), -h + 3);
    flame.fillStyle(0xf8d36a); flame.fillTriangle(-2, 0, 2, 0, 0, -h + 7);
  };
  let k = 0; drawFlame(0);
  const flicker = scene.time.addEvent({ delay: 140, loop: true, callback: () => { k = (k + 1 + Math.floor(Math.random() * 2)) % 3; drawFlame(k); } });
  const glow = scene.add.ellipse(x, y - 4, 70, 30, 0xf2a24a, 0.13).setDepth(y - 7);
  scene.tweens.add({ targets: glow, alpha: { from: 0.1, to: 0.18 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const ember = scene.time.addEvent({ delay: 380, loop: true, callback: () => {
    const e = scene.add.rectangle(x + (Math.random() - 0.5) * 8, y - 12, 1, 1, 0xf8c05a, 1).setDepth(y + 2);
    scene.tweens.add({ targets: e, y: e.y - 14 - Math.random() * 10, x: e.x + (Math.random() - 0.5) * 6, alpha: 0, duration: 900, onComplete: () => e.destroy() });
  } });
  objs.push(flame, glow);
  // alas tidur (atlas Hutan Lama) di sisi utara api
  if (scene.textures.exists('forest2_props') && scene.textures.get('forest2_props').has('bedroll')) {
    objs.push(scene.add.image(x - 8, y - 22, 'forest2_props', 'bedroll').setOrigin(0.5, 1).setDepth(y - 22));
  }
  // bungkusan kain pengelana (disembunyikan sesudah diambil)
  const pack = scene.add.graphics().setPosition(WEST_REST_PACK.x, WEST_REST_PACK.y).setDepth(WEST_REST_PACK.y);
  pack.fillStyle(0x20272a, 0.3); pack.fillEllipse(0, 0, 14, 4);
  pack.fillStyle(0x3a2e24); pack.fillRect(-6, -9, 12, 9); pack.fillRect(-4, -11, 8, 2);
  pack.fillStyle(0x9c8462); pack.fillRect(-5, -8, 10, 7); pack.fillRect(-3, -10, 6, 2);
  pack.fillStyle(0xc4ab82); pack.fillRect(-4, -8, 3, 5);
  pack.fillStyle(0x6b4d33); pack.fillRect(-5, -6, 10, 1);
  objs.push(pack);
  return { pack, destroy: () => { flicker.remove(); ember.remove(); objs.forEach(o => o.destroy()); } };
}
