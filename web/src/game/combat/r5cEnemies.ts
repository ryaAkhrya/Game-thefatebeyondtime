import type { Stats } from './BattleEngine';

/**
 * R5c (K5 + F6): musuh baru & varian elit. Semua angka DRAF, disimulasikan di tests/unit/revision01-r5c-battle.test.ts
 * (target menang percobaan pertama 75–90% pada level jalur realistis). Desain: docs/production/revision01/R5C_DRAFT.md §2.
 *  - M07 Bandit Golok, M08 Bandit Pisau, M09 Kepala Bandit (mini-boss event): hanya di event "Gerobak Kain" (Bab II).
 *  - M10 Kumbang Lumut, M11 Rubah Bayang: kroco baru di rumput Jalan Barat & Hutan Lama (Bab II–III).
 *  - M01E Hollowling Senja, M02E Briaroot Duri, M03E Wisplet Pucat: elit (warna + jurus beda, aura senja), Bab II ke atas.
 */
export type R5cEnemyId = 'M07' | 'M08' | 'M09' | 'M10' | 'M11' | 'M01E' | 'M02E' | 'M03E';
export const R5C_ENEMY_IDS: readonly R5cEnemyId[] = ['M07', 'M08', 'M09', 'M10', 'M11', 'M01E', 'M02E', 'M03E'];
export const ELITE_IDS: readonly R5cEnemyId[] = ['M01E', 'M02E', 'M03E'];
export const isElite = (id: string): boolean => (ELITE_IDS as readonly string[]).includes(id);
/** Bentuk dasar varian elit (atlas meta, garis tanah, pose). */
export const eliteBase = (id: string): string => (isElite(id) ? id.slice(0, 3) : id);

export const R5C_NAMES: Readonly<Record<R5cEnemyId, string>> = {
  M07: 'Bandit Golok', M08: 'Bandit Pisau', M09: 'Kepala Bandit', M10: 'Kumbang Lumut', M11: 'Rubah Bayang',
  M01E: 'Hollowling Senja', M02E: 'Briaroot Duri', M03E: 'Wisplet Pucat',
};

/** Stat DRAF hasil simulasi (lihat tes). Elit ≈ HP ×1,6, ATK/MAG ×1,4 dari versi biasa. */
export const R5C_STATS: Readonly<Record<R5cEnemyId, Stats>> = {
  M07: { HP: 104, MP: 0, ATK: 17, DEF: 9, MAG: 3, MDEF: 5, SPD: 8 },
  M08: { HP: 82, MP: 0, ATK: 15, DEF: 6, MAG: 3, MDEF: 6, SPD: 12 },
  M09: { HP: 330, MP: 0, ATK: 33, DEF: 12, MAG: 4, MDEF: 7, SPD: 9 },
  M10: { HP: 108, MP: 0, ATK: 14, DEF: 15, MAG: 3, MDEF: 5, SPD: 6 },
  M11: { HP: 76, MP: 0, ATK: 15, DEF: 7, MAG: 5, MDEF: 7, SPD: 14 },
  M01E: { HP: 185, MP: 0, ATK: 26, DEF: 8, MAG: 3, MDEF: 6, SPD: 9 },
  M02E: { HP: 190, MP: 0, ATK: 22, DEF: 16, MAG: 3, MDEF: 5, SPD: 9 },
  M03E: { HP: 150, MP: 0, ATK: 12, DEF: 6, MAG: 23, MDEF: 13, SPD: 13 },
};

/** Hadiah per monster pada encounter liar (EXP tetap kena plafon EXP liar R3). Elit ≈ ×1,6. */
export const R5C_WILD_REWARD: Readonly<Record<'M10' | 'M11' | 'M01E' | 'M02E' | 'M03E', { exp: number; gold: number }>> = {
  M10: { exp: 11, gold: 5 }, M11: { exp: 11, gold: 5 }, M01E: { exp: 14, gold: 6 }, M02E: { exp: 18, gold: 7 }, M03E: { exp: 18, gold: 7 },
};

/** Event bandit (F6): dua battle sekali jalan. Hadiah battle; hadiah pedagang (emas/potion/dupa) diberikan lewat cerita. */
export const BANDIT_AMBUSH_REWARD = { id: 'reward.r5c_bandit_ambush.rpg', exp: 30, gold: 12 } as const;
export const BANDIT_CHIEF_REWARD = { id: 'reward.r5c_bandit_chief.rpg', exp: 40, gold: 18 } as const;
export const BANDIT_FLAGS = { ambush: 'battle.r5c_bandit_ambush', chief: 'battle.r5c_bandit_chief' } as const;
