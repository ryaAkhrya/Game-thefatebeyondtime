import { describe, expect, it } from 'vitest';
import { FollowTrail, facingFrom } from '../../src/game/world/followTrail';
import { SPRINT_SPEED, WALK_SPEED, approachSpeed } from '../../src/game/world/movement';
import { AREA_ENCOUNTERS, ENCOUNTER, EncounterCounter, WILD_ENCOUNTERS, pickWeighted, wildReward, zoneAt } from '../../src/game/world/wildEncounters';
import { loadForest1 } from '../../src/game/world/forest1';
import { loadForest2 } from '../../src/game/world/chapter2Maps';
import { footBox } from '../../src/game/world/Collision';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';
import { GameState, validateGameStateData } from '../../src/game/systems/GameState';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { applyReward } from '../../src/game/rpg/progression';
import { stageForEncounter } from '../../src/game/combat/stageMap';
import { presentationFor } from '../../src/game/combat/presentation';

describe('R3 B6: jejak langkah follower', () => {
  it('sampel mengikuti tikungan jalur, bukan memotong sudut', () => {
    const t = new FollowTrail();
    t.reset(0, 0);
    for (let x = 2; x <= 40; x += 2) t.push(x, 0);   // ke kanan
    for (let y = 2; y <= 40; y += 2) t.push(40, y);  // lalu ke bawah
    const p = t.sample(50); // 40 di jalur turun + 10 di jalur kanan
    expect(p.y).toBeCloseTo(0, 5);
    expect(p.x).toBeCloseTo(30, 5);
  });
  it('mengabaikan getaran < 2 px dan ujung jejak bila terlalu pendek', () => {
    const t = new FollowTrail(); t.reset(5, 5);
    expect(t.push(5.5, 5)).toBe(false);
    expect(t.sample(100)).toEqual({ x: 5, y: 5 });
    expect(facingFrom(-3, 1, 'down')).toBe('left');
    expect(facingFrom(0, 0, 'up')).toBe('up');
  });
});

describe('R3 A2: akselerasi lari', () => {
  it('jalan langsung terasa, lari naik ±150 ms, lepas tombol berhenti', () => {
    let v = approachSpeed(0, WALK_SPEED, 1 / 60);
    expect(v).toBeGreaterThan(WALK_SPEED * 0.5);
    let ms = 0;
    while (v < SPRINT_SPEED && ms < 1000) { v = approachSpeed(v, SPRINT_SPEED, 1 / 60); ms += 1000 / 60; }
    expect(ms).toBeLessThanOrEqual(170);
    expect(approachSpeed(v, 0, 1 / 60)).toBe(0);
  });
});

