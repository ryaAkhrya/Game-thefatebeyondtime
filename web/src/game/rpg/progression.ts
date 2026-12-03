import type { Stats } from '../combat/BattleEngine';
import { ITEMS, MAX_GOLD, MAX_ITEMS, PROFILES, STARTING_EQUIPMENT, YARIC_PROFILE, type CharacterProgress, type ProgressionProfile, type RpgState } from './definitions';
import { initialMoveState, isPartyId, learnMoves, movesBetween } from './moves';
import type { GameStateData } from '../systems/GameState';
import { changeItem } from './inventory';
import { memberVitals, setMemberVitals } from './vitals';

export const STAT_KEYS: readonly (keyof Stats)[] = ['HP', 'MP', 'ATK', 'DEF', 'MAG', 'MDEF', 'SPD'];
export function levelForExp(exp: number, profile: ProgressionProfile = YARIC_PROFILE): number {
  return profile.thresholds.reduce((level, threshold, index) => exp >= threshold ? index + 1 : level, 1);
}
/** Level maksimum dan batas EXP profil (data-driven dari `thresholds`). */
export const levelCapOf = (profile: ProgressionProfile): number => profile.thresholds.length;
export const expCapOf = (profile: ProgressionProfile): number => profile.thresholds[profile.thresholds.length - 1]!;
/**
 * Stat dasar pada level tertentu: `growth` per level sampai `lateFromLevel`, lalu `lateGrowth` (bila ada) untuk level di atasnya.
 * Level <= lateFromLevel identik dengan rumus lama (save lama tetap sah). API dan nama tetap (dipakai balancing Varlgrim).
 */
