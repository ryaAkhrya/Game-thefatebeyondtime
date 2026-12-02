import { describe, expect, it } from 'vitest';
import {
  BattleEngine, GEMA, HIT, HOLLOWLING_STATS, KROCO_MOVES, YARIC_STATS, actor, damage, effectiveSpd, enemyAI, hitChance, turnOrder, turnQueuePreview,
  type BattleActor, type Command,
} from '../../src/game/combat/BattleEngine';
import { BRIAROOT_STATS, MOURNFANG_STATS, OATHGUARD_STATS, VEYRATH_STATS, WISPLET_STATS } from '../../src/game/combat/encounters';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { AEGIS_COMMAND } from '../../src/game/story/chapter4Flags';
import { GameState, createNewGameData } from '../../src/game/systems/GameState';
import { atMeteorCall, c4Engine, doTurn, mulberry32 } from './helpers/chapter4';

/** RNG berurutan untuk tes: mengembalikan nilai dari daftar, lalu 0.5. */
const seq = (...xs: number[]): (() => number) => { let i = 0; return () => (i < xs.length ? xs[i++]! : 0.5); };
const find = (e: BattleEngine, id: string): BattleActor => e.snapshot().actors.find(a => a.id === id)!;
function duel(enemyId: 'M01' | 'M02' | 'M03' | 'M05', rng?: () => number, yaricPatch: Partial<BattleActor> = {}): BattleEngine {
  const y = actor('C01', 'player', YARIC_STATS); Object.assign(y, yaricPatch);
  const stats = enemyId === 'M01' ? HOLLOWLING_STATS : enemyId === 'M02' ? BRIAROOT_STATS : enemyId === 'M03' ? WISPLET_STATS : OATHGUARD_STATS;
  return new BattleEngine([y, actor(enemyId, 'enemy', stats)], { potion: 3 }, false, rng);
}

describe('R2 D1: kena, meleset, kritis', () => {
  it('rumus peluang kena: 95 + 2 x selisih SPD, dijepit 75..99; Akurasi turun -20 (batas bawah 55)', () => {
    const a = actor('C01', 'player', { ...YARIC_STATS, SPD: 10 }), t = actor('M01', 'enemy', { ...HOLLOWLING_STATS, SPD: 7 });
    expect(hitChance(a, t)).toBe(99); expect(hitChance(t, a)).toBe(89);
    t.stats.SPD = 40; expect(hitChance(a, t)).toBe(75);
    a.statuses.push({ id: 'acc_down', turns: 3 }); expect(hitChance(a, t)).toBe(55);
  });
  it('RNG di atas peluang = meleset (tanpa kerusakan, efek miss); RNG < 6% = kritis x1.5', () => {
    const miss = duel('M01', seq(0.999)); const r = doTurn(miss, 'attack', 'M01');
    expect(r.effects).toEqual([{ targetId: 'M01', kind: 'miss', amount: 0 }]); expect(r.text).toContain('Meleset'); expect(find(miss, 'M01').hp).toBe(HOLLOWLING_STATS.HP);
    const crit = duel('M01', seq(0.1, 0.01)); const c = doTurn(crit, 'attack', 'M01');
    const base = damage(actor('C01', 'player', YARIC_STATS), actor('M01', 'enemy', HOLLOWLING_STATS));
    expect(c.effects[0]).toMatchObject({ kind: 'damage', crit: true, amount: Math.floor(base * HIT.critMult) });
  });
  it('sihir juga bisa meleset dan kritis (P5): Ranting Nakal dan Denyut Telapak', () => {
    const t = actor('C03', 'player', { ...YARIC_STATS, MAG: 20 }); t.skills = ['ranting_nakal'];
    const e = new BattleEngine([t, actor('M01', 'enemy', HOLLOWLING_STATS)], {}, false, seq(0.999));
    expect(doTurn(e, 'ranting_nakal', 'M01').effects[0]!.kind).toBe('miss');
  });
  it('RNG tes 0.5: selalu kena, tidak pernah kritis (tes lama tetap deterministik)', () => {
    const e = duel('M01'); for (let i = 0; i < 6 && !e.snapshot().outcome; i++) { const r = doTurn(e, e.current.side === 'enemy' ? enemyAI(e.current) : 'attack', e.current.side === 'player' ? 'M01' : undefined); expect(r.effects.some(x => x.kind === 'miss' || x.crit)).toBe(false); }
  });
  it('Meteor dan Perlindungan tidak pernah memakai RNG', () => {
    let calls = 0; const counted = () => { calls++; return 0.5; };
    const e = atMeteorCall(c4Engine('varlgrim', { level: 8, potions: 2 }, undefined, undefined, counted));
    for (let i = 0; i < 12 && !e.snapshot().outcome && (e.snapshot().meteor?.falls ?? 0) === 0; i++) {
      const cur = e.current, before = calls;
      if (cur.side === 'enemy') { const r = doTurn(e, enemyAI(cur)); if (r.command === 'meteor_fall' || r.command === 'meteor_hold' || r.command === 'meteor_call') expect(calls).toBe(before); }
      else if (cur.id === 'C02' && e.unavailable(AEGIS_COMMAND) === null) { doTurn(e, AEGIS_COMMAND); expect(calls).toBe(before); }
      else doTurn(e, 'defend');
    }
    expect(e.snapshot().meteor!.falls).toBe(1);
  });
});

