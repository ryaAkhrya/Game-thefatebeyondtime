import { describe, expect, it } from 'vitest';
import { DRAGON_TAMED, FLY_DESTINATIONS, flyAvailability, flyDestinations } from '../../src/game/world/flight';
import { DEV_PRESETS } from '../../src/game/systems/DevMode';
import { GameState, validateGameStateData } from '../../src/game/systems/GameState';
import { WestRoadStory } from '../../src/game/story/westRoadStory';
import { loadAveloria } from '../../src/game/world/aveloria';
import { loadForest2, loadLiora } from '../../src/game/world/chapter2Maps';
import { loadWestRoad, DRAGON_REST } from '../../src/game/world/westRoad';
import { footBox } from '../../src/game/world/Collision';
import { C2 } from '../../src/game/story/chapter2Flags';

const west = () => DEV_PRESETS.find(p => p.id === 'c2_west_road')!.build();

describe('R3e K11: naga Sayap Senja', () => {
  it('Tebing Angin: perkenalan sekali → flag jinak; sesudahnya hanya menyapa', () => {
    const gs = new GameState(); gs.load(west());
    const s = new WestRoadStory(gs);
    const types = s.trigger('cliff_enter').map(a => a.type === 'dialogue' ? a.script.id : a.type === 'dragonEvent' ? `dragon:${a.stage}` : a.type === 'setFlag' ? `flag:${a.flag}` : a.type);
    expect(types).toEqual(['dragon:arrive', 'R3-DRAGON-MEET', 'dragon:shard', 'R3-DRAGON-TAME', `flag:${DRAGON_TAMED}`, 'dragon:calm', 'toast']);
    gs.setFlag(DRAGON_TAMED);
    expect(validateGameStateData(gs.snapshot()!)).not.toBeNull();
    expect(s.trigger('cliff_enter')).toEqual([]);
    expect(s.interact('cliff_view').some(a => a.type === 'dialogue' && a.script.id === 'R3-DRAGON-REST')).toBe(true);
  });
  it('Terbang hanya sesudah jinak, dari area luar, tidak di Bab III/IV', () => {
    const d = west();
    expect(flyAvailability(d).ok).toBe(false);
    d.flags[DRAGON_TAMED] = true;
    expect(flyAvailability(d).ok).toBe(true);
    expect(flyAvailability({ ...d, chapter: 'III' }).ok).toBe(false);
    expect(flyAvailability({ ...d, chapter: 'IV', area: 'fortress' }).ok).toBe(false);
    expect(flyAvailability({ ...d, area: 'temple' }).ok).toBe(false);
  });
  it('tujuan mengikuti progres cerita; titik tiba bisa dipijak dan tidak di pemicu', () => {
    const d = west(); d.flags[DRAGON_TAMED] = true;
    expect(flyDestinations(d).map(f => f.id)).toEqual(['aveloria', 'cliff', 'liora']);
    d.flags[C2.zira] = true;
    expect(flyDestinations(d).map(f => f.id)).toContain('forest_2');
    const maps = { aveloria: loadAveloria(), west_road: loadWestRoad(), liora: loadLiora(), forest_2: loadForest2() };
    for (const f of FLY_DESTINATIONS) {
      const m = maps[f.area];
      expect(m.collision.canStand(footBox(f.at.x, f.at.y)), f.id).toBe(true);
      for (const t of m.map.triggers) expect(f.at.x >= t.x && f.at.x <= t.x + t.w && f.at.y >= t.y && f.at.y <= t.y + t.h, `${f.id} di ${t.id}`).toBe(false);
    }
    expect(loadWestRoad().collision.canStand(footBox(DRAGON_REST.x, DRAGON_REST.y + 30))).toBe(true);
  });
});
