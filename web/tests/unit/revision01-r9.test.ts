import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { RESIDENT_VARIANT } from '../../src/game/world/residentSprites';

const TOWN = resolve(__dirname, '../../public/assets/environment/town');
const meta = JSON.parse(readFileSync(resolve(TOWN, 'town_residents_atlas.json'), 'utf8')) as { frames: Record<string, { frame: { x: number; y: number } }>; meta: { app: string } };
const png = readPng(resolve(TOWN, 'town_residents_atlas.png'));
const at = (name: string) => { const f = meta.frames[name]!.frame; return (x: number, y: number) => (png.data[((f.y + y) * png.width + f.x + x) * 4 + 3]!) ; };
const rgb = (name: string, x: number, y: number) => { const f = meta.frames[name]!.frame; const i = ((f.y + y) * png.width + f.x + x) * 4; return (png.data[i]! << 16) | (png.data[i + 1]! << 8) | png.data[i + 2]!; };
const height = (name: string) => { const a = at(name); let top = 48, bot = -1; for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) if (a(x, y)) { top = Math.min(top, y); bot = Math.max(bot, y); } return { top, bot, h: bot - top + 1 }; };

describe('R9: warga tak bernama digambar ulang (standar NPC tunggal)', () => {
  it('atlas dibuat generator R9 (skill pixel-art) dengan kontrak frame lama (446 frame)', () => {
    expect(meta.meta.app).toMatch(/residents_r9/);
    expect(Object.keys(meta.frames).length).toBe(446);
    for (const v of new Set(Object.values(RESIDENT_VARIANT))) for (const dir of ['down', 'side', 'up']) {
      for (let i = 0; i < 2; i++) expect(meta.frames[`res_${v}_idle_${dir}_${i}`], `${v} idle ${dir} ${i}`).toBeDefined();
      for (let i = 0; i < 4; i++) expect(meta.frames[`res_${v}_walk_${dir}_${i}`], `${v} walk ${dir} ${i}`).toBeDefined();
    }
  });
  it('standar tinggi: dewasa 42–46 px, anak 30–36 px, kaki di baris 46, tidak menyentuh tepi atas', () => {
    for (const v of ['porter', 'vendor', 'guard', 'sage', 'merchant', 'innkeeper', 'villager_a', 'villager_b']) {
      const h = height(`res_${v}_idle_down_0`);
      expect(h.bot, v).toBe(46); expect(h.top, v).toBeGreaterThan(0);
      expect(h.h, v).toBeGreaterThanOrEqual(42); expect(h.h, v).toBeLessThanOrEqual(46);
    }
    for (const v of ['child_red', 'child_blue', 'child_tan']) {
      const h = height(`res_${v}_idle_down_0`);
      expect(h.bot, v).toBe(46); expect(h.h, v).toBeGreaterThanOrEqual(30); expect(h.h, v).toBeLessThanOrEqual(36);
    }
  });
  it('outline tinta standar #1c1315 (sama dengan NPC bernama) dipakai di siluet', () => {
    let ink = 0;
    for (let y = 0; y < 48; y++) for (let x = 0; x < 32; x++) if (rgb('res_guard_idle_down_0', x, y) === 0x1c1315 && at('res_guard_idle_down_0')(x, y)) ink++;
    expect(ink).toBeGreaterThan(40);
  });
});
