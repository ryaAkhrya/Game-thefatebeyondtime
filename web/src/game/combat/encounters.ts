import type { Stats } from './BattleEngine';
import type { C4EncounterId } from '../story/chapter4Flags';
import type { WildEncounterId } from '../world/wildEncounters';

export type EncounterId = 'hollowling' | 'mournfang' | 'duo_tutorial' | 'forest2_patrol' | 'veyrath' | 'temple_oathguard' | 'temple_mixed' | 'chronolith' | C4EncounterId | WildEncounterId
  /** R5c (F6): event bandit Jalan Barat, sekali jalan. */
  | 'bandit_ambush' | 'bandit_chief';
export const FIRST_HOLLOWLING_FLAG = 'battle.first_hollowling';
export const MOURNFANG_FLAG = 'boss.mournfang';
/** R2 (sim par. 9): HP 224 -> 255, ATK 18 -> 21 (pasif dilebur + kritis/Gema membuat boss terlalu cepat tumbang). DRAFT. */
export const MOURNFANG_STATS: Stats = { HP: 255, MP: 0, ATK: 21, DEF: 10, MAG: 3, MDEF: 6, SPD: 6 };
export const MOURNFANG_REWARD = { id: 'reward.mournfang.rpg', exp: 45, gold: 20, items: { potion: 1 } } as const;
export const BOSS_CHECKPOINT = { x: 704, y: 400, facing: 'right' } as const;
export const BOSS_CHECKPOINT_FLAG = 'checkpoint.c1_before_mournfang';
export const FOREST_EDGE_FLAG = 'c1.entered_forest_edge';
export const MOURNFANG_VICTORY_SEEN = 'c1.mournfang_victory_seen';
export const SLICE_COMPLETE = 'c1.vertical_slice_complete';

/** ASSUMPTION / DRAFT Chapter II balance; review after human playtest. */
/** R2 (sim): Briaroot HP 70 -> 85, Wisplet HP 78 -> 90, Veyrath HP 240 -> 490 / ATK 18 -> 42 (ATK > 43 membuat Tusukan sekali-bunuh Torvan L2). DRAFT. */
export const BRIAROOT_STATS: Stats = { HP: 85, MP: 0, ATK: 13, DEF: 12, MAG: 3, MDEF: 3, SPD: 8 };
export const WISPLET_STATS: Stats = { HP: 90, MP: 0, ATK: 10, DEF: 4, MAG: 12, MDEF: 10, SPD: 11 };
export const VEYRATH_STATS: Stats = { HP: 490, MP: 0, ATK: 42, DEF: 14, MAG: 4, MDEF: 9, SPD: 9 };
export const DUO_REWARD = { id: 'reward.c2_duo_tutorial.rpg', exp: 28, gold: 10, items: { potion: 1 } } as const;
export const PATROL_REWARD = { id: 'reward.c2_forest2_patrol.rpg', exp: 18, gold: 6 } as const;
export const VEYRATH_REWARD = { id: 'reward.c2_veyrath.rpg', exp: 85, gold: 32 } as const;

/**
 * Chapter III (DRAFT, simulasi di tests/unit/chapter3-balance.test.ts). Rancangan: Yaric + Velthia, level ~4-5 saat masuk (cap level kini 10; lihat docs/production/PROGRESSION_LEVEL10.md).
 * Satu Oathguard, atau Oathguard + Wisplet; tanpa grind (hadiah sekali lewat flag battle.*). Chronolith: boss besar berpola tertelegraf.
 */
/** R2 (sim): Oathguard HP 118 -> 220, Chronolith HP 360 -> 410 / ATK 38 -> 39. DRAFT. */
export const OATHGUARD_STATS: Stats = { HP: 220, MP: 0, ATK: 17, DEF: 10, MAG: 3, MDEF: 6, SPD: 8 };
export const CHRONOLITH_STATS: Stats = { HP: 410, MP: 0, ATK: 39, DEF: 13, MAG: 10, MDEF: 10, SPD: 8 };
export const OATHGUARD_REWARD = { id: 'reward.c3_temple_oathguard.rpg', exp: 26, gold: 10 } as const;
export const TEMPLE_MIXED_REWARD = { id: 'reward.c3_temple_mixed.rpg', exp: 24, gold: 12, items: { potion: 1 } } as const;
export const CHRONOLITH_REWARD = { id: 'reward.c3_chronolith.rpg', exp: 120, gold: 45, items: { potion: 2 } } as const;

/** Chapter IV (Phase 8): stat musuh di c4Enemies.ts dan varlgrim.ts, hadiah di rpg/chapter4Rewards.ts. */
export { GRAVORN_STATS, RIFTBORN_STATS, RIFTBORN_TRIAL_STATS } from './c4Enemies';
export { VARLGRIM_STATS } from './varlgrim';
