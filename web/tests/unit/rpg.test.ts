import { describe, expect, it } from 'vitest';
import { createNewGameData, GameState, validateGameStateData } from '../../src/game/systems/GameState';
import { actor, BattleEngine, YARIC_STATS } from '../../src/game/combat/BattleEngine';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { equip, resolvePendingMove, trade, useItem, type Shop } from '../../src/game/rpg/actions';
import { HOLLOWLING_REWARD, ITEMS, MAX_GOLD, YARIC_PROFILE, type ProgressionProfile } from '../../src/game/rpg/definitions';
import { changeItem, itemUseReason, useConsumable } from '../../src/game/rpg/inventory';
import { applyReward, baseStatsAt, createCharacter, effectiveStats, gainExp, levelForExp } from '../../src/game/rpg/progression';

function level2() { return applyReward(createNewGameData(), HOLLOWLING_REWARD).data; }
const shop = (): Shop => ({ id: 'unit_supply', name: 'Toko Uji', stock: { potion: 3, travel_coat: 2, qa_staff: 1 } });
function rich() { const d = createNewGameData(); d.rpg.gold = 100; d.items.potion = 2; return d; }

describe('Progression and single victory transaction', () => {
  it('level one effective stats preserve the already tested tutorial balance', () => { expect(effectiveStats(createNewGameData())).toEqual(YARIC_STATS); });
  it.each([[0, 1], [24, 1], [25, 2], [69, 2], [70, 3], [140, 4], [235, 5], [299, 5], [300, 6], [800, 10], [999, 10]])('%i EXP maps to level %i', (exp, level) => { expect(levelForExp(exp)).toBe(level); });
  it('Hollowling grants 25 EXP, level 2 and 8 gold exactly once (no skill points since R2)', () => {
    const d = createNewGameData(), first = applyReward(d, HOLLOWLING_REWARD), before = structuredClone(first.data);
    expect(first.receipt).toMatchObject({ exp: 25, gold: 8, beforeLevel: 1, afterLevel: 2 }); expect(first.receipt).not.toHaveProperty('skillPoints');
    expect(first.data.rpg.characters.C01!.baseStats.HP).toBe(108); expect(first.data.rpg.characters.C01!.baseStats.MP).toBe(14);
    expect(applyReward(first.data, HOLLOWLING_REWARD).receipt).toBeNull(); expect(first.data).toEqual(before); expect(d.rpg.characters.C01!.exp).toBe(0);
  });
  it('level growth adds maximum deltas to current HP/MP, does not fully heal', () => {
    const d = createNewGameData(); d.vitals = { hp: 15, mp: 0 }; const next = applyReward(d, HOLLOWLING_REWARD).data;
    expect(next.vitals).toEqual({ hp: 27, mp: 2 }); expect(effectiveStats(next)).toEqual({ HP: 108, MP: 14, ATK: 25, DEF: 9, MAG: 6, MDEF: 8, SPD: 11 }); // R2 (P3): ATK +2 Hantaman Berat dilebur di L2
  });
  it('large reward caps level/EXP and grants every earned point once', () => {
    const c = gainExp(createCharacter(), 10000); expect(c.level).toBe(10); expect(c.exp).toBe(800); expect(c.moves).toHaveLength(3); expect(gainExp(c, 100)).toEqual(c);
  });
  it.each([-1, NaN, Infinity, 1.5])('rejects invalid EXP %s', exp => { expect(() => gainExp(createCharacter(), exp)).toThrow(); });
  it('gold reward respects cap', () => { const d = rich(); d.rpg.gold = MAX_GOLD - 1; expect(applyReward(d, HOLLOWLING_REWARD).receipt?.gold).toBe(1); });
  it('supports a future character profile without adding them to the active party', () => {
    const profile: ProgressionProfile = { ...YARIC_PROFILE, id: 'C03', classId: 'mage', thresholds: [0, 10, 30], growth: { ...YARIC_PROFILE.growth, MAG: 4 } };
    const c = gainExp(createCharacter(profile), 10, profile); expect(c.classId).toBe('mage'); expect(c.baseStats.MAG).toBe(9); expect(createNewGameData().party).toEqual(['C01']);
  });
  it('defeat and escape do not grant rewards; retry does not add currency/EXP', () => {
    const gs = new GameState(); gs.startNewGame(); const s = new BattleSession(gs), before = gs.snapshot();
    expect(s.commitVictory()).toBe(false); expect(s.retry()).toBe(false); expect(gs.snapshot()).toEqual(before);
    const p = actor('C01', 'player', YARIC_STATS), enemy = actor('M01', 'enemy', YARIC_STATS), e = new BattleEngine([p, enemy], {}, true, () => 0);
    e.prepare('run', 1); e.impact(1); e.finish(1); expect(e.snapshot().outcome).toBe('escaped'); expect(gs.snapshot()).toEqual(before);
    s.engine = e; expect(s.commitVictory()).toBe(false); expect(gs.snapshot()).toEqual(before);
  });
});

