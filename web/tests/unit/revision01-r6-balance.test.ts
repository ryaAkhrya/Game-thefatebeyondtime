import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GEMA, aegisStatus, enemyAI, type BattleActor, type BattleEngine, type BattleState, type Command } from '../../src/game/combat/BattleEngine';
import { BattleSession } from '../../src/game/combat/BattleSession';
import type { EncounterId } from '../../src/game/combat/encounters';
import { resolvePendingMove } from '../../src/game/rpg/actions';
import { effectiveStats } from '../../src/game/rpg/progression';
import { AEGIS_COMMAND, C4 } from '../../src/game/story/chapter4Flags';
import { GameState, storyBeatFor, type GameStateData } from '../../src/game/systems/GameState';
import { doTurn, mulberry32 } from './helpers/chapter3';
import { chapter3End, chapter4From, type C4Pick, type Ch3Options } from './helpers/progression';

/**
 * R6: simulasi difficulty Bab IV memakai state game ASLI (BattleSession, maks 3 jurus aktif, Gema Takdir, RNG ber-seed,
 * perlengkapan Benteng yang didapat dari peti). Simulasi lama `varlgrim-balance.test.ts` memakai party fiktif (Velthia lima
 * jurus, Yaric hanya Ground Slam, tanpa Gema) sehingga tidak lagi mencerminkan game sesudah R2.
 * Target (REVISION01_ANALYSIS §6): kroco >= 97% wajar & 3-6 ronde; boss percobaan pertama 75-90% (toleransi simulasi 70-95%).
 */
const N = 200;
const FIRST_TRY_NOISE = 0.3;
type Choice = { command: Command; targetId?: string };
const frac = (a: BattleActor) => a.hp / a.stats.HP;
const ok = (e: BattleEngine, c: Command, t?: string) => e.unavailable(c, t) === null;
const HEAVY = new Set(['keeper_strike', 'fracture_strike', 'rift_surge', 'gravorn_crush', 'chrono_slam']);

