import { describe, expect, it } from 'vitest';
import { RESIDENT_ROUTES, RoutineWalker } from '../../src/game/world/residentRoutine';
import { loadAveloria } from '../../src/game/world/aveloria';
import { loadLiora } from '../../src/game/world/chapter2Maps';
import { footBox } from '../../src/game/world/Collision';
import { INTERIORS, doorStand } from '../../src/game/world/interiors';

describe('R3d F7: warga beraktivitas', () => {
  const maps = { aveloria: loadAveloria(), liora: loadLiora() };
  it('setiap segmen rute bisa dipijak (tidak menembus bangunan/dekorasi) dan tidak melewati titik berdiri pintu', () => {
    for (const [area, routes] of Object.entries(RESIDENT_ROUTES)) {
      const c = maps[area as 'aveloria' | 'liora'].collision;
      for (const r of routes) for (let i = 0; i + 1 < r.pts.length; i++) {
        const [a, b] = [r.pts[i]!, r.pts[i + 1]!];
        for (let t = 0; t <= 1; t += 0.05) {
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          expect(c.canStand(footBox(x, y)), `${area}:${r.id} ${Math.round(x)},${Math.round(y)}`).toBe(true);
          for (const d of INTERIORS.filter(d => d.area === area)) { const s = doorStand(d); expect(Math.hypot(s.x - x, s.y - y) > 20, `${r.id} vs pintu ${d.id}`).toBe(true); }
        }
      }
    }
  });
  it('berjalan, berhenti di titik, bolak-balik; diam saat diblokir', () => {
    const w = new RoutineWalker({ id: 't', pts: [[0, 0], [20, 0]], speed: 20, pauseMs: 500 });
    w.step(500, true); expect(w.x).toBe(0);
    w.step(500, false); expect(w.x).toBeCloseTo(10); expect(w.moving).toBe(true);
    w.step(600, false); expect(w.x).toBe(20);
    w.step(400, false); expect(w.x).toBe(20); // jeda di titik
    w.step(200, false); w.step(500, false); expect(w.x).toBeLessThan(20); expect(w.facingLeft).toBe(true);
  });
});