describe('One inventory and item effects', () => {
  it('acquisition and consumption do not mutate caller snapshots', () => {
    const items = { potion: 1 }, next = changeItem(items, 'potion', 1); expect(next?.potion).toBe(2); expect(items.potion).toBe(1);
    expect(useConsumable(items, 'potion', { hp: 90, mp: 3 }, 96)).toMatchObject({ items: { potion: 0 }, vitals: { hp: 96, mp: 3 }, healed: 6 });
  });
  it.each([0, NaN, 0.5, Infinity])('invalid quantity %s cannot acquire', amount => { expect(changeItem({}, 'potion', amount)).toBeNull(); });
  it('stock never goes negative or beyond cap, unknown item refused', () => { expect(changeItem({}, 'potion', -1)).toBeNull(); expect(changeItem({ potion: 999 }, 'potion', 1)).toBeNull(); expect(changeItem({}, 'missing', 1)).toBeNull(); });
  it.each(['__proto__', 'constructor', 'toString'])('prototype key %s is not a registered item', id => { expect(changeItem({}, id, 1)).toBeNull(); expect(useConsumable({}, id, { hp: 1, mp: 0 }, 96)).toBeNull(); });
  it.each(['yaric_greatsword', 'travel_coat', 'qa_staff', 'qa_key'])('%s is not a consumable', id => {
    expect(useConsumable({ [id]: 1 }, id, { hp: 1, mp: 0 }, 96)).toBeNull();
  });
  it('empty stock/full HP/KO refuse use without mutation', () => {
    expect(itemUseReason({}, 'potion', { hp: 1, mp: 0 }, 96)).toContain('habis');
    expect(useConsumable({ potion: 1 }, 'potion', { hp: 96, mp: 0 }, 96)).toBeNull(); expect(useConsumable({ potion: 1 }, 'potion', { hp: 0, mp: 0 }, 96)).toBeNull();
  });
  it('world inventory and battle consume the same Potion ID and definition', () => {
    const d = createNewGameData(); d.vitals!.hp = 40; d.items.potion = 2;
    const used = useItem(d, 'potion'); expect(used.ok).toBe(true); if (!used.ok) return;
    expect(used.data.vitals!.hp).toBe(76); expect(used.data.items.potion).toBe(1);
    const gs = new GameState(); gs.load(used.data); const battle = new BattleSession(gs).engine;
    battle.prepare('potion', 1); expect(battle.impact(1)?.amount).toBe(20); expect(battle.snapshot().items.potion).toBe(0); expect(ITEMS.potion!.healHP).toBe(36);
  });
});

describe('Equipment computes base + bonuses without stacking', () => {
  it('unequip lowers stats, equip restores them and never consumes equipment', () => {
    const d = createNewGameData(), off = equip(d, 'weapon', null); expect(off.ok).toBe(true); if (!off.ok) return;
    expect(effectiveStats(off.data).ATK).toBe(16); expect(off.data.items.yaric_greatsword).toBe(1);
    const on = equip(off.data, 'weapon', 'yaric_greatsword'); expect(on.ok && effectiveStats(on.data).ATK).toBe(20);
  });
  it('100 equip/unequip cycles do not accumulate stats or healing', () => {
    let d = createNewGameData(); d.vitals!.hp = 12;
    for (let n = 0; n < 100; n++) { const off = equip(d, 'armor', null); if (!off.ok) throw new Error(); const on = equip(off.data, 'armor', 'travel_coat'); if (!on.ok) throw new Error(); d = on.data; }
    expect(effectiveStats(d).DEF).toBe(8); expect(d.vitals!.hp).toBe(12); expect(d.items.travel_coat).toBe(1);
  });
  it('incompatible class, wrong slot, missing stock and consumables cannot equip', () => {
    const d = rich(); d.items.qa_staff = 1;
    expect(equip(d, 'weapon', 'qa_staff').ok).toBe(false); expect(equip(d, 'armor', 'yaric_greatsword').ok).toBe(false); expect(equip(d, 'weapon', 'potion').ok).toBe(false); delete d.items.yaric_greatsword; expect(equip(d, 'weapon', 'yaric_greatsword').ok).toBe(false);
  });
  it('battle damage uses equipment-derived ATK', () => {
    const d = createNewGameData(), off = equip(d, 'weapon', null); if (!off.ok) throw new Error(); const gs = new GameState(); gs.load(off.data);
    const e = new BattleSession(gs).engine; e.prepare('attack', 1); expect(e.impact(1)?.amount).toBe(13);
  });
});

