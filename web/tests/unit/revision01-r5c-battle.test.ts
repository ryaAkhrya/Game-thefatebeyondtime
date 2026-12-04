// Revisi 01 — R5c (K5 + F6): simulasi difficulty musuh baru, elit, dan event bandit (harness gaya r2-balance, RNG ber-seed).
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEMA, enemyAI, intentHint, KROCO_MOVES, type BattleActor, type BattleEngine, type BattleState, type Command } from '../../src/game/combat/BattleEngine';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { DUO_REWARD, FIRST_HOLLOWLING_FLAG, MOURNFANG_FLAG, MOURNFANG_REWARD, MOURNFANG_VICTORY_SEEN, VEYRATH_REWARD, type EncounterId } from '../../src/game/combat/encounters';
import { BANDIT_FLAGS, R5C_ENEMY_IDS, R5C_STATS } from '../../src/game/combat/r5cEnemies';
import { HOLLOWLING_REWARD, PROFILES } from '../../src/game/rpg/definitions';
import { joinTorvan } from '../../src/game/rpg/party';
import { applyReward, effectiveStats, gainExp } from '../../src/game/rpg/progression';
import { CITY_FLAG } from '../../src/game/story/aveloriaFlags';
import { C2 } from '../../src/game/story/chapter2Flags';
import { GameState, createNewGameData, type GameStateData } from '../../src/game/systems/GameState';
import { AREA_ENCOUNTERS, WILD_PARTY, wildReward, type WildEncounterId } from '../../src/game/world/wildEncounters';
import { doTurn, mulberry32 } from './helpers/chapter3';

const N = 200;
/** Jurus baru R5c (jurus lama yang dipakai ulang sudah punya teks/aturan sendiri). */
const R5C_COMMANDS: readonly string[] = ['gertak', 'tebas_golok', 'pisau_beracun', 'ayunan_lebar', 'tegak_kuda', 'seruduk', 'cangkang_lumut', 'gigitan', 'langkah_bayang', 'cakar_senja', 'duri_berbisa', 'kabut_pucat', 'nyala_ulang'];
const FIRST_TRY_NOISE = 0.3;
type Choice = { command: Command; targetId?: string };
const frac = (a: BattleActor) => a.hp / a.stats.HP;
const ok = (e: BattleEngine, c: Command, t?: string) => e.unavailable(c, t) === null;