describe('R2 K6: sepuluh status', () => {
  it('SPD turun x0.7, ATK/DEF turun x0.75; naik dan turun saling meniadakan', () => {
    const e = duel('M01');
    e.addStatus('C01', 'spd_down', 3); expect(effectiveSpd(find(e, 'C01'))).toBeCloseTo(YARIC_STATS.SPD * 0.7);
    e.addStatus('C01', 'atk_up', 3); e.addStatus('C01', 'atk_down', 3);
    expect(find(e, 'C01').statuses.map(s => s.id).sort()).toEqual(['spd_down']); // atk_up dan atk_down saling batal
    const a = actor('C01', 'player', YARIC_STATS), t = actor('M05', 'enemy', { ...OATHGUARD_STATS, DEF: 20 });
    const plain = damage(a, t); a.statuses.push({ id: 'atk_down', turns: 3 }); expect(damage(a, t)).toBeLessThan(plain);
    a.statuses = []; t.statuses.push({ id: 'def_down', turns: 3 }); expect(damage(a, t)).toBeGreaterThan(plain);
  });
  it('boss kebal Stun (P6) dan debuff pada boss paling lama 2 giliran', () => {
    const y = actor('C01', 'player', YARIC_STATS), b = actor('B02', 'enemy', VEYRATH_STATS);
    const e = new BattleEngine([y, b], {});
    e.addStatus('B02', 'stun', 1); e.addStatus('B02', 'spd_down', 3); e.addStatus('B02', 'def_down', 3);
    expect(find(e, 'B02').statuses).toEqual([{ id: 'spd_down', turns: 2 }, { id: 'def_down', turns: 2 }]);
  });
  it('Stun tidak bisa dua giliran berturut-turut', () => {
    const e = duel('M01');
    e.addStatus('C01', 'stun', 1); doTurn(e, 'attack'); // giliran Yaric terhenti
    e.addStatus('C01', 'stun', 1); expect(find(e, 'C01').statuses.some(s => s.id === 'stun')).toBe(false);
  });
  it('urutan giliran dihitung ulang di awal ronde bila SPD turun berubah', () => {
    const y = actor('C01', 'player', { ...YARIC_STATS, SPD: 10 }), m = actor('M01', 'enemy', { ...HOLLOWLING_STATS, SPD: 8, HP: 999 });
    const e = new BattleEngine([y, m], {});
    expect(e.snapshot().order).toEqual(['C01', 'M01']);
    e.addStatus('C01', 'spd_down', 3); // 10 x 0.7 = 7 < 8
    doTurn(e, 'defend'); doTurn(e, enemyAI(e.current));
    expect(e.snapshot().order).toEqual(['M01', 'C01']); expect(e.current.id).toBe('M01');
    expect(turnOrder(e.snapshot().actors)).toEqual(['M01', 'C01']);
  });
});

