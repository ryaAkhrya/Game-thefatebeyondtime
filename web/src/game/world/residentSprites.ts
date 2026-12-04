import type Phaser from 'phaser';
import type { Facing } from './Collision';

/**
 * R5b (B4): warga tak bernama Bab I–II memakai atlas 32x48 `town_residents` (scripts/town-art/resident-sprites.mjs), sebahasa
 * dengan warga krisis Bab III, menggantikan grafik kode residentArt.ts. Frame:
 *   res_<varian>_idle_<down|side|up>_<0|1>, res_<varian>_walk_<dir>_<0..3>, res_<varian>_<pose aktivitas>
 * Arah `side` digambar menghadap kanan; kiri = flipX. DRAFT code-native, bukan identitas karakter bernama.
 */
export const RESIDENT_ATLAS = 'town_residents';
export const RESIDENT_FOOT_Y = 47 / 48;

/** id warga (peta/interior/aktivitas) → varian atlas. */
export const RESIDENT_VARIANT: Readonly<Record<string, string>> = {
  // Aveloria — CITIZENS
  porter: 'porter', vendor: 'vendor', sweeper: 'sweeper', guard: 'guard', move_reminder: 'sage',
  // Aveloria — aktivitas
  gardener: 'gardener', water_drawer: 'drawer', chat_baker: 'baker', chat_neighbor: 'neighbor', city_child: 'child_red',
  // Liora — aktivitas & penduduk berpatroli
  liora_farmer: 'farmer', liora_water: 'drawer_b', liora_chat_a: 'villager_a', liora_chat_b: 'villager_b',
  liora_child_a: 'child_blue', liora_child_b: 'child_tan', liora_guard: 'lookout', liora_drying: 'dryer',
  // R5d (F9): perluasan Liora (aktivitas & interior baru; memakai varian atlas yang sudah ada)
  liora_wheat: 'gardener', liora_river: 'drawer', liora_pen_a: 'neighbor', liora_pen_b: 'baker', liora_child_c: 'child_red',
  fisher: 'porter', herder: 'merchant', healer: 'vendor',
  // interior
  baker: 'baker', weaver: 'weaver', innkeeper: 'innkeeper', farmer: 'farmer', kid: 'child_tan',
};
export const residentVariant = (id: string): string => RESIDENT_VARIANT[id] ?? 'villager_a';

/** Pose diam/aktivitas tugas lama (residentArt task) → frame atlas. */
export const TASK_POSES: Readonly<Record<string, readonly string[]>> = {
  sort: ['sort_0', 'sort_1'], sweep: ['sweep_0', 'sweep_1'], drying: ['dry_0', 'dry_1'],
};

const DIR_ROW = (dir: Facing): 'down' | 'side' | 'up' => (dir === 'left' || dir === 'right' ? 'side' : dir);

export function residentFrame(variant: string, pose: string): string { return `res_${variant}_${pose}`; }

/** Mendaftarkan animasi idle (napas 2 frame) dan jalan (4 frame) satu varian; idempoten. */
export function registerResidentAnims(scene: Phaser.Scene, variant: string): void {
  for (const dir of ['down', 'side', 'up'] as const) {
    for (const [state, n, fps] of [['idle', 2, 2], ['walk', 4, 7]] as const) {
      const key = `res_${variant}_${state}_${dir}`;
      if (scene.anims.exists(key)) continue;
      scene.anims.create({ key, frames: Array.from({ length: n }, (_, i) => ({ key: RESIDENT_ATLAS, frame: `${key}_${i}` })), frameRate: fps, repeat: -1 });
    }
  }
}

/** Satu warga beratlas: idle/jalan per arah, atau frame aktivitas tetap. */
export class ResidentSprite {
  readonly sprite: Phaser.GameObjects.Sprite;
  private key = '';

  constructor(scene: Phaser.Scene, x: number, y: number, readonly variant: string) {
    registerResidentAnims(scene, variant);
    this.sprite = scene.add.sprite(x, y, RESIDENT_ATLAS, `res_${variant}_idle_down_0`).setOrigin(0.5, RESIDENT_FOOT_Y).setDepth(y);
  }

  /** Animasi idle/jalan menghadap `dir`. */
  move(dir: Facing, walking: boolean): void {
    const key = `res_${this.variant}_${walking ? 'walk' : 'idle'}_${DIR_ROW(dir)}`;
    this.sprite.setFlipX(dir === 'left');
    if (this.key === key) return;
    this.key = key;
    const frames = walking ? 4 : 2;
    this.sprite.anims.play({ key, startFrame: walking ? 0 : Math.floor(Math.random() * frames) }, true);
  }

  /** Frame aktivitas tetap (tampak samping); `left` = menghadap kiri. */
  pose(pose: string, left: boolean): void {
    this.sprite.setFlipX(left);
    const key = `pose:${pose}`;
    if (this.key === key) return;
    this.key = key;
    this.sprite.anims.stop?.();
    this.sprite.setFrame(residentFrame(this.variant, pose));
  }

  get currentKey(): string { return this.key; }
}
