import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENDING_ART, MODERN_FRAME, MODERN_WALK_SPEED } from '../../src/game/ending/artAssets';

const web = resolve(__dirname, '../..');
const pngSize = (path: string): { w: number; h: number } => {
  const b = readFileSync(path);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

describe('R7: karakter modern Ending', () => {
  it('sheet 8 kolom (walk0..5, idle, kedip) x 2 baris (Yudis, Saffa) sesuai MODERN_FRAME', () => {
    const { w, h } = pngSize(resolve(web, 'public', ENDING_ART.modernWalk.path));
    expect(w).toBe(MODERN_FRAME.width * (MODERN_FRAME.walkFrames + 2));
    expect(h).toBe(MODERN_FRAME.height * 2);
    expect(MODERN_FRAME.idle).toBe(MODERN_FRAME.walkFrames);
    expect(MODERN_FRAME.blink).toBe(MODERN_FRAME.walkFrames + 1);
  });

  it('aset fiksi dipin eksplisit di allowlist build publik', () => {
    const list = JSON.parse(readFileSync(resolve(web, 'public-assets.allowlist.json'), 'utf8')) as { path: string }[];
    expect(list.some(e => e.path === ENDING_ART.modernWalk.path)).toBe(true);
  });

  it('kecepatan jalan selaras langkah sprite (±2 langkah 9 px per siklus 6 frame) agar kaki tidak meluncur', () => {
    const cycleMs = MODERN_FRAME.walkFrames * 1000 / MODERN_FRAME.walkFps;
    const travelled = MODERN_WALK_SPEED * cycleMs;
    expect(travelled).toBeGreaterThan(14);
    expect(travelled).toBeLessThan(24);
  });
});

describe('R7: lompat preset Mode Developer menghentikan semua scene lain', () => {
  it('DevMenuScene tidak lagi memakai daftar scene tetap (Title tertinggal ter-pause menutupi Ending)', () => {
    const src = readFileSync(resolve(web, 'src/game/scenes/DevMenuScene.ts'), 'utf8');
    expect(src).toContain('Object.values(SCENE_KEYS)');
    expect(src).toMatch(/keep = new Set<string>\(\[SCENE_KEYS\.DevMenu, SCENE_KEYS\.Transition, SCENE_KEYS\.Boot\]\)/);
  });
});