describe('R2 D3: AI kroco berbobot', () => {
  it('setiap kroco punya 3-4 jurus; Wisplet kini penyerang sihir (bug lama diperbaiki)', () => {
    for (const [id, moves] of Object.entries(KROCO_MOVES)) { expect(moves.length, id).toBeGreaterThanOrEqual(3); expect(moves.length, id).toBeLessThanOrEqual(4); }
    expect(KROCO_MOVES.M03.find(m => m.kind === 'basic')!.cmd).toBe('kilat_wisp');
    const e = duel('M03'); if (e.current.side === 'player') doTurn(e, 'defend'); const r = doTurn(e, enemyAI(e.current));
    expect(r.command).toBe('kilat_wisp'); expect(r.effects[0]!.kind).toBe('damage');
  });
  it('dengan RNG acak: semua jurus terpakai, jurus khusus tidak dua kali berturut-turut, debuff tidak ditumpuk ke target yang sama', () => {
    for (const id of ['M01', 'M02', 'M03', 'M05'] as const) {
      const used = new Set<string>(); let last = '';
      for (let seed = 1; seed <= 30; seed++) {
        const e = duel(id, mulberry32(seed), { stats: { ...YARIC_STATS, HP: 9999 }, hp: 9999 });
        for (let n = 0; n < 30 && !e.snapshot().outcome; n++) {
          const cur = e.current;
          if (cur.side === 'enemy') {
            const cmd = enemyAI(cur); used.add(cmd);
            const move = KROCO_MOVES[id].find(m => m.cmd === cmd)!;
            if (move.kind === 'debuff') expect(find(e, 'C01').statuses.some(s => s.id === move.status), `${id} ${cmd} menumpuk`).toBe(false);
            if (last && move.kind !== 'basic') expect(KROCO_MOVES[id].find(m => m.cmd === last)!.kind, `${id} khusus berturut-turut`).toBe('basic');
            last = cmd; doTurn(e, cmd);
          } else { doTurn(e, 'defend'); }
        }
        last = '';
      }
      expect([...used].sort(), id).toEqual(KROCO_MOVES[id].map(m => m.cmd as string).sort());
    }
  });
  it('target kroco tidak selalu Yaric (bug lama diperbaiki)', () => {
    const hits = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const y = actor('C01', 'player', { ...YARIC_STATS, SPD: 1 }), t = actor('C03', 'player', { ...YARIC_STATS, SPD: 2 });
      const e = new BattleEngine([y, t, actor('M01', 'enemy', { ...HOLLOWLING_STATS, SPD: 20 })], {}, false, mulberry32(seed));
      const r = doTurn(e, enemyAI(e.current)); hits.add(r.targetId);
    }
    expect([...hits].sort()).toEqual(['C01', 'C03']);
  });
  it('Hollowling pertama (tutorial): hanya Cakar, ditambah tepat satu Jerit Hampa di aksi kedua', () => {
    const gs = new GameState(); gs.load(createNewGameData());
    const s = new BattleSession(gs, 'hollowling', { random: mulberry32(3) });
    const cmds: Command[] = [];
    for (let n = 0; n < 20 && !s.engine.snapshot().outcome; n++) {
      const cur = s.engine.current;
      if (cur.side === 'enemy') { const c = enemyAI(cur); cmds.push(c); doTurn(s.engine, c); } else doTurn(s.engine, 'defend');
    }
    expect(cmds[1]).toBe('jerit_hampa'); expect(cmds.filter(c => c !== 'attack')).toEqual(['jerit_hampa']);
  });
});