/** Pemain wajar (versi ringkas harness R2): jurus, Gema, Potion, Bertahan saat Ayunan Lebar ditelegraf bila HP rendah. */
function reasonable(s: BattleState, me: BattleActor, e: BattleEngine, reads = true): Choice {
  const foes = s.actors.filter(a => a.side === 'enemy' && a.hp > 0);
  const allies = s.actors.filter(a => a.side === 'player' && a.hp > 0);
  const chief = foes.find(f => f.id === 'M09');
  const focus = chief && foes.length > 1 && reads ? foes.filter(f => f.id !== 'M09').sort((a, b) => a.hp - b.hp)[0]! : [...foes].sort((a, b) => a.hp - b.hp)[0]!;
  const lowest = [...allies].sort((a, b) => frac(a) - frac(b))[0]!;
  const potions = s.items.potion ?? 0;
  const healer = allies.find(a => a.id !== me.id && a.id === 'C03' && a.mp >= 4);
  if ((me.gema ?? 0) >= GEMA.max && ok(e, 'gema_takdir', me.id === 'C01' ? (chief ?? focus).id : undefined)) return { command: 'gema_takdir', targetId: me.id === 'C01' ? (chief ?? focus).id : undefined };
  if (me.id === 'C03') {
    if (frac(lowest) < 0.45 && ok(e, 'tunas_bandel', lowest.id)) return { command: 'tunas_bandel', targetId: lowest.id };
    if (ok(e, 'ranting_nakal', focus.id)) return { command: 'ranting_nakal', targetId: focus.id };
    return { command: 'attack', targetId: focus.id };
  }
  if (frac(me) < 0.35 && potions > 0 && (!healer || frac(me) < 0.2) && ok(e, 'potion', me.id)) return { command: 'potion', targetId: me.id };
  const other = allies.find(a => a.id !== 'C01');
  if (other && frac(other) < 0.25 && potions > 0 && ok(e, 'potion', other.id)) return { command: 'potion', targetId: other.id };
  if (reads && chief?.intent === 'ayunan_lebar' && frac(me) < 0.5) return { command: 'defend' };
  if (chief && !chief.statuses.some(x => x.id === 'def_down') && ok(e, 'pecah_zirah', chief.id)) return { command: 'pecah_zirah', targetId: chief.id };
  if (ok(e, 'ground_slam', focus.id) && me.mp >= 8) return { command: 'ground_slam', targetId: focus.id };
  if (ok(e, 'tebas_kembar', focus.id) && me.mp >= 9) return { command: 'tebas_kembar', targetId: focus.id };
  return { command: 'attack', targetId: focus.id };
}
function randomLegal(s: BattleState, me: BattleActor, e: BattleEngine, rng: () => number): Choice {
  const foes = s.actors.filter(a => a.side === 'enemy' && a.hp > 0), allies = s.actors.filter(a => a.side === 'player' && a.hp > 0);
  const opts: Choice[] = [];
  for (const c of ['attack', 'defend', ...(me.skills ?? [])] as Command[]) {
    for (const t of [undefined, ...foes.map(f => f.id), ...allies.map(a => a.id)]) if (ok(e, c, t)) { opts.push({ command: c, targetId: t }); break; }
  }
  return opts[Math.floor(rng() * opts.length)] ?? { command: 'defend' };
}
function play(state: GameStateData, encounter: EncounterId, seed: number, noise = 0): { win: boolean; rounds: number } {
  const gs = new GameState(); gs.load(state);
  const s = new BattleSession(gs, encounter, { random: mulberry32(seed) });
  const player = mulberry32(seed ^ 0x9e3779b9);
  let rounds = 0;
  for (let n = 0; n < 600 && !s.engine.snapshot().outcome; n++) {
    const cur = s.engine.current;
    if (cur.side === 'enemy') { doTurn(s.engine, enemyAI(cur)); continue; }
    if (cur.id === 'C01') rounds++;
    const snap = s.engine.snapshot();
    const c = noise > 0 && player() < noise ? randomLegal(snap, cur, s.engine, player) : reasonable(snap, cur, s.engine, noise === 0);
    doTurn(s.engine, c.command, c.targetId);
  }
  return { win: s.engine.snapshot().outcome === 'victory', rounds };
}

const full = (d: GameStateData): GameStateData => {
  const y = effectiveStats(d, 'C01'); d.vitals = { hp: y.HP, mp: y.MP };
  for (const id of ['C02', 'C03'] as const) if (d.partyVitals?.[id]) { const st = effectiveStats(d, id); d.partyVitals[id] = { hp: st.HP, mp: st.MP }; }
  return d;
};
function atExp(d: GameStateData, exp: number): GameStateData {
  for (const [id, c] of Object.entries(d.rpg.characters)) {
    if (!d.party.includes(id as GameStateData['party'][number])) continue;
    const delta = exp - d.rpg.characters.C01!.exp;
    if (delta > 0) d.rpg.characters[id] = gainExp(c, delta, PROFILES[id]);
  }
  return full(d);
}
/** Bab II awal: Yaric sendirian di Jalan Barat (sesudah Mournfang, sebelum Torvan). */
function westSolo(): GameStateData {
  let d = createNewGameData(); d.chapter = 'II'; d.area = 'west_road';
  for (const f of [FIRST_HOLLOWLING_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell]) d.flags[f] = true;
  d = applyReward(d, HOLLOWLING_REWARD).data; d = applyReward(d, MOURNFANG_REWARD).data; d.items.potion = 2;
  return full(d);
}
/** Hutan Lama: Torvan baru bergabung (jalur wajib). */
function forest2(): GameStateData {
  let d = westSolo(); d.area = 'forest_2';
  for (const f of [C2.zira, C2.forest, C2.secondMarker]) d.flags[f] = true;
  d = joinTorvan(d); d.items.potion = 2; return full(d);
}
/** Pulang membawa fragmen (sesudah Veyrath): kondisi event bandit. */
function homeward(exp: number): GameStateData {
  let d = forest2(); d = applyReward(d, DUO_REWARD).data; d = applyReward(d, VEYRATH_REWARD).data; d.area = 'west_road';
  for (const f of [C2.tutorial, C2.veyrath, C2.veyrathSeen, C2.fragmentA, C2.fragments]) d.flags[f] = true;
  d.items.potion = 2;
  return atExp(d, exp);
}

