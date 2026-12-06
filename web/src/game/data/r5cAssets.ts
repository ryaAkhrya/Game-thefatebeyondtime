/**
 * R5c (K5): aset battle musuh baru & elit, dimuat BootScene (di luar registri aset lama). DRAFT / NEEDS_REVIEW.
 * Atlas: scripts/battle-art/build_r5c_enemies.py. Aura elit: skill pixelfx `status/elite-aura` (salinan sumber
 * scripts/vfx/pixelfx/elite-aura.js), satu sheet per siluet elit.
 */
export interface R5cBattleAsset { key: string; png: string; frame: [number, number]; json?: string }
export const R5C_BATTLE_ASSETS: readonly R5cBattleAsset[] = [
  // R11d: bandit (M07 brute, M08 duelist, M09 archer) dari paket sprite GD -> atlas R11 sel 152x100 (setinggi Yaric); key texture tetap `<id>_BATTLE_R5C`
  ...(['M07', 'M08', 'M09'] as const).map(id => ({ key: `${id}_BATTLE_R5C`, png: `assets/battle/${id}_BATTLE_R11.png`, json: `assets/battle/${id}_BATTLE_R11.json`, frame: [152, 100] as [number, number] })),
  ...(['M10', 'M11'] as const).map(id => ({ key: `${id}_BATTLE_R5C`, png: `assets/battle/${id}_BATTLE_R5C.png`, json: `assets/battle/${id}_BATTLE_R5C.json`, frame: [96, 96] as [number, number] })),
  { key: 'M01E_BATTLE_R5C', png: 'assets/battle/M01E_BATTLE_R5C.png', frame: [96, 96] },
  { key: 'M02E_BATTLE_R5C', png: 'assets/battle/M02E_BATTLE_R5C.png', frame: [128, 112] },
  { key: 'M03E_BATTLE_R5C', png: 'assets/battle/M03E_BATTLE_R5C.png', frame: [112, 112] },
];
/** Aura elit: sheet 128x136, 24 frame, 12 fps, pivot (64,120) = pangkal bawah-tengah siluet. `anchor` = titik itu di sel atlas elit. */
export const ELITE_AURA: Readonly<Record<'M01E' | 'M02E' | 'M03E', { key: string; png: string; anchor: [number, number] }>> = {
  M01E: { key: 'ELITE_AURA_M01E', png: 'assets/vfx/r5c/elite_aura_M01E.png', anchor: [47, 96] },
  M02E: { key: 'ELITE_AURA_M02E', png: 'assets/vfx/r5c/elite_aura_M02E.png', anchor: [64, 111] },
  M03E: { key: 'ELITE_AURA_M03E', png: 'assets/vfx/r5c/elite_aura_M03E.png', anchor: [56, 99] },
};
export const ELITE_AURA_SHEET = { frame: [128, 136] as [number, number], pivot: [64, 120] as [number, number], frames: 24, fps: 12 };
