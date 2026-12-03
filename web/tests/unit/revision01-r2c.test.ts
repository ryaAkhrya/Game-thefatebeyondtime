import { describe, expect, it } from 'vitest';
import { STAGE_LABELS, stageForEncounter } from '../../src/game/combat/stageMap';
import { HITSTOP, TIMELINES, hitstopFor, vfxTempo, VFX_TEMPO } from '../../src/game/combat/presentation';
import { CONDITION, conditionOf, conditionTint, staggerOffset } from '../../src/game/combat/conditionIdle';
import { C3_ENCOUNTERS } from '../../src/game/story/chapter3Flags';
import { C4_ENCOUNTERS } from '../../src/game/story/chapter4Flags';
import { Vfx, type VfxScene, type VfxSprite } from '../../src/game/vfx/Vfx';

describe('R2c §8.3: satu latar battle per area', () => {
  it('memetakan encounter sesuai tabel desain', () => {
    expect(stageForEncounter('hollowling')).toBe('forest_early');
    expect(stageForEncounter('mournfang')).toBe('forest_edge');
    for (const e of ['duo_tutorial', 'forest2_patrol', 'veyrath']) expect(stageForEncounter(e)).toBe('forest_old');
    for (const e of C3_ENCOUNTERS) expect(stageForEncounter(e)).toBe('temple');
    for (const e of C4_ENCOUNTERS) expect(stageForEncounter(e)).toBe(e === 'varlgrim' ? 'fortress_summit' : 'fortress');
    expect(stageForEncounter('tak_dikenal')).toBe('forest_early');
  });
  it('enam panggung, masing-masing berlabel', () => {
    expect(Object.keys(STAGE_LABELS)).toHaveLength(6);
    expect(STAGE_LABELS.temple).toBe('Kuil Jejak');
  });
});

describe('R2c §8.4: hitstop & tempo VFX', () => {
  it('hitstop 60–90 ms saat kena, 120 ms saat kritis, 0 untuk support', () => {
    expect(hitstopFor(TIMELINES.basic, false, true)).toBe(HITSTOP.min);
    expect(hitstopFor(TIMELINES.heavy, false, true)).toBe(90);
    expect(hitstopFor(TIMELINES.boss_special, false, true)).toBe(HITSTOP.max);
    expect(hitstopFor(TIMELINES.basic, true, true)).toBe(HITSTOP.crit);
    expect(hitstopFor(TIMELINES.support, false, true)).toBe(0);
    for (const cls of Object.keys(TIMELINES) as (keyof typeof TIMELINES)[]) {
      const ms = hitstopFor(TIMELINES[cls], false, true);
      expect(ms === 0 || (ms >= 60 && ms <= 90), cls).toBe(true);
    }
  });
  it('Screen Shake mati memendekkan hitstop (tidak terasa macet)', () => {
    expect(hitstopFor(TIMELINES.basic, true, false)).toBe(Math.round(120 * HITSTOP.noShakeScale));
  });
  it('VFX diperlambat 1.35–1.8×; meteor/Perlindungan tetap terkunci ke linimasa', () => {
    expect(vfxTempo('impact_hit')).toBe(VFX_TEMPO.impact);
    expect(vfxTempo('greatsword_trail')).toBe(VFX_TEMPO.swing);
    expect(vfxTempo('velthia_pulse')).toBe(VFX_TEMPO.travel);
    for (const id of ['meteor_descent', 'meteor_impact', 'aegis_form', 'aegis_hold', 'aegis_stress']) expect(vfxTempo(id)).toBe(1);
    expect(VFX_TEMPO.swing).toBeGreaterThanOrEqual(1.3);
    expect(VFX_TEMPO.impact).toBeLessThanOrEqual(2);
  });
});

class FakeSprite implements VfxSprite {
  frame = ''; visible = true;
  setTexture(_k: string, f?: string): this { if (f !== undefined) this.frame = f; return this; }
  setFrame(f: string): this { this.frame = f; return this; }
  setPosition(): this { return this; }
  setDepth(): this { return this; }
  setScale(): this { return this; }
  setFlipX(): this { return this; }
  setVisible(v: boolean): this { this.visible = v; return this; }
  setActive(): this { return this; }
  destroy(): void { /* noop */ }
}
const scene = (): VfxScene => ({ add: { image: () => new FakeSprite() } });
const runUntilDone = (v: Vfx, cap = 20000): number => { let t = 0; while (v.running() > 0 && t < cap) { v.update(33); t += 33; } return t; };