describe('R2 boss: jurus status sekali per battle', () => {
  it('Mournfang melolong sekali saat goyah di HP <= 50% (ATK turun 2 giliran)', () => {
    const y = actor('C01', 'player', { ...YARIC_STATS, HP: 9999 }); y.hp = 9999;
    const e = new BattleEngine([y, actor('B01', 'enemy', { ...MOURNFANG_STATS, HP: 200 })], {});
    const seen: string[] = [];
    for (let n = 0; n < 40 && !e.snapshot().outcome; n++) {
      const cur = e.current; if (cur.side === 'enemy') { const c = enemyAI(cur); seen.push(c); doTurn(e, c); if (c === 'lolongan') expect(find(e, 'C01').statuses).toContainEqual({ id: 'atk_down', turns: 2 }); } else doTurn(e, 'attack');
    }
    expect(seen.filter(c => c === 'lolongan')).toHaveLength(1);
    expect(seen[seen.indexOf('lolongan') - 1]).toBe('boss_sweep'); // menggantikan jeda goyah
  });
});

describe('R2 jurus pemain baru', () => {
  const yaric = (skills: string[], rng?: () => number, enemy = actor('M05', 'enemy', { ...OATHGUARD_STATS, HP: 999 })) => {
    const y = actor('C01', 'player', YARIC_STATS); y.skills = skills; return new BattleEngine([y, enemy], {}, false, rng);
  };
  it('Tebas Kembar: dua tebasan x0.8, masing-masing roll sendiri', () => {
    const e = yaric(['tebas_kembar'], seq(0.1, 0.9, 0.999)); // tebasan 1 kena, tebasan 2 meleset
    const r = doTurn(e, 'tebas_kembar', 'M05');
    expect(r.effects.map(x => x.kind)).toEqual(['damage', 'miss']); expect(find(e, 'C01').mp).toBe(YARIC_STATS.MP - 5);
  });
  it('Pecah Zirah menurunkan DEF musuh 3 giliran; Getah Lengket menurunkan SPD', () => {
    const e = yaric(['pecah_zirah']); doTurn(e, 'pecah_zirah', 'M05');
    expect(find(e, 'M05').statuses).toContainEqual({ id: 'def_down', turns: 3 });
    const t = actor('C03', 'player', { ...YARIC_STATS, MAG: 18 }); t.skills = ['getah_lengket'];
    const g = new BattleEngine([t, actor('M01', 'enemy', { ...HOLLOWLING_STATS, HP: 999 })], {}); doTurn(g, 'getah_lengket', 'M01');
    expect(find(g, 'M01').statuses).toContainEqual({ id: 'spd_down', turns: 3 });
  });
  it('Tangkis Balik: bertahan dan membalas serangan fisik musuh', () => {
    const e = yaric(['tangkis_balik'], undefined, actor('M01', 'enemy', { ...HOLLOWLING_STATS, SPD: 1, HP: 999 }));
    doTurn(e, 'tangkis_balik'); const r = doTurn(e, enemyAI(e.current));
    expect(r.effects.some(x => x.counter && x.targetId === 'M01' && x.amount > 0)).toBe(true);
    expect(find(e, 'M01').hp).toBeLessThan(999);
  });
  it('jurus yang tidak aktif ditolak meski MP cukup', () => {
    const e = yaric(['ground_slam']); expect(e.unavailable('pecah_zirah')).toContain('belum');
  });
});