/** Pemain wajar Bab IV: paham Perlindungan saat langit ditahan, bertahan pada sasaran hantaman, memakai Gema & jurus status. */
function reasonable(s: BattleState, me: BattleActor, e: BattleEngine, reads = true): Choice {
  const foes = s.actors.filter(a => a.side === 'enemy' && a.hp > 0);
  const allies = s.actors.filter(a => a.side === 'player' && a.hp > 0);
  const focus = (foes.find(a => a.id === 'M06') ?? [...foes].sort((a, b) => a.hp - b.hp)[0])!;
  const boss = foes.find(f => f.id === 'C04') ?? foes.find(f => HEAVY.has(f.intent ?? '')) ?? focus;
  const lowest = [...allies].sort((a, b) => frac(a) - frac(b))[0]!;
  const potions = s.items.potion ?? 0;
  const ag = aegisStatus(s);
  const mark = HEAVY.has(boss.intent ?? '') ? s.actors.find(a => a.id === boss.intentTargetId) : undefined;
  // Perlindungan: paham meteor bahkan pada percobaan pertama (naskah + banner + menu yang menyorot), reads hanya soal hantaman
  if (me.id === 'C02' && ag.windowOpen && !ag.covered && ok(e, AEGIS_COMMAND)) return { command: AEGIS_COMMAND };
  if ((me.gema ?? 0) >= GEMA.max && ok(e, 'gema_takdir', me.id === 'C01' ? boss.id : undefined)) return { command: 'gema_takdir', targetId: me.id === 'C01' ? boss.id : undefined };
  const down = s.actors.find(a => a.side === 'player' && a.hp <= 0);
  if (down && potions > 0 && ok(e, 'potion', down.id)) return { command: 'potion', targetId: down.id };
  if (me.id === 'C02') {
    if (frac(lowest) < 0.45 && ok(e, 'velthia_mend', lowest.id)) return { command: 'velthia_mend', targetId: lowest.id };
    if (reads && mark && mark.hp > 0 && !mark.statuses.some(x => x.id === 'shield') && ok(e, 'velthia_ward', mark.id)) return { command: 'velthia_ward', targetId: mark.id };
    if (ok(e, 'velthia_pulse', focus.id)) return { command: 'velthia_pulse', targetId: focus.id };
    return { command: 'defend' };
  }
  if (frac(me) < 0.35 && potions > 0 && ok(e, 'potion', me.id)) return { command: 'potion', targetId: me.id };
  const v = allies.find(a => a.id === 'C02');
  if (v && frac(v) < 0.25 && potions > 0 && ok(e, 'potion', v.id)) return { command: 'potion', targetId: v.id };
  if (reads && mark?.id === 'C01' && frac(me) < 0.7 && !ag.windowOpen) return ok(e, 'tangkis_balik') ? { command: 'tangkis_balik' } : { command: 'defend' };
  if (boss.hp > 0 && !boss.statuses.some(x => x.id === 'def_down') && boss.stats.HP > 300 && ok(e, 'pecah_zirah', boss.id)) return { command: 'pecah_zirah', targetId: boss.id };
  if (ok(e, 'tebas_kembar', focus.id) && me.mp >= 10) return { command: 'tebas_kembar', targetId: focus.id };
  if (ok(e, 'ground_slam', focus.id) && me.mp >= 8) return { command: 'ground_slam', targetId: focus.id };
  return { command: 'attack', targetId: focus.id };
}
function randomLegal(s: BattleState, me: BattleActor, e: BattleEngine, rng: () => number): Choice {
  // pemain percobaan pertama tetap menekan Perlindungan saat langit ditahan (lihat catatan reasonable)
  const ag = aegisStatus(s);
  if (me.id === 'C02' && ag.windowOpen && !ag.covered && ok(e, AEGIS_COMMAND)) return { command: AEGIS_COMMAND };
  const foes = s.actors.filter(a => a.side === 'enemy' && a.hp > 0), allies = s.actors.filter(a => a.side === 'player' && a.hp > 0);
  const opts: Choice[] = [];
  for (const c of ['attack', 'defend', ...(me.skills ?? [])] as Command[]) {
    if (c === AEGIS_COMMAND) continue;
    for (const t of [undefined, ...foes.map(f => f.id), ...allies.map(a => a.id)]) if (ok(e, c, t)) { opts.push({ command: c, targetId: t }); break; }
  }
  return opts[Math.floor(rng() * opts.length)] ?? { command: 'defend' };
}
function play(state: GameStateData, encounter: EncounterId, seed: number, noise = 0): { win: boolean; rounds: number } {
  const gs = new GameState(); gs.load(state);
  const s = new BattleSession(gs, encounter, { random: mulberry32(seed) });
  const player = mulberry32(seed ^ 0x9e3779b9);
  let rounds = 0;
  for (let n = 0; n < 900 && !s.engine.snapshot().outcome; n++) {
    const cur = s.engine.current;
    if (cur.side === 'enemy') { doTurn(s.engine, enemyAI(cur)); continue; }
    if (cur.id === 'C01') rounds++;
    const snap = s.engine.snapshot();
    const c = noise > 0 && player() < noise ? randomLegal(snap, cur, s.engine, player) : reasonable(snap, cur, s.engine, noise === 0);
    doTurn(s.engine, c.command, c.targetId);
  }
  return { win: s.engine.snapshot().outcome === 'victory', rounds };
}

/** Pemain mengganti jurus yang paling jarang dipakai dengan jurus baru (Yaric: Tangkis Balik → Pecah Zirah); Velthia tetap Denyut/Pulih/Selubung. */
function resolveMoves(d: GameStateData): GameStateData {
  let out = d;
  const y = out.rpg.characters.C01!;
  if (y.pendingMoves.includes('pecah_zirah')) { const r = resolvePendingMove(out, 'C01', 'tangkis_balik'); if (r.ok) out = r.data; }
  for (const id of ['C01', 'C02'] as const) {
    for (let i = 0; i < 4 && (out.rpg.characters[id]?.pendingMoves.length ?? 0) > 0; i++) { const r = resolvePendingMove(out, id, null); if (r.ok) out = r.data; else break; }
  }
  return out;
}
const full = (d: GameStateData): GameStateData => {
  const y = effectiveStats(d, 'C01'); d.vitals = { hp: y.HP, mp: y.MP };
  for (const id of ['C02', 'C03'] as const) if (d.partyVitals?.[id]) { const st = effectiveStats(d, id); d.partyVitals[id] = { hp: st.HP, mp: st.MP }; }
  return d;
};
function equipFortress(d: GameStateData, plate: boolean): GameStateData {
  // jubah dari peti Arsip (sebelum uji), zirah dari peti Ruang Uji (sesudah uji)
  d.items.keeper_robe = (d.items.keeper_robe ?? 0) + 1;
  d.rpg.characters.C02!.equipment.armor = 'keeper_robe';
  if (plate) { d.items.warden_plate = (d.items.warden_plate ?? 0) + 1; d.rpg.characters.C01!.equipment.armor = 'warden_plate'; }
  return d;
}
function fortress(pick: C4Pick, c3: Ch3Options = {}, opts: { potions?: number; plate?: boolean } = {}): GameStateData {
  let d = chapter4From(chapter3End(c3), pick);
  d = resolveMoves(d);
  d.items.potion = opts.potions ?? 3;
  if (pick.aegis) equipFortress(d, opts.plate ?? true);
  d.storyBeat = storyBeatFor(d.flags);
  return full(d);
}
function preVarlgrim(c3: Ch3Options = {}, potions = 3): GameStateData {
  const d = fortress({ court: true, hall: true, guard: true, rift: true, aegis: true }, c3, { potions });
  d.flags[C4.checkpoint] = true; d.flags[C4.confront] = true; d.storyBeat = storyBeatFor(d.flags);
  return full(d);
}

