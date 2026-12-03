import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEMA, enemyAI, type BattleActor, type BattleEngine, type BattleState, type Command } from '../../src/game/combat/BattleEngine';
import { BattleSession } from '../../src/game/combat/BattleSession';
import { DUO_REWARD, FIRST_HOLLOWLING_FLAG, MOURNFANG_FLAG, MOURNFANG_REWARD, MOURNFANG_VICTORY_SEEN, type EncounterId } from '../../src/game/combat/encounters';
import { HOLLOWLING_REWARD, PROFILES } from '../../src/game/rpg/definitions';
import { joinTorvan } from '../../src/game/rpg/party';
import { applyReward, effectiveStats, gainExp } from '../../src/game/rpg/progression';
import { CITY_FLAG } from '../../src/game/story/aveloriaFlags';
import { C2 } from '../../src/game/story/chapter2Flags';
import { C3 } from '../../src/game/story/chapter3Flags';
import { GameState, createNewGameData, type GameStateData } from '../../src/game/systems/GameState';
import { chapter3Temple, doTurn, mulberry32 } from './helpers/chapter3';

/**
 * R2 par. 9 (R2_BATTLE_DESIGN.md): simulasi difficulty Bab I-III dengan RNG acak ber-seed (kena/meleset/kritis, AI kroco),
 * stat + jurus sesuai jalur cerita minimum, dan pemain "wajar" yang memakai jurus, Gema Takdir, Potion dan respons telegraf.
 * Target: kroco menang >= 97% dengan rata-rata 3-6 ronde; boss 75-90% pada percobaan pertama.
 */
const N = 200;
/** Percobaan pertama: belum paham telegraf + 30% aksi asal. */
const FIRST_TRY_NOISE = 0.3;
type Choice = { command: Command; targetId?: string };
const frac = (a: BattleActor) => a.hp / a.stats.HP;
const ok = (e: BattleEngine, c: Command, t?: string) => e.unavailable(c, t) === null;

/** `reads` = pemain sudah paham telegraf (putus Tusukan, potong Sapuan, Selubung/Bertahan pada Hantaman). */
function reasonable(s: BattleState, me: BattleActor, e: BattleEngine, reads = true): Choice {
  const foes = s.actors.filter(a => a.side === 'enemy' && a.hp > 0);
  const allies = s.actors.filter(a => a.side === 'player' && a.hp > 0);
  const focus = [...foes].sort((a, b) => a.hp - b.hp)[0]!;
  const lowest = [...allies].sort((a, b) => frac(a) - frac(b))[0]!;
  const boss = foes.find(f => ['B01', 'B02', 'B03'].includes(f.id));
  const potions = s.items.potion ?? 0;
  const healer = allies.find(a => a.id !== me.id && (a.id === 'C02' || a.id === 'C03') && a.mp >= 4);
  if ((me.gema ?? 0) >= GEMA.max && ok(e, 'gema_takdir', me.id === 'C01' ? (boss ?? focus).id : undefined)) return { command: 'gema_takdir', targetId: me.id === 'C01' ? (boss ?? focus).id : undefined };
  if (me.id === 'C02') {
    if (frac(lowest) < 0.45 && ok(e, 'velthia_mend', lowest.id)) return { command: 'velthia_mend', targetId: lowest.id };
    const slam = reads && boss?.intent === 'chrono_slam' ? allies.find(a => a.id === boss.intentTargetId) : undefined;
    if (slam && !slam.statuses.some(x => x.id === 'shield') && ok(e, 'velthia_ward', slam.id)) return { command: 'velthia_ward', targetId: slam.id };
    if (ok(e, 'velthia_pulse', focus.id)) return { command: 'velthia_pulse', targetId: focus.id };
    return { command: 'defend' };
  }
  if (me.id === 'C03') {
    if (frac(lowest) < 0.45 && ok(e, 'tunas_bandel', lowest.id)) return { command: 'tunas_bandel', targetId: lowest.id };
    if (reads && boss?.intent === 'knight_thrust' && ok(e, 'ranting_nakal', boss.id)) return { command: 'ranting_nakal', targetId: boss.id };
    if (reads && boss?.intent === 'knight_guard' && !me.statuses.some(x => x.id === 'def_up') && ok(e, 'bukan_aku', me.id)) return { command: 'bukan_aku', targetId: me.id };
    if (ok(e, 'ranting_nakal', focus.id)) return { command: 'ranting_nakal', targetId: focus.id };
    return { command: 'attack', targetId: focus.id };
  }
  // Yaric
  if (frac(me) < 0.35 && potions > 0 && (!healer || frac(me) < 0.2) && ok(e, 'potion', me.id)) return { command: 'potion', targetId: me.id };
  const other = allies.find(a => a.id !== 'C01');
  if (other && frac(other) < 0.25 && potions > 0 && ok(e, 'potion', other.id)) return { command: 'potion', targetId: other.id };
  if (reads && boss?.id === 'B01' && boss.intent === 'sweep') return ok(e, 'ground_slam', boss.id) ? { command: 'ground_slam', targetId: boss.id } : { command: 'defend' };
  if (reads && boss?.intent === 'chrono_slam' && boss.intentTargetId === 'C01' && frac(me) < 0.7) return { command: 'defend' };
  if (boss && !boss.statuses.some(x => x.id === 'def_down') && ok(e, 'pecah_zirah', boss.id)) return { command: 'pecah_zirah', targetId: boss.id };
  if (ok(e, 'ground_slam', focus.id) && me.mp >= 8) return { command: 'ground_slam', targetId: focus.id };
  if (ok(e, 'tebas_kembar', focus.id) && me.mp >= 9) return { command: 'tebas_kembar', targetId: focus.id };
  return { command: 'attack', targetId: focus.id };
}