describe('R2 K7: Gema Takdir', () => {
  it('gauge mulai 0 tiap battle (P4), terisi saat memberi/menerima kerusakan, dan maksimal 100', () => {
    const e = duel('M01'); expect(find(e, 'C01').gema).toBe(0);
    doTurn(e, 'attack', 'M01'); expect(find(e, 'C01').gema).toBe(GEMA.hit);
    doTurn(e, enemyAI(e.current)); expect(find(e, 'C01').gema!).toBeGreaterThan(GEMA.hit);
    const again = duel('M01'); expect(find(again, 'C01').gema).toBe(0);
  });
  it('belum penuh = tidak bisa dipakai; penuh = Tebasan Tanpa Nama pasti kena dan kritis, lalu reset', () => {
    const e = duel('M01', seq(0.999, 0.999)); expect(e.unavailable('gema_takdir')).toContain('belum');
    const full = duel('M01', seq(0.999, 0.999), { gema: 100 });
    const r = doTurn(full, 'gema_takdir', 'M01');
    expect(r.effects[0]).toMatchObject({ kind: 'damage', crit: true }); expect(find(full, 'C01').gema).toBe(0);
  });
  it('Keajaiban Kecil (Torvan) memulihkan, menghapus debuff, memberi Regen; Titah Fajar (Velthia) menyerang semua musuh dan memberi ATK naik', () => {
    const y = actor('C01', 'player', YARIC_STATS); y.hp = 20; y.statuses = [{ id: 'poison', turns: 3 }, { id: 'spd_down', turns: 3 }];
    const t = actor('C03', 'player', { ...YARIC_STATS, SPD: 99 }); t.gema = 100;
    const e = new BattleEngine([y, t, actor('M01', 'enemy', HOLLOWLING_STATS)], {});
    doTurn(e, 'gema_takdir'); const yy = find(e, 'C01');
    expect(yy.hp).toBeGreaterThan(20); expect(yy.statuses.map(s => s.id)).toEqual(['regen']);
    const v = actor('C02', 'player', { ...YARIC_STATS, MAG: 24, SPD: 99 }); v.gema = 100;
    const two = new BattleEngine([actor('C01', 'player', YARIC_STATS), v, actor('M01', 'enemy', HOLLOWLING_STATS), actor('M02', 'enemy', BRIAROOT_STATS)], {});
    const r = doTurn(two, 'gema_takdir');
    expect(r.effects.filter(x => x.kind === 'damage').map(x => x.targetId).sort()).toEqual(['M01', 'M02']);
    expect(find(two, 'C01').statuses).toContainEqual({ id: 'atk_up', turns: 3 });
  });
  it('Gema Takdir tidak memberi perisai Perlindungan (tidak menahan Meteor)', () => {
    const e = c4Engine('varlgrim', { level: 8, potions: 2 }, a => { a[0]!.gema = 100; a[0]!.stats.SPD = 99; });
    const r = doTurn(e, 'gema_takdir', 'C04');
    expect(r.effects.some(x => x.kind === 'aegis')).toBe(false);
    expect(find(e, 'C01').statuses.some(s => s.id === 'aegis')).toBe(false);
  });
});

describe('R2b P7: strip urutan giliran (turnQueuePreview)', () => {
  it('mengekspos sisa giliran ronde ini + pratinjau ronde berikutnya dan memantulkan perubahan SPD↓', () => {
    const y = actor('C01', 'player', { ...YARIC_STATS, SPD: 10 });
    const m = actor('M01', 'enemy', { ...HOLLOWLING_STATS, SPD: 8, HP: 999 });
    const e = new BattleEngine([y, m], {});
    expect(turnQueuePreview(e.snapshot(), 4)).toEqual([
      { actorId: 'C01', roundOffset: 0, active: true },
      { actorId: 'M01', roundOffset: 0, active: false },
      { actorId: 'C01', roundOffset: 1, active: false },
      { actorId: 'M01', roundOffset: 1, active: false },
    ]);
    // SPD turun pada Yaric langsung menggeser pratinjau ronde berikutnya
    e.addStatus('C01', 'spd_down', 3); // 10 x 0.7 = 7 < 8
    expect(turnQueuePreview(e.snapshot(), 4)).toEqual([
      { actorId: 'C01', roundOffset: 0, active: true },
      { actorId: 'M01', roundOffset: 0, active: false },
      { actorId: 'M01', roundOffset: 1, active: false },
      { actorId: 'C01', roundOffset: 1, active: false },
    ]);
  });
});