describe('R3 F4/F6: random encounter', () => {
  it('ambang 14–26 langkah; tidak bertambah di luar zona', () => {
    for (const r of [0, 0.5, 0.999]) {
      const c = new EncounterCounter(() => r);
      expect(c.threshold).toBeGreaterThanOrEqual(ENCOUNTER.minSteps);
      expect(c.threshold).toBeLessThanOrEqual(ENCOUNTER.maxSteps);
      expect(c.update(500, false)).toBe(false);
      let px = 0, fired = false;
      while (!fired && px < 2000) { fired = c.update(4, true); px += 4; }
      expect(fired).toBe(true);
      expect(px / ENCOUNTER.stepPx).toBeGreaterThanOrEqual(ENCOUNTER.minSteps);
      expect(px / ENCOUNTER.stepPx).toBeLessThanOrEqual(ENCOUNTER.maxSteps + 1);
    }
  });
  it('tabel berbobot memilih sesuai rentang', () => {
    const table = [{ id: 'wild_m01', w: 70 }, { id: 'wild_m02', w: 30 }] as const;
    expect(pickWeighted(table, 0)).toBe('wild_m01');
    expect(pickWeighted(table, 0.69)).toBe('wild_m01');
    expect(pickWeighted(table, 0.71)).toBe('wild_m02');
  });
  it('gerbang cerita: Hutan Awal sesudah Hollowling & lorong; Hutan Lama sesudah tutorial duo; tidak di kota', () => {
    const f1 = AREA_ENCOUNTERS.forest_1!, f2 = AREA_ENCOUNTERS.forest_2!;
    expect(f1.table({ flags: {}, chapter: 'I', party: ['C01'] })).toBeNull();
    expect(f1.table({ flags: { 'battle.first_hollowling': true, 'story.c1_loop': true }, chapter: 'I', party: ['C01'] })).toEqual([{ id: 'wild_m01', w: 100 }]);
    expect(f2.table({ flags: {}, chapter: 'II', party: ['C01', 'C03'] })).toBeNull();
    expect(f2.table({ flags: { 'battle.duo_tutorial': true }, chapter: 'II', party: ['C01', 'C03'] })?.length).toBeGreaterThan(0);
    for (const area of ['aveloria', 'liora', 'temple', 'fortress']) expect(AREA_ENCOUNTERS[area]).toBeUndefined();
  });
  it('zona bisa dipijak dan tidak menutup pemicu cerita atau spawn', () => {
    for (const [area, loaded] of [['forest_1', loadForest1()], ['forest_2', loadForest2()]] as const) {
      const zones = AREA_ENCOUNTERS[area]!.zones;
      for (const z of zones) {
        expect(loaded.collision.canStand(footBox(z.x + z.w / 2, z.y + z.h / 2)), `${z.id} bisa dipijak`).toBe(true);
        for (const t of loaded.map.triggers) {
          const overlap = z.x < t.x + t.w && z.x + z.w > t.x && z.y < t.y + t.h && z.y + z.h > t.y;
          expect(overlap, `${z.id} vs ${t.id}`).toBe(false);
        }
        expect(zoneAt(area, loaded.map.spawn.x, loaded.map.spawn.y)).toBeNull();
      }
    }
  });
});

describe('R3: battle liar', () => {
  const ch2 = () => DEV_PRESETS.find(p => p.id === 'c2_veyrath_intro')!.build();
  it('komposisi, label, panggung per area, Kabur diizinkan', () => {
    const gs = new GameState(); gs.load(ch2());
    const s = new BattleSession(gs, 'wild_m02_m03', { seed: 3 });
    expect(s.enemyIds).toEqual(['M02', 'M03']);
    expect(s.engine.snapshot().allowRun).toBe(true);
    expect(presentationFor('wild_m01').kind).toBe('normal');
    expect(stageForEncounter('wild_m01', 'forest_2')).toBe('forest_old');
    expect(stageForEncounter('wild_m01', 'west_road')).toBe('forest_edge');
  });
  it('hadiah berulang tanpa flag ledger; menang dua kali = dua kali EXP', () => {
    const d = ch2();
    const r = wildReward('wild_m01');
    const once = applyReward(d, r).data, twice = applyReward(once, r).data;
    expect(twice.rpg.characters.C01!.exp - d.rpg.characters.C01!.exp).toBe(r.exp * 2);
    expect(twice.flags[r.id]).toBeUndefined();
    expect(validateGameStateData(twice)).not.toBeNull();
    for (const id of WILD_ENCOUNTERS) expect(wildReward(id).exp).toBeLessThanOrEqual(22);
  });
  it('menang: hadiah tanpa flag selesai; kabur: HP disimpan, tanpa hadiah', () => {
    const gs = new GameState(); gs.load(ch2());
    const s = new BattleSession(gs, 'wild_m01', { seed: 5 });
    expect(s.engine.devWin()).toBe(true);
    const goldBefore = gs.snapshot()!.rpg.gold;
    expect(s.commitVictory()).toBe(true);
    expect(gs.snapshot()!.rpg.gold).toBe(goldBefore + wildReward('wild_m01').gold);
    const gs2 = new GameState(); const d = ch2(); d.vitals = { hp: 50, mp: 5 }; gs2.load(d);
    const s2 = new BattleSession(gs2, 'wild_m01', { random: () => 0.1 });
    const snap = s2.engine.snapshot(); snap.actors.find(a => a.id === 'C01')!.hp = 33; snap.outcome = 'escaped'; s2.engine.restore(snap);
    expect(s2.commitEscape()).toBe(true);
    expect(gs2.snapshot()!.vitals.hp).toBe(33);
    expect(gs2.snapshot()!.rpg.gold).toBe(d.rpg.gold);
  });
});
