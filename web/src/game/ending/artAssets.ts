/** Fictional Phase 10 art only. Personal photographs use the separate private content loader. */
export const ENDING_ART = {
  cliff: { key: 'ENDING_CLIFF', path: 'assets/ending/cliff.png' },
  modern: { key: 'ENDING_MODERN', path: 'assets/ending/modern.png' },
  seated: { key: 'ENDING_SEATED', path: 'assets/ending/seated.png' },
  archive: { key: 'ENDING_ARCHIVE', path: 'assets/ending/archive.png' },
  heirloom: { key: 'ENDING_HEIRLOOM', path: 'assets/ending/heirloom.png' },
  heart: { key: 'ENDING_HEART', path: 'assets/ending/heart.png' },
  /** R7: dua karakter modern fiktif (skill pixel-art, web/scripts/ending-art/modern_r7). */
  modernWalk: { key: 'ENDING_MODERN_WALK', path: 'assets/ending/modern_walk.png' },
} as const;
export const SEATED_FRAME = { width: 40, height: 48, pivotX: 20, pivotY: 36, fps: 2 } as const;
/** R7: sheet 8 kolom (walk0..5, idle0, idle1) x 2 baris (0 Yudis, 1 Saffa), menghadap kanan, pivot di garis kaki. */
export const MODERN_FRAME = { width: 32, height: 48, pivotX: 16, pivotY: 46, walkFps: 12, walkFrames: 6, idle: 6, blink: 7 } as const;
/** Kecepatan jalan (px logis per ms) diselaraskan dengan langkah sprite agar kaki tidak meluncur. */
export const MODERN_WALK_SPEED = 0.038;
