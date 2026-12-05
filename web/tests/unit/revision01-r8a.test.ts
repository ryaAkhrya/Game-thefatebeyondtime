import { describe, expect, it } from 'vitest';
import { BOSS_EXTRA_COMMANDS, KROCO_COMMANDS, KROCO_MOVES } from '../../src/game/combat/BattleEngine';
import { MOTION, TEMPO, hasExplicitMotion, isApproach, motionFor, tempoTimeline } from '../../src/game/combat/motion';
import { TIMELINES, timelineTotalMs, type ActionClass } from '../../src/game/combat/presentation';

describe('R8a: variasi gerak serangan per musuh', () => {
  it('setiap musuh kroco/elit/bandit punya minimal 2 jenis gerak berbeda di daftar jurusnya', () => {
    for (const [id, moves] of Object.entries(KROCO_MOVES)) {
      const kinds = new Set(moves.map(m => motionFor(id, m.cmd).kind));
      expect(kinds.size, `${id}: ${[...kinds].join(',')}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('setiap musuh punya minimal satu jurus yang mendatangi target (ancang-ancang -> kena -> kembali)', () => {
    for (const [id, moves] of Object.entries(KROCO_MOVES)) {
      const approach = moves.some(m => isApproach(motionFor(id, m.cmd)));
      // Wisplet (M03/M03E) makhluk cahaya & Kepala Bandit pemanah (M09, R11d): serangan jarak jauh, bukan terjangan.
      if (id === 'M03' || id === 'M03E' || id === 'M09') expect(approach).toBe(false);
      else expect(approach, id).toBe(true);
    }
  });

  it('jurus fisik R5c yang dulu hanya berganti pose di tempat kini menerjang', () => {
    // R11d: ayunan_lebar kini hujan panah Kepala Bandit pemanah (ditembakkan di tempat), tidak lagi menerjang
    for (const cmd of ['tebas_golok', 'pisau_beracun', 'seruduk', 'gigitan', 'cakar_senja', 'tarikan_bayang', 'hantam_sumpah']) {
      expect(isApproach(motionFor('M07', cmd)), cmd).toBe(true);
    }
  });

  it('serangan dasar dibedakan per aktor (bukan satu gerak untuk semua)', () => {
    const kinds = new Set(['M01', 'M02', 'M07', 'M08', 'M09', 'M10', 'M11', 'B01', 'B03'].map(id => motionFor(id, 'attack').kind));
    expect(kinds.size).toBeGreaterThanOrEqual(4);
  });

  it('setiap jurus kroco & boss tambahan punya profil eksplisit (tidak jatuh ke default)', () => {
    expect(hasExplicitMotion('__tidak_ada__')).toBe(false);
    for (const cmd of [...KROCO_COMMANDS, ...BOSS_EXTRA_COMMANDS]) expect(hasExplicitMotion(cmd), cmd).toBe(true);
    for (const moves of Object.values(KROCO_MOVES)) for (const m of moves) expect(hasExplicitMotion(m.cmd), m.cmd).toBe(true);
  });

  it('gerak hanya translasi (tanpa skala yang merusak piksel pada zoom bilangan bulat)', () => {
    expect(Object.keys(MOTION).some(k => /scale/i.test(k))).toBe(false);
  });
});

describe('R8a: tempo battle diperlambat', () => {
  it('kelas biasa ×1,25 pada fase gerak; hitstop & konfirmasi tetap', () => {
    for (const cls of ['basic', 'enemy_basic', 'heavy', 'magic', 'boss_special', 'boss_staff'] as ActionClass[]) {
      const base = TIMELINES[cls], t = tempoTimeline(base, cls);
      expect(t.anticipation).toBe(Math.round(base.anticipation * TEMPO));
      expect(t.recovery).toBe(Math.round(base.recovery * TEMPO));
      expect(t.hitstop).toBe(base.hitstop);
      expect(t.confirm).toBe(base.confirm);
      expect(timelineTotalMs(t)).toBeGreaterThan(timelineTotalMs(base) * 1.15);
    }
  });

  it('linimasa meteor & Perlindungan yang tersinkron VFX tidak diubah', () => {
    for (const cls of ['meteor_telegraph', 'meteor_fall', 'aegis_cast'] as ActionClass[]) expect(tempoTimeline(TIMELINES[cls], cls)).toEqual(TIMELINES[cls]);
  });
});
