import type Phaser from 'phaser';
import type { CollisionMap } from './Collision';
import { footBox } from './Collision';
import { ResidentSprite } from './residentSprites';

/**
 * R5c (F6): pementasan event "Gerobak Kain di Jalan Barat" — gerobak terguling (atlas town_crisis), pedagang meringkuk,
 * dua bandit berjaga. Tampil hanya selama event aktif dan battle pertama belum dimenangkan. DRAFT.
 */
export const BANDIT_SPOT = { cart: { x: 1440, y: 446 }, merchant: { x: 1404, y: 458 }, golok: { x: 1476, y: 464 }, pisau: { x: 1500, y: 446 } } as const;

export interface BanditEventArt { objects: Phaser.GameObjects.GameObject[]; destroy(): void }

export function drawBanditEvent(scene: Phaser.Scene, collision: CollisionMap): BanditEventArt {
  const objs: Phaser.GameObjects.GameObject[] = [];
  const { cart, merchant, golok, pisau } = BANDIT_SPOT;
  if (scene.textures.exists('town_crisis')) {
    objs.push(scene.add.image(cart.x, cart.y, 'town_crisis', 'crisis_cart_loaded').setOrigin(0.5, 0.92).setDepth(cart.y).setAngle(-8));
  }
  // gulungan kain tercecer
  const g = scene.add.graphics().setDepth(cart.y - 2);
  for (const [dx, dy, col] of [[-30, 14, 0x9a4535], [-18, 20, 0x5a6788], [22, 18, 0xa08455], [34, 10, 0x6b7a4a]] as const) {
    g.fillStyle(0x1e1017, 1); g.fillRect(cart.x + dx - 1, cart.y + dy - 1, 12, 6);
    g.fillStyle(col, 1); g.fillRect(cart.x + dx, cart.y + dy, 10, 4);
    g.fillStyle(0xffffff, 0.18); g.fillRect(cart.x + dx, cart.y + dy, 10, 1);
  }
  objs.push(g);
  const m = new ResidentSprite(scene, merchant.x, merchant.y, 'merchant'); m.move('right', false);
  const a = new ResidentSprite(scene, golok.x, golok.y, 'bandit_golok'); a.move('left', false);
  const b = new ResidentSprite(scene, pisau.x, pisau.y, 'bandit_pisau'); b.move('left', false);
  objs.push(m.sprite, a.sprite, b.sprite);
  collision.setDynamic('bandit_cart', { x: cart.x - 26, y: cart.y - 10, w: 52, h: 14 });
  for (const [id, p] of [['bandit_merchant', merchant], ['bandit_golok', golok], ['bandit_pisau', pisau]] as const) collision.setDynamic(id, footBox(p.x, p.y));
  return {
    objects: objs,
    destroy(): void {
      for (const o of objs) o.destroy();
      for (const id of ['bandit_cart', 'bandit_merchant', 'bandit_golok', 'bandit_pisau']) collision.setDynamic(id, null);
    },
  };
}
