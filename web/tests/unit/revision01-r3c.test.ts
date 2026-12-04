import { describe, expect, it } from 'vitest';
import { INTERIORS, ROOM_EXIT, ROOM_FLOOR_TOP, ROOM_H, ROOM_SPAWN, ROOM_W, doorInteractableId, doorStand, roomSolids } from '../../src/game/world/interiors';
import { loadAveloria } from '../../src/game/world/aveloria';
import { loadLiora } from '../../src/game/world/chapter2Maps';
import { CollisionMap, footBox } from '../../src/game/world/Collision';
import { findInteractable } from '../../src/game/world/Interaction';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';
import { GameState } from '../../src/game/systems/GameState';
import { Chapter2Story } from '../../src/game/story/Chapter2Story';
import { AveloriaStory } from '../../src/game/story/AveloriaStory';

function reachable(c: CollisionMap, a: { x: number; y: number }, b: { x: number; y: number }, tol = 2): boolean {
  const cell = 8, k = (x: number, y: number) => `${x},${y}`;
  const s = [Math.floor(a.x / cell), Math.floor(a.y / cell)], g = [Math.floor(b.x / cell), Math.floor(b.y / cell)];
  const seen = new Set([k(s[0]!, s[1]!)]), q = [s];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (Math.abs(x! - g[0]!) <= tol && Math.abs(y! - g[1]!) <= tol) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x! + dx!, ny = y! + dy!;
      if (seen.has(k(nx, ny)) || !c.canStand(footBox(nx * cell + 4, ny * cell + 4))) continue;
      seen.add(k(nx, ny)); q.push([nx, ny]);
    }
  }
  return false;
}

describe('R3c F8/K9: interior', () => {
  const maps = { aveloria: loadAveloria(), liora: loadLiora() };
  it('K9: Liora semua rumah (4 + 3 perluasan R5d), Aveloria 4 bangunan (+ istana di peta kota)', () => {
    expect(INTERIORS.filter(d => d.area === 'liora')).toHaveLength(7);
    expect(INTERIORS.filter(d => d.area === 'aveloria')).toHaveLength(4);
  });
  it('setiap pintu: titik berdiri bisa dipijak & menghadap atas menarget pintu tersebut', () => {
    for (const d of INTERIORS) {
      const m = maps[d.area], st = doorStand(d);
      expect(m.collision.canStand(footBox(st.x, st.y)), `${d.id} berdiri`).toBe(true);
      const t = findInteractable({ x: st.x, y: st.y }, st.face, m.interactables);
      expect(t?.id, `${d.id} target`).toBe(doorInteractableId(d.id));
    }
  });
  it('isi ruangan terjangkau dari pintu masuk; keset keluar terjangkau', () => {
    for (const d of INTERIORS) {
      const c = new CollisionMap(ROOM_W, ROOM_H, [{ shape: 'rect', x: 20, y: ROOM_FLOOR_TOP, w: ROOM_W - 40, h: ROOM_H - ROOM_FLOOR_TOP }], roomSolids(d));
      expect(c.canStand(footBox(ROOM_SPAWN.x, ROOM_SPAWN.y)), `${d.id} spawn`).toBe(true);
      expect(reachable(c, ROOM_SPAWN, { x: ROOM_EXIT.x + ROOM_EXIT.w / 2, y: ROOM_EXIT.y + 2 })).toBe(true);
      for (const n of d.npcs) expect(reachable(c, ROOM_SPAWN, { x: n.x, y: n.y + 18 }, 3), `${d.id}:${n.id}`).toBe(true);
      for (const f of d.furniture.filter(f => f.inspect)) expect(reachable(c, ROOM_SPAWN, { x: f.x, y: f.y + 16 }, 3), `${d.id}:${f.f}`).toBe(true);
    }
  });
  it('cerita: pintu → enterInterior (Bab I Aveloria, Bab II Aveloria & Liora)', () => {
    const at = (id: string) => { const gs = new GameState(); gs.load(DEV_PRESETS.find(p => p.id === id)!.build()); return gs; };
    expect(new AveloriaStory(at('c1_aveloria')).interact('door_ave_inn')).toEqual([{ type: 'enterInterior', id: 'ave_inn' }]);
    expect(new Chapter2Story(at('c2_start')).interact('door_ave_home1')).toEqual([{ type: 'enterInterior', id: 'ave_home1' }]);
    expect(new Chapter2Story(at('c2_liora')).interact('door_lio_house_nw')).toEqual([{ type: 'enterInterior', id: 'lio_house_nw' }]);
  });
});