describe('R2c: Vfx tempo, jeda hitstop, waktu tiba proyektil', () => {
  it('tempo 1.8 membuat efek ±1.8× lebih lama; tanpa tempo perilaku lama tetap', () => {
    const slow = new Vfx(scene(), { reducedFlashes: () => false, tempo: () => 1.8 });
    const base = new Vfx(scene(), { reducedFlashes: () => false });
    slow.play('impact_hit', 100, 100, { seed: 1 }); base.play('impact_hit', 100, 100, { seed: 1 });
    const tSlow = runUntilDone(slow), tBase = runUntilDone(base);
    expect(tSlow / tBase).toBeGreaterThan(1.5);
    expect(tSlow / tBase).toBeLessThan(2.1);
  });
  it('efek descent (meteor) tidak ikut diperlambat kecuali diminta', () => {
    const v = new Vfx(scene(), { reducedFlashes: () => false, tempo: () => 1.8 });
    expect(v.tempoFor('meteor_descent')).toBe(1);
    expect(v.tempoFor('meteor_descent', { tempo: 2 })).toBe(2);
  });
  it('setPaused membekukan efek tanpa membuang progres', () => {
    const v = new Vfx(scene(), { reducedFlashes: () => false });
    v.play('impact_hit', 100, 100, { seed: 1 });
    v.setPaused(true);
    for (let i = 0; i < 60; i++) v.update(33);
    expect(v.running()).toBe(1);
    v.setPaused(false);
    expect(runUntilDone(v)).toBeGreaterThan(0);
    expect(v.running()).toBe(0);
  });
  it('waktu tiba proyektil = delay + durasi travel × tempo', () => {
    const v = new Vfx(scene(), { reducedFlashes: () => false, tempo: vfxTempo });
    expect(v.travelArrivalMs('velthia_pulse')).toBe(Math.round((180 + 240) * VFX_TEMPO.travel));
    expect(v.travelArrivalMs('torvan_leaf_bolt')).toBe(Math.round(340 * VFX_TEMPO.travel));
    expect(v.travelArrivalMs('impact_hit')).toBe(0);
  });
});

describe('R2c §8.4 C6: idle per kondisi', () => {
  const actor = (hp: number, statuses: string[] = []) => ({ hp, stats: { HP: 100 }, statuses: statuses.map(id => ({ id })) });
  it('mendeteksi sekarat (<30%), racun, stun, SPD↓, KO', () => {
    expect(conditionOf(actor(29))).toMatchObject({ low: true, ko: false });
    expect(conditionOf(actor(30)).low).toBe(false);
    expect(conditionOf(actor(80, ['poison', 'stun', 'spd_down']))).toMatchObject({ poison: true, stun: true, slow: true });
    expect(conditionOf(actor(0, ['poison']))).toMatchObject({ ko: true, poison: false, low: false });
  });
  it('tint: KO > kedip merah sekarat > racun > SPD↓', () => {
    expect(conditionTint(conditionOf(actor(0)), 0)).toBe(CONDITION.tint.ko);
    expect(conditionTint(conditionOf(actor(80, ['poison', 'spd_down'])), 0)).toBe(CONDITION.tint.poison);
    expect(conditionTint(conditionOf(actor(80, ['spd_down'])), 0)).toBe(CONDITION.tint.slow);
    expect(conditionTint(conditionOf(actor(80)), 0)).toBe(CONDITION.tint.none);
    const low = conditionOf(actor(10));
    const tints = new Set(Array.from({ length: 40 }, (_, i) => conditionTint(low, i * 25)));
    expect(tints.has(CONDITION.tint.low)).toBe(true); // berkedip, bukan merah terus
    expect(tints.has(CONDITION.tint.none)).toBe(true);
  });
  it('terhuyung hanya saat sekarat, sesekali, dan tidak saat Stun', () => {
    const low = conditionOf(actor(10));
    expect(staggerOffset(low, 0)).not.toBe(0);
    expect(staggerOffset(low, 1000)).toBe(0);
    expect(staggerOffset(conditionOf(actor(90)), 0)).toBe(0);
    expect(staggerOffset(conditionOf(actor(10, ['stun'])), 0)).toBe(0);
  });
});
