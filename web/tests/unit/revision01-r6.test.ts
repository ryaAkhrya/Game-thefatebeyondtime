import { describe, expect, it } from 'vitest';
import { VARLGRIM_STATS } from '../../src/game/combat/varlgrim';
import { FOLLOW_MIN_GAP, FollowTrail, keepGap } from '../../src/game/world/followTrail';
import { FOLLOW_SPACING } from '../../src/game/world/PartyFollowers';

describe('R6: follower tidak menumpuk dengan pemain saat berbalik arah', () => {
  it('simulasi per frame: pemain maju 40 px lalu mundur 14 px dan berhenti → follower tidak menumpuk', () => {
    const trail = new FollowTrail();
    const step = (f: { x: number; y: number }, player: { x: number; y: number }) => {
      trail.push(player.x, player.y);
      const t = keepGap(f, trail.sample(FOLLOW_SPACING), player);
      const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy), max = 3; // ±sprint per frame
      return d > max ? { x: f.x + dx * max / d, y: f.y + dy * max / d } : t;
    };
    trail.reset(0, FOLLOW_SPACING);
    let f = { x: 0, y: FOLLOW_SPACING }, p = { x: 0, y: 0 };
    for (let i = 0; i < 20; i++) { p = { x: 0, y: p.y - 2 }; f = step(f, p); }
    for (let i = 0; i < 7; i++) { p = { x: 0, y: p.y + 2 }; f = step(f, p); }
    for (let i = 0; i < 30; i++) f = step(f, p); // pemain diam
    expect(Math.hypot(f.x - p.x, f.y - p.y)).toBeGreaterThanOrEqual(FOLLOW_MIN_GAP - 0.01);
    // tanpa aturan: sasaran mentah jatuh hampir di tubuh pemain
    const raw = trail.sample(FOLLOW_SPACING);
    expect(Math.hypot(raw.x - p.x, raw.y - p.y)).toBeLessThan(FOLLOW_MIN_GAP);
  });
  it('sasaran normal tidak diubah; sasaran terlalu dekat didorong ke tepi lingkar di sisi follower', () => {
    const player = { x: 0, y: 0 };
    expect(keepGap({ x: 0, y: 30 }, { x: 0, y: 22 }, player)).toEqual({ x: 0, y: 22 });
    expect(keepGap({ x: 0, y: 5 }, { x: 0, y: -3 }, player)).toEqual({ x: 0, y: FOLLOW_MIN_GAP });
  });
});

describe('R6: Varlgrim disetel ulang lewat simulasi state asli', () => {
  it('HP 1120, stat lain tetap', () => {
    expect(VARLGRIM_STATS).toEqual({ HP: 1120, MP: 0, ATK: 58, DEF: 16, MAG: 48, MDEF: 12, SPD: 8 });
  });
});

// ---------------------------------------------------------------- U1–U3 (R6_NASKAH_DRAFT.md, disetujui GD 4 Des 2026)
import { FortressStory } from '../../src/game/story/c4/fortress';
import { AveloriaC4Story } from '../../src/game/story/c4/aveloriaC4';
import { C4 } from '../../src/game/story/chapter4Flags';
import { C4_RETURN_GATE } from '../../src/game/dialogue/chapter4';
import { C4_AVE_DERRRIA, C4_AVE_ROSTER_CLOSE } from '../../src/game/dialogue/chapter4.aveloria';
import { R6_AVE_DERRIA_BANDIT, R6_AVE_ROSTER, R6_DERRIA_CLOTH, R6_RETURN_DRAGON, R6_ROSTER_ZIRA } from '../../src/game/dialogue/r6Lines';
import { DRAGON_TAMED } from '../../src/game/world/flight';
import { AVELORIA_C4_IDS } from '../../src/game/world/aveloriaC4';
import type { StoryAction } from '../../src/game/story/Chapter1Story';
import type { GameState } from '../../src/game/systems/GameState';

const fakeState = (flags: string[]): GameState => {
  const f: Record<string, boolean> = Object.fromEntries(flags.map(x => [x, true]));
  return { hasFlag: (k: string) => !!f[k], snapshot: () => ({ flags: f, area: 'fortress' }) } as unknown as GameState;
};
const scripts = (a: StoryAction[]): string[] => a.flatMap(x => (x.type === 'dialogue' ? [x.script.id] : []));
const c4ops = (a: StoryAction[]): string[] => a.flatMap(x => (x.type === 'c4' ? [`${x.op}${x.arg === undefined ? '' : ':' + x.arg}`] : []));

describe('R6 U1: pulang dari Benteng menumpang Sayap Senja', () => {
  it('naga dijinakkan: gerbang → 4 baris naga → terbang', () => {
    const a = new FortressStory(fakeState([C4.start, C4.entered, C4.creatorReveal, DRAGON_TAMED])).interact('outer_gate');
    expect(scripts(a)).toEqual([C4_RETURN_GATE.id, R6_RETURN_DRAGON.id]);
    expect(c4ops(a)).toEqual(['to_aveloria:dragon']);
    expect(R6_RETURN_DRAGON.nodes).toHaveLength(4);
  });
  it('naga tidak dijinakkan: perilaku lama (tanpa baris naga)', () => {
    const a = new FortressStory(fakeState([C4.start, C4.entered, C4.creatorReveal])).interact('outer_gate');
    expect(scripts(a)).toEqual([C4_RETURN_GATE.id]);
    expect(c4ops(a)).toEqual(['to_aveloria']);
  });
});

describe('R6 U2/U3: Derria & papan daftar', () => {
  const ave = (extra: string[]) => new AveloriaC4Story(fakeState([C4.returned, C4.returnSeen, ...extra]));
  it('Derria menyebut kain pedagang hanya bila event bandit selesai', () => {
    expect(scripts(ave([]).interact(AVELORIA_C4_IDS.derrria))).toEqual([C4_AVE_DERRRIA.id]);
    expect(scripts(ave(['r5c.bandit_done']).interact(AVELORIA_C4_IDS.derrria))).toEqual([R6_AVE_DERRIA_BANDIT.id]);
    expect(R6_AVE_DERRIA_BANDIT.nodes.at(-1)).toBe(R6_DERRIA_CLOTH);
  });
  it('papan daftar memuat catatan Zira sesudah baris pengamatan, tetap menutup Bab IV sekali', () => {
    const a = ave([]).interact(AVELORIA_C4_IDS.roster);
    expect(scripts(a)).toEqual([R6_AVE_ROSTER.id]);
    expect(a.some(x => x.type === 'setFlag' && x.flag === C4.complete)).toBe(true);
    expect(R6_AVE_ROSTER.nodes).toHaveLength(C4_AVE_ROSTER_CLOSE.nodes.length + 1);
    expect(R6_AVE_ROSTER.nodes.indexOf(R6_ROSTER_ZIRA)).toBe(3);
  });
});