describe('Jurus per level (R2 K8, tanpa poin jurus)', () => {
  it('Ground Slam aktif sejak level satu; Tebas Kembar dipelajari di level 3', () => {
    expect(createCharacter().moves).toEqual(['ground_slam']);
    const c = gainExp(createCharacter(), 70); expect(c.level).toBe(3); expect(c.moves).toEqual(['ground_slam', 'tebas_kembar']);
  });
  it('pasif lama dilebur ke stat: L2 Yaric otomatis ATK +2 (dulu Hantaman Berat)', () => {
    expect(effectiveStats(level2()).ATK).toBe(baseStatsAt(2, YARIC_PROFILE).ATK + 4); expect(baseStatsAt(2, YARIC_PROFILE).ATK).toBe(16 + 3 + 2);
  });
  it('jurus aktif yang tidak ada di daftar tidak bisa dipakai di BattleEngine walau MP penuh', () => {
    const d = createNewGameData(); d.rpg.characters.C01!.moves = []; d.rpg.characters.C01!.knownMoves = []; const gs = new GameState(); gs.load(d);
    const e = new BattleSession(gs).engine; expect(e.unavailable('ground_slam')).toContain('belum'); expect(e.prepare('ground_slam', 1)).toBeNull(); expect(e.current.mp).toBe(12);
  });
  it('resolvePendingMove tanpa antrean gagal tanpa mengubah data; jurus dan antrean lolos roundtrip validasi', () => {
    const d = level2(), before = structuredClone(d); expect(resolvePendingMove(d, 'C01', null).ok).toBe(false); expect(d).toEqual(before);
    expect(validateGameStateData(d)?.rpg).toEqual(d.rpg);
  });
});

describe('RPG save validation', () => {
  it.each(['gold', 'characters'])('missing rpg.%s is rejected', key => { const d = createNewGameData(); delete (d.rpg as unknown as Record<string, unknown>)[key]; expect(validateGameStateData(d)).toBeNull(); });
  it.each(['level', 'exp', 'baseStats', 'moves', 'equipment', 'classId'])('missing character %s is rejected', key => { const d = createNewGameData(); delete (d.rpg.characters.C01 as unknown as Record<string, unknown>)[key]; expect(validateGameStateData(d)).toBeNull(); });
  it('inconsistent EXP/level, base stat inflation and duplicate skills rejected', () => {
    const d = createNewGameData(); d.rpg.characters.C01!.level = 2; expect(validateGameStateData(d)).toBeNull(); d.rpg.characters.C01!.level = 1; d.rpg.characters.C01!.baseStats.ATK = 999; expect(validateGameStateData(d)).toBeNull();
    const dup = createNewGameData(); dup.rpg.characters.C01!.moves.push('ground_slam'); expect(validateGameStateData(dup)).toBeNull();
  });
  it('negative points, unknown skills and missing equipment inventory rejected', () => {
    const d = createNewGameData(); d.rpg.characters.C01!.moves.push('unknown'); d.rpg.characters.C01!.knownMoves.push('unknown'); expect(validateGameStateData(d)).toBeNull();
    const pend = createNewGameData(); pend.rpg.characters.C01!.pendingMoves.push('ground_slam'); expect(validateGameStateData(pend)).toBeNull(); // sudah dikenal
    const noWeapon = createNewGameData(); delete noWeapon.items.yaric_greatsword; expect(validateGameStateData(noWeapon)).toBeNull();
  });
  it('playtime and wrap progress are serializable and validated', () => { const gs = new GameState(); gs.startNewGame(); gs.tick(0.02); gs.setWrapCount(2); expect(validateGameStateData(gs.snapshot())?.world.forestWrapCount).toBe(2); expect(gs.snapshot()!.playtimeSec).toBeCloseTo(0.02); });
  it('invalid wrap count and unknown party progress are rejected', () => { const d = createNewGameData(); d.world.forestWrapCount = -1; expect(validateGameStateData(d)).toBeNull(); d.world.forestWrapCount = 0; d.party.push('C03'); expect(validateGameStateData(d)).toBeNull(); });
  it('every level curve stat increases without changing class identity', () => { expect(baseStatsAt(5).ATK).toBeGreaterThan(baseStatsAt(1).ATK); expect(createCharacter().classId).toBe('swordsman'); });
  it('crafted character dictionary and truncated vitals cannot crash or silently heal on load', () => {
    const d = createNewGameData(); Object.defineProperty(d.rpg.characters, '__proto__', { value: {}, enumerable: true }); expect(validateGameStateData(d)).toBeNull();
    const truncated = createNewGameData() as unknown as Record<string, unknown>; delete truncated.vitals; expect(validateGameStateData(truncated)).toBeNull();
  });
  it('validation strips renderer/circular extra fields instead of persisting objects or functions', () => {
    const d = createNewGameData(), renderer: Record<string, unknown> = { update: () => undefined }; renderer.self = renderer;
    (d.rpg.characters.C01 as unknown as Record<string, unknown>).renderer = renderer;
    const valid = validateGameStateData(d)!; expect(valid).not.toBeNull(); expect(valid.rpg.characters.C01).not.toHaveProperty('renderer'); expect(() => JSON.stringify(valid)).not.toThrow();
  });
  it.each([-1, NaN, 1.5])('invalid existing stock %s cannot enter inventory/shop transactions', count => {
    const d = rich(); d.items.potion = count; const before = structuredClone(d);
    expect(changeItem(d.items, 'potion', 1)).toBeNull(); expect(trade(d, shop(), 'buy', 'potion').ok).toBe(false); expect(d).toEqual(before);
  });
});