/** Aksi acak yang sah (pemain percobaan pertama yang belum hafal pola). */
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
function bab1(): GameStateData { const d = createNewGameData(); d.items.potion = 1; return d; }
function preMournfang(): GameStateData {
  let d = bab1(); d.flags[FIRST_HOLLOWLING_FLAG] = true; d = applyReward(d, HOLLOWLING_REWARD).data; d.area = 'forest_edge'; return full(d);
}
function forest2(): GameStateData {
  let d = createNewGameData(); d.chapter = 'II'; d.area = 'forest_2';
  for (const f of [FIRST_HOLLOWLING_FLAG, MOURNFANG_FLAG, MOURNFANG_VICTORY_SEEN, ...Object.values(CITY_FLAG), C2.start, C2.depart, C2.farewell, C2.zira, C2.forest]) d.flags[f] = true;
  d = applyReward(d, HOLLOWLING_REWARD).data; d = applyReward(d, MOURNFANG_REWARD).data;
  d = joinTorvan(d); d.items.potion = 2; d.flags[C2.secondMarker] = true;
  return full(d);
}
function preVeyrath(): GameStateData { let d = forest2(); d = applyReward(d, DUO_REWARD).data; d.flags[C2.tutorial] = true; return full(d); }
function temple(): GameStateData { const d = chapter3Temple(); d.items.potion = 3; d.flags[C3.gateOpen] = true; return full(d); }

const CASES: { id: string; encounter: EncounterId; state: () => GameStateData; kind: 'kroco' | 'boss' }[] = [
  { id: 'Bab I Hollowling (tutorial)', encounter: 'hollowling', state: bab1, kind: 'kroco' },
  { id: 'Bab I Mournfang', encounter: 'mournfang', state: preMournfang, kind: 'boss' },
  { id: 'Bab II tutorial duo', encounter: 'duo_tutorial', state: forest2, kind: 'kroco' },
  { id: 'Bab II patroli', encounter: 'forest2_patrol', state: preVeyrath, kind: 'kroco' },
  { id: 'Bab II Veyrath', encounter: 'veyrath', state: preVeyrath, kind: 'boss' },
  { id: 'Bab III Oathguard', encounter: 'temple_oathguard', state: temple, kind: 'kroco' },
  { id: 'Bab III Oathguard + Wisplet', encounter: 'temple_mixed', state: temple, kind: 'kroco' },
  { id: 'Bab III Chronolith', encounter: 'chronolith', state: temple, kind: 'boss' },
];