export function baseStatsAt(level: number, profile: ProgressionProfile = YARIC_PROFILE): Stats {
  const from = profile.lateGrowth ? profile.lateFromLevel ?? level : level;
  const early = Math.max(0, Math.min(level, from) - 1), late = Math.max(0, level - from);
  const stats = Object.fromEntries(STAT_KEYS.map(key => [key, profile.base[key] + profile.growth[key] * early + (profile.lateGrowth?.[key] ?? profile.growth[key]) * late])) as unknown as Stats;
  // R2 (P3): bonus pasif lama dilebur ke pertumbuhan.
  for (const b of profile.levelBonuses ?? []) if (level >= b.level) for (const key of STAT_KEYS) stats[key] += b.bonus[key] ?? 0;
  return stats;
}
/** `startExp` memungkinkan bergabung pada level tertentu (Velthia). Jurus: tiga pertama aktif, sisanya menunggu keputusan pemain. */
export function createCharacter(profile: ProgressionProfile = YARIC_PROFILE, startExp = 0): CharacterProgress {
  const exp = Math.max(0, Math.min(expCapOf(profile), startExp)), level = levelForExp(exp, profile);
  const eq = STARTING_EQUIPMENT[profile.id] ?? { weapon: null, armor: null };
  const moves = isPartyId(profile.id) ? initialMoveState(profile.id, level) : { moves: [], knownMoves: [], pendingMoves: [] };
  return { classId: profile.classId, level, exp, baseStats: baseStatsAt(level, profile), ...moves, equipment: { weapon: eq.weapon, armor: eq.armor } };
}
export function createRpgState(): RpgState { return { gold: 0, characters: { C01: createCharacter() } }; }
export function effectiveStats(data: Pick<GameStateData, 'rpg'>, id = 'C01'): Stats {
  const c = data.rpg.characters[id];
  if (!c) throw new Error('Unknown progression character');
  const stats = { ...c.baseStats };
  for (const itemId of Object.values(c.equipment)) {
    const bonus = itemId ? ITEMS[itemId]?.bonus : undefined;
    for (const key of STAT_KEYS) stats[key] += bonus?.[key] ?? 0;
  }
  return stats;
}
export function gainExp(character: CharacterProgress, amount: number, profile: ProgressionProfile = YARIC_PROFILE): CharacterProgress {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error('Invalid EXP');
  const next = structuredClone(character), cap = expCapOf(profile);
  next.exp = Math.min(cap, next.exp + amount); next.level = levelForExp(next.exp, profile);
  next.baseStats = baseStatsAt(next.level, profile);
  if (next.level > character.level && isPartyId(profile.id)) Object.assign(next, learnMoves(next, movesBetween(profile.id, character.level, next.level)));
  return next;
}
/** `learned`: jurus yang langsung aktif per anggota; `pending`: jurus baru yang menunggu layar "Jurus Baru" (R2 K8). */
export interface RewardReceipt {
  exp: number; gold: number; beforeLevel: number; afterLevel: number; items?: Record<string, number>;
  learned?: Record<string, string[]>; pending?: Record<string, string[]>;
}
/** Pure, idempotent transaction. The encounter caller checks victory before invoking this. */
export function applyReward(data: GameStateData, reward: { id: string; exp: number; gold: number; items?: Readonly<Record<string, number>>; repeatable?: boolean }): { data: GameStateData; receipt: RewardReceipt | null } {
  if (!Number.isSafeInteger(reward.exp) || reward.exp < 0 || !Number.isSafeInteger(reward.gold) || reward.gold < 0) throw new Error('Invalid reward');
  if (!reward.repeatable && data.flags[reward.id]) return { data, receipt: null }; // R3: hadiah encounter liar berulang, tanpa flag ledger
  const next = structuredClone(data), before = effectiveStats(data), c = next.rpg.characters.C01!;
  const loot: Record<string, number> = {};
  for (const [id, count] of Object.entries(reward.items ?? {})) {
    if (!Object.hasOwn(ITEMS, id) || !Number.isSafeInteger(count) || count < 1) throw new Error('Invalid reward item');
    const amount = Math.min(count, MAX_ITEMS - (next.items[id] ?? 0));
    if (amount > 0) { next.items = changeItem(next.items, id, amount)!; loot[id] = amount; }
  }
  for (const id of data.party) {
    const current = next.rpg.characters[id]!;
    const oldStats = effectiveStats(data, id);
    next.rpg.characters[id] = gainExp(current, reward.exp, PROFILES[id]);
    const vitals = id === 'C01' ? undefined : memberVitals(next, id);
    if (vitals) {
      const newStats = effectiveStats(next, id);
      setMemberVitals(next, id, { hp: Math.min(newStats.HP, vitals.hp + newStats.HP - oldStats.HP), mp: Math.min(newStats.MP, vitals.mp + newStats.MP - oldStats.MP) });
    }
  }
  const after = effectiveStats(next);
  next.vitals = { hp: Math.min(after.HP, (data.vitals?.hp ?? before.HP) + after.HP - before.HP), mp: Math.min(after.MP, (data.vitals?.mp ?? before.MP) + after.MP - before.MP) };
  next.rpg.gold = Math.min(MAX_GOLD, next.rpg.gold + reward.gold); if (!reward.repeatable) next.flags[reward.id] = true;
  const upgraded = next.rpg.characters.C01!;
  const learned: Record<string, string[]> = {}, pending: Record<string, string[]> = {};
  for (const id of data.party) {
    const was = data.rpg.characters[id]!, now = next.rpg.characters[id]!;
    const fresh = now.moves.filter(m => !was.moves.includes(m) && !was.knownMoves.includes(m));
    const waiting = now.pendingMoves.filter(m => !was.pendingMoves.includes(m));
    if (fresh.length) learned[id] = fresh;
    if (waiting.length) pending[id] = waiting;
  }
  return { data: next, receipt: { exp: upgraded.exp - c.exp, gold: next.rpg.gold - data.rpg.gold, beforeLevel: c.level, afterLevel: upgraded.level,
    ...(Object.keys(loot).length ? { items: loot } : {}), ...(Object.keys(learned).length ? { learned } : {}), ...(Object.keys(pending).length ? { pending } : {}) } };
}
