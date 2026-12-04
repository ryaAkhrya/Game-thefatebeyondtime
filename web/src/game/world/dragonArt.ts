import type Phaser from 'phaser';

/**
 * R5d: art naga "Sayap Senja" (menggantikan bentuk kode R3e). Digambar dengan skill pixel-art (jalur Construct +
 * langkah painterly sebahasa sprite Yaric), 1:1 tanpa skala/blur, alpha keras. Sumber & cara render:
 * `scripts/world-art/dragon_r5d/` (sprite-text di `src/`). DRAFT / NEEDS_REVIEW.
 *  - `r5d-dragon-sit`: duduk 3/4 menghadap KIRI, 2 frame napas, sel 128×104, kaki y=100
 *  - `r5d-dragon-fly`: terbang menghadap KANAN, 3 frame kepakan (atas, tengah, bawah), sel 160×120
 *  - `r5d-dragon-shard`: pecahan retakan waktu yang tertancap di sayap (12×16)
 */
export const DRAGON_TEX = { sit: 'r5d-dragon-sit', fly: 'r5d-dragon-fly', shard: 'r5d-dragon-shard' } as const;
export const DRAGON_ANIM = { breathe: 'r5d-dragon-breathe', flap: 'r5d-dragon-flap' } as const;

export const DRAGON_ASSETS = [
  { key: DRAGON_TEX.sit, url: 'assets/world/dragon/sayap_senja_sit.png', frame: [128, 104] as const },
  { key: DRAGON_TEX.fly, url: 'assets/world/dragon/sayap_senja_fly.png', frame: [160, 120] as const },
  { key: DRAGON_TEX.shard, url: 'assets/world/dragon/sayap_senja_shard.png', frame: [12, 16] as const },
] as const;

/** Pivot kaki (asal 0..1) untuk tekstur duduk: x tengah kanvas, y = garis kaki 100/104. */
export const DRAGON_SIT_ORIGIN = { x: 0.5, y: 100 / 104 } as const;
/** Tubuh duduk (relatif pivot kaki) untuk collision: dari kaki depan (x−22) sampai lengkung ekor (x+54). */
export const DRAGON_SIT_BODY = { dx: -22, dy: -12, w: 76, h: 14 } as const;
/** Posisi pecahan di selaput sayap dekat (relatif pivot kaki). */
export const DRAGON_SHARD_OFFSET = { x: 34, y: -58 } as const;

export function preloadDragon(load: Phaser.Loader.LoaderPlugin): void {
  for (const a of DRAGON_ASSETS) load.spritesheet(a.key, a.url, { frameWidth: a.frame[0], frameHeight: a.frame[1] });
}

/** Animasi napas (duduk) & kepakan (terbang); aman dipanggil berulang. */
export function ensureDragonTextures(scene: Phaser.Scene): void {
  const anims = scene.anims;
  if (!anims.exists(DRAGON_ANIM.breathe) && scene.textures.exists(DRAGON_TEX.sit)) {
    anims.create({ key: DRAGON_ANIM.breathe, frames: anims.generateFrameNumbers(DRAGON_TEX.sit, { frames: [0, 1] }), frameRate: 1.4, repeat: -1, yoyo: false });
  }
  if (!anims.exists(DRAGON_ANIM.flap) && scene.textures.exists(DRAGON_TEX.fly)) {
    anims.create({ key: DRAGON_ANIM.flap, frames: anims.generateFrameNumbers(DRAGON_TEX.fly, { frames: [0, 1, 2, 1] }), frameRate: 9, repeat: -1 });
  }
}