type Kind = 'kroco' | 'elite' | 'boss';
const CASES: { id: string; encounter: EncounterId; state: () => GameStateData; kind: Kind }[] = [
  { id: 'Jalan Barat solo: Kumbang Lumut', encounter: 'wild_m10', state: westSolo, kind: 'kroco' },
  { id: 'Jalan Barat solo: Rubah Bayang', encounter: 'wild_m11', state: westSolo, kind: 'kroco' },
  { id: 'Jalan Barat solo: Hollowling Senja (elit)', encounter: 'wild_m01e', state: westSolo, kind: 'elite' },
  { id: 'Jalan Barat solo: Wisplet Pucat (elit)', encounter: 'wild_m03e', state: westSolo, kind: 'elite' },
  { id: 'Hutan Lama: Kumbang + Briaroot', encounter: 'wild_m10_m02', state: forest2, kind: 'kroco' },
  { id: 'Hutan Lama: Rubah + Wisplet', encounter: 'wild_m11_m03', state: forest2, kind: 'kroco' },
  { id: 'Hutan Lama: Briaroot Duri (elit)', encounter: 'wild_m02e', state: forest2, kind: 'elite' },
  { id: 'Event (jalur wajib 183 EXP): Bandit Golok + Pisau', encounter: 'bandit_ambush', state: () => homeward(183), kind: 'kroco' },
  { id: 'Event (realistis 234 EXP): Bandit Golok + Pisau', encounter: 'bandit_ambush', state: () => homeward(234), kind: 'kroco' },
  { id: 'Event (jalur wajib 183 EXP): Kepala Bandit + Golok', encounter: 'bandit_chief', state: () => homeward(183), kind: 'boss' },
  { id: 'Event (realistis 234 EXP): Kepala Bandit + Golok', encounter: 'bandit_chief', state: () => homeward(234), kind: 'boss' },
];