describe('R2 simulasi difficulty Bab I-III (RNG ber-seed, pemain wajar)', () => {
  const results: Record<string, { win: number; avgRounds: number; firstTry: number }> = {};
  for (const c of CASES) {
    it(`${c.id}: ${N} pertarungan wajar + ${N} percobaan pertama`, () => {
      let wins = 0, rounds = 0, first = 0;
      for (let seed = 1; seed <= N; seed++) {
        const r = play(c.state(), c.encounter, seed * 2654435761 >>> 0); if (r.win) { wins++; rounds += r.rounds; }
        if (play(c.state(), c.encounter, (seed * 2246822519) >>> 0, FIRST_TRY_NOISE).win) first++;
      }
      results[c.id] = { win: wins / N, avgRounds: wins ? rounds / wins : 0, firstTry: first / N };
      if (c.kind === 'kroco') {
        expect(wins / N, 'kroco: pemain wajar menang >= 97%').toBeGreaterThanOrEqual(0.97);
        expect(first / N, 'kroco: percobaan pertama tetap aman').toBeGreaterThanOrEqual(0.95);
        expect(rounds / wins, 'kroco: rata-rata 3-6 ronde').toBeGreaterThanOrEqual(2.9); expect(rounds / wins).toBeLessThanOrEqual(6.5);
      } else {
        expect(wins / N, 'boss: pemain wajar hampir selalu menang').toBeGreaterThanOrEqual(0.95);
        expect(first / N, 'boss: percobaan pertama 75-90% (toleransi simulasi 70-95%)').toBeGreaterThanOrEqual(0.7); expect(first / N).toBeLessThanOrEqual(0.95);
      }
    }, 120_000);
  }
  it('laporan ditulis ke .dev-cache/r2-balance.json', () => {
    const dir = resolve(__dirname, '../../../.dev-cache'); mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'r2-balance.json'), JSON.stringify(results, null, 2));
    expect(Object.keys(results)).toHaveLength(CASES.length);
  });
});

/**
 * R3 sisa (F4): party yang sedikit kelewat level karena encounter liar (batas EXP liar di wildEncounters.ts). Angka EXP dari
 * simulasi `revision01-r3-sisa.test.ts`: Veyrath paling tinggi 139 EXP (L3; plafon liar 93 + hadiah duo/patroli), Chronolith
 * paling tinggi 284 EXP (L5; plafon akhir Bab II 234 + dua battle opsional kuil). Boss harus tetap bisa mengalahkan pemain asal-asalan
 * sesekali; ukuran: tidak lebih mudah (> +2 poin percobaan pertama) daripada jalur opsional maksimal TANPA encounter liar.
 * Catatan: Chronolith di L5 sudah ±98% percobaan pertama pada jalur lama (semua opsional) — sifat balance Phase 8, dicatat untuk R6.
 */
function atExp(d: GameStateData, exp: number): GameStateData {
  for (const [id, c] of Object.entries(d.rpg.characters)) {
    if (!d.party.includes(id as GameStateData['party'][number])) continue;
    const delta = exp - d.rpg.characters.C01!.exp;
    if (delta > 0) d.rpg.characters[id] = gainExp(c, delta, PROFILES[id]);
  }
  return full(d);
}
const OVER: { id: string; encounter: EncounterId; state: (exp: number) => GameStateData; wildExp: number; vanillaExp: number }[] = [
  // vanilla = jalur tanpa encounter liar dengan semua battle opsional (patroli / dua battle kuil)
  { id: 'Veyrath', encounter: 'veyrath', state: e => atExp(preVeyrath(), e), wildExp: 139, vanillaExp: 116 },
  { id: 'Chronolith', encounter: 'chronolith', state: e => atExp(temple(), e), wildExp: 284, vanillaExp: 251 },
];
function rates(c: (typeof OVER)[number], exp: number): { level: number; win: number; firstTry: number } {
  let wins = 0, first = 0;
  for (let seed = 1; seed <= N; seed++) {
    if (play(c.state(exp), c.encounter, seed * 2654435761 >>> 0).win) wins++;
    if (play(c.state(exp), c.encounter, (seed * 2246822519) >>> 0, FIRST_TRY_NOISE).win) first++;
  }
  return { level: c.state(exp).rpg.characters.C01!.level, win: wins / N, firstTry: first / N };
}
describe('R3 sisa: encounter liar tidak membuat boss lebih mudah dari jalur opsional maksimal tanpa liar', () => {
  const results: Record<string, unknown> = {};
  for (const c of OVER) {
    it(`${c.id}: @${c.wildExp} EXP (plafon liar) vs @${c.vanillaExp} EXP (semua opsional, tanpa liar)`, () => {
      const wild = rates(c, c.wildExp), vanilla = rates(c, c.vanillaExp);
      results[c.id] = { wild: { exp: c.wildExp, ...wild }, vanilla: { exp: c.vanillaExp, ...vanilla } };
      expect(wild.win).toBeGreaterThanOrEqual(0.95);
      expect(wild.firstTry - vanilla.firstTry, 'percobaan pertama maksimal +2 poin dari jalur opsional tanpa liar').toBeLessThanOrEqual(0.02);
    }, 240_000);
  }
  it('laporan ditulis ke .dev-cache/r2-balance-overlevel.json', () => {
    const dir = resolve(__dirname, '../../../.dev-cache'); mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'r2-balance-overlevel.json'), JSON.stringify(results, null, 2));
    expect(Object.keys(results)).toHaveLength(OVER.length);
  });
});
