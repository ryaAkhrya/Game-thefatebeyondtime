import type { GameStateData } from '../systems/GameState';

/**
 * R5c (H2): pakaian Yaric mengubah tampilan lewat palette swap mantel (bukan redraw). Varian tekstur dibuat offline oleh
 * web/scripts/r5c_outfits.py dan dimuat dengan kunci `<kunci dasar>__<pakaian>`. Hanya pemakai yang mengikuti save
 * (eksplorasi, interior, battle, potret dialog) yang memakai kunci varian; Title/Ending tetap tampilan bawaan.
 * Status art: DRAFT / NEEDS_REVIEW.
 */
export type OutfitId = 'default' | 'market' | 'warden';
export const OUTFITS: readonly OutfitId[] = ['default', 'market', 'warden'];
export const OUTFIT_BY_ARMOR: Readonly<Record<string, OutfitId>> = { travel_coat: 'default', market_jacket: 'market', warden_vest: 'warden' };

/** Kunci tekstur Yaric yang ikut berganti pakaian. */
export const OUTFIT_BASE_KEYS = {
  explore: 'C01_YARIC_EXPLORE',
  battle: 'C01_YARIC_BATTLE',
  portraits: ['ANGRY', 'CONFUSED', 'DETERMINED', 'EMBARRASSED', 'HAPPY', 'NEUTRAL', 'SAD', 'SURPRISED'].map(e => `C01_${e}`),
} as const;
/** Path publik varian (relatif web/public). */
export const outfitPaths = (o: Exclude<OutfitId, 'default'>) => ({
  explore: `assets/characters/final/C01_explore__${o}.png`,
  battle: `assets/battle/C01_ATLAS_PIXEL_PASS_V3_3__${o}.png`,
  portrait: (key: string) => `assets/portraits_hd/${key}__${o}.png`,
});

export function yaricOutfit(data: Pick<GameStateData, 'rpg'> | null | undefined): OutfitId {
  const armor = data?.rpg.characters.C01?.equipment.armor;
  return (armor && OUTFIT_BY_ARMOR[armor]) || 'default';
}

let active: OutfitId = 'default';
/** Dipanggil GameState setiap data dimuat/diubah; dibaca saat sprite/potret Yaric dibuat. */
export function setActiveOutfit(o: OutfitId): void { active = o; }
export function activeOutfit(): OutfitId { return active; }
export function outfitKey(base: string, o: OutfitId = active): string { return o === 'default' ? base : `${base}__${o}`; }
/** Tag animasi per pakaian (animasi Phaser mengikat kunci tekstur). */
export function outfitTag(tag: string, o: OutfitId = active): string { return o === 'default' ? tag : `${tag}_${o}`; }