const CASES: { id: string; encounter: EncounterId; state: () => GameStateData; kind: 'kroco' | 'boss' | 'trial' }[] = [
  { id: 'Bab IV Riftborn (halaman)', encounter: 'fortress_riftborn', state: () => fortress({}), kind: 'kroco' },
  { id: 'Bab IV Gravorn (aula)', encounter: 'fortress_gravorn', state: () => fortress({ court: true }), kind: 'kroco' },
  { id: 'Bab IV pos jaga (Oathguard + Riftborn)', encounter: 'fortress_guardpost', state: () => fortress({ court: true, hall: true }), kind: 'kroco' },
  { id: 'Bab IV uji Perlindungan', encounter: 'fortress_aegis_trial', state: () => { const d = fortress({ court: true, hall: true, guard: true }); d.flags[C4.aegisLearned] = true; return equipFortress(d, false); }, kind: 'trial' },
  { id: 'Bab IV koridor (Gravorn + Riftborn)', encounter: 'fortress_rift', state: () => fortress({ court: true, hall: true, guard: true, aegis: true }), kind: 'kroco' },
  { id: 'Bab IV Varlgrim (jalur minimum)', encounter: 'varlgrim', state: () => preVarlgrim(), kind: 'boss' },
  { id: 'Bab IV Varlgrim (semua opsional Bab II-III)', encounter: 'varlgrim', state: () => preVarlgrim({ patrol2: true, temple1: true, temple2: true }), kind: 'boss' },
];

describe('R6 simulasi difficulty Bab IV (state asli, RNG ber-seed)', () => {
  const results: Record<string, { level: number; win: number; avgRounds: number; firstTry: number }> = {};
  for (const c of CASES) {
    it(`${c.id}: ${N} wajar + ${N} percobaan pertama`, () => {
      let wins = 0, rounds = 0, first = 0;
      for (let seed = 1; seed <= N; seed++) {
        const r = play(c.state(), c.encounter, seed * 2654435761 >>> 0); if (r.win) { wins++; rounds += r.rounds; }
        if (play(c.state(), c.encounter, (seed * 2246822519) >>> 0, FIRST_TRY_NOISE).win) first++;
      }
      results[c.id] = { level: c.state().rpg.characters.C01!.level, win: wins / N, avgRounds: wins ? rounds / wins : 0, firstTry: first / N };
      if (c.kind === 'boss') {
        expect(wins / N, 'boss: pemain wajar hampir selalu menang').toBeGreaterThanOrEqual(0.95);
        expect(first / N, 'boss: percobaan pertama 75-90% (toleransi 70-95%)').toBeGreaterThanOrEqual(0.7); expect(first / N).toBeLessThanOrEqual(0.95);
      } else {
        expect(wins / N, 'wajar >= 97%').toBeGreaterThanOrEqual(0.97);
        expect(first / N, 'percobaan pertama aman').toBeGreaterThanOrEqual(c.kind === 'trial' ? 0.9 : 0.95);
      }
    }, 240_000);
  }
  it('laporan ditulis ke .dev-cache/r6-balance.json', () => {
    const dir = resolve(__dirname, '../../../.dev-cache'); mkdirSync(dir, { recursive: true });
    writeFileSync(resolve(dir, 'r6-balance.json'), JSON.stringify(results, null, 2));
    expect(Object.keys(results)).toHaveLength(CASES.length);
  });
});
