import { ITEMS, MAX_GOLD, MAX_ITEMS, PROFILES, type CharacterProgress, type RpgState } from './definitions';
import { baseStatsAt, expCapOf, levelForExp, STAT_KEYS } from './progression';
import { MAX_ACTIVE_MOVES, initialMoveState, isPartyId, movesUpTo, type MoveState } from './moves';

export function record(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
export const integer = (n: unknown, min: number, max: number): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max;
export function validateRpg(raw: unknown, items: Record<string, number>): RpgState | null {
  if (!record(raw) || !integer(raw.gold, 0, MAX_GOLD) || !record(raw.characters) || !raw.characters.C01) return null;
  const characters: Record<string, CharacterProgress> = {}, reserved: Record<string, number> = {};
  for (const [id, c] of Object.entries(raw.characters)) {
    const profile = Object.hasOwn(PROFILES, id) ? PROFILES[id] : undefined;
    if (!profile || !isPartyId(id) || !record(c) || c.classId !== profile.classId || !integer(c.exp, 0, expCapOf(profile)) || c.level !== levelForExp(c.exp, profile) || !record(c.baseStats) || !record(c.equipment)) return null;
    // R2 (P3): stat dasar mengikuti kurva baru (pasif lama sudah dilebur ke pertumbuhan).
    const base = baseStatsAt(c.level as number, profile);
    const moves = validateMoves(c, id, c.level as number);
    if (!moves) return null;
    // Format baru wajib cocok dengan kurva; format lama (pra-R2) dihitung ulang karena pasif lama kini dilebur.
    if (c.moves !== undefined && STAT_KEYS.some(key => (c.baseStats as Record<string, unknown>)[key] !== base[key])) return null;
    for (const slot of ['weapon', 'armor'] as const) {
      const itemId = c.equipment[slot];
      if (itemId === null) continue;
      if (typeof itemId !== 'string') return null;
      const item = ITEMS[itemId];
      if (!item || item.kind !== 'equipment' || item.slot !== slot || !item.classes?.includes(profile.classId)) return null;
      reserved[itemId] = (reserved[itemId] ?? 0) + 1;
    }
    characters[id] = { classId: profile.classId, level: c.level as number, exp: c.exp, baseStats: base, ...moves,
      equipment: { weapon: c.equipment.weapon as string | null, armor: c.equipment.armor as string | null } } satisfies CharacterProgress;
  }
  if (Object.entries(items).some(([id, n]) => !Object.hasOwn(ITEMS, id) || !integer(n, 0, MAX_ITEMS))) return null;
  if (Object.entries(reserved).some(([id, n]) => (items[id] ?? 0) < n)) return null;
  return { gold: raw.gold, characters };
}

const stringList = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string') && new Set(v).size === v.length;
/**
 * R2 (K8): format baru `moves/knownMoves/pendingMoves`, atau format lama `unlockedSkills/skillPoints` (dimigrasi: tiga jurus pertama
 * menurut level aktif, sisanya menunggu keputusan pemain; pasif lama hilang karena sudah dilebur ke stat).
 */
function validateMoves(c: Record<string, unknown>, id: 'C01' | 'C02' | 'C03', level: number): MoveState | null {
  const allowed = movesUpTo(id, level);
  if (c.moves === undefined && Array.isArray(c.unlockedSkills)) return initialMoveState(id, level);
  if (!stringList(c.moves) || !stringList(c.knownMoves) || !stringList(c.pendingMoves)) return null;
  if (c.moves.length > MAX_ACTIVE_MOVES || ![...c.moves, ...c.knownMoves, ...c.pendingMoves].every(m => allowed.includes(m))) return null;
  if (!c.moves.every(m => (c.knownMoves as string[]).includes(m)) || c.pendingMoves.some(m => (c.knownMoves as string[]).includes(m))) return null;
  return { moves: [...c.moves], knownMoves: [...c.knownMoves], pendingMoves: [...c.pendingMoves] };
}
