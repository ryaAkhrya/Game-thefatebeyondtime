import { describe, expect, it } from 'vitest';
import { AVELORIA_FROM_WEST, LIORA_FROM_WEST, WEST_CHEST, WEST_FROM_AVELORIA, WEST_FROM_LIORA, loadWestRoad, CLIFF_SPOT } from '../../src/game/world/westRoad';
import { loadAveloria } from '../../src/game/world/aveloria';
import { loadForest2, loadLiora } from '../../src/game/world/chapter2Maps';
import { footBox, type CollisionMap } from '../../src/game/world/Collision';
import { AREA_ENCOUNTERS } from '../../src/game/world/wildEncounters';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';
import { GameState, validateGameStateData } from '../../src/game/systems/GameState';
import { Chapter2Story } from '../../src/game/story/Chapter2Story';
import { WEST_CHEST_FLAG } from '../../src/game/story/westRoadStory';
import { C2 } from '../../src/game/story/chapter2Flags';
import type { StoryAction } from '../../src/game/story/Chapter1Story';

const preset = (id: string) => DEV_PRESETS.find(p => p.id === id)!.build();
const inRect = (r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
/** BFS di grid collision (sel 8 px) dari a ke b. */
function reachable(c: CollisionMap, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  const cell = 8, key = (x: number, y: number) => `${x},${y}`;
  const start = [Math.floor(a.x / cell), Math.floor(a.y / cell)], goal = [Math.floor(b.x / cell), Math.floor(b.y / cell)];
  const seen = new Set([key(start[0]!, start[1]!)]), q = [start];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (Math.abs(x! - goal[0]!) <= 1 && Math.abs(y! - goal[1]!) <= 1) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x! + dx!, ny = y! + dy!, k = key(nx, ny);
      if (seen.has(k) || !c.canStand(footBox(nx * cell + 4, ny * cell + 4))) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return false;
}

describe('R3b F3: peta Jalan Barat', () => {
  const west = loadWestRoad();
  it('kedua ujung, cabang tebing, dan peti saling terhubung', () => {
    for (const p of [WEST_FROM_AVELORIA, WEST_FROM_LIORA]) expect(west.collision.canStand(footBox(p.x, p.y)), JSON.stringify(p)).toBe(true);
    expect(reachable(west.collision, WEST_FROM_AVELORIA, WEST_FROM_LIORA)).toBe(true);
    expect(reachable(west.collision, WEST_FROM_AVELORIA, { x: CLIFF_SPOT.x, y: CLIFF_SPOT.y + 50 })).toBe(true);
    expect(reachable(west.collision, WEST_FROM_LIORA, { x: WEST_CHEST.x, y: WEST_CHEST.y - 26 })).toBe(true);
  });
  it('rumput tinggi bisa dipijak, tidak menutup pemicu/spawn', () => {
    for (const z of AREA_ENCOUNTERS.west_road!.zones) {
      expect(west.collision.canStand(footBox(z.x + z.w / 2, z.y + z.h / 2)), z.id).toBe(true);
      for (const t of west.map.triggers) expect(z.x < t.x + t.w && z.x + z.w > t.x && z.y < t.y + t.h && z.y + z.h > t.y).toBe(false);
      for (const s of [WEST_FROM_AVELORIA, WEST_FROM_LIORA]) expect(inRect(z, s.x, s.y)).toBe(false);
    }
  });
});

describe('R3b F2/F10: graf dua arah tanpa teleport', () => {
  const maps = { aveloria: loadAveloria(), liora: loadLiora(), west_road: loadWestRoad(), forest_2: loadForest2() };
  /** [area asal, id pemicu tepi, area tujuan, titik tiba] */
  const links = [
    ['aveloria', 'city_south_exit', 'west_road', WEST_FROM_AVELORIA],
    ['west_road', 'west_to_aveloria', 'aveloria', AVELORIA_FROM_WEST],
    ['west_road', 'west_to_liora', 'liora', LIORA_FROM_WEST],
    ['liora', 'liora_south_exit', 'west_road', WEST_FROM_LIORA],
  ] as const;
  it('setiap pemicu tepi ada, titik tibanya bisa dipijak dan tidak berada di pemicu balik (tidak memantul)', () => {
    for (const [from, trig, to, at] of links) {
      expect(maps[from].map.triggers.some(t => t.id === trig), `${from}:${trig}`).toBe(true);
      expect(maps[to].collision.canStand(footBox(at.x, at.y)), `${to} ${at.x},${at.y}`).toBe(true);
      for (const t of maps[to].map.triggers) expect(inRect(t, at.x, at.y), `${to} tiba di ${t.id}`).toBe(false);
    }
  });
  it('cerita Bab II: pemicu tepi berpindah area dengan berjalan; laporan tidak lagi teleport', () => {
    const at = (area: 'aveloria' | 'liora' | 'west_road' | 'forest_2', extra: string[] = []) => {
      const d = preset('c2_liora'); d.area = area; for (const f of extra) d.flags[f] = true;
      const gs = new GameState(); gs.load(d); return new Chapter2Story(gs);
    };
    const first = (a: StoryAction[]) => a[0]?.type === 'changeArea' ? a[0].area : a[0]?.type;
    expect(first(at('aveloria').trigger('city_south_exit'))).toBe('west_road');
    expect(first(at('west_road').trigger('west_to_liora'))).toBe('liora');
    expect(first(at('west_road').trigger('west_to_aveloria'))).toBe('aveloria');
    expect(first(at('liora').trigger('liora_south_exit'))).toBe('west_road');
    expect(first(at('liora', [C2.zira]).trigger('liora_north_exit'))).toBe('forest_2');
    expect(first(at('liora').interact('liora_to_city'))).toBe('west_road');
    const f2 = preset('c2_veyrath_intro');
    for (const f of [C2.veyrath, C2.veyrathSeen, C2.fragmentA, C2.fragments, 'reward.c2_veyrath.rpg']) f2.flags[f] = true;
    const gs = new GameState(); gs.load(f2);
    const acts = new Chapter2Story(gs).interact('forest2_to_city');
    expect(acts.every(a => a.type !== 'changeArea')).toBe(true);
    expect(first(new Chapter2Story(gs).trigger('forest2_west_exit'))).toBe('liora');
  });
});

describe('R3b: save & peti', () => {
  it('save di Jalan Barat valid; butuh surat pengantar (farewell)', () => {
    const d = preset('c2_west_road');
    expect(validateGameStateData(d)).not.toBeNull();
    const early = structuredClone(d); delete early.flags[C2.farewell];
    expect(validateGameStateData(early)).toBeNull();
  });
  it('peti Jalan Barat sekali saja', () => {
    const gs = new GameState(); gs.load(preset('c2_west_road'));
    const s = new Chapter2Story(gs);
    const a = s.interact('west_chest');
    expect(a.some(x => x.type === 'giveItem' && x.flag === WEST_CHEST_FLAG)).toBe(true);
    gs.setFlag(WEST_CHEST_FLAG);
    expect(s.interact('west_chest').some(x => x.type === 'giveItem')).toBe(false);
  });
});