describe('R5c data musuh baru', () => {
  it('setiap musuh baru punya stat, tabel jurus, dan teks niat untuk jurus khususnya', () => {
    for (const id of R5C_ENEMY_IDS) {
      expect(R5C_STATS[id].HP, id).toBeGreaterThan(0);
      expect(KROCO_MOVES[id as keyof typeof KROCO_MOVES], id).toBeDefined();
      for (const m of KROCO_MOVES[id as keyof typeof KROCO_MOVES]) if (R5C_COMMANDS.includes(m.cmd)) expect(intentHint({ intent: m.cmd as never }), `${id} ${m.cmd}`).not.toBe('');
    }
  });
  it('encounter liar baru: hadiah ada, EXP tetap kena plafon EXP liar R3; elit lebih besar dari biasa', () => {
    const d = westSolo();
    for (const id of ['wild_m10', 'wild_m11', 'wild_m01e', 'wild_m02e', 'wild_m03e'] as WildEncounterId[]) expect(wildReward(id, { exp: 0, flags: d.flags, chapter: 'II' }).gold).toBeGreaterThan(0);
    expect(wildReward('wild_m01e', { exp: 0, flags: d.flags, chapter: 'II' }).exp).toBeGreaterThan(wildReward('wild_m01', { exp: 0, flags: d.flags, chapter: 'II' }).exp);
    expect(wildReward('wild_m01e', { exp: 92, flags: d.flags, chapter: 'II' }).exp).toBe(1); // plafon Bab II pra-Veyrath 93
    expect(WILD_PARTY.wild_m10_m02).toEqual(['M10', 'M02']);
  });
  it('elit & kroco baru tidak muncul di Bab I; elit ±8–10% dari tabel Bab II', () => {
    const t1 = AREA_ENCOUNTERS.west_road!.table({ flags: {}, chapter: 'I', party: ['C01'] })!;
    expect(t1.some(w => /m1[01]|e$/.test(w.id))).toBe(false);
    const t2 = AREA_ENCOUNTERS.west_road!.table({ flags: {}, chapter: 'II', party: ['C01'] })!;
    const total = t2.reduce((n, w) => n + w.w, 0), elite = t2.filter(w => w.id.endsWith('e')).reduce((n, w) => n + w.w, 0);
    expect(elite / total).toBeGreaterThanOrEqual(0.06); expect(elite / total).toBeLessThanOrEqual(0.12);
  });
  it('event bandit: menang = flag battle sekali jalan', () => {
    const gs = new GameState(); gs.load(homeward(234));
    expect(new BattleSession(gs, 'bandit_ambush').completionFlag).toBe(BANDIT_FLAGS.ambush);
    expect(new BattleSession(gs, 'bandit_chief').completionFlag).toBe(BANDIT_FLAGS.chief);
    expect(new BattleSession(gs, 'bandit_chief').enemyIds).toEqual(['M09', 'M07']);
  });
});

describe('R5c simulasi difficulty (200 seed, pemain wajar + percobaan pertama)', () => {
  const results: Record<string, { win: number; avgRounds: number; firstTry: number }> = {};
  for (const c of CASES) {
    it(`${c.id}`, () => {
      let wins = 0, rounds = 0, first = 0;
      for (let seed = 1; seed <= N; seed++) {
        const r = play(c.state(), c.encounter, seed * 2654435761 >>> 0); if (r.win) { wins++; rounds += r.rounds; }
        if (play(c.state(), c.encounter, (seed * 2246822519) >>> 0, FIRST_TRY_NOISE).win) first++;
      }
      results[c.id] = { win: wins / N, avgRounds: wins ? rounds / wins : 0, firstTry: first / N };
      if (c.kind === 'kroco') {
        expect(wins / N, 'kroco: pemain wajar menang >= 97%').toBeGreaterThanOrEqual(0.97);
        expect(first / N, 'kroco: percobaan pertama tetap aman').toBeGreaterThanOrEqual(0.9);
      } else if (c.kind === 'elite') {
        expect(wins / N, 'elit: pemain wajar menang >= 93%').toBeGreaterThanOrEqual(0.93);
        expect(first / N, 'elit: percobaan pertama >= 80% (tantangan opsional)').toBeGreaterThanOrEqual(0.8);
      } else {
        expect(wins / N, 'mini-boss: pemain wajar hampir selalu menang').toBeGreaterThanOrEqual(0.95);
        expect(first / N, 'mini-boss: percobaan pertama 75-90% (toleransi 70-95%)').toBeGreaterThanOrEqual(0.7); expect(first / N).toBeLessThanOrEqual(0.95);
      }
    }, 120_000);
  }
  it('laporan ditulis ke .dev-cache/r5c-balance.json', () => {
    const dir = resolve(__dirname, '../../../.dev-cache'); mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'r5c-balance.json'), JSON.stringify(results, null, 2));
    expect(Object.keys(results)).toHaveLength(CASES.length);
  });
});
