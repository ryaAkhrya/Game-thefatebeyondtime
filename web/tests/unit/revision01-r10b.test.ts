import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readPng } from './helpers/png';
import { INTERIORS, ROOM_H, ROOM_W, ROOM_WINDOWS } from '../../src/game/world/interiors';
import { ENV_ATLASES, ENV_IMAGES } from '../../src/game/data/environmentAssets';

const ENV = resolve(__dirname, '../../public/assets/environment');
const hex = (d: Uint8Array, i: number): string => '#' + [d[i]!, d[i + 1]!, d[i + 2]!].map(v => v.toString(16).padStart(2, '0')).join('');

describe('R10b: interior dipanggang + atlas perabot (skill pixel-art)', () => {
  const atlas = JSON.parse(readFileSync(resolve(ENV, 'interior/interior_props.json'), 'utf8')) as { frames: Record<string, { pivot: { x: number; y: number } }> };
  const town = (n: string) => JSON.parse(readFileSync(resolve(ENV, `town/${n}_atlas.json`), 'utf8')) as { frames: Record<string, unknown> };
  const frames: Record<string, Record<string, unknown>> = { interior_props: atlas.frames, town_aveloria: town('aveloria').frames, town_liora: town('liora').frames };

  it('aset terdaftar di BootScene (atlas + 3 latar gaya)', () => {
    expect(ENV_ATLASES.some(a => a.key === 'interior_props')).toBe(true);
    for (const s of ['wood', 'plaster', 'stone']) expect(ENV_IMAGES.some(i => i.key === `interior_room_${s}`)).toBe(true);
  });
  it('latar: ukuran ruangan, alfa penuh, palet tertutup kecil (tanpa derau per piksel)', () => {
    for (const s of ['wood', 'plaster', 'stone']) {
      const png = readPng(resolve(ENV, `interior/room_${s}.png`));
      expect([png.width, png.height]).toEqual([ROOM_W, ROOM_H]);
      const cols = new Set<string>();
      for (let i = 0; i < png.data.length; i += 4) { if (png.data[i + 3] !== 255) throw new Error(`${s}: alfa`); cols.add(hex(png.data, i)); }
      expect(cols.size, s).toBeLessThanOrEqual(40);
      // lantai: piksel bertetangga horizontal sebagian besar sama (papan rata, bukan noise)
      let same = 0, n = 0;
      for (let y = 120; y < 260; y++) for (let x = 40; x < 380; x++) { const i = (y * png.width + x) * 4; n++; if (hex(png.data, i) === hex(png.data, i + 4)) same++; }
      expect(same / n, s).toBeGreaterThan(0.85);
    }
  });
  it('atlas perabot: alfa keras, pivot tengah-bawah', () => {
    const png = readPng(resolve(ENV, 'interior/interior_props.png'));
    for (let i = 3; i < png.data.length; i += 4) if (png.data[i] !== 0 && png.data[i] !== 255) throw new Error('alfa setengah');
    for (const [n, f] of Object.entries(atlas.frames)) expect(f.pivot, n).toEqual({ x: 0.5, y: 1 });
    for (const n of ['int_fire_0', 'int_fire_1', 'int_fire_2', 'int_hearth']) expect(atlas.frames[n], n).toBeTruthy();
  });
  it('setiap perabot ruangan punya frame atlas (tidak ada lagi perabot Graphics kotak)', () => {
    for (const d of INTERIORS) for (const f of d.furniture) {
      expect(f.atlas, `${d.id}:${f.f}`).toBeTruthy();
      expect(frames[f.atlas!]![f.f], `${d.id}:${f.f}`).toBeTruthy();
    }
  });
  it('tujuh rumah Liora tidak kembar (susunan perabot berbeda)', () => {
    const sig = INTERIORS.filter(d => d.area === 'liora').map(d => d.furniture.map(f => `${f.f}@${f.x},${f.y}`).sort().join('|'));
    expect(new Set(sig).size).toBe(sig.length);
  });
  it('perabot tinggi tidak menutupi jendela', () => {
    const tall = new Set(['int_hearth', 'int_oven', 'int_loom', 'int_wardrobe', 'int_wardrobe_l', 'int_herb_shelf', 'int_net_rack', 'ave_shelf_a', 'ave_shelf_b']);
    for (const d of INTERIORS) for (const f of d.furniture) if (tall.has(f.f) && f.y < 110) {
      for (const wx of ROOM_WINDOWS[d.style]) expect(Math.abs(f.x - wx), `${d.id}:${f.f}`).toBeGreaterThan(40);
    }
  });
});

describe('R10b: tutup dinding benteng bukan pita lavender rata', () => {
  it('warna tutup lama #6d7189 tidak lagi mendominasi', () => {
    const png = readPng(resolve(ENV, 'fortress/ground.png'));
    let n = 0;
    for (let i = 0; i < png.data.length; i += 4) if (hex(png.data, i) === '#6d7189') n++;
    expect(n / (png.width * png.height)).toBeLessThan(0.03); // sebelum R10b ±5,5%
  });
});
