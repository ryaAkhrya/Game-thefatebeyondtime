import { describe, expect, it } from 'vitest';
import { BattleEngine, HOLLOWLING_STATS, YARIC_STATS, actor, createSeededRng } from '../../src/game/combat/BattleEngine';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { DEV_PRESETS, DevModeService } from '../../src/game/systems/DevMode';
import { GameState, createNewGameData, validateGameStateData } from '../../src/game/systems/GameState';
import { surfaceAt } from '../../src/game/world/footsteps';
import { Chapter2Story } from '../../src/game/story/Chapter2Story';
import { CITY_FLAG } from '../../src/game/story/aveloriaFlags';
import { C2 } from '../../src/game/story/chapter2Flags';

describe('Revision 01 Phase R1 — Mode Developer & Fondasi', () => {
  it('semua preset lompat chapter/area Mode Developer menghasilkan save valid', () => {
    const dev = new DevModeService();
    expect(DEV_PRESETS.length).toBeGreaterThanOrEqual(15);
    for (const p of DEV_PRESETS) {
      const { data } = dev.buildPreset(p.id);
      expect(validateGameStateData(data), p.id).not.toBeNull();
    }
  });

  it('God Mode melindungi player dari kerusakan & pengurangan MP, serta memberi 9999 damage dan devWin()', () => {
    const p = actor('C01', 'player', { ...YARIC_STATS, SPD: 1 });
    const e = actor('M01', 'enemy', { ...HOLLOWLING_STATS, HP: 500, SPD: 20 });
    const eng = new BattleEngine([p, e], { potion: 1 }, false, undefined, { godMode: true });
    // Musuh menyerang dulu -> damage ke player harus 0
    const ep = eng.prepare('attack', 1)!;
    const ei = eng.impact(ep.token)!;
    expect(ei.amount).toBe(0);
    expect(eng.finish(ep.token)).toBe(true);
    expect(eng.snapshot().actors[0]!.hp).toBe(YARIC_STATS.HP);
    // Player pakai Ground Slam -> MP tetap penuh & damage 9999 -> victory
    const pp = eng.prepare('ground_slam', 2)!;
    const pi = eng.impact(pp.token)!;
    expect(pi.amount).toBe(9999);
    expect(eng.finish(pp.token)).toBe(true);
    expect(eng.snapshot().actors[0]!.mp).toBe(YARIC_STATS.MP);
    expect(eng.snapshot().outcome).toBe('victory');

    // devWin()
    const eng2 = new BattleEngine([actor('C01', 'player', YARIC_STATS), actor('M01', 'enemy', HOLLOWLING_STATS)]);
    expect(eng2.devWin()).toBe(true);
    expect(eng2.snapshot().outcome).toBe('victory');
  });

  it('D1-seed: createSeededRng deterministik untuk seed tetap, dan BattleSession memakai seed', () => {
    const r1 = createSeededRng(12345);
    const r2 = createSeededRng(12345);
    const seq1 = Array.from({ length: 10 }, () => r1());
    const seq2 = Array.from({ length: 10 }, () => r2());
    expect(seq1).toEqual(seq2);
    expect(new Set(seq1).size).toBeGreaterThan(5);

    const gs = new GameState();
    const d = createNewGameData();
    d.flags['c1.intro_seen'] = true;
    d.flags['story.c1_awake'] = true;
    d.flags['story.c1_nambo'] = true;
    d.flags['story.c1_loop'] = true;
    gs.load(d);
    const s = new BattleSession(gs, 'hollowling', { seed: 42 });
    expect(s.seed).toBe(42);
  });

  it('E1: commitVictory idempoten dan menandai isCommitted', () => {
    const gs = new GameState();
    gs.load(createNewGameData());
    const s = new BattleSession(gs, 'hollowling', { seed: 7, godMode: true });
    const p = s.engine.prepare('attack', 1)!;
    s.engine.impact(p.token);
    s.engine.finish(p.token);
    expect(s.engine.snapshot().outcome).toBe('victory');
    expect(s.isCommitted).toBe(false);
    expect(s.commitVictory()).toBe(true);
    expect(s.isCommitted).toBe(true);
    expect(s.lastReceipt?.exp).toBeGreaterThan(0);
    expect(s.commitVictory()).toBe(false);
  });

  it('A3: surfaceAt mendeteksi permukaan per tile di hutan, Liora, dan Aveloria', () => {
    expect(surfaceAt('forest_1', 300, 410)).toBe('dirt');
    expect(surfaceAt('forest_1', 300, 220)).toBe('grass');
    expect(surfaceAt('aveloria', 640, 900)).toBe('stone');
    expect(surfaceAt('aveloria', 180, 720)).toBe('grass');
    expect(surfaceAt('liora', 480, 400)).toBe('dirt');
    expect(surfaceAt('liora', 200, 520)).toBe('grass');
  });

  it('G6: baris ulang Velthia dan Azie di Chapter2Story tidak lagi memakai speaker SYSTEM', () => {
    const gs = new GameState();
    const d = createNewGameData();
    d.chapter = 'II'; d.area = 'aveloria';
    for (const f of ['battle.first_hollowling', 'boss.mournfang', 'c1.mournfang_victory_seen', ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell]) d.flags[f] = true;
    gs.load(d);
    const story = new Chapter2Story(gs);
    const act = story.interact('velthia')[0]!;
    expect(act.type).toBe('dialogue');
    if (act.type === 'dialogue') {
      const node = act.script.nodes[0]!;
      expect(node.type).toBe('line');
      if (node.type === 'line') expect(node.speaker).toBe('C02');
    }
  });
});
